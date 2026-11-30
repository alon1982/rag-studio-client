<template>
  <div class="wrap">
    <div class="bar">
      <div>
        <div class="h1">评论包</div>
        <div class="sub">点开单条评论，产品链接 / 评论图 / 评论语可分别复制；也可整包下载分发</div>
      </div>
      <div class="ops">
        <el-select v-model="curTaskId" size="small" filterable placeholder="选任务" style="width:220px" @change="loadDetail">
          <el-option v-for="t in tasks" :key="t.id" :label="t.id + ' · ' + t.done + '/' + t.total" :value="t.id"></el-option>
        </el-select>
        <el-button size="small" icon="el-icon-refresh" :loading="loading" @click="reload">刷新</el-button>
        <el-button size="small" type="primary" :loading="zipLoading" @click="loadZips">下载评论包</el-button>
      </div>
    </div>

    <div v-if="zips.length" class="zips">
      <span class="muted" style="font-size:12px">打包记录：</span>
      <el-tag v-for="z in zips" :key="z.id" size="small" style="margin-right:6px" :type="z.download_url ? 'success' : 'warning'">
        <a v-if="z.download_url" :href="z.download_url" target="_blank" style="color:inherit;text-decoration:none">{{ z.status }} · {{ z.packed_comments }}条 ↓</a>
        <span v-else>{{ zipText(z) }}</span>
      </el-tag>
    </div>

    <div v-if="comments.length" class="list">
      <div v-for="c in comments" :key="c.comment_index" class="card">
        <div class="card-head">
          <span class="idx">#{{ c.comment_index + 1 }}</span>
          <span class="prod">{{ c.product }}</span>
          <el-tag size="mini" v-if="c.color">{{ c.color }}</el-tag>
          <el-tag size="mini" type="warning" v-if="c.qc_fail">质检待优化</el-tag>
        </div>
        <div class="card-body">
          <div class="field">
            <div class="label">产品链接 <el-button type="text" size="mini" :disabled="!c.link" @click="copy(c.link)">复制</el-button></div>
            <div class="val link">{{ c.link || '（无）' }}</div>
          </div>
          <div class="field">
            <div class="label">评论语 <el-button type="text" size="mini" :disabled="!c.text" @click="copy(c.text)">复制</el-button></div>
            <div class="val">{{ c.text || '（无）' }}</div>
          </div>
          <div class="field">
            <div class="label">评论图 <el-button type="text" size="mini" :disabled="!c.images.length" @click="copy(c.images.join('\n'))">复制全部链接</el-button></div>
            <div class="imgs">
              <el-image v-for="(u, i) in c.images" :key="i" :src="u" :preview-src-list="c.images"
                        fit="cover" style="width:72px;height:72px;margin:0 6px 6px 0;border-radius:4px"></el-image>
              <span v-if="!c.images.length" class="muted">（无图）</span>
            </div>
          </div>
        </div>
      </div>
    </div>
    <el-empty v-else-if="!loading" :description="curTaskId ? '该任务暂无完成的评论' : '选一个任务查看评论包'"></el-empty>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '../api.js';

export default defineComponent({
  props: { taskId: String },
  data() {
    return { curTaskId: this.taskId || '', tasks: [], comments: [], zips: [], loading: false, zipLoading: false };
  },
  watch: {
    taskId(v) { if (v) { this.curTaskId = v; this.loadDetail(); } }
  },
  async mounted() {
    await this.loadTasks();
    if (this.curTaskId) this.loadDetail();
  },
  methods: {
    async loadTasks() {
      try {
        const r = await api('/agent/task/list');
        this.tasks = r.tasks || [];
        if (!this.curTaskId && this.tasks.length) this.curTaskId = this.tasks[0].id;
      } catch (e) { ElMessage.error(String(e.message || e).slice(0, 120)); }
    },
    async loadDetail() {
      if (!this.curTaskId) return;
      this.loading = true;
      try {
        const r = await api('/agent/pack/detail?task_id=' + encodeURIComponent(this.curTaskId));
        this.comments = r.comments || [];
      } catch (e) { ElMessage.error(String(e.message || e).slice(0, 120)); }
      this.loading = false;
      this.loadZips();
    },
    async reload() { await this.loadTasks(); await this.loadDetail(); },
    async loadZips() {
      if (!this.curTaskId) return;
      this.zipLoading = true;
      try {
        const r = await api('/agent/pack/zip/list?task_id=' + encodeURIComponent(this.curTaskId));
        this.zips = r.list || [];
      } catch (e) { /* 静默 */ }
      this.zipLoading = false;
    },
    zipText(z) {
      return z.status === 'queued' ? '排队中' : z.status === 'packing' ? ('打包中 ' + z.packed_comments) : z.status || '处理中';
    },
    copy(text) {
      if (!text) return;
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ElMessage.success('已复制'); } catch (e) { ElMessage.error('复制失败'); }
      document.body.removeChild(ta);
    }
  }
});
</script>

<style scoped>
.wrap { height: 100%; overflow-y: auto; padding: 20px 24px; }
.bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
.h1 { font-size: 18px; font-weight: 600; }
.sub { font-size: 12px; color: #8b94a7; margin-top: 4px; }
.ops { display: flex; gap: 8px; }
.zips { margin-bottom: 12px; }
.list { display: flex; flex-direction: column; gap: 12px; }
.card { background: var(--el-bg-color-overlay); border: 1px solid var(--el-border-color); border-radius: 8px; padding: 12px 14px; }
.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.idx { font-weight: 600; color: #79c0ff; }
.prod { font-size: 13px; }
.card-body { display: grid; grid-template-columns: 1fr; gap: 8px; }
.label { font-size: 12px; color: #8b94a7; margin-bottom: 3px; }
.val { font-size: 13px; line-height: 1.5; word-break: break-all; background: var(--el-bg-color); padding: 6px 8px; border-radius: 4px; }
.val.link { color: #79c0ff; font-size: 12px; }
.imgs { display: flex; flex-wrap: wrap; }
.muted { color: #8b94a7; }
</style>
