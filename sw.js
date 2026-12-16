/* 口袋書房：離線支援。有網路時先取最新版，沒有網路就用上次存下的版本。
   只快取程式，不會碰書籍、筆記與進度。 */
const PREFIX = 'pocket-reader-', CACHE = PREFIX + 'one', FONT = PREFIX + 'fonts';
const FILES = ['./'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE && k !== FONT).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { e.respondWith(caches.open(FONT).then(async c => (await c.match(r)) || fetch(r).then(x => { c.put(r, x.clone()); return x; }))); return; }
  if (u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const old = await c.match(r, {ignoreSearch: true}); if (old && r.mode !== 'navigate') return old;
    try { const t = new AbortController(), k = setTimeout(() => t.abort(), old ? 4000 : 30000), x = await fetch(r.url, {cache: 'no-cache', signal: t.signal}); clearTimeout(k); if (x.ok) { c.put(r, x.clone()); return x; } return old || x; } catch (err) { if (old) return old; throw err; }
  }));
});
