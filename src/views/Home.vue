<template>
  <div class="home">
    <header class="head">
      <div class="brand">RAG Studio</div>
      <div class="lic">
        <el-tag size="small" type="success" effect="dark">已激活</el-tag>
        <span class="customer">授权给：<b>{{ lic.license.customer }}</b></span>
        <span class="muted">到期：{{ fmtExp }}</span>
        <span class="muted" v-if="lic.license.left_days != null">剩 {{ lic.license.left_days }} 天</span>
        <el-button size="small" text type="danger" @click="logout">退出激活</el-button>
      </div>
    </header>

    <main class="chat" ref="chatBox">
      <div v-if="!msgs.length" class="empty">
        <div class="big">开始对话</div>
        <div class="muted">每次发送都会实时校验授权状态；生成结果由服务端产出。</div>
        <div class="tips">
          <el-tag v-for="t in tips" :key="t" size="small" class="tip" @click="quick(t)">{{ t }}</el-tag>
        </div>
      </div>
      <div v-for="(m, i) in msgs" :key="i" class="msg" :class="m.role">
        <div class="bubble">{{ m.text }}</div>
      </div>
      <div v-if="busy" class="msg bot"><div class="bubble typing">正在生成…</div></div>
    </main>

    <footer class="input">
      <el-input
        v-model="draft" type="textarea" :rows="3" resize="none"
        placeholder="输入内容，Enter 发送（Shift+Enter 换行）"
        @keydown.enter.exact.prevent="send"
      />
      <el-button type="primary" :loading="busy" :disabled="!draft.trim()" @click="send">发送</el-button>
    </footer>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useLicense } from '../store.js';
import { api } from '../api.js';

export default defineComponent({
  data() {
    return {
      lic: useLicense(),
      msgs: [],
      draft: '',
      busy: false,
      tips: ['帮我写一条羽绒服的好评', '生成 3 条不同语气的买家秀文案', '这个商品卖点怎么写？']
    };
  },
  computed: {
    fmtExp() {
      const e = this.lic.license && this.lic.license.expires_at;
      return e ? String(e).slice(0, 10) : '永久';
    }
  },
  methods: {
    quick(t) { this.draft = t; this.send(); },
    async send() {
      const text = this.draft.trim();
      if (!text || this.busy) return;
      this.draft = '';
      this.msgs.push({ role: 'user', text });
      this.busy = true;
      this.scrollDown();
      try {
        const r = await api('/agent/text', { method: 'POST', body: { prompt: text } });
        this.msgs.push({ role: 'bot', text: r.text });
      } catch (e) {
        if (e.status === 401 || e.status === 403) {
          ElMessageBox.alert(String(e.message || e), '授权失效', { confirmButtonText: '重新激活' })
            .then(() => this.lic.clear()).catch(() => {});
        } else {
          ElMessage.error(String(e.message || e).slice(0, 120));
          this.msgs.push({ role: 'bot', text: '⚠ ' + String(e.message || e).slice(0, 160) });
        }
      }
      this.busy = false;
      this.scrollDown();
    },
    scrollDown() {
      this.$nextTick(() => {
        const box = this.$refs.chatBox;
        if (box) box.scrollTop = box.scrollHeight;
      });
    },
    logout() {
      ElMessageBox.confirm('退出后需要重新输入激活码，确认？', '提示', { type: 'warning' })
        .then(() => this.lic.clear()).catch(() => {});
    }
  }
});
</script>

<style scoped>
.home { height: 100%; display: flex; flex-direction: column; }
.head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 20px; border-bottom: 1px solid var(--el-border-color); background: var(--el-bg-color);
}
.brand { font-size: 17px; font-weight: 700; }
.lic { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.customer b { color: #79c0ff; }
.muted { color: #8b94a7; }
.chat { flex: 1; overflow-y: auto; padding: 24px 15%; }
.empty { text-align: center; margin-top: 14vh; }
.empty .big { font-size: 22px; font-weight: 600; margin-bottom: 8px; }
.tips { margin-top: 16px; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
.tip { cursor: pointer; }
.msg { display: flex; margin: 10px 0; }
.msg.user { justify-content: flex-end; }
.bubble {
  max-width: 78%; padding: 10px 14px; border-radius: 10px; line-height: 1.6;
  white-space: pre-wrap; word-break: break-word; font-size: 14px;
}
.msg.user .bubble { background: #2563eb; color: #fff; border-top-right-radius: 2px; }
.msg.bot .bubble { background: var(--el-bg-color-overlay); border: 1px solid var(--el-border-color); border-top-left-radius: 2px; }
.typing { color: #8b94a7; }
.input { display: flex; gap: 10px; padding: 14px 15%; border-top: 1px solid var(--el-border-color); background: var(--el-bg-color); }
.input .el-button { height: auto; min-width: 90px; }
</style>
