<template>
  <div class="wrap">
    <div class="bar">
      <div>
        <div class="h1">发布任务</div>
        <div class="sub">导入 Excel（链接 / 标题 / 规格 / 图片），给每个规格设下单数，提交后后台自动生成</div>
      </div>
      <div class="ops">
        <el-button size="small" @click="downloadTpl">下载示例表</el-button>
        <el-button size="small" type="primary" icon="el-icon-upload2" @click="pickFile">导入 Excel</el-button>
        <input ref="file" type="file" accept=".xlsx,.xls" style="display:none" @change="onFile" />
      </div>
    </div>

    <el-alert v-if="msg" :title="msg" :type="msgType" :closable="false" style="margin-bottom:12px" />

    <div v-if="groups.length" class="content">
      <el-table :data="groups" row-key="key" border size="small">
        <el-table-column label="商品（标题 / 链接）" min-width="260">
          <template slot-scope="s">
            <div style="font-weight:500">{{ s.row.title }}</div>
            <div class="muted" style="font-size:11px;word-break:break-all">{{ s.row.link || '（无链接）' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="规格" min-width="300">
          <template slot-scope="s">
            <div v-for="(sp, i) in s.row.specs" :key="i" class="spec-row">
              <span class="spec-name">{{ sp.spec || ('规格' + (i + 1)) }}</span>
              <span class="muted" style="font-size:11px;flex:1;word-break:break-all">{{ sp.image }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="单数" width="150">
          <template slot-scope="s">
            <div v-for="(sp, i) in s.row.specs" :key="i" class="spec-row">
              <el-input-number size="mini" v-model="sp.orders" :min="1" :max="50" controls-position="right" style="width:90px"></el-input-number>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="每单图数" width="150">
          <template slot-scope="s">
            <div v-for="(sp, i) in s.row.specs" :key="i" class="spec-row">
              <el-select size="mini" v-model="sp.imgs" style="width:90px">
                <el-option v-for="n in 4" :key="n" :label="n + ' 张'" :value="n"></el-option>
              </el-select>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <div class="foot">
        <div class="muted">共 <b>{{ groupCount }}</b> 个商品 · <b>{{ specCount }}</b> 个规格 · 合计 <b>{{ totalOrders }}</b> 单（每单默认 3 单、1 张图，可改）</div>
        <el-button type="primary" :loading="busy" @click="submit">提交发布</el-button>
      </div>
    </div>

    <el-empty v-else description="先导入 Excel，或下载示例表照格式填写"></el-empty>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { api } from '../api.js';

const TPL_URL = 'https://rag-studio-d6gesp7p648900afc-1251168297.tcloudbaseapp.com/商品导入模板示例.xlsx';

export default defineComponent({
  data() {
    return { groups: [], busy: false, msg: '', msgType: 'success' };
  },
  computed: {
    groupCount() { return this.groups.length; },
    specCount() { return this.groups.reduce((s, g) => s + g.specs.length, 0); },
    totalOrders() { return this.groups.reduce((s, g) => s + g.specs.reduce((a, sp) => a + (Number(sp.orders) || 0), 0), 0); }
  },
  methods: {
    downloadTpl() { window.open(TPL_URL, '_blank'); },
    pickFile() { this.$refs.file && this.$refs.file.click(); },
    onFile(e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      this.msg = '';
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const XLSX = require('xlsx');
          const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
          if (!rows.length) { this.msg = '表里没有数据行'; this.msgType = 'warning'; return; }
          const map = {};
          for (const r of rows) {
            const link = String(r['商品链接'] || r.link || '').trim();
            const title = String(r['商品标题'] || r.title || '').trim();
            const spec = String(r['规格名称'] || r.spec || '').trim();
            const image = String(r['图片链接'] || r.image || '').trim();
            const orders = Math.max(1, Number(r['每规格下单数'] || r.orders) || 3);
            const key = link || (title + '|' + image);
            if (!map[key]) map[key] = { key, link, title, specs: [] };
            map[key].specs.push({ spec, image, orders, imgs: 1 });
          }
          this.groups = Object.values(map);
          this.msg = '解析成功：' + this.groups.length + ' 个商品 / ' + this.specCount + ' 个规格';
          this.msgType = 'success';
        } catch (err) {
          this.msg = '解析失败：' + String(err && err.message || err).slice(0, 120);
          this.msgType = 'error';
        }
      };
      reader.readAsArrayBuffer(f);
      e.target.value = '';
    },
    async submit() {
      if (!this.groups.length) return;
      const specs = [];
      for (const g of this.groups) {
        for (const sp of g.specs) specs.push({ item_id: '', link: g.link, title: g.title, image: sp.image, color: sp.spec, orders: sp.orders, imgs: sp.imgs });
      }
      this.busy = true;
      try {
        // 1) 导入（拿到 item_id，按 link+title+spec 精确映射）
        const imp = await api('/agent/import', { method: 'POST', body: { rows: specs.map((s) => ({ link: s.link, title: s.title, spec: s.color, image: s.image })) } });
        if (imp.errors && imp.errors.length) ElMessage.warning('部分行导入有问题：' + imp.errors.slice(0, 2).join('；'));
        const idMap = {};
        for (const c of (imp.created || [])) idMap[c.link + '|' + c.title + '|' + c.spec] = c.item_id;
        const taskSpecs = specs.map((s) => Object.assign({}, s, {
          item_id: idMap[s.link + '|' + s.title + '|' + s.color] || ''
        })).filter((s) => s.item_id && s.image);
        if (!taskSpecs.length) throw new Error('没有可发布的规格（检查图片链接）');
        const r = await api('/agent/task/create', { method: 'POST', body: { specs: taskSpecs } });
        ElMessageBox.alert('任务已发布：' + r.taskId + '<br>共 ' + r.total + ' 单，后台自动生成。接单端刷新任务列表即可看到。',
          '发布成功', { dangerouslyUseHTMLString: true, confirmButtonText: '好' });
        this.groups = [];
        this.msg = '';
      } catch (e) {
        ElMessage.error(String(e.message || e).slice(0, 160));
      }
      this.busy = false;
    }
  }
});
</script>

<style scoped>
.wrap { height: 100%; overflow-y: auto; padding: 20px 24px; }
.bar { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.h1 { font-size: 18px; font-weight: 600; }
.sub { font-size: 12px; color: #8b94a7; margin-top: 4px; }
.ops { display: flex; gap: 8px; }
.content { background: var(--el-bg-color-overlay); border: 1px solid var(--el-border-color); border-radius: 8px; padding: 14px; }
.spec-row { display: flex; align-items: center; gap: 6px; min-height: 30px; }
.spec-name { font-size: 12px; min-width: 90px; max-width: 120px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.muted { color: #8b94a7; }
.foot { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 13px; }
</style>
