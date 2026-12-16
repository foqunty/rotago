// Rebuilds src/data/venues.json for all 81 provinces of Türkiye from two free sources:
//  1. Kültür ve Turizm Bakanlığı licensed-facility list (official name, type, star class, district)
//  2. OpenStreetMap via Overpass (location, website, bars/restaurants that need no licence)
// Run: npm run venues:refresh   (re-run weekly; names follow both sources when a place changes hands)
import fs from "node:fs";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const KTB = "https://www.ktb.gov.tr/genel/searchhotelgenel.aspx?lang=tr";
const OVERPASS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const OUT = new URL("../src/data/venues.json", import.meta.url);
const today = new Date().toISOString().slice(0, 10);
// OSM website tags are free text ("http://:www.x.com", two URLs glued together, e-mail addresses): keep only a single valid http(s) URL.
const cleanUrl = (w) => {
  if (!w) return null;
  try { const u = new URL(/^https?:\/\//.test(w) ? w : `https://${w}`); return /^https?:$/.test(u.protocol) && !u.username && !u.password && /^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(u.hostname) && !/\s|https?:\/\/.*https?:\/\//.test(w) ? u.href : null; } catch { return null; }
};

const up = (s) => s.toLocaleUpperCase("tr");
const norm = (s) => up(s).replace(/\b(HOTELS?|OTELİ?|OTELLERİ|SUITES?|SUİT|BUTİK|BOUTIQUE|PANSİYON|RESTAURANT|RESTORAN|LOKANTASI|İSTANBUL|ISTANBUL|AND|VE)\b/g, " ")
  .replace(/[^A-ZÇĞİÖŞÜ0-9]+/g, "");
const title = (s) => s.toLocaleLowerCase("tr").replace(/(^|[\s(/&-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("tr"));
// Ministry and OSM spell names differently ("Hakkâri"/"Hakkari", "Kâğıthane"/"Kağıthane"): compare folded.
const fold = (x) => up(x).normalize("NFD").replace(/[\u0302]/g, "").replace(/[^A-ZÇĞİÖŞÜ0-9]/g, "");
const slug = (s) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");

async function overpass(q, mustHave) {
  for (let i = 0; i < 9; i++) {
    try {
      const r = await fetch(OVERPASS[i % OVERPASS.length], { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "RotaGoDataFetch/1.0" } });
      // A mirror can answer 200 with a "remark" (runtime error) and an empty or cut-off result: treat it as a failure.
      const j = r.ok ? await r.json().catch(() => null) : null;
      if (j && !j.remark && (!mustHave || j.elements.some(mustHave))) return j.elements;
      console.error("overpass", r.status, j?.remark?.slice(0, 80) ?? "");
    } catch (e) { console.error("overpass", e.message); }
    if (i < 8) await new Promise((res) => setTimeout(res, 10000)); // no wait after the last try
  }
  throw new Error("Overpass unavailable; venues.json left unchanged");
}

// --- 1. Ministry list (embedded as JSON in the search page)
const html = await (await fetch(KTB, { headers: { "User-Agent": UA, "Accept-Language": "tr-TR,tr" } })).text();
const start = html.lastIndexOf("[", html.indexOf('{"belgeNo"'));
let depth = 0, end = start;
for (let i = start; i < html.length; i++) { if (html[i] === "[") depth++; else if (html[i] === "]" && --depth === 0) { end = i + 1; break; } }
const ktb = JSON.parse(html.slice(start, end)).filter((x) => x.belgeDurumu === "Belgeli Tesisler");
if (ktb.length < 5000) throw new Error(`Ministry list looks wrong (${ktb.length} rows); venues.json left unchanged`);

const STAY_TYPES = /Otel|Pansiyon|Konaklama|Apart|Kamping/;
const FOOD_TYPES = /Gastronomi|Lokanta|Yeme İçme|Kahvehane|Bar|Eğlence/;
const ktbKind = (t) => (STAY_TYPES.test(t) ? "stay" : FOOD_TYPES.test(t) ? (/Bar|Eğlence/.test(t) ? "fun" : "food") : null);

// --- 2. OSM, one province at a time (TR-01..TR-81): its districts (admin_level 6) and venues in one query
// Ray casting over all outer edges; edges need no ordering, only the crossing count matters.
const inside = (d, lat, lng) => d.edges.reduce((ins, [a, b]) =>
  ((a.lat > lat) !== (b.lat > lat)) && lng < ((b.lon - a.lon) * (lat - a.lat)) / (b.lat - a.lat) + a.lon ? !ins : ins, false);
const provinces = [];
// Each finished province is cached for 6 days, so a run cut short by Overpass outages resumes where it stopped.
const CACHE = new URL("../node_modules/.cache/rotago-venues/", import.meta.url);
fs.mkdirSync(CACHE, { recursive: true });
for (let n = 1; n <= 81; n++) {
  const code = `TR-${String(n).padStart(2, "0")}`;
  const cached = new URL(`${code}.json`, CACHE);
  if (fs.existsSync(cached) && Date.now() - fs.statSync(cached).mtimeMs < 6 * 864e5) { provinces.push(JSON.parse(fs.readFileSync(cached, "utf8"))); continue; }
  // Some provinces (e.g. TR-08 Artvin) have no Overpass area, so search the province's bounding box and keep what falls inside it.
  const prov = (await overpass(`[out:json][timeout:120];rel["ISO3166-2"="${code}"]["admin_level"="4"];out geom;`, (e) => e.tags?.["ISO3166-2"] === code))[0];
  const city = prov.tags.name, { minlat, minlon, maxlat, maxlon } = prov.bounds, bbox = `${minlat},${minlon},${maxlat},${maxlon}`;
  const edgesOf = (r) => r.members.filter((m) => m.role === "outer" && m.geometry).flatMap((m) => m.geometry.slice(1).map((p, i) => [m.geometry[i], p]));
  const shape = { edges: edgesOf(prov) };
  const els = await overpass(`[out:json][timeout:300];
relation["boundary"="administrative"]["admin_level"="6"](${bbox});out geom;
(nwr["tourism"~"^(hotel|guest_house|hostel|apartment|motel)$"]["name"](${bbox});
 nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|nightclub|biergarten|theatre|cinema|arts_centre|music_venue)$"]["name"](${bbox}););out center tags;`);
  const districts = els.filter((e) => e.tags?.boundary === "administrative").map((r) => ({ name: r.tags.name, edges: edgesOf(r) }));
  const pos = (e) => [e.lat ?? e.center?.lat, e.lon ?? e.center?.lon];
  const venuesIn = els.filter((e) => e.tags && !e.tags.boundary && pos(e)[0] && inside(shape, ...pos(e)));
  provinces.push({ city, districts, venues: venuesIn });
  fs.writeFileSync(cached, JSON.stringify(provinces.at(-1)));
  console.log(code, city, provinces.at(-1).venues.length);
}

const OSM_TYPE = { hotel: "Otel", guest_house: "Pansiyon", hostel: "Hostel", apartment: "Apart", motel: "Motel", restaurant: "Restoran", cafe: "Kafe",
  fast_food: "Fast food", bar: "Bar", pub: "Pub", nightclub: "Gece kulübü", biergarten: "Bar", theatre: "Tiyatro", cinema: "Sinema", arts_centre: "Kültür merkezi", music_venue: "Konser mekânı" };
const STAY = new Set(["hotel", "guest_house", "hostel", "apartment", "motel"]);
const FUN = new Set(["bar", "pub", "nightclub", "biergarten", "theatre", "cinema", "arts_centre", "music_venue"]);
const ALCOHOL = new Set(["bar", "pub", "nightclub", "biergarten"]);

// One spelling per province, the app's own list (src/lib/provinces.ts: "Elazığ", "Hakkâri"); OSM and the Ministry differ.
const PROVINCES = [...fs.readFileSync(new URL("../src/lib/provinces.ts", import.meta.url), "utf8").split("]")[0].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
if (PROVINCES.length !== 81) throw new Error(`provinces.ts gave ${PROVINCES.length} names, expected 81`);
const cityName = new Map(PROVINCES.map((c) => [fold(c), c]));
for (const p of provinces) p.city = cityName.get(fold(p.city)) ?? p.city;
const venues = [];
const byDistrict = new Map(); // CITY|DISTRICT -> OSM venues, for matching Ministry rows
const seen = new Set(); // a venue on a province border can come back twice
for (const { city, districts, venues: osm } of provinces) for (const e of osm) {
  if (seen.has(`${e.type}/${e.id}`)) continue;
  seen.add(`${e.type}/${e.id}`);
  const t = e.tags, raw = OSM_TYPE[t.tourism] && STAY.has(t.tourism) ? t.tourism : t.amenity, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (!lat) continue;
  const district = districts.find((d) => inside(d, lat, lng))?.name ?? null;
  const web = t.website ?? t["contact:website"] ?? null;
  const v = {
    id: slug(`${t.name}-${e.type[0]}${e.id}`), name: t.name, kind: STAY.has(raw) ? "stay" : FUN.has(raw) ? "fun" : "food", type: OSM_TYPE[raw], city, district,
    lat: +lat.toFixed(6), lng: +lng.toFixed(6), website: cleanUrl(web),
    stars: /^[1-5]/.test(t.stars ?? "") ? +t.stars[0] : null,
    alcohol: ALCOHOL.has(raw) || t.alcohol === "yes" || t["drink:beer"] === "yes" || /meyhane/i.test(`${t.name} ${t.cuisine ?? ""}`) ? true : null,
    osm: `${e.type}/${e.id}`, ktb: null, checkedAt: today,
  };
  venues.push(v);
  if (district) { const k = `${fold(city)}|${fold(district)}`; byDistrict.set(k, [...(byDistrict.get(k) ?? []), Object.assign(v, { _n: norm(t.name) })]); }
}

let matched = 0;
for (const k of ktb) {
  const kind = ktbKind(k.tesisTuru);
  if (!kind) continue;
  const stars = /^(\d) Yıldızlı/.exec(k.tesisSinifi ?? "")?.[1];
  // Same district and kind; exact name first, else one name inside the other (≥5 letters), closest length wins; each OSM row used once.
  const n = norm(k.tesisAdi);
  const cands = n.length < 3 ? [] : (byDistrict.get(`${fold(k.sehir)}|${fold(k.ilce ?? "")}`) ?? []).filter((o) => !o.ktb && o.kind === kind && (o._n === n || (Math.min(o._n.length, n.length) >= 5 && (o._n.includes(n) || n.includes(o._n)))));
  const v = cands.sort((a, b) => Number(b._n === n) - Number(a._n === n) || Math.abs(a._n.length - n.length) - Math.abs(b._n.length - n.length))[0];
  if (v) { // OSM row gets the official class and licence; its mixed-case name stays (closer to what maps show)
    matched++; v.ktb = k.belgeNo; if (stars) v.stars = +stars;
    if (kind === "stay") v.type = k.tesisTuru.split(",")[0].trim();
  } else {
    venues.push({ id: slug(`${k.tesisAdi}-ktb${k.belgeNo}`), name: title(k.tesisAdi), kind, type: k.tesisTuru.split(",")[0].trim(), city: cityName.get(fold(k.sehir)) ?? title(k.sehir),
      district: k.ilce ? title(k.ilce) : null, lat: null, lng: null, website: null, stars: stars ? +stars : null,
      alcohol: /Bar|Eğlence/.test(k.tesisTuru) ? true : null, osm: null, ktb: k.belgeNo, checkedAt: today });
  }
}

for (const v of venues) delete v._n;
// The same place mapped twice (node + building) or once per source: same name within ~150 m and same kind is one place.
// Keeps every script's letters (Arabic, Cyrillic) so different names never fold to the same empty key.
const nameKey = (x) => up(x).normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]/gu, "");
const metres = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos((a.lat * Math.PI) / 180)) * 111320;
const grid = new Map(), kept = [], ktbSeen = new Set();
for (const v of venues) {
  const n = nameKey(v.name);
  if (v.lat == null || !n) { if (v.lat != null || !ktbSeen.has(v.ktb)) kept.push(v); ktbSeen.add(v.ktb); continue; }
  const cx = Math.floor(v.lat * 700), cy = Math.floor(v.lng * 550); // cells are ≥150 m in Türkiye, so the 3×3 around holds every match
  let o;
  for (let dx = -1; dx <= 1 && !o; dx++) for (let dy = -1; dy <= 1 && !o; dy++) o = grid.get(`${v.kind}|${n}|${cx + dx}|${cy + dy}`)?.find((w) => metres(w, v) < 150);
  if (o) { o.ktb ??= v.ktb; o.website ??= v.website; o.stars ??= v.stars; o.alcohol ??= v.alcohol; continue; }
  const k = `${v.kind}|${n}|${cx}|${cy}`;
  grid.set(k, [...(grid.get(k) ?? []), v]); kept.push(v);
}
venues.length = 0; venues.push(...kept);
// "Kâğıthane" (OSM) and "Kağıthane" (Ministry) are one district: use the most common spelling per city.
const spell = new Map();
for (const v of venues) if (v.district) { const k = `${v.city}|${fold(v.district)}`, m = spell.get(k) ?? new Map(); m.set(v.district, (m.get(v.district) ?? 0) + 1); spell.set(k, m); }
for (const v of venues) if (v.district) v.district = [...spell.get(`${v.city}|${fold(v.district)}`)].sort((a, b) => b[1] - a[1])[0][0];
venues.sort((a, b) => a.name.localeCompare(b.name, "tr"));
fs.writeFileSync(OUT, JSON.stringify(venues));
const count = (f) => venues.filter(f).length;
console.log(`${venues.length} venues: ${count((v) => v.kind === "stay")} stay, ${count((v) => v.kind === "food")} food, ${count((v) => v.kind === "fun")} fun; ${matched} Ministry rows matched to OSM; ${new Set(venues.map((v) => v.city)).size} cities; ${count((v) => !v.district)} without district`);
