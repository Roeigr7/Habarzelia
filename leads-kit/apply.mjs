#!/usr/bin/env node
// Leads kit: copies the leads dashboard (sheet <-> dashboard <-> push) into a site repo for a new business.
// Usage: node apply.mjs config.json      (needs `sharp`: npm i sharp in this folder or globally)
// config.json:
// {
//   "target": "/home/user/newsite",        // site repo root (static site with a public/ folder)
//   "host": "cloudflare",                   // "cloudflare" (Pages Functions) or "vercel" (api/*.js)
//   "brand": "שם העסק",                     // shown in titles, emails, manifest
//   "slug": "acme",                         // a-z0-9, used for cookie / cache names
//   "owner": "דני",                         // optional, dashboard greets "בוקר טוב, דני"
//   "siteUrl": "https://acme.co.il",        // no trailing slash
//   "waPhone": "0501234567",                // business WhatsApp (Israeli local or international)
//   "emailsTo": "owner@x.com,agency@y.com", // who gets an email per lead
//   "accent": "#f7ab00",                    // main brand colour from the site (buttons, active tab)
//   "accentDark": "",                       // optional; default = accent 15% darker
//   "dark": "#212326",                      // dark brand colour for header / app icon background
//   "logo": "/path/logo.svg",               // svg or png, ideally transparent background
//   "oldSheetId": "",                       // optional old leads sheet to 2-way sync (see SKILL)
//   "outDir": "/tmp/leads-kit-out"          // where apps-script.gs (contains the secret token) is written
// }
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('sharp');

const here = path.dirname(new URL(import.meta.url).pathname);
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const need = ['target', 'brand', 'slug', 'siteUrl', 'waPhone', 'emailsTo', 'accent', 'dark', 'logo'];
for (const k of need) if (!cfg[k]) { console.error('missing config: ' + k); process.exit(1); }
if (!/^[a-z0-9]+$/.test(cfg.slug)) { console.error('slug must be a-z0-9'); process.exit(1); }
const host = cfg.host || 'cloudflare';

const darken = (hex, f) => '#' + hex.replace('#', '').match(/../g).map((h) => Math.round(parseInt(h, 16) * (1 - f)).toString(16).padStart(2, '0')).join('');
const lum = (hex) => { const [r, g, b] = hex.replace('#', '').match(/../g).map((h) => { const c = parseInt(h, 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const digits = String(cfg.waPhone).replace(/\D/g, '');
const ext = path.extname(cfg.logo).slice(1).toLowerCase() === 'svg' ? 'svg' : 'png';
const token = crypto.randomBytes(18).toString('base64url');
const T = {
  BRAND: cfg.brand, SLUG: cfg.slug, SITE_URL: cfg.siteUrl.replace(/\/$/, ''),
  OWNER_GREETING: cfg.owner ? ', ' + cfg.owner : '',
  WA_INTL: digits.startsWith('0') ? '972' + digits.slice(1) : digits,
  ACCENT: cfg.accent, ACCENT_INK: lum(cfg.accent) > 0.25 ? '#1d1600' : '#ffffff', ACCENT_DARK: cfg.accentDark || darken(cfg.accent, 0.15), DARK: cfg.dark,
  LOGO_EXT: ext, EMAILS_TO: cfg.emailsTo, SHEET_TOKEN: token, OLD_SHEET_ID: cfg.oldSheetId || '',
};
const fill = (s) => s.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in T ? T[k] : m));

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const a = path.join(src, e.name), b = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else if (/\.(html|js|webmanifest|json|css)$/.test(e.name)) fs.writeFileSync(b, fill(fs.readFileSync(a, 'utf8')));
    else fs.copyFileSync(a, b);
  }
}
const tpl = path.join(here, 'template');
copyDir(path.join(tpl, 'public/dashboard'), path.join(cfg.target, 'public/dashboard'));
if (host === 'cloudflare') {
  copyDir(path.join(tpl, 'functions/api'), path.join(cfg.target, 'functions/api'));
  copyDir(path.join(tpl, 'functions/_shared'), path.join(cfg.target, 'functions/_shared'));
} else {
  copyDir(path.join(tpl, 'api'), path.join(cfg.target, 'api'));
}

// Icons from the logo: app icons = logo on the dark colour; badge = rounded square with the logo cut out
// (Android draws the status-bar badge from alpha only).
const D = path.join(cfg.target, 'public/dashboard');
fs.copyFileSync(cfg.logo, path.join(D, 'logo.' + ext));
const logoBuf = fs.readFileSync(cfg.logo);
const fit = (w) => sharp(logoBuf, { density: 400 }).resize(w, w, { fit: 'inside', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
async function icon(size, scale, file) {
  const l = await fit(Math.round(size * scale));
  await sharp({ create: { width: size, height: size, channels: 4, background: cfg.dark } })
    .composite([{ input: l, gravity: 'center' }]).png().toFile(path.join(D, file));
}
await icon(192, 0.72, 'icon-192.png');
await icon(512, 0.72, 'icon-512.png');
await icon(512, 0.56, 'icon-maskable-512.png');
await icon(180, 0.7, 'apple-touch-icon.png');
const sq = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect x="6" y="6" width="84" height="84" rx="16" fill="#fff"/></svg>');
const cut = await sharp(await fit(66)).ensureAlpha().toBuffer();
await sharp(sq).composite([{ input: cut, gravity: 'center', blend: 'dest-out' }]).png().toFile(path.join(D, 'badge-96.png'));

// Apps Script (has the secret token): written outside the repo.
const out = cfg.outDir || '/tmp/leads-kit-out';
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'apps-script.gs'), fill(fs.readFileSync(path.join(here, 'apps-script.gs'), 'utf8')));
fs.writeFileSync(path.join(out, 'SHEET_WEBHOOK_TOKEN.txt'), token + '\n', { mode: 0o600 });
console.log(JSON.stringify({ ok: true, host, dashboard: T.SITE_URL + '/dashboard/', appsScript: path.join(out, 'apps-script.gs'), tokenFile: path.join(out, 'SHEET_WEBHOOK_TOKEN.txt') }, null, 2));
