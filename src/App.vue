<template>
  <div class="root">
    <Activate v-if="!lic.activated" />
    <div v-else class="shell">
      <aside class="side">
        <div class="logo">RAG Studio</div>
        <div class="nav">
          <div class="nav-item" :class="{ on: view === m.key }"
               v-for="m in menus" :key="m.key" @click="view = m.key">
            <i :class="m.icon"></i><span>{{ m.label }}</span>
          </div>
        </div>
        <div class="side-foot">
          <div class="lic-cust">{{ (lic.license && lic.license.customer) || '' }}</div>
          <div class="lic-exp muted">{{ fmtExp }}</div>
          <el-button size="mini" text type="danger" @click="logout">退出激活</el-button>
        </div>
      </aside>
      <section class="main">
        <Chat v-if="view === 'chat'" />
        <Publish v-else-if="view === 'publish'" />
        <Claim v-else-if="view === 'claim'" :goto-pack="gotoPack" />
        <Pack v-else-if="view === 'pack'" :task-id="packTaskId" />
      </section>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessageBox } from 'element-plus';
import { useLicense } from './store.js';
import { api } from './api.js';
import Activate from './views/Activate.vue';
import Chat from './views/Chat.vue';
import Publish from './views/Publish.vue';
import Claim from './views/Claim.vue';
import Pack from './views/Pack.vue';

export default defineComponent({
  components: { Activate, Chat, Publish, Claim, Pack },
  data() {
    return { lic: useLicense(), view: 'chat', packTaskId: '' };
  },
  computed: {
    features() { return (this.lic.license && this.lic.license.features) || {}; },
    hasLegacy() { return !Object.keys(this.features).length; },
    menus() {
      const list = [];
      const f = this.features;
      if (this.hasLegacy || f.chat) list.push({ key: 'chat', label: 'AI 对话', icon: 'el-icon-chat-dot-round' });
      if (this.hasLegacy || f.publish) list.push({ key: 'publish', label: '发布任务', icon: 'el-icon-upload2' });
      if (this.hasLegacy || f.claim) list.push({ key: 'claim', label: '接任务', icon: 'el-icon-tickets' });
      if (this.hasLegacy || f.pack) list.push({ key: 'pack', label: '评论包', icon: 'el-icon-folder-opened' });
      return list;
    },
    fmtExp() {
      const e = this.lic.license && this.lic.license.expires_at;
      const d = this.lic.license && this.lic.license.left_days;
      if (!e) return '永久授权';
      return '到期 ' + String(e).slice(0, 10) + (d != null ? ' · 剩 ' + d + ' 天' : '');
    }
  },
  watch: {
    menus: {
      immediate: true,
      handler(list) {
        if (!list.some((m) => m.key === this.view)) this.view = list.length ? list[0].key : '';
      }
    }
  },
  async mounted() {
    if (!this.lic.token) return;
    try {
      const r = await api('/agent/me');
      if (r && r.license) this.lic.save(this.lic.token, r.license);
    } catch (e) {
      if (e.status === 401 || e.status === 403) this.lic.clear();
    }
  },
  methods: {
    gotoPack(taskId) { this.packTaskId = taskId || ''; this.view = 'pack'; },
    logout() {
      ElMessageBox.confirm('退出后需要重新输入激活码，确认？', '提示', { type: 'warning' })
        .then(() => this.lic.clear()).catch(() => {});
    }
  }
});
</script>

<style scoped>
.root { height: 100%; }
.shell { display: flex; height: 100%; }
.side {
  width: 200px; flex: none; display: flex; flex-direction: column;
  background: #14161c; border-right: 1px solid #232733; color: #c9d1dc;
}
.logo { font-size: 16px; font-weight: 600; padding: 18px 20px; color: #79c0ff; border-bottom: 1px solid #232733; }
.nav { flex: 1; padding: 10px 0; }
.nav-item {
  display: flex; align-items: center; gap: 10px; padding: 11px 20px; font-size: 14px; cursor: pointer;
  border-left: 3px solid transparent;
}
.nav-item:hover { background: #1b1f28; }
.nav-item.on { background: #1b2230; border-left-color: #409eff; color: #fff; }
.side-foot { padding: 14px 20px; border-top: 1px solid #232733; font-size: 12px; }
.lic-cust { color: #c9d1dc; margin-bottom: 3px; }
.lic-exp { font-size: 11px; margin-bottom: 8px; }
.main { flex: 1; min-width: 0; overflow: hidden; }
</style>
