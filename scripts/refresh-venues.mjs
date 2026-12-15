// Rebuilds src/data/venues.json from two free sources:
//  1. Kültür ve Turizm Bakanlığı licensed-facility list (official name, type, star class, district)
//  2. OpenStreetMap via Overpass (location, website, bars/restaurants that need no licence)
// Run: npm run venues:refresh   (re-run weekly; names follow both sources when a place changes hands)
import fs from "node:fs";

const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";
const KTB = "https://www.ktb.gov.tr/genel/searchhotelgenel.aspx?lang=tr";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
const OUT = new URL("../src/data/venues.json", import.meta.url);
const today = new Date().toISOString().slice(0, 10);

const up = (s) => s.toLocaleUpperCase("tr");
const norm = (s) => up(s).replace(/\b(HOTELS?|OTELİ?|OTELLERİ|SUITES?|SUİT|BUTİK|BOUTIQUE|PANSİYON|RESTAURANT|RESTORAN|LOKANTASI|İSTANBUL|ISTANBUL|AND|VE)\b/g, " ")
  .replace(/[^A-ZÇĞİÖŞÜ0-9]+/g, "");
const title = (s) => s.toLocaleLowerCase("tr").replace(/(^|[\s(/&-])(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase("tr"));
const slug = (s) => s.toLocaleLowerCase("tr").replace(/ı/g, "i").normalize("NFKD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");

async function overpass(q) {
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(OVERPASS[i % 2], { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "RotaGoDataFetch/1.0" } });
      if (r.ok) return (await r.json()).elements;
      console.error("overpass", r.status);
    } catch (e) { console.error("overpass", e.message); }
    await new Promise((res) => setTimeout(res, 10000));
  }
  throw new Error("Overpass unavailable; venues.json left unchanged");
}

// --- 1. Ministry list (embedded as JSON in the search page)
const html = await (await fetch(KTB, { headers: { "User-Agent": UA, "Accept-Language": "tr-TR,tr" } })).text();
const start = html.lastIndexOf("[", html.indexOf('{"belgeNo"'));
let depth = 0, end = start;
for (let i = start; i < html.length; i++) { if (html[i] === "[") depth++; else if (html[i] === "]" && --depth === 0) { end = i + 1; break; } }
const ktb = JSON.parse(html.slice(start, end)).filter((x) => x.sehir === "İSTANBUL" && x.belgeDurumu === "Belgeli Tesisler");
if (ktb.length < 500) throw new Error(`Ministry list looks wrong (${ktb.length} rows); venues.json left unchanged`);

const STAY_TYPES = /Otel|Pansiyon|Konaklama|Apart|Kamping/;
const FOOD_TYPES = /Gastronomi|Lokanta|Yeme İçme|Kahvehane|Bar|Eğlence/;
const ktbKind = (t) => (STAY_TYPES.test(t) ? "stay" : FOOD_TYPES.test(t) ? (/Bar|Eğlence/.test(t) ? "fun" : "food") : null);

// --- 2. OSM: districts (admin_level 6) and venues
const AREA = 'area["name"="İstanbul"]["admin_level"="4"]->.a;';
const districts = (await overpass(`[out:json][timeout:180];${AREA}relation["boundary"="administrative"]["admin_level"="6"](area.a);out geom;`))
  .map((r) => ({ name: r.tags.name, edges: r.members.filter((m) => m.role === "outer" && m.geometry).flatMap((m) => m.geometry.slice(1).map((p, i) => [m.geometry[i], p])) }));
// Ray casting over all outer edges; edges need no ordering, only the crossing count matters.
const districtOf = (lat, lng) => districts.find((d) => d.edges.reduce((inside, [a, b]) =>
  ((a.lat > lat) !== (b.lat > lat)) && lng < ((b.lon - a.lon) * (lat - a.lat)) / (b.lat - a.lat) + a.lon ? !inside : inside, false))?.name ?? null;

const osm = await overpass(`[out:json][timeout:300];${AREA}(
  nwr["tourism"~"^(hotel|guest_house|hostel|apartment|motel)$"]["name"](area.a);
  nwr["amenity"~"^(restaurant|cafe|fast_food|bar|pub|nightclub|biergarten|theatre|cinema|arts_centre|music_venue)$"]["name"](area.a);
);out center tags;`);

