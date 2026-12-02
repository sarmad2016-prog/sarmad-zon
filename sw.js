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
  "./s.scaner/splash-screen-logo.svg",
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

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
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
  if (request.method !== "GET" || url.origin !== APP_SCOPE.origin ||
      !url.pathname.startsWith(APP_SCOPE.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        return response;
      }).catch(async () => {
        const cached = await caches.match(request);
        return cached || caches.match(new URL("./library/", APP_SCOPE).href);
      })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(cached => {
      const fresh = fetch(request).then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => cached);
      return cached || fresh;
    })
  );
});