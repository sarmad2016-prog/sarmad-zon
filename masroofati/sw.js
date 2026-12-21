const V = 'masroofati-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest?v=4',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './install-prompt.js?v=10',
  './offline.html'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(V)
      .then(c => Promise.allSettled(ASSETS.map(a => c.add(a))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('masroofati-') && k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;

  // الصفحات: الشبكة أولاً ثم النسخة المحفوظة عند انقطاع الإنترنت
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r)
        .then(res => { const c = res.clone(); caches.open(V).then(x => x.put('./', c)); return res; })
        .catch(() => caches.match('./'))
    );
    return;
  }

  // باقي الملفات: النسخة المحفوظة أولاً
  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => {
      const ok = res.ok || res.type === 'opaque';
      if (ok && (new URL(r.url).origin === location.origin || /fonts[.](googleapis|gstatic)[.]com/.test(r.url))) {
        const c = res.clone();
        caches.open(V).then(x => x.put(r, c));
      }
      return res;
    }))
  );
});
