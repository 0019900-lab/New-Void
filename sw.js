// Bump VERSION on every release so players get the update (it also refreshes the pre-cached art + voice).
const VERSION = 'void-v47';
const CORE = ['./', 'index.html', 'game.js', 'extras.js', 'ui.js', 'assets.js', 'skin.js', 'boss1.js', 'boss23.js', 'puzzle.js', 'anim.js', 'voicelines.js', 'manifest.json', 'void.png', 'icon-192.png', 'icon-512.png'];
const isMedia = u => /\/(anim|voice|assets)\//.test(u.pathname);
// Best-effort: a missing/failed media file never breaks the install. Lists come from media.json + assets/manifest.json (tools/make_manifest.py).
async function precacheMedia(c) {
  let list = [];
  try { list = list.concat(await (await fetch('media.json', { cache: 'no-cache' })).json()); } catch (e) { }
  // assets/ (~35MB of art) is cached on first use by the fetch handler below, not pre-cached - keeps the first install light.
  list = [...new Set(list)];
  for (let i = 0; i < list.length; i += 8) await Promise.allSettled(list.slice(i, i + 8).map(p => c.add(p)));
}
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(VERSION); await c.addAll(CORE); await precacheMedia(c); self.skipWaiting(); })()));
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// iOS/Safari ask audio for byte ranges; a cached 200 must be answered as 206 or the sound won't play offline.
async function ranged(req, res) {
  const h = req.headers.get('range'); if (!h || !res || res.status !== 200) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(h); if (!m) return res;
  const buf = await res.arrayBuffer(), n = buf.byteLength; let s = m[1] ? +m[1] : 0, e = m[2] ? +m[2] : n - 1;
  if (!m[1] && m[2]) { s = Math.max(0, n - +m[2]); e = n - 1; } e = Math.min(e, n - 1);
  return new Response(buf.slice(s, e + 1), { status: 206, statusText: 'Partial Content', headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream', 'Content-Range': `bytes ${s}-${e}/${n}`, 'Content-Length': String(e - s + 1) } });
}
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url); if (u.origin !== location.origin) return;
  if (isMedia(u)) { // art + voice: cache first (the cache is refreshed on every VERSION bump), then network
    e.respondWith((async () => {
      const hit = await caches.match(req.url); if (hit) return ranged(req, hit);
      const r = await fetch(req); if (r.status === 200) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req.url, cp)).catch(() => { }); } return r;
    })());
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { if (r.status === 200) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)).catch(() => { }); } return r; }).catch(() => caches.match(req)));
});
