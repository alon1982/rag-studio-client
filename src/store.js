import { defineStore } from 'pinia';

const LS_KEY = 'rs_license_v1';

export const useLicense = defineStore('license', {
  state: () => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { saved = null; }
    return {
      token: (saved && saved.token) || '',
      license: (saved && saved.license) || null
    };
  },
  getters: {
    activated: (s) => !!(s.token && s.license)
  },
  actions: {
    save(token, license) {
      this.token = token;
      this.license = license;
      localStorage.setItem(LS_KEY, JSON.stringify({ token, license }));
    },
    clear() {
      this.token = '';
      this.license = null;
      localStorage.removeItem(LS_KEY);
    }
  }
});
