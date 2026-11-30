<template>
  <div class="act-wrap">
    <div class="act-card">
      <div class="logo">RAG Studio</div>
      <div class="sub">输入激活码开始使用</div>
      <el-input v-model="key" type="textarea" :rows="4" placeholder="粘贴管理员发给你的激活码（RETACS1. 开头）" class="mono" />
      <div v-if="payloadInfo" class="payload">
        <el-tag size="small" type="success">验签通过</el-tag>
        <span>授权给：<b>{{ payloadInfo.customer }}</b> · 有效期至 {{ fmtExp }} · 限 {{ payloadInfo.max_act }} 台设备</span>
      </div>
      <div v-if="verifyErr" class="err">{{ verifyErr }}</div>
      <el-button type="primary" class="go" size="large" :loading="busy" @click="doActivate">激活</el-button>
    </div>
  </div>
</template>

<script>
import { defineComponent } from 'vue';
import { ElMessage } from 'element-plus';
import { useLicense } from '../store.js';
import { api } from '../api.js';
import { verifyLicenseKey } from '../licenseVerify.js';

export default defineComponent({
  data() {
    return {
      lic: useLicense(),
      key: '',
      verifyErr: '',
      payloadInfo: null,
      busy: false
    };
  },
  computed: {
    fmtExp() {
      const p = this.payloadInfo;
      if (!p || !p.exp) return '永久';
      return new Date(p.exp * 1000).toLocaleDateString();
    }
  },
  methods: {
    async doActivate() {
      this.verifyErr = '';
      this.payloadInfo = null;
      const key = this.key.trim();
      if (!key) { this.verifyErr = '请先粘贴激活码'; return; }
      this.busy = true;
      try {
        // 1. 离线验签（不联网也能确认码是真人签的、发给谁的）
        const v = await verifyLicenseKey(key);
        if (!v.ok) { this.verifyErr = v.error; this.busy = false; return; }
        this.payloadInfo = v.payload;
        if (v.payload.exp && v.payload.exp * 1000 < Date.now()) {
          this.verifyErr = '该激活码已过期，联系管理员换新码';
          this.busy = false; return;
        }
        // 2. 联网激活：绑机器指纹，服务端发客户端 token
        const fp = window.desktop ? await window.desktop.getMachineId() : 'web-' + Math.random().toString(36).slice(2, 14);
        const note = window.desktop ? await window.desktop.getDeviceNote() : '';
        const r = await api('/license/activate', {
          method: 'POST',
          body: { license_key: key, fingerprint: fp, device_note: note }
        });
        this.lic.save(r.token, r.license);
        ElMessage.success('激活成功，授权给 ' + r.license.customer);
      } catch (e) {
        this.verifyErr = String(e.message || e);
      }
      this.busy = false;
    }
  }
});
</script>

<style scoped>
.act-wrap { height: 100%; display: flex; align-items: center; justify-content: center; }
.act-card { width: 560px; padding: 36px; border-radius: 12px; background: var(--el-bg-color); border: 1px solid var(--el-border-color); }
.logo { font-size: 26px; font-weight: 700; letter-spacing: 1px; }
.sub { margin: 8px 0 20px; color: #8b94a7; }
.payload { margin-top: 12px; font-size: 13px; display: flex; gap: 8px; align-items: center; }
.err { margin-top: 10px; color: #f56c6c; font-size: 13px; }
.go { margin-top: 18px; width: 100%; }
.muted { color: #8b94a7; font-size: 12px; white-space: nowrap; }
</style>
