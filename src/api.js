/** 服务端 API 封装（服务地址内置写死；换地址 = 发新版本客户端） */
export const API_BASE = 'https://rag-studio-d6gesp7p648900afc-1251168297.ap-shanghai.app.tcloudbase.com/api';

export async function api(path, opts = {}) {
  const token = (JSON.parse(localStorage.getItem('rs_license_v1') || 'null') || {}).token || '';
  const r = await fetch(API_BASE + path, {
    method: opts.method || 'GET',
    headers: Object.assign(
      { 'Content-Type': 'application/json' },
      token ? { Authorization: 'Bearer ' + token } : {}
    ),
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body)
  });
  let data = null;
  try { data = await r.json(); } catch (e) { data = null; }
  if (!r.ok) {
    const err = new Error((data && data.error) || ('HTTP ' + r.status));
    err.status = r.status;
    err.data = data;
    throw err;
  }
  return data;
}
// mac build trigger 1796095318