const OSM_TYPE = { hotel: "Otel", guest_house: "Pansiyon", hostel: "Hostel", apartment: "Apart", motel: "Motel", restaurant: "Restoran", cafe: "Kafe",
  fast_food: "Fast food", bar: "Bar", pub: "Pub", nightclub: "Gece kulübü", biergarten: "Bar", theatre: "Tiyatro", cinema: "Sinema", arts_centre: "Kültür merkezi", music_venue: "Konser mekânı" };
const FUN = new Set(["bar", "pub", "nightclub", "biergarten", "theatre", "cinema", "arts_centre", "music_venue"]);
const ALCOHOL = new Set(["bar", "pub", "nightclub", "biergarten"]);

const venues = [];
const byDistrict = new Map(); // DISTRICT -> OSM venues, for matching Ministry rows
for (const e of osm) {
  const t = e.tags, raw = t.tourism ?? t.amenity, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (!lat) continue;
  const district = districtOf(lat, lng);
  const web = t.website ?? t["contact:website"] ?? null;
  const v = {
    id: slug(`${t.name}-${e.type[0]}${e.id}`), name: t.name, kind: t.tourism ? "stay" : FUN.has(raw) ? "fun" : "food", type: OSM_TYPE[raw], district,
    lat: +lat.toFixed(6), lng: +lng.toFixed(6), website: web && !/^https?:\/\//.test(web) ? `https://${web}` : web,
    stars: /^[1-5]/.test(t.stars ?? "") ? +t.stars[0] : null,
    alcohol: ALCOHOL.has(raw) || t.alcohol === "yes" || t["drink:beer"] === "yes" || /meyhane/i.test(`${t.name} ${t.cuisine ?? ""}`) ? true : null,
    osm: `${e.type}/${e.id}`, ktb: null, checkedAt: today,
  };
  venues.push(v);
  if (district) { const k = up(district); byDistrict.set(k, [...(byDistrict.get(k) ?? []), Object.assign(v, { _n: norm(t.name) })]); }
}

let matched = 0;
for (const k of ktb) {
  const kind = ktbKind(k.tesisTuru);
  if (!kind) continue;
  const stars = /^(\d) Yıldızlı/.exec(k.tesisSinifi ?? "")?.[1];
  // Same district and kind; exact name first, else one name inside the other (≥5 letters), closest length wins; each OSM row used once.
  const n = norm(k.tesisAdi);
  const cands = n.length < 3 ? [] : (byDistrict.get(k.ilce) ?? []).filter((o) => !o.ktb && o.kind === kind && (o._n === n || (Math.min(o._n.length, n.length) >= 5 && (o._n.includes(n) || n.includes(o._n)))));
  const v = cands.sort((a, b) => Number(b._n === n) - Number(a._n === n) || Math.abs(a._n.length - n.length) - Math.abs(b._n.length - n.length))[0];
  if (v) { // OSM row gets the official class and licence; its mixed-case name stays (closer to what maps show)
    matched++; v.ktb = k.belgeNo; if (stars) v.stars = +stars;
    if (kind === "stay") v.type = k.tesisTuru.split(",")[0].trim();
  } else {
    venues.push({ id: slug(`${k.tesisAdi}-ktb${k.belgeNo}`), name: title(k.tesisAdi), kind, type: k.tesisTuru.split(",")[0].trim(),
      district: k.ilce ? title(k.ilce) : null, lat: null, lng: null, website: null, stars: stars ? +stars : null,
      alcohol: /Bar|Eğlence/.test(k.tesisTuru) ? true : null, osm: null, ktb: k.belgeNo, checkedAt: today });
  }
}

for (const v of venues) delete v._n;
venues.sort((a, b) => a.name.localeCompare(b.name, "tr"));
fs.writeFileSync(OUT, JSON.stringify(venues));
const count = (f) => venues.filter(f).length;
console.log(`${venues.length} venues: ${count((v) => v.kind === "stay")} stay, ${count((v) => v.kind === "food")} food, ${count((v) => v.kind === "fun")} fun; ${matched} Ministry rows matched to OSM; ${count((v) => !v.district)} without district`);
