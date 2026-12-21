const CACHE_NAME = 'sarmad-zone-v27';
const APP_SCOPE = new URL(self.registration.scope);
const APP_FILES = [
  './library/',
  './cv/',
  './games/',
  './s.scaner/',
  './masroofati/',
  './masroofati/index.html',
  './masroofati/manifest.webmanifest',
  './masroofati/icon-192.png',
  './masroofati/icon-512.png',
  './masroofati/icon-maskable-512.png',
  './masroofati/apple-touch-icon.png',
  './masroofati/sw.js',
  './assets/logos/logo-1-library.webp',
  './s.scaner/index.html',
  './s.scaner/manifest.webmanifest',
  './s.scaner/scanner-logo.svg',
  './manifest.webmanifest',
  './cv/manifest.webmanifest',
  './games/manifest.webmanifest',
  './install-prompt.js',
  './ios-install-guide.js',
  './update-news.js',
  './library-icon.svg',
  './library-icon-192.svg',
  './library-icon-512.svg',
  './zone-icon.svg',
  './cv/cv-icon.svg',
  './cv/cv-icon-192.png',
  './cv/cv-icon-512.png',
  './games/games-icon.svg',
  './games/games-icon-192.png',
  './games/games-icon-512.png',
  './library-icon.png',
  './library-icon-512.png',
  './library/offline.html',
  './cv/offline.html',
  './games/offline.html',
  './s.scaner/offline.html',
  './masroofati/offline.html'
].map(path => new URL(path, APP_SCOPE).href);

const isLocal = url => url.origin === APP_SCOPE.origin &&
  url.pathname.startsWith(APP_SCOPE.pathname) && !url.pathname.includes('/../');

async function cacheOne(cache, url) {
  try {
    const response = await fetch(url, { cache: 'reload' });
    if (response && response.ok) {
      await cache.put(url, response.clone());
      return response;
    }
    console.warn('[sarmad-zone] precache failed:', url, response?.status);
  } catch (error) {
    console.warn('[sarmad-zone] precache error:', url, error);
  }
  return null;
}

async function cachePageAndLocalAssets(cache, pageUrl, visited = new Set()) {
  if (visited.has(pageUrl) || visited.size > 250) return;
  visited.add(pageUrl);
  const response = await cacheOne(cache, pageUrl);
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
    try { asset = new URL(ref, pageUrl); } catch (_) { continue; }
    if (!isLocal(asset)) continue;
    if (visited.has(asset.href)) continue;
    if (/\.css(?:$|\?)/i.test(asset.pathname)) await cachePageAndLocalAssets(cache, asset.href, visited);
    else { visited.add(asset.href); await cacheOne(cache, asset.href); }
  }
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of APP_FILES) {
      if (/\.html$|\/$/.test(new URL(url).pathname)) await cachePageAndLocalAssets(cache, url);
      else await cacheOne(cache, url);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith('sarmad-zone-') && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

function fallbackFor(url) {
  const p = url.pathname;
  if (p.includes('/masroofati/')) return new URL('./masroofati/offline.html', APP_SCOPE).href;
  if (p.includes('/s.scaner/')) return new URL('./s.scaner/offline.html', APP_SCOPE).href;
  if (p.includes('/cv/')) return new URL('./cv/offline.html', APP_SCOPE).href;
  if (p.includes('/games/')) return new URL('./games/offline.html', APP_SCOPE).href;
  return new URL('./library/offline.html', APP_SCOPE).href;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !isLocal(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response?.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        const fallback = await caches.match(fallbackFor(url));
        return fallback || new Response('أنت غير متصل بالإنترنت.', {
          status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      })
    );
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) {
      fetch(request).then(response => {
        if (response?.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      }).catch(() => {});
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response?.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline asset unavailable' });
    }
  })());
});
