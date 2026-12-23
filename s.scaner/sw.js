const CACHE = 's-scaner-v42';
const ROOT = new URL('./', self.location).pathname;
const FILES = [
  ROOT,
  ROOT + 'index.html',
  ROOT + 'compressor.html',
  ROOT + 'viewer-assets/open-file-viewer.js',
  ROOT + 'viewer-assets/viewer-pdf.js',
  ROOT + 'viewer-assets/viewer-office.js',
  ROOT + 'manifest.webmanifest',
  ROOT + 'scanner-logo.svg',
  ROOT + 'scanner-icon-192.png',
  ROOT + 'scanner-icon-512.png',
  ROOT + 'scanner-apple-touch-icon.png',
  ROOT + 'scanner-favicon.png',
  ROOT + 'viewer-assets/open-file-viewer.js?v=1',
  ROOT + 'viewer-assets/open-file-viewer.css?v=1',
  ROOT + 'viewer-assets/pdf.worker.mjs',
  ROOT + 'viewer-assets/pdf2.worker.mjs',
  ROOT + 'vendor/jspdf.umd.min.js',
  ROOT + 'vendor/pdf.mjs',
  ROOT + 'vendor/pdf.worker.mjs',
  ROOT + 'vendor/xlsx.full.min.js',
  ROOT + 'vendor/jszip.min.js',
  ROOT + 'vendor/docx-preview.js',
  ROOT + 'vendor/html2canvas.min.js',
  ROOT + 'vendor/opencv.js',
  ROOT + 'vendor/tesseract.min.js',
  ROOT + 'offline.html'
];

async function save(cache, url) {
  try {
    const response = await fetch(url, { cache: 'reload' });
    if (response && response.ok) {
      await cache.put(url, response.clone());
      return response;
    }
  } catch (_) {}
  return null;
}

async function savePageAssets(cache, url, visited = new Set()) {
  if (visited.has(url) || visited.size > 180) return;
  visited.add(url);
  const response = await save(cache, url);
  if (!response) return;
  const type = response.headers.get('content-type') || '';
  if (!/text\/html|text\/css/i.test(type)) return;
  const source = await response.clone().text();
  const refs = type.includes('text/css')
    ? [...source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].map(m => m[1])
    : [...source.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map(m => m[1]);
  for (const ref of refs) {
    if (!ref || /^(data:|blob:|javascript:|#)/i.test(ref)) continue;
    let asset;
    try { asset = new URL(ref, url); } catch (_) { continue; }
    if (asset.origin !== self.location.origin || !asset.pathname.startsWith(ROOT)) continue;
    if (/\.css(?:$|\?)/i.test(asset.pathname)) await savePageAssets(cache, asset.href, visited);
    else if (!visited.has(asset.href)) {
      visited.add(asset.href);
      await save(cache, asset.href);
    }
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const url of FILES) {
      if (url === ROOT || /(?:index|compressor)\.html$/.test(url)) await savePageAssets(cache, url);
      else await save(cache, url);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('s-scaner-') && key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
        return response;
      }).catch(async () =>
        (await caches.match(request)) ||
        (await caches.match(ROOT)) ||
        new Response('السكنر غير متاح دون إنترنت بعد. افتحه مرة واحدة مع الاتصال لإكمال حفظ ملفاته.', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        })
      )
    );
  } else {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) {
        fetch(request).then(response => {
          if (response && response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
        }).catch(() => {});
        return cached;
      }
      try {
        const response = await fetch(request);
        if (response && response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
        return response;
      } catch (_) {
        return new Response('', { status: 504, statusText: 'Offline asset unavailable' });
      }
    })());
  }
});
