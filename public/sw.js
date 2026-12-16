// RotaGo offline: plans the user already opened stay readable without internet.
// Only same-origin requests. Map tiles (other origins) are never cached, per OpenStreetMap tile policy.
const CACHE = "rotago-v3";
// Pages worth keeping offline. Admin (/stats), payment and API pages are never stored.
const OFFLINE_PAGES = /^\/(trips(\/[^/]+)?|explore|saved|places\/[^/]+)?$/;
const TRIP_API = /^\/api\/trips\/([^/]+)$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rotago-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(e) {
  const req = e.request;
  const cache = await caches.open(CACHE).catch(() => null);
  if (!cache) return fetch(req); // storage blocked (private mode, full disk): plain network, never a broken page
  try {
    const res = await fetch(req);
    if (res.ok) e.waitUntil(cache.put(req, res.clone()));
    else if ([401, 403, 404].includes(res.status)) e.waitUntil(cache.delete(req, { ignoreVary: true })); // gone or no longer yours: drop the copy
    else if (res.status >= 500) throw new Error("server error"); // a bad connection's 503 falls back to the saved copy below
    return res;
  } catch {
    let hit = await cache.match(req, { ignoreVary: true });
    // Privacy page: plans can't be opened after 90 days. The offline copy follows the same rule.
    if (hit && TRIP_API.test(new URL(req.url).pathname)) {
      const created = Date.parse((await hit.clone().json().catch(() => ({}))).createdAt ?? "");
      if (!(Date.now() - created < 90 * 86_400_000)) { await cache.delete(req, { ignoreVary: true }); hit = undefined; }
    }
    if (hit) return hit;
    if (req.mode === "navigate") {
      const plans = await cache.match("/trips", { ignoreVary: true });
      if (plans) return plans;
      return new Response("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width'><title>RotaGo</title><body style='font-family:system-ui;padding:2rem'><h1>İnternet yok</h1><p>Bu sayfa daha önce açılmadığı için kayıtlı kopyası yok. Bağlantı gelince tekrar dene.</p><p>No connection, and this page wasn’t saved for offline use yet.</p>", { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
    }
    throw new Error("offline");
  }
}

async function cacheFirst(e) {
  const cache = await caches.open(CACHE).catch(() => null);
  if (!cache) return fetch(e.request);
  const hit = await cache.match(e.request);
  if (hit) return hit;
  const res = await fetch(e.request);
  if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
  return res;
}

// A page reached by in-app navigation never passes the navigate branch below: the page asks for its own copy.
self.addEventListener("message", (e) => {
  const path = e.data && e.data.save;
  if (typeof path !== "string" || !OFFLINE_PAGES.test(path)) return;
  // First visit: the page's scripts and the plan's data loaded before this worker took control, so keep them now too,
  // plus My trips (the installed app starts there).
  const trip = path.match(/^\/trips\/([^/]+)$/);
  const assets = (Array.isArray(e.data.assets) ? e.data.assets : []).filter((u) => typeof u === "string" && u.startsWith("/_next/static/")).slice(0, 80);
  const urls = [path, "/trips", ...(trip ? [`/api/trips/${trip[1]}`] : [])];
  const keepAsset = (c, u) => c.match(u).then((h) => h || c.add(u)).catch(() => {});
  // A page's own scripts: a saved HTML page whose chunks were never fetched opens as an error offline.
  const keep = (c, u) => fetch(u).then(async (res) => {
    if (!res.ok) return;
    await c.put(u, res.clone());
    if (!(res.headers.get("content-type") || "").includes("text/html")) return;
    const found = (await res.text()).match(/\/_next\/static\/[^"'\s)\\]+\.(?:js|css)/g) || [];
    await Promise.all([...new Set(found)].slice(0, 80).map((a) => keepAsset(c, a)));
  }).catch(() => {});
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all([...urls.map((u) => keep(c, u)), ...assets.map((u) => keepAsset(c, u))])).catch(() => {}));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.method !== "GET") return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/photos/")) return e.respondWith(cacheFirst(e));
  if (TRIP_API.test(url.pathname) || (req.mode === "navigate" && OFFLINE_PAGES.test(url.pathname))) return e.respondWith(networkFirst(e));
});
