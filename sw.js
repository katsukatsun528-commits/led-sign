// 更新したら CACHE のバージョン文字列も変えてください
const CACHE = 'led-sign-v0.2.0';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// 通信できるときは最新を取得（遅い・切れているときは2.5秒でキャッシュに切り替え）。
// 画面の移動（ページ読み込み）が失敗したときは index.html を返す。
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cached = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
    try {
      const net = await Promise.race([
        fetch(req),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 2500))
      ]);
      if (net && net.ok) { const cp = net.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return net;
    } catch (err) {
      const c = await cached();
      return c || Response.error();
    }
  })());
});
