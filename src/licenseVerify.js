/**
 * 离线验签：RETACS1.<b64url(payload)>.<b64url(RSA-SHA256)>
 * 公钥在打包时内置（resources/public.pem 与这里内嵌的是同一把），私钥只在服务端。
 */
const PUB_B64 =
  'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAu/uwu/HhRoz0LApTPOQ1D67qHACxtKeATvLqE6YYRt7J52mcRnBfQiCi6YEDQuVFqbJXNwoZJoutxjiQCxHs0IutmyvhJMeQjQBun9J01hgmiBqULL9+sov6DFc0UUAwU4Ou/PMxxfbpPPj7prQJkWnnoAOKrKCHazSbAMtsh4AXa7l00UFrXrxK+SKH8x0Cgu84Ck+6g6j2cIiZty/qDIPmPjHCqlORNdwZqWkvL2efXwq0V7pAD6o2PAmHPI9t/iXu41v7RNC7V+MbXvVA91FePsNRUufuI8HibAzU0EAI7tffZGXQBcSJRyI9HRDGxMPVBzkOfZxd1RiAgUurPQIDAQAB';

function b64ToBuf(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64urlToBuf(s) {
  return b64ToBuf(String(s).replace(/-/g, '+').replace(/_/g, '/'));
}

export async function verifyLicenseKey(key) {
  const parts = String(key || '').trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'RETACS1') return { ok: false, error: '激活码格式不对' };
  let payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(b64urlToBuf(parts[1])));
  } catch (e) {
    return { ok: false, error: '激活码内容无法解析' };
  }
  try {
    const k = await crypto.subtle.importKey(
      'spki', b64ToBuf(PUB_B64),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
    );
    const ok = await crypto.subtle.verify(
      { name: 'RSASSA-PKCS1-v1_5' }, k, b64urlToBuf(parts[2]), new TextEncoder().encode(parts[1])
    );
    return ok ? { ok: true, payload } : { ok: false, error: '签名校验失败（激活码被篡改或不是我们签发的）' };
  } catch (e) {
    return { ok: false, error: '本地验签异常：' + String((e && e.message) || e).slice(0, 80) };
  }
}
