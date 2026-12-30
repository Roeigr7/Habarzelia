// Contact form -> lead sheet + email (Cloudflare Pages Function; Vercel twin: api/contact.js).
// Env: SHEET_WEBHOOK_URL, SHEET_WEBHOOK_TOKEN. Fallback via Resend: RESEND_API_KEY, CONTACT_TO, CONTACT_FROM.
import { WA, clip, esc, readBody, json, sheet } from '../_shared/lib.js';
import { notify } from '../_shared/push.js';
import { refuseForm } from '../_shared/limit.js';

const MAX_BODY = 200_000;
// Without hidden control and direction characters.
const text = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '');
// One line that the sheet can't read as a formula: the script writes these cells as they are.
const line = (s, n) => clip(text(s).replace(/\s+/g, ' ').replace(/^[\s=+\-@]+/, ''), n);

export async function onRequest({ request, env, waitUntil }) {
  const wantsJson = (request.headers.get('accept') || '').includes('application/json');
  // a form sent from the English site goes back to the English site
  const home = /^https?:\/\/[^/]+\/en\//.test(request.headers.get('referer') || '') ? '/en/' : '/';
  const reply = (code, ok, extra = {}) => wantsJson
    ? json(code, { ok, ...extra })
    : new Response(null, { status: 303, headers: { Location: home + (ok ? 'thanks/' : '#contact') } });
  if (request.method !== 'POST') return json(405, { ok: false }, { Allow: 'POST' });

  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return reply(413, false, { error: 'too-large' });
  const b = await readBody(request);
  if (b.company) return reply(200, true); // honeypot: pretend success
  const f = { name: line(b.name, 120), phone: clip(text(b.phone), 40), email: line(b.email, 160), topic: line(b.topic, 80), message: clip(text(b.message), 4000) };
  if (!f.name || !/^[\d\s+()\-]{7,}$/.test(f.phone)) return reply(400, false, { error: 'invalid' });
  // A flood from one address stops before the sheet and the emails.
  const refused = await refuseForm(request, env, { address: request.headers.get('cf-connecting-ip'), phone: f.phone, stamp: b.stamp });
  if (refused) return reply(refused, false, { error: refused === 403 ? 'forbidden' : 'too-many', wa: WA });
  f.page = line(String(request.headers.get('referer') || '').replace(/^https?:\/\/[^/]+/, ''), 200) || '/';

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
      from: env.CONTACT_FROM || 'הברזליה <onboarding@resend.dev>',
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: f.email || undefined,
      subject: `פנייה חדשה מהאתר: ${f.topic || 'כללי'} · ${f.name}`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px"><h2 style="margin:0 0 12px">פנייה חדשה מהאתר</h2><table>${rows}</table><p><a href="https://wa.me/${f.phone.replace(/\D/g, '').replace(/^0/, '972')}">לענות בוואטסאפ</a></p></div>`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) return reply(502, false, { error: 'send-failed', wa: WA });
  return reply(200, true);
}
