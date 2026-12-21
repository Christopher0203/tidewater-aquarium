/* TIDEWATER — offline shell. Bump CACHE_VERSION whenever any asset changes. */
const CACHE_VERSION = "tidewater-v7.0.0";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./assets/background/stream-tank.jpg",
  "./manifest.webmanifest",
  "./VERSION",
  "./CHANGELOG.md",
  "./CREDITS.md",
  "./README.md",
  "./SPEEDS.md",
  "./ECONOMY.md",
  "./js/species.js",
  "./js/photo-fish.js",
  "./js/economy.js",
  "./js/audio.js",
  "./js/aquarium.js",
  "./js/photo.js",
  "./js/main.js",
  "./atlas.html",
  "./atlas.css",
  "./js/atlas-data.js",
  "./js/atlas.js",
  "./assets/atlas/01.png",
  "./assets/atlas/02.png",
  "./assets/atlas/03.png",
  "./assets/atlas/04.png",
  "./assets/atlas/05.png",
  "./assets/atlas/06.png",
  "./assets/atlas/07.png",
  "./assets/atlas/08.png",
  "./assets/atlas/09.png",
  "./assets/atlas/10.png",
  "./assets/atlas/11.png",
  "./assets/atlas/12.png",
  "./assets/atlas/13.png",
  "./assets/atlas/14.png",
  "./assets/atlas/15.png",
  "./assets/atlas/16.png",
  "./assets/atlas/17.png",
  "./assets/atlas/18.png",
  "./assets/atlas/19.png",
  "./assets/atlas/20.png",
  "./assets/atlas/21.png",
  "./assets/atlas/22.png",
  "./assets/atlas/23.png",
  "./assets/atlas/24.png",
  "./assets/atlas/25.png",
  "./assets/atlas/26.png",
  "./assets/atlas/27.png",
  "./assets/atlas/28.png",
  "./assets/atlas/29.png",
  "./assets/atlas/30.png",
  "./assets/atlas/31.png",
  "./assets/atlas/32.png",
  "./assets/atlas/33.png",
  "./assets/atlas/34.png",
  "./assets/atlas/35.png",
  "./assets/atlas/36.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => {
        if (event.request.mode === "navigate") return caches.match("./index.html");
        return new Response("Offline", { status: 503, statusText: "Offline" });
      });
    })
  );
});
