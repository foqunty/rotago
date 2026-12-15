// RotaGo offline: plans the user already opened stay readable without internet.
// Only same-origin GETs. Map tiles (other origins) are never cached, per OpenStreetMap tile policy.
const CACHE = "rotago-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    if (req.mode === "navigate") {
      const plans = await cache.match("/trips", { ignoreVary: true });
      if (plans) return plans;
      return new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>RotaGo</title><body style='font-family:system-ui;padding:2rem'><h1>İnternet yok</h1><p>Bu sayfa daha önce açılmadığı için kayıtlı kopyası yok. Bağlantı gelince tekrar dene.</p><p>No connection, and this page wasn’t saved for offline use yet.</p>", { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
    }
    throw new Error("offline");
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/photos/")) return e.respondWith(cacheFirst(req));
  // A trip's data and the pages themselves: fresh when online, last saved copy when offline.
  if (/^\/api\/trips\/[^/]+$/.test(url.pathname) || (req.mode === "navigate" && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/payment/"))) {
    return e.respondWith(networkFirst(req));
  }
});
