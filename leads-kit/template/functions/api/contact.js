// Contact form -> lead sheet + email (Cloudflare Pages Function; Vercel twin: api/contact.js).
// Env: SHEET_WEBHOOK_URL, SHEET_WEBHOOK_TOKEN. Fallback via Resend: RESEND_API_KEY, CONTACT_TO, CONTACT_FROM.
import { WA, clip, esc, readBody, json, sheet } from '../_shared/lib.js';
import { notify } from '../_shared/push.js';

export async function onRequest({ request, env, waitUntil }) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  const reply = (code, ok, extra = {}) => wantsJson
    ? json(code, { ok, ...extra })
    : new Response(null, { status: 303, headers: { Location: ok ? '/thanks/' : '/#contact' } });
  if (request.method !== 'POST') return json(405, { ok: false }, { Allow: 'POST' });

  const b = await readBody(request);
  if (b.company) return reply(200, true); // honeypot: pretend success
  const f = { name: clip(b.name, 120), phone: clip(b.phone, 40), email: clip(b.email, 160), topic: clip(b.topic, 80), message: clip(b.message, 4000) };
  if (!f.name || !/^[\d\s+()\-]{7,}$/.test(f.phone)) return reply(400, false, { error: 'invalid' });
  f.page = clip(String(request.headers.get('referer') || '').replace(/^https?:\/\/[^/]+/, '') || '/', 200);

  if (env.SHEET_WEBHOOK_URL) {
    const out = await sheet(env, f, 20000);
    if (out.ok) { waitUntil(notify(env, [{ name: f.name, topic: f.topic }], out.subs)); return reply(200, true); }
    if (!env.RESEND_API_KEY) return reply(502, false, { error: 'send-failed', wa: WA });
  }

  const key = env.RESEND_API_KEY, to = env.CONTACT_TO;
  if (!key || !to) return reply(503, false, { error: 'not-configured', wa: WA });
  const rows = [['שם', f.name], ['טלפון', f.phone], ['אימייל', f.email || '-'], ['נושא', f.topic], ['הודעה', f.message || '-']]
    .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#777;vertical-align:top">${k}</td><td style="padding:6px 12px;white-space:pre-wrap">${esc(v)}</td></tr>`).join('');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM || '{{BRAND}} <onboarding@resend.dev>',
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: f.email || undefined,
      subject: `פנייה חדשה מהאתר: ${f.topic || 'כללי'} · ${f.name}`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px"><h2 style="margin:0 0 12px">פנייה חדשה מהאתר</h2><table>${rows}</table><p><a href="https://wa.me/${f.phone.replace(/\D/g, '').replace(/^0/, '972')}">לענות בוואטסאפ</a></p></div>`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) return reply(502, false, { error: 'send-failed', wa: WA });
  return reply(200, true);
}
