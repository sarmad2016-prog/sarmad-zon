const CACHE_NAME = "sarmad-zone-v25";
const APP_SCOPE = new URL(self.registration.scope);
const APP_FILES = [
  "./library/",
  "./cv/",
  "./games/",
  "./s.scaner/",
  "./masroofati/",
  "./masroofati/index.html",
  "./masroofati/manifest.webmanifest",
  "./masroofati/icon.svg",
  "./masroofati/sw.js",
  "./sin/",
  "./sin/index.html",
  "./sin/manifest.webmanifest",
  "./sin/icon.webp",
  "./assets/logos/logo-1-library.webp",
  "./assets/logos/logo-2-sin.webp",
  "./s.scaner/index.html",
  "./s.scaner/manifest.webmanifest",
  "./s.scaner/scanner-logo.svg",
  "./manifest.webmanifest",
  "./cv/manifest.webmanifest",
  "./games/manifest.webmanifest",
  "./install-prompt.js",
  "./update-news.js",
  "./library-icon.svg",
  "./library-icon-192.svg",
  "./library-icon-512.svg",
  "./zone-icon.svg",
  "./cv/cv-icon.svg",
  "./games/games-icon.svg"
].map(path => new URL(path, APP_SCOPE).href);

const isLocal = url => url.origin === APP_SCOPE.origin &&
  url.pathname.startsWith(APP_SCOPE.pathname) &&
  !url.pathname.includes("/../");

async function cacheOne(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (response && response.ok) {
      await cache.put(url, response.clone());
      return response;
    }
  } catch (_) {}
  return null;
}

// يخزّن صفحات البرامج وملفاتها المحلية (JavaScript وCSS والصور والخطوط)
// حتى تكون متاحة بعد أول تثبيت، من دون إسقاط تثبيت العامل بسبب ملف مفقود.
async function cachePageAndLocalAssets(cache, pageUrl, visited = new Set()) {
  if (visited.has(pageUrl) || visited.size > 250) return;
  visited.add(pageUrl);
  const response = await cacheOne(cache, pageUrl);
  if (!response) return;
  const type = response.headers.get("content-type") || "";
  if (!/text\/html|text\/css/i.test(type)) return;
  const source = await response.clone().text();
  const refs = type.includes("text/css")
    ? [...source.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)].map(m => m[1])
    : [...source.matchAll(/(?:src|href)=["']([^"']+)["']/gi)].map(m => m[1]);
  for (const ref of refs) {
    if (!ref || /^(data:|blob:|javascript:|#)/i.test(ref)) continue;
    let asset;
    try { asset = new URL(ref, pageUrl); } catch (_) { continue; }
    if (!isLocal(asset)) continue;
    const cleanUrl = asset.href;
    if (visited.has(cleanUrl)) continue;
    if (/\.css(?:$|\?)/i.test(asset.pathname)) {
      await cachePageAndLocalAssets(cache, cleanUrl, visited);
    } else {
      visited.add(cleanUrl);
      await cacheOne(cache, cleanUrl);
    }
  }
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    for (const url of APP_FILES) {
      if (/\.html$|\/$/.test(new URL(url).pathname)) {
        await cachePageAndLocalAssets(cache, url);
      } else {
        await cacheOne(cache, url);
      }
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("sarmad-zone-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !isLocal(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || await caches.match(new URL("./library/", APP_SCOPE).href) ||
          new Response("أنت غير متصل بالإنترنت. افتح البرنامج بعد الاتصال مرة واحدة لإكمال حفظ ملفاته.", {
            status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
      })
    );
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) {
      fetch(request).then(response => {
        if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      }).catch(() => {});
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    } catch (_) {
      return new Response("", { status: 504, statusText: "Offline asset unavailable" });
    }
  })());
});
