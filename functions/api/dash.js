// The sheet's sync job reports leads that arrived in the Facebook sheet, and the phones get a notification.
// The first dashboard signed in here too; the new one uses api/crm.js, so that door is closed.
// Env: SHEET_WEBHOOK_TOKEN, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
import { clip, readBody, json } from '../_shared/lib.js';
import { notify } from '../_shared/push.js';

const enc = new TextEncoder();

// Constant-time compare: HMAC both sides with a throwaway key, then compare the digests.
async function same(a, b) {
  const k = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const [x, y] = await Promise.all([String(a), String(b)].map((s) => crypto.subtle.sign('HMAC', k, enc.encode(s))));
  const u = new Uint8Array(x), w = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ w[i];
  return d === 0;
}

export async function onRequest({ request, env }) {
  const send = (code, body, h = {}) => json(code, body, { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', ...h });
  if (request.method !== 'POST') return send(405, { ok: false }, { Allow: 'POST' });
  const b = await readBody(request);
  if (b.action !== 'notify') return send(410, { ok: false, error: 'gone' });
  if (!env.SHEET_WEBHOOK_TOKEN || !(await same(clip(b.token, 200), env.SHEET_WEBHOOK_TOKEN))) return send(403, { ok: false });
  const leads = (Array.isArray(b.leads) ? b.leads : []).slice(0, 50).map((l) => ({ name: clip(l && l.name, 120), topic: clip(l && l.topic, 80) }));
  return send(200, { ok: true, sent: await notify(env, leads) });
}
