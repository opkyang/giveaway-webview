const CACHE = "giveaway-pwa-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./mobile.html",
  "./desktop.css",
  "./mobile.css",
  "./app.js",
  "./site-data.js",
  "./site-data.json",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png"
];

const NETWORK_FIRST = new Set([
  "site-data.json"
]);

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(key => key === CACHE ? null : caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const name = url.pathname.split("/").pop();

  if (NETWORK_FIRST.has(name)) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, clone)).catch(() => {});
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE).then(cache => cache.put(event.request, clone)).catch(() => {});
          return response;
        })
        .catch(() => caches.match("./mobile.html"));
    })
  );
});
