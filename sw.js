// Service worker: lets the home-screen app open without internet.
// The page it stores is the encrypted one, so the cache holds nothing readable.
// build.js replaces __BUILD__ with a timestamp so each deploy refreshes the cache.
const CACHE = "links-__BUILD__";

const FILES = [
  "./",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/apple-touch-icon.png",
  "vendor/qrcode.min.js",
  "vendor/fontawesome/css/all.min.css",
  "vendor/fontawesome/webfonts/fa-brands-400.woff2",
  "vendor/fontawesome/webfonts/fa-solid-900.woff2",
  "vendor/fontawesome/webfonts/fa-regular-400.woff2",
  "vendor/fonts/barlow-semi-condensed-latin-400-normal.woff2",
  "vendor/fonts/barlow-semi-condensed-latin-500-normal.woff2",
  "vendor/fonts/barlow-semi-condensed-latin-600-normal.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  if (req.mode === "navigate") {
    // The page: try the network first so updates show up; fall back to the saved copy offline
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put("./", copy));
          return res;
        })
        .catch(() => caches.match("./"))
    );
    return;
  }

  // Icons, fonts, libraries: use the saved copy if there is one
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
