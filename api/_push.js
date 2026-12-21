// Web Push to the dashboard app on Amnon's phone(s) when a new lead arrives.
// Subscriptions live in the leads sheet's Apps Script (Script Properties), via sheet actions
// pushsubs / pushsub / pushdel. Vercel env vars: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY.
const webpush = require('web-push');

async function sheet(payload, ms = 20000) {
  const hook = process.env.SHEET_WEBHOOK_URL;
  if (!hook) return { ok: false, error: 'not-configured' };
  const r = await fetch(hook, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, token: process.env.SHEET_WEBHOOK_TOKEN || '' }),
    redirect: 'follow',
    signal: AbortSignal.timeout(ms),
  }).catch(() => null);
  const out = r && r.ok ? await r.json().catch(() => null) : null;
  return out || { ok: false, error: 'sheet-unreachable' };
}

const ready = () => !!(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

// leads: [{ name, topic }]; subs: optional list already returned by the sheet. Never throws; returns devices reached.
async function notify(leads, subs) {
  if (!ready() || !leads || !leads.length) return 0;
  try {
    if (!Array.isArray(subs)) { const out = await sheet({ action: 'pushsubs' }, 12000); subs = (out.ok && out.subs) || []; }
    if (!subs.length) return 0;
    webpush.setVapidDetails('https://habarzelia.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    const one = leads.length === 1 ? leads[0] : null;
    const body = one
      ? [one.name, one.topic].filter(Boolean).join(' · ') || 'פנייה חדשה'
      : `${leads.length} פניות חדשות`;
    const payload = JSON.stringify({ title: 'פנייה חדשה', body, url: '/dashboard/', tag: one ? `lead-${Date.now()}` : 'leads' });
    let sent = 0;
    await Promise.all(subs.map(async (s) => {
      try { await webpush.sendNotification(s, payload, { TTL: 86400, urgency: 'high' }); sent++; } catch (e) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) await sheet({ action: 'pushdel', endpoint: s.endpoint }, 8000);
      }
    }));
    return sent;
  } catch { return 0; }
}

module.exports = { notify, sheet, ready };
