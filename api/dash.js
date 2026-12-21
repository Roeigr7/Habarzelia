// Amnon's leads dashboard (/dashboard/) <-> the leads Google Sheet.
// The sheet's bound Apps Script web app does the reading and writing (actions: list, update, add).
// Vercel env vars: SHEET_WEBHOOK_URL, SHEET_WEBHOOK_TOKEN (shared with /api/contact),
//   DASHBOARD_PASSWORD (Amnon's password), DASHBOARD_SECRET (optional, signs the login cookie).
const crypto = require('crypto');
const { notify, ready } = require('./_push');

const COOKIE = 'hb_dash';
const DAYS = 365; // stay signed in on his device for a year
const STATUS = ['חדש', 'חזרתי אליו', 'נקבע', 'לא רלוונטי'];
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);

const key = () => crypto.createHash('sha256')
  .update(`${process.env.DASHBOARD_SECRET || ''}|${process.env.DASHBOARD_PASSWORD || ''}|${process.env.SHEET_WEBHOOK_TOKEN || ''}`)
  .digest();
const sign = (v) => crypto.createHmac('sha256', key()).update(v).digest('base64url');
const same = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

function signedIn(req) {
  const m = String(req.headers.cookie || '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split('.');
  return Number(exp) > Date.now() && !!sig && same(sig, sign(`v1:${exp}`));
}
function setCookie(res, on) {
  const exp = Date.now() + DAYS * 864e5;
  const val = on ? encodeURIComponent(`${exp}.${sign(`v1:${exp}`)}`) : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${val}; Path=/api/dash; HttpOnly; Secure; SameSite=Strict; Max-Age=${on ? DAYS * 86400 : 0}`);
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const raw = typeof req.body === 'string' ? req.body : await new Promise((ok) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => ok(d)); });
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

async function sheet(payload) {
  const hook = process.env.SHEET_WEBHOOK_URL;
  if (!hook) return { ok: false, error: 'not-configured' };
  const r = await fetch(hook, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, token: process.env.SHEET_WEBHOOK_TOKEN || '' }),
    redirect: 'follow',
    signal: AbortSignal.timeout(25000),
  }).catch(() => null);
  const out = r && r.ok ? await r.json().catch(() => null) : null;
  return out || { ok: false, error: 'sheet-unreachable' };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  const send = (code, body) => res.status(code).json(body);

  if (!process.env.DASHBOARD_PASSWORD) return send(503, { ok: false, error: 'not-configured' });
  if (req.method !== 'GET' && req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(405, { ok: false }); }

  // Cross-site requests are refused (the cookie is SameSite=Strict too).
  const origin = req.headers.origin;
  if (req.method === 'POST' && origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return send(403, { ok: false });

  const b = req.method === 'POST' ? await readBody(req) : {};
  const action = clip(req.query && req.query.action || b.action, 20);

  if (action === 'login') {
    if (same(clip(b.password, 200), process.env.DASHBOARD_PASSWORD)) { setCookie(res, true); return send(200, { ok: true }); }
    await new Promise((ok) => setTimeout(ok, 1500)); // slows down guessing
    return send(401, { ok: false, error: 'wrong-password' });
  }
  // The sheet's sync job reports leads that arrived in the old Facebook sheet (shared token, no cookie).
  if (action === 'notify' && req.method === 'POST') {
    if (!process.env.SHEET_WEBHOOK_TOKEN || !same(clip(b.token, 200), process.env.SHEET_WEBHOOK_TOKEN)) return send(403, { ok: false });
    const leads = (Array.isArray(b.leads) ? b.leads : []).slice(0, 50).map((l) => ({ name: clip(l && l.name, 120), topic: clip(l && l.topic, 80) }));
    return send(200, { ok: true, sent: await notify(leads) });
  }
  if (action === 'logout') { setCookie(res, false); return send(200, { ok: true }); }
  if (!signedIn(req)) return send(401, { ok: false, error: 'login' });

  if (action === 'list') {
    const out = await sheet({ action: 'list' });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'update' && req.method === 'POST') {
    const p = { action: 'update', row: Number(b.row) || 0, date: clip(b.date, 40), phone: clip(b.phone, 40) };
    if (b.status != null) { if (!STATUS.includes(b.status)) return send(400, { ok: false, error: 'bad-status' }); p.status = b.status; }
    if (b.notes != null) p.notes = clip(b.notes, 4000);
    const out = await sheet(p);
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'delete' && req.method === 'POST') {
    const out = await sheet({ action: 'delete', row: Number(b.row) || 0, date: clip(b.date, 40), phone: clip(b.phone, 40), name: clip(b.name, 120) });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'add' && req.method === 'POST') {
    const p = { action: 'add', name: clip(b.name, 120), phone: clip(b.phone, 40), email: clip(b.email, 160), topic: clip(b.topic, 80), message: clip(b.message, 4000), notes: clip(b.notes, 4000), status: STATUS.includes(b.status) ? b.status : 'חדש' };
    if (!p.name && !p.phone) return send(400, { ok: false, error: 'invalid' });
    const out = await sheet(p);
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'vapid') return send(200, { ok: ready(), key: process.env.VAPID_PUBLIC_KEY || '' });
  if (action === 'pushsub' && req.method === 'POST') {
    const sub = b.sub || {};
    if (!/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return send(400, { ok: false, error: 'bad-sub' });
    const out = await sheet({ action: 'pushsub', sub: { endpoint: clip(sub.endpoint, 1000), keys: { p256dh: clip(sub.keys.p256dh, 200), auth: clip(sub.keys.auth, 100) } } });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'pushdel' && req.method === 'POST') {
    const endpoint = clip(b.endpoint, 1000);
    if (!/^https:\/\//.test(endpoint)) return send(400, { ok: false, error: 'bad-sub' });
    const out = await sheet({ action: 'pushdel', endpoint });
    return send(out.ok ? 200 : 502, out);
  }
  if (action === 'pushtest' && req.method === 'POST') return send(200, { ok: true, sent: await notify([{ name: 'בדיקה', topic: 'ככה תיראה התראה על פנייה חדשה' }]) });
  return send(400, { ok: false, error: 'bad-action' });
};
