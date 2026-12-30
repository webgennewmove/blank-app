// Stop, Drop & Love: offline shell + notifications for the Home Screen app.
const CACHE = 'sdl-v16';
const SHELL = ['/', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png', '/arc-fx.js', '/arc-core.js', '/arc-pong.js', '/arc-trails.js', '/arc-boxes.js', '/arc-hoops.js', '/arc-stack.js', '/arc-pens.js', '/arc-pop.js', '/arc-memory.js', '/arc-chip.js', '/arc-live.js', '/arc-hockey.js', '/arc-tug.js', '/arc-paint.js', '/qgames.js', '/c4.js', '/daily.js'];
const ANDROID = /android/i.test(self.navigator.userAgent);
// CACHE and SHELL are rewritten by build-assets.mjs: the cache name carries a hash of every file, and SHELL lists every file.
// So a cache is one exact version of the app: served instantly (cache-first), never mixed with another deploy's files.
// A new deploy changes sw.js; the browser notices on the next open, installs the new copy in the background, and the open after that runs it.
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'sdl-keys').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// network first, but never hang on a weak signal: after 4s, fall back to the saved copy
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
const fromNet = (req, key) => timeout(fetch(req), 4000).then(r => {
  if (r.ok && SHELL.includes(key)) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
  return r;
}).catch(() => caches.match(key).then(r => r || caches.match('/')));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/') || url.pathname === '/sw.js') return;
  const nav = e.request.mode === 'navigate', key = nav ? '/' : url.pathname;   // one copy per file, no matter the query
  if ((nav && url.pathname !== '/') || !SHELL.includes(key)) return e.respondWith(fromNet(e.request, key));   // invite links carry their own manifest
  // the app shell: straight from this version's cache, no network wait (and no request spent); the network only if it's missing
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(hit => hit || fromNet(e.request, key)));
});

const wait = ms => new Promise(r => setTimeout(r, ms));
const RING_BUZZ = [800, 400, 800, 400, 800, 1200, 800, 400, 800];   // phone-call rhythm
let answered = 0;

async function ringNotify(d) {
  // if the app is open on screen, it rings itself with the full call screen
  const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  cs.forEach(c => c.postMessage({ type: 'check' }));
  const opts = n => ({
    body: d.body || 'Stop, drop & love 💗 Tap to answer.', icon: '/icon-192.png', badge: '/icon-192.png',
    tag: d.tag || 'sdl-ring', renotify: true, requireInteraction: true, silent: false, vibrate: RING_BUZZ,
    actions: [{ action: 'answer', title: '💗 Answer' }], data: { ring: true, n }
  });
  const started = Date.now(); answered = 0;
  await self.registration.showNotification(d.title || '📞 Incoming love call', opts(0));
  if (!ANDROID) return;   // iPhone shows one alert; Android keeps ringing like a call
  for (let n = 1; n <= 7; n++) {
    await wait(6500);
    if (answered > started) return;
    const open = await self.registration.getNotifications({ tag: 'sdl-ring' });
    if (!open.length) return;   // swiped away or tapped
    await self.registration.showNotification(d.title || '📞 Incoming love call', opts(n));
  }
}

self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  if (d.ring) return e.waitUntil(ringNotify(d));
  e.waitUntil(self.registration.showNotification(d.title || 'Stop, Drop & Love 💗', {
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: d.think ? 'sdl-think' : 'sdl', renotify: true,
    silent: false, vibrate: d.think ? [120, 160, 120, 600, 120, 160, 120] : [250, 120, 250]   // "thinking of you" feels like a heartbeat
  }));
});
const clearRings = () => self.registration.getNotifications().then(ns => ns.forEach(n => n.tag && n.tag.startsWith('sdl-ring') && n.close()));
self.addEventListener('message', e => {
  if (!e.data) return;
  if (e.data.type === 'clearRings') { answered = Date.now(); e.waitUntil(clearRings()); }
  if (e.data.type === 'token') e.waitUntil(caches.open('sdl-keys').then(c => e.data.token ? c.put('/__token', new Response(e.data.token)) : c.delete('/__token')));
});
// the phone rotated its push address (iPhones do this): sign up again quietly so rings keep arriving
self.addEventListener('pushsubscriptionchange', e => {
  e.waitUntil((async () => {
    const c = await caches.open('sdl-keys'), t = await c.match('/__token'); if (!t) return;
    const token = await t.text(), r = await fetch('/api/vapid'), { key } = await r.json();
    const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((key.length + 3) % 4)), ch => ch.charCodeAt(0));
    const sub = await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
    await fetch('/api/sub', { method: 'POST', headers: { 'content-type': 'application/json', 'x-token': token }, body: JSON.stringify({ sub: sub.toJSON() }) });
  })().catch(() => {}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); answered = Date.now(); clearRings();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.postMessage({ type: 'check' }); return c.focus(); }
    return self.clients.openWindow('/');
  }));
});
self.addEventListener('notificationclose', () => { answered = Date.now(); });
