<template>
  <div class="wrap">
    <div class="bar">
      <div>
        <div class="h1">接任务</div>
        <div class="sub">多人共享任务列表，上线后点刷新即可看到最新任务；生成完成后到「评论包」下载分发</div>
      </div>
      <el-button size="small" icon="el-icon-refresh" :loading="loading" @click="load">刷新任务列表</el-button>
    </div>

    <el-table :data="tasks" border size="small" v-loading="loading">
      <el-table-column label="任务 ID" min-width="170">
        <template slot-scope="s"><span class="mono" style="font-size:11px">{{ s.row.id }}</span></template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template slot-scope="s">
          <el-tag size="mini" :type="s.row.status === 'done' ? 'success' : s.row.status === 'running' ? 'warning' : 'info'">
            {{ statusText(s.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="进度" min-width="180">
        <template slot-scope="s">
          <div class="muted" style="font-size:11px">{{ s.row.done }} / {{ s.row.total }} 条 · 成功 {{ s.row.ok }} 失败 {{ s.row.fail }}</div>
          <el-progress :percentage="pct(s.row)" :stroke-width="6" :show-text="false"></el-progress>
        </template>
      </el-table-column>
      <el-table-column label="规格数" width="80" prop="specs"></el-table-column>
      <el-table-column label="发布" width="150">
        <template slot-scope="s"><span class="muted" style="font-size:11px">{{ fmtTime(s.row.created_at) }}</span></template>
      </el-table-column>
      <el-table-column label="操作" width="160">
        <template slot-scope="s">
          <el-button type="text" size="mini" @click="openPack(s.row)" :disabled="!s.row.done">看评论包</el-button>
          <el-button type="text" size="mini" @click="makeZip(s.row)" :disabled="!s.row.done" :loading="zipBusy === s.row.id">生成评论包</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!tasks.length && !loading" description="暂无任务，点右上角刷新"></el-empty>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessage } from 'element-plus';
import { api } from '../api.js';

export default defineComponent({
  props: { gotoPack: Function },
  data() {
    return { tasks: [], loading: false, zipBusy: '' };
  },
  mounted() { this.load(); },
  methods: {
    async load() {
      this.loading = true;
      try {
        const r = await api('/agent/task/list');
        this.tasks = r.tasks || [];
      } catch (e) { ElMessage.error(String(e.message || e).slice(0, 120)); }
      this.loading = false;
    },
    pct(row) { return row.total ? Math.round((row.done / row.total) * 100) : 0; },
    statusText(st) { return { running: '生成中', done: '已完成', cancelled: '已取消', failed: '失败' }[st] || st; },
    fmtTime(t) { return t ? String(t).replace('T', ' ').slice(5, 16) : ''; },
    openPack(row) {
      if (this.gotoPack) this.gotoPack(row.id);
      else this.$emit('pack', row.id);
    },
    async makeZip(row) {
      this.zipBusy = row.id;
      try {
        await api('/agent/pack/zip', { method: 'POST', body: { task_id: row.id } });
        ElMessage.success('评论包打包中，到「评论包」页刷新下载');
      } catch (e) { ElMessage.error(String(e.message || e).slice(0, 120)); }
      this.zipBusy = '';
    }
  }
});
</script>

<style scoped>
.wrap { height: 100%; overflow-y: auto; padding: 20px 24px; }
.bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.h1 { font-size: 18px; font-weight: 600; }
.sub { font-size: 12px; color: #8b94a7; margin-top: 4px; }
.muted { color: #8b94a7; }
.mono { font-family: monospace; }
</style>
