// Stop, Drop & Love: offline shell + notifications for the Home Screen app.
const CACHE = 'sdl-v4';
const SHELL = ['/', '/icon-192.png', '/icon-512.png', '/apple-touch-icon.png'];
const ANDROID = /android/i.test(self.navigator.userAgent);
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('/'))));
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
    body: d.body || '', icon: '/icon-192.png', badge: '/icon-192.png', tag: 'sdl', renotify: true, vibrate: [120, 80, 120]
  }));
});
const clearRings = () => self.registration.getNotifications().then(ns => ns.forEach(n => n.tag && n.tag.startsWith('sdl-ring') && n.close()));
self.addEventListener('message', e => { if (e.data && e.data.type === 'clearRings') { answered = Date.now(); e.waitUntil(clearRings()); } });
self.addEventListener('notificationclick', e => {
  e.notification.close(); answered = Date.now(); clearRings();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) { c.postMessage({ type: 'check' }); return c.focus(); }
    return self.clients.openWindow('/');
  }));
});
self.addEventListener('notificationclose', () => { answered = Date.now(); });
