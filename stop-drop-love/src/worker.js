// Stop, Drop & Love: pairing, schedules and push notifications.
// Static files are served from /public; everything under /api is handled here.
// A cron trigger runs every minute and pushes "ring" notifications when a schedule comes due.

import { DurableObject } from 'cloudflare:workers';
import FILES from './assets.js';
const bin = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, { type: v.type, body: Uint8Array.from(atob(v.b64), c => c.charCodeAt(0)) }]));
function serve(path) {
  const f = bin[path === '/' ? '/index.html' : path] || bin['/index.html'];
  return new Response(f.body, { headers: { 'content-type': f.type, 'cache-control': path.endsWith('.png') ? 'public, max-age=86400' : 'no-cache' } });
}

const RANGES = [[5, 15], [15, 45], [30, 90], [60, 180], [120, 360]];
const EVERY = [30, 60, 120, 180, 240];
const LENS = [10, 15, 20, 30];
const DAY = 86400000;

// ---------- shared schedule maths (same as the app) ----------
function hash(str) { let h = 1779033703; for (const c of str) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
function rng(seed) { let a = hash(seed); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function nextTime(rule, after) {
  if (rule.mode === 'E') { const step = EVERY[rule.opt] * 60000; return rule.setAt + (Math.floor(Math.max(0, after - rule.setAt) / step) + 1) * step; }
  const [a, b] = RANGES[rule.opt];
  for (let k = Math.max(0, Math.floor((after - rule.setAt) / DAY)); ; k++) {
    const start = rule.setAt + k * DAY, r = rng(rule.seed + '|' + k);
    for (let t = start + (a + r() * (b - a)) * 60000; t < start + DAY; t += (a + r() * (b - a)) * 60000) {
      const rt = Math.round(t / 1000) * 1000;
      if (rt > after) return rt;
    }
  }
}

// ---------- helpers ----------
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const rand = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const shortCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => ALPHA[b % ALPHA.length]).join('');
const cleanName = n => String(n || '').replace(/[<>&"]/g, '').trim().slice(0, 20);
const other = s => s === 'a' ? 'b' : 'a';
const getJ = async (env, k) => { const v = await env.KV.get(k); return v ? JSON.parse(v) : null; };
const putJ = (env, k, v) => env.KV.put(k, JSON.stringify(v));

async function me(env, req) {
  const token = req.headers.get('x-token');
  if (!token || token.length < 20) return null;
  const u = await getJ(env, 'user:' + token);
  if (!u) return null;
  const pair = await getJ(env, 'pair:' + u.pair);
  if (!pair) return null;
  return { token, side: u.side, pair };
}
async function addToIndex(env, id) {
  const ids = (await getJ(env, 'pairs')) || [];
  if (!ids.includes(id)) { ids.push(id); await putJ(env, 'pairs', ids); }
}
async function dropFromIndex(env, id) {
  const ids = (await getJ(env, 'pairs')) || [];
  await putJ(env, 'pairs', ids.filter(x => x !== id));
}

// ---------- API ----------
async function api(req, env, url) {
  const path = url.pathname.slice(4);
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  if (!(await env.KV.get('origin'))) await env.KV.put('origin', url.origin);

  if (path === '/vapid') return json({ key: env.VAPID_PUBLIC || '' });

  if (path === '/start' && req.method === 'POST') {
    const name = cleanName(body.name); if (!name) return json({ error: 'name' }, 400);
    const id = rand(8), token = rand(), invite = shortCode();
    await putJ(env, 'pair:' + id, { id, a: { name, token, sub: null }, b: null, invite, rules: { a: null, b: null }, instant: { a: null, b: null }, created: Date.now() });
    await putJ(env, 'user:' + token, { pair: id, side: 'a' });
    await env.KV.put('invite:' + invite, id, { expirationTtl: 7 * 86400 });
    return json({ token, invite });
  }

  if (path.startsWith('/invite/')) {
    const id = await env.KV.get('invite:' + path.slice(8));
    const pair = id && await getJ(env, 'pair:' + id);
    if (!pair || pair.b) return json({ error: 'used' }, 404);
    return json({ from: pair.a.name });
  }

  if (path === '/join' && req.method === 'POST') {
    const name = cleanName(body.name); if (!name) return json({ error: 'name' }, 400);
    const id = await env.KV.get('invite:' + body.invite);
    const pair = id && await getJ(env, 'pair:' + id);
    if (!pair || pair.b) return json({ error: 'used' }, 404);
    const token = rand();
    pair.b = { name, token, sub: null }; pair.invite = null;
    await putJ(env, 'pair:' + id, pair);
    await putJ(env, 'user:' + token, { pair: id, side: 'b' });
    await env.KV.delete('invite:' + body.invite);
    await addToIndex(env, id);
    await push(env, pair.a.sub, { title: `${name} joined you 💞`, body: "You're officially Stop, Drop & Love partners." }, pair, 'a');
    return json({ token });
  }

  const m = await me(env, req);
  if (!m) return json({ error: 'auth' }, 401);
  const { pair, side } = m, them = other(side);

  if (path === '/state') {
    return json({
      me: { name: pair[side].name, side, notify: !!pair[side].sub },
      partner: pair[them] ? { name: pair[them].name, demo: !!pair[them].demo } : null,
      invite: pair.invite,
      onMe: pair.rules[side], onPartner: pair.rules[them],
      instant: pair.instant[side], now: Date.now()
    });
  }
  if (path === '/demo' && req.method === 'POST') {   // solo testing: pair with a pretend partner
    if (pair[them]) return json({ error: 'paired' }, 409);
    pair[them] = { name: 'Test partner', token: rand(), sub: null, demo: true };
    if (pair.invite) await env.KV.delete('invite:' + pair.invite);
    pair.invite = null;
    await putJ(env, 'pair:' + pair.id, pair); await addToIndex(env, pair.id);
    return json({ ok: true });
  }
  if (path === '/sub' && req.method === 'POST') {
    pair[side].sub = body.sub || null; await putJ(env, 'pair:' + pair.id, pair);
    return json({ ok: true });
  }
  if (!pair[them]) return json({ error: 'nopartner' }, 409);
  const target = pair[them].demo ? side : them;   // test partner: everything rings you

  if (path === '/rule' && req.method === 'POST') {
    if (body.off) pair.rules[target] = null;
    else {
      const mode = body.mode === 'E' ? 'E' : 'S', opt = +body.opt, len = +body.len;
      if (!(opt >= 0 && opt < (mode === 'S' ? RANGES : EVERY).length) || !(len >= 0 && len < LENS.length)) return json({ error: 'bad' }, 400);
      pair.rules[target] = { mode, opt, len: LENS[len], seed: rand(6), setAt: Date.now() };
    }
    await putJ(env, 'pair:' + pair.id, pair);
    if (!body.off && target === them) await push(env, pair[them].sub, { title: `${pair[side].name} set a Stop, Drop & Love on you 😏`, body: "You won't know when. Keep notifications on." }, pair, them);
    return json({ ok: true, rule: pair.rules[target] });
  }
  if (path === '/drop' && req.method === 'POST') {
    const len = pair.rules[target] ? pair.rules[target].len : 10;
    pair.instant[target] = { at: Date.now(), len };
    await putJ(env, 'pair:' + pair.id, pair);
    await ringPush(env, pair, target);
    return json({ ok: true });
  }
  if (path === '/done' && req.method === 'POST') {
    await push(env, pair[them].sub, { title: `${pair[side].name} finished your session 💞`, body: `${+body.missions || 0} missions in ${+body.mins || 0} minutes of undivided attention.` }, pair, them);
    return json({ ok: true });
  }
  if (path === '/leave' && req.method === 'POST') {
    await env.KV.delete('user:' + pair.a.token); if (pair.b) await env.KV.delete('user:' + pair.b.token);
    await env.KV.delete('pair:' + pair.id); await dropFromIndex(env, pair.id);
    return json({ ok: true });
  }
  return json({ error: 'notfound' }, 404);
}

async function ringPush(env, pair, side) {
  const from = pair[other(side)].name;
  await push(env, pair[side].sub, { title: `${from} needs you 💗`, body: 'Stop, drop & love. Hang up, wrap up, and open the app.', ring: true }, pair, side);
  await push(env, pair[other(side)].sub, { title: `${pair[side].name} is being rung 💗`, body: 'Keep your phone close. They\'re all yours.' }, pair, other(side));
}

// ---------- cron: ring whoever is due this minute ----------
async function cron(env, when) {
  const ids = (await getJ(env, 'pairs')) || [];
  for (const id of ids) {
    const pair = await getJ(env, 'pair:' + id);
    if (!pair || !pair.b) continue;
    for (const side of ['a', 'b']) {
      const rule = pair.rules[side];
      if (rule && nextTime(rule, when - 60000) <= when) await ringPush(env, pair, side);
    }
  }
}

// ---------- Web Push (VAPID + aes128gcm, RFC 8291/8292) ----------
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const enc = new TextEncoder();
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
export async function encrypt(payload, p256dh, auth) {
  const ua = unb64u(p256dh), secret = unb64u(auth);
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const as = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, kp.privateKey, 256));
  const ikm = await hkdf(secret, shared, cat(enc.encode('WebPush: info\0'), ua, as), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(enc.encode(payload), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([as.length]), as, ct);
}
export async function vapidAuth(endpoint, env, sub) {
  const head = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head + '.' + claims));
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${env.VAPID_PUBLIC}`;
}
async function push(env, sub, msg, pair, side) {
  if (!sub || !sub.endpoint || !env.VAPID_PRIVATE) return;
  try {
    const origin = (await env.KV.get('origin')) || 'https://example.com';
    const res = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { Authorization: await vapidAuth(sub.endpoint, env, origin), TTL: '3600', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
      body: await encrypt(JSON.stringify(msg), sub.keys.p256dh, sub.keys.auth)
    });
    if ((res.status === 404 || res.status === 410) && pair) { pair[side].sub = null; await putJ(env, 'pair:' + pair.id, pair); }
  } catch (e) { /* a failed push never breaks the app */ }
}

// ---------- storage: one Durable Object, always consistent ----------
export class Store extends DurableObject {
  async kget(k) { const v = await this.ctx.storage.get(k); return v === undefined ? null : v; }
  async kput(k, v) { await this.ctx.storage.put(k, v); }
  async kdel(k) { await this.ctx.storage.delete(k); }
}
function withStore(env) {
  const db = env.STORE.get(env.STORE.idFromName('main'));
  return { ...env, KV: { get: k => db.kget(k), put: (k, v) => db.kput(k, v), delete: k => db.kdel(k) } };
}

// ---------- entry ----------
export default {
  async fetch(req, env) {
    env = withStore(env);
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    if (url.pathname === '/manifest.webmanifest') {
      const start = url.searchParams.get('start');
      return new Response(JSON.stringify({
        name: 'Stop, Drop & Love', short_name: 'Drop & Love',
        description: 'A love alarm: when it rings, drop everything and give your partner your whole heart.',
        start_url: start && /^\/join\/[a-z0-9]{8}$/.test(start) ? start : '/', scope: '/', display: 'standalone', orientation: 'portrait',
        background_color: '#0b0614', theme_color: '#0b0614',
        icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
                { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
      }), { headers: { 'content-type': 'application/manifest+json' } });
    }
    return serve(url.pathname);   // unknown paths like /join/xxxx get the app
  },
  async scheduled(event, env) { await cron(withStore(env), event.scheduledTime); }
};
export { nextTime };
