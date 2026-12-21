// Amnon's leads dashboard (/dashboard/) <-> the leads Google Sheet (Cloudflare Pages Function; Vercel twin: api/dash.js).
// Env: SHEET_WEBHOOK_URL, SHEET_WEBHOOK_TOKEN, DASHBOARD_PASSWORD, DASHBOARD_SECRET (optional), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
// Same key derivation and HMAC as the Vercel version, so a login cookie keeps working after the move.
import { clip, readBody, json, sheet } from '../_shared/lib.js';
import { notify, ready } from '../_shared/push.js';

const COOKIE = 'hb_dash';
const DAYS = 365; // stay signed in on his device for a year
const STATUS = ['חדש', 'חזרתי אליו', 'נקבע', 'לא רלוונטי'];
const enc = new TextEncoder();
const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function hmacKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(`${env.DASHBOARD_SECRET || ''}|${env.DASHBOARD_PASSWORD || ''}|${env.SHEET_WEBHOOK_TOKEN || ''}`));
  return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}
const sign = async (env, v) => b64url(await crypto.subtle.sign('HMAC', await hmacKey(env), enc.encode(v)));

// Constant-time compare: HMAC both sides with a throwaway key, then compare the digests.
async function same(a, b) {
  const k = await crypto.subtle.importKey('raw', crypto.getRandomValues(new Uint8Array(32)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const [x, y] = await Promise.all([String(a), String(b)].map((s) => crypto.subtle.sign('HMAC', k, enc.encode(s))));
  const u = new Uint8Array(x), w = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ w[i];
  return d === 0;
}

async function signedIn(request, env) {
  const m = String(request.headers.get('cookie') || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  if (!(Number(exp) > Date.now()) || !sig) return false;
  return same(sig, await sign(env, `v1:${exp}`));
}
async function cookie(env, on) {
  const exp = Date.now() + DAYS * 864e5;
  const val = on ? encodeURIComponent(`${exp}.${await sign(env, `v1:${exp}`)}`) : '';
  return `${COOKIE}=${val}; Path=/api/dash; HttpOnly; Secure; SameSite=Strict; Max-Age=${on ? DAYS * 86400 : 0}`;
}

export async function onRequest({ request, env }) {
  const base = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  const send = (code, body, h = {}) => json(code, body, { ...base, ...h });

  if (!env.DASHBOARD_PASSWORD) return send(503, { ok: false, error: 'not-configured' });
  if (request.method !== 'GET' && request.method !== 'POST') return send(405, { ok: false }, { Allow: 'GET, POST' });

  // Cross-site requests are refused (the cookie is SameSite=Strict too).
  const url = new URL(request.url);
  const origin = request.headers.get('origin');
  if (request.method === 'POST' && origin && origin.replace(/^https?:\/\//, '') !== url.host) return send(403, { ok: false });

  const b = request.method === 'POST' ? await readBody(request) : {};
  const action = clip(url.searchParams.get('action') || b.action, 20);

  if (action === 'login') {
    if (await same(clip(b.password, 200), env.DASHBOARD_PASSWORD)) return send(200, { ok: true }, { 'Set-Cookie': await cookie(env, true) });
    await new Promise((ok) => setTimeout(ok, 1500)); // slows down guessing
    return send(401, { ok: false, error: 'wrong-password' });
  }
  // The sheet's sync job reports leads that arrived in the old Facebook sheet (shared token, no cookie).
  if (action === 'notify' && request.method === 'POST') {
    if (!env.SHEET_WEBHOOK_TOKEN || !(await same(clip(b.token, 200), env.SHEET_WEBHOOK_TOKEN))) return send(403, { ok: false });
    const leads = (Array.isArray(b.leads) ? b.leads : []).slice(0, 50).map((l) => ({ name: clip(l && l.name, 120), topic: clip(l && l.topic, 80) }));
    return send(200, { ok: true, sent: await notify(env, leads) });
  }
  if (action === 'logout') return send(200, { ok: true }, { 'Set-Cookie': await cookie(env, false) });
  if (!(await signedIn(request, env))) return send(401, { ok: false, error: 'login' });

  if (action === 'list') {
    const out = await sheet(env, { action: 'list' });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'update' && request.method === 'POST') {
    const p = { action: 'update', row: Number(b.row) || 0, date: clip(b.date, 40), phone: clip(b.phone, 40) };
    if (b.status != null) { if (!STATUS.includes(b.status)) return send(400, { ok: false, error: 'bad-status' }); p.status = b.status; }
    if (b.notes != null) p.notes = clip(b.notes, 4000);
    const out = await sheet(env, p);
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'delete' && request.method === 'POST') {
    const out = await sheet(env, { action: 'delete', row: Number(b.row) || 0, date: clip(b.date, 40), phone: clip(b.phone, 40), name: clip(b.name, 120) });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'add' && request.method === 'POST') {
    const p = { action: 'add', name: clip(b.name, 120), phone: clip(b.phone, 40), email: clip(b.email, 160), topic: clip(b.topic, 80), message: clip(b.message, 4000), notes: clip(b.notes, 4000), status: STATUS.includes(b.status) ? b.status : 'חדש' };
    if (!p.name && !p.phone) return send(400, { ok: false, error: 'invalid' });
    const out = await sheet(env, p);
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'vapid') return send(200, { ok: ready(env), key: env.VAPID_PUBLIC_KEY || '' });
  if (action === 'pushsub' && request.method === 'POST') {
    const sub = b.sub || {};
    if (!/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return send(400, { ok: false, error: 'bad-sub' });
    const out = await sheet(env, { action: 'pushsub', sub: { endpoint: clip(sub.endpoint, 1000), keys: { p256dh: clip(sub.keys.p256dh, 200), auth: clip(sub.keys.auth, 100) } } });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'pushdel' && request.method === 'POST') {
    const endpoint = clip(b.endpoint, 1000);
    if (!/^https:\/\//.test(endpoint)) return send(400, { ok: false, error: 'bad-sub' });
    const out = await sheet(env, { action: 'pushdel', endpoint });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'pushtest' && request.method === 'POST') return send(200, { ok: true, sent: await notify(env, [{ name: 'בדיקה', topic: 'ככה תיראה התראה על פנייה חדשה' }]) });
  return send(400, { ok: false, error: 'bad-action' });
}
