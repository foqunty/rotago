// Builds src/data/places/TR-xx.json for all 81 provinces from a local OpenStreetMap extract, without the public
// Overpass servers (often down). Same output as refresh-places.mjs.
// 1) curl -L -o turkey.osm.pbf https://download.geofabrik.de/europe/turkey-latest.osm.pbf
// 2) node --experimental-strip-types --no-warnings scripts/places-from-pbf.mjs turkey.osm.pbf   (needs osmium-tool)
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { execFileSync } from "node:child_process";
import { PROVINCES, isoCode } from "../src/lib/provinces.ts";
import { CATEGORIES, categorizeAll, safeWebsite } from "../src/lib/taxonomy.ts";

const PER_CATEGORY = 40;
// Mis-tagged OSM records (a real-estate office tagged "park", a vet tagged "park"): names that are plainly a business or service.
// shortcut: a name list, not a classifier; extend when a bad record shows up in a plan.
const NOT_A_PLACE = /gayrimenkul|emlak|veteriner|klinik|eczane|hastane|sağlık ocağı|noter|avukat|sigorta|oto (galeri|servis|yıkama)|rent a car|kuaför|berber|market\b|bakkal|şube|müdürlüğü|belediye başkanlığı|okulu\b|(?<![a-zçğıöşüâî])lisesi|kreş|apartman/; // "lisesi" only at a word start ("kilisesi" is a church); "anaokulu" still matches "okulu"
const pbf = process.argv[2];
if (!pbf || !fs.existsSync(pbf)) { console.error("kullanım: places-from-pbf.mjs <turkey.osm.pbf>"); process.exit(1); }
const work = path.dirname(path.resolve(pbf)), small = path.join(work, "rotago-filtered.osm.pbf"), seq = path.join(work, "rotago.geojsonseq");
const OUT = new URL("../src/data/places/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const cats = CATEGORIES.filter((c) => c.group !== "stay"), keys = cats.map((c) => c.key);

// Coarse filter by the keys/values the taxonomy uses (exact matching is done below with the taxonomy itself).
const filters = [
  "nwr/amenity=restaurant,cafe,ice_cream,fast_food,cinema,theatre,internet_cafe,music_venue,arts_centre,place_of_worship",
  "nwr/shop=pastry,confectionery,mall", "nwr/sport=10pin,karting,billiards",
  "nwr/leisure=bowling_alley,billiards,escape_game,amusement_arcade,water_park,sports_centre,pitch,park,nature_reserve",
  "nwr/tourism=theme_park,viewpoint,picnic_site,camp_site,museum,gallery", "nwr/natural=beach,water", "nwr/boundary=national_park",
  "nwr/historic=castle,monument,ruins,archaeological_site,fort,city_gate,tower", "r/admin_level=4",
];
console.log("osmium: süzülüyor…");
execFileSync("osmium", ["tags-filter", "--overwrite", "-o", small, pbf, ...filters], { stdio: "inherit" });
execFileSync("osmium", ["export", "--overwrite", "-f", "geojsonseq", "--format-option=print_record_separator=false", "-a", "type,id", "--geometry-types=point,polygon", "-o", seq, small], { stdio: "inherit" });

// Province borders (admin_level 4 with a TR-xx code) and candidate places.
const iso = new Map(PROVINCES.map((p) => [isoCode(p), p]));
const borders = [], pois = [];
const inRing = (r, x, y) => r.reduce((ins, a, i) => { const b = r[(i + 1) % r.length]; return ((a[1] > y) !== (b[1] > y)) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0] ? !ins : ins; }, false);
const inPoly = (poly, x, y) => inRing(poly[0], x, y) && !poly.slice(1).some((h) => inRing(h, x, y)); // outer ring minus holes
const rings = (g) => (g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : []);
for await (const line of readline.createInterface({ input: fs.createReadStream(seq) })) {
  if (!line.trim()) continue;
  const f = JSON.parse(line), t = f.properties;
  if (t.admin_level === "4" && iso.has(t["ISO3166-2"])) {
    const polys = rings(f.geometry), box = [180, 90, -180, -90];
    for (const [x, y] of polys.flat(2)) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); } // no spread: borders have 100k+ points
    borders.push({ iso: t["ISO3166-2"], polys, box });
    continue;
  }
  if (!t.name || NOT_A_PLACE.test(t.name.toLocaleLowerCase("tr"))) continue;
  const c = categorizeAll(t, keys);
  if (!c.length) continue;
  let lng, lat;
  if (f.geometry.type === "Point") [lng, lat] = f.geometry.coordinates;
  else {
    const polys = rings(f.geometry), r = polys[0]?.[0]; if (!r) continue;
    lng = r.reduce((s, p) => s + p[0], 0) / r.length; lat = r.reduce((s, p) => s + p[1], 0) / r.length;
    if (!polys.some((p) => inPoly(p, lng, lat))) [lng, lat] = r[0]; // concave/holed shape: a corner is on the place, the average may not be
  }
  pois.push({ t, c, lat, lng, type: t["@type"], id: t["@id"] });
}
const province = (x, y) => borders.find((b) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && b.polys.some((p) => inPoly(p, x, y)))?.iso;
console.log(`${borders.length} il sınırı, ${pois.length} aday yer`);
const missing = [...iso.keys()].filter((k) => !borders.some((b) => b.iso === k));
if (missing.length) { console.error(`il sınırı eksik: ${missing.join(", ")}; dosyalar yazılmadı`); process.exit(1); }

// Richer entries first (website, hours, phone), so the per-category cap keeps the most useful places.
const score = ({ t }) => !!(t.website ?? t["contact:website"]) + !!t.opening_hours + !!(t.phone ?? t["contact:phone"]) + !!t.wikidata;
pois.sort((a, b) => score(b) - score(a));
const by = new Map();
for (const p of pois) { const k = province(p.lng, p.lat); if (k) (by.get(k) ?? by.set(k, []).get(k)).push(p); }
const fetchedAt = new Date(fs.statSync(pbf).mtime).toISOString();
for (const [code, name] of iso) {
  const seen = new Set(), perCat = new Map(), rows = [];
  for (const { t, c, lat, lng, type, id } of by.get(code) ?? []) {
    const dup = `${t.name.toLocaleLowerCase("tr")}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
    const open = c.filter((k) => (perCat.get(k) ?? 0) < PER_CATEGORY);
    if (seen.has(dup) || !open.length) continue;
    seen.add(dup); for (const k of open) perCat.set(k, (perCat.get(k) ?? 0) + 1);
    const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    rows.push({
      id: `osm-${type}-${id}`, name: t.name, lat: +lat.toFixed(6), lng: +lng.toFixed(6), category: open[0], categories: open,
      address: [street, t["addr:district"] ?? t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || null,
      phone: t.phone ?? t["contact:phone"] ?? null, website: safeWebsite(t.website ?? t["contact:website"]),
      openingHours: t.opening_hours ?? null, osmUrl: `https://www.openstreetmap.org/${type}/${id}`,
    });
  }
  if (!rows.length) { console.error(`${name}: 0 yer, eski dosya duruyor`); continue; } // an empty file would count as "no places here"
  fs.writeFileSync(new URL(`${code}.json`, OUT), JSON.stringify({ province: name, fetchedAt, places: rows }));
  console.log(`${name}: ${rows.length} yer`);
}
