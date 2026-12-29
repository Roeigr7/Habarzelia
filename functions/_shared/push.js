// Web Push to the dashboard app on Amnon's phone(s) when a new lead arrives (Cloudflare twin of api/_push.js).
// Uses Web Crypto only: VAPID (RFC 8292, ES256 JWT) + aes128gcm payload encryption (RFC 8291).
// Subscriptions live in the leads sheet's Apps Script (actions pushsubs / pushdel).
// Env: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (same base64url keys as the web-push package uses).
import { sheet } from './lib.js';
import { bare, devices } from './limit.js'; // made by the dashboard's publish.sh

const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(String(s).length / 4) * 4, '=')), (c) => c.charCodeAt(0));
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of parts) { out.set(p, i); i += p.length; }
  return out;
};

export const ready = (env) => !!(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

async function vapidHeader(env, endpoint) {
  const pub = unb64u(env.VAPID_PUBLIC_KEY);
  const key = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256', d: env.VAPID_PRIVATE_KEY, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true,
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://habarzelia.com' })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${env.VAPID_PUBLIC_KEY}`;
}

const hkdf = async (salt, ikm, info, bytes) => new Uint8Array(await crypto.subtle.deriveBits(
  { name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), bytes * 8));

// Encrypts one record for a subscription (RFC 8291, aes128gcm).
export async function encrypt(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const peer = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, eph.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  const head = new Uint8Array(21);
  head.set(salt, 0);
  new DataView(head.buffer).setUint32(16, 4096);
  head[20] = asPub.length;
  return concat(head, asPub, cipher);
}

export async function send(env, sub, text) {
  const r = await fetch(bare(sub.endpoint), {
    method: 'POST',
    headers: {
      Authorization: await vapidHeader(env, sub.endpoint),
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '86400',
      Urgency: 'high',
    },
    body: await encrypt(sub, text),
  });
  return r.status;
}

// leads: [{ name, topic }]; subs: optional list already returned by the sheet. Never throws; returns devices reached.
export async function notify(env, leads, subs) {
  if (!ready(env) || !leads || !leads.length) return 0;
  try {
    if (!Array.isArray(subs)) { const out = await sheet(env, { action: 'pushsubs' }, 12000); subs = (out.ok && out.subs) || []; }
    if (!subs.length) return 0;
    const one = leads.length === 1 ? leads[0] : null;
    const body = one ? [one.name, one.topic].filter(Boolean).join(' · ') || 'פנייה חדשה' : `${leads.length} פניות חדשות`;
    const payload = JSON.stringify({ title: 'פנייה חדשה', body, url: '/dashboard/', tag: one ? `lead-${Date.now()}` : 'leads' });
    // a device that didn't register with today's password gets no name; one that is signed in registers again by itself
    const nameless = JSON.stringify({ title: 'פנייה חדשה', body: '', url: '/dashboard/', tag: 'leads', renew: true });
    let sent = 0;
    await Promise.all((await devices(env, subs)).map(async (s) => {
      const code = await send(env, s, s.trusted ? payload : nameless).catch(() => 0);
      if (code >= 200 && code < 300) sent++;
      else if (code === 404 || code === 410) await sheet(env, { action: 'pushdel', endpoint: s.endpoint }, 8000);
    }));
    return sent;
  } catch { return 0; }
}
