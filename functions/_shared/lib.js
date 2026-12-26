// Shared helpers for the Cloudflare Pages Functions (same behaviour as api/*.js on Vercel).
export const WA = 'https://wa.me/972542420588';
export const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
export const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function readBody(request) {
  const type = request.headers.get('content-type') || '';
  const raw = await request.text().catch(() => '');
  if (type.includes('application/json')) { try { return JSON.parse(raw || '{}') || {}; } catch { return {}; } }
  if (type.includes('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(raw));
  try { return JSON.parse(raw || '{}') || {}; } catch { return Object.fromEntries(new URLSearchParams(raw)); }
}

export const json = (code, body, headers = {}) =>
  new Response(JSON.stringify(body), { status: code, headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers } });

// Posts to the leads sheet's Apps Script web app.
export async function sheet(env, payload, timeout = 25000) {
  if (!env.SHEET_WEBHOOK_URL) return { ok: false, error: 'not-configured' };
  const r = await fetch(env.SHEET_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, token: env.SHEET_WEBHOOK_TOKEN || '' }),
    redirect: 'follow',
    signal: AbortSignal.timeout(timeout),
  }).catch(() => null);
  const out = r && r.ok ? await r.json().catch(() => null) : null;
  return out || { ok: false, error: 'sheet-unreachable' };
}
