/* Curve Saver service worker — offline shell + runtime cache.
   Scope-relative throughout: the app is served from a subpath on GitHub
   Pages (/curve-saver/), so root-absolute paths would cache the wrong site.
   Huang lane Dec 11 2026: navigation fetch gets a 3s timeout — a hung
   network falls back to the cached shell instead of spinning forever. */
const CACHE = "curve-saver-v3";
const SCOPE = self.registration.scope;
const CORE = ["", "manifest.json", "health.json"].map((p) => new URL(p, SCOPE).toString());

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  // Pages: network-first (3s timeout) so a fresh deploy shows up,
  // cache as offline/slow-network fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      fetchWithTimeout(request, 3000)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(SCOPE, copy));
          return res;
        })
        .catch(() => caches.match(SCOPE))
    );
    return;
  }

  // Static assets: cache-first (hashed, immutable by name).
  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
          return res;
        })
    )
  );
});
