// Contact form -> lead sheet + email.
// Primary: a Google Apps Script web app bound to the leads sheet (appends a row and emails the team).
//   Vercel env vars: SHEET_WEBHOOK_URL, SHEET_WEBHOOK_TOKEN.
// Fallback: email via Resend: RESEND_API_KEY, CONTACT_TO (comma-separated), CONTACT_FROM (optional).
const { notify } = require('./_push');
const WA = 'https://wa.me/{{WA_INTL}}';
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => String(s || '').trim().slice(0, n);

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  const raw = typeof req.body === 'string' ? req.body : await new Promise((ok) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => ok(d)); });
  const type = req.headers['content-type'] || '';
  if (type.includes('application/json')) { try { return JSON.parse(raw || '{}'); } catch { return {}; } }
  return Object.fromEntries(new URLSearchParams(raw));
}

module.exports = async (req, res) => {
  const wantsJson = (req.headers.accept || '').includes('application/json');
  const reply = (code, ok, extra = {}) => {
    if (wantsJson) { res.status(code).json({ ok, ...extra }); return; }
    res.writeHead(303, { Location: ok ? '/thanks/' : '/#contact' }); res.end();
  };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }

  const b = await readBody(req);
  if (b.company) return reply(200, true); // honeypot: pretend success
  const f = { name: clip(b.name, 120), phone: clip(b.phone, 40), email: clip(b.email, 160), topic: clip(b.topic, 80), message: clip(b.message, 4000) };
  if (!f.name || !/^[\d\s+()\-]{7,}$/.test(f.phone)) return reply(400, false, { error: 'invalid' });

  const ref = String(req.headers.referer || '');
  f.page = clip(ref.replace(/^https?:\/\/[^/]+/, '') || '/', 200);

  const hook = process.env.SHEET_WEBHOOK_URL;
  if (hook) {
    const r = await fetch(hook, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...f, token: process.env.SHEET_WEBHOOK_TOKEN || '' }),
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    }).catch(() => null);
    const out = r && r.ok ? await r.json().catch(() => null) : null;
    if (out && out.ok) { await notify([{ name: f.name, topic: f.topic }], out.subs); return reply(200, true); }
    if (!process.env.RESEND_API_KEY) return reply(502, false, { error: 'send-failed', wa: WA });
  }

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO;
  if (!key || !to) return reply(503, false, { error: 'not-configured', wa: WA });

  const rows = [['שם', f.name], ['טלפון', f.phone], ['אימייל', f.email || '-'], ['נושא', f.topic], ['הודעה', f.message || '-']]
    .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#777;vertical-align:top">${k}</td><td style="padding:6px 12px;white-space:pre-wrap">${esc(v)}</td></tr>`).join('');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM || '{{BRAND}} <onboarding@resend.dev>',
      to: to.split(',').map((s) => s.trim()).filter(Boolean),
      reply_to: f.email || undefined,
      subject: `פנייה חדשה מהאתר: ${f.topic || 'כללי'} · ${f.name}`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px"><h2 style="margin:0 0 12px">פנייה חדשה מהאתר</h2><table>${rows}</table><p><a href="https://wa.me/${f.phone.replace(/\D/g, '').replace(/^0/, '972')}">לענות בוואטסאפ</a></p></div>`,
    }),
  }).catch(() => null);
  if (!r || !r.ok) return reply(502, false, { error: 'send-failed', wa: WA });
  return reply(200, true);
};
