// Downloads activity places (food, fun, outdoors, culture) for all 81 provinces from OpenStreetMap into
// src/data/places/TR-xx.json, so /local answers instantly instead of waiting on a busy public Overpass server.
// Run: npm run places:refresh  [-- Gaziantep Mardin …]   (re-run weekly; a province that fails keeps its old file)
import fs from "node:fs";
import { PROVINCES, isoCode } from "../src/lib/provinces.ts";
import { CATEGORIES, categorizeAll } from "../src/lib/taxonomy.ts";

const ENDPOINTS = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter"];
const PER_CATEGORY = 40;
const OUT = new URL("../src/data/places/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const cats = CATEGORIES.filter((c) => c.group !== "stay");
const keys = cats.map((c) => c.key);

async function overpass(q) {
  for (let i = 0; i < 14; i++) { // ~1.5 h of patience per query: public servers often recover within the hour
    try {
      const r = await fetch(ENDPOINTS[i % 2], { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "RotaGoDataFetch/1.0" }, signal: AbortSignal.timeout(200_000) });
      const j = r.ok ? await r.json().catch(() => null) : null;
      if (j?.elements && !j.remark) return j.elements; // a "remark" means the server gave up part-way: a partial list
      console.error("  overpass", r.status, j?.remark ?? "");
    } catch (e) { console.error("  overpass", e.message); }
    if (i < 13) await new Promise((res) => setTimeout(res, Math.min(15_000 * 2 ** i, 600_000))); // back off: 15 s … 10 min, not after the last try
  }
  return null;
}

const only = process.argv.slice(2);
const todo = only.length ? PROVINCES.filter((p) => only.includes(p)) : PROVINCES;
let ok = 0;
for (const p of todo) {
  const t0 = Date.now();
  // Overpass "area" lookups are slow and missing for some provinces: take the province border once, search its
  // bounding box, keep what falls inside the border (same approach as refresh-venues.mjs).
  const border = (await overpass(`[out:json][timeout:120];rel["ISO3166-2"="${isoCode(p)}"]["admin_level"="4"];out geom;`))?.find((e) => e.tags?.["ISO3166-2"] === isoCode(p));
  if (!border) { console.error(`${p}: sınır alınamadı, eski dosya duruyor`); continue; }
  const edges = border.members.filter((m) => m.role === "outer" && m.geometry).flatMap((m) => m.geometry.slice(1).map((q, i) => [m.geometry[i], q]));
  const inside = (lat, lng) => edges.reduce((ins, [a, b]) => ((a.lat > lat) !== (b.lat > lat)) && lng < ((b.lon - a.lon) * (lat - a.lat)) / (b.lat - a.lat) + a.lon ? !ins : ins, false);
  const { minlat, minlon, maxlat, maxlon } = border.bounds, bbox = `${minlat},${minlon},${maxlat},${maxlon}`;
  // One query per group, one statement per selector with its own cap, so cafés can't crowd out bowling alleys.
  let els = [];
  for (const g of [...new Set(cats.map((c) => c.group))]) {
    const body = cats.filter((c) => c.group === g).flatMap((c) => c.osm).map((s) => `nwr${s}["name"](${bbox});out center tags;`).join("");
    const part = await overpass(`[out:json][timeout:180];${body}`);
    if (!part) { els = null; break; }
    els.push(...part.filter((e) => { const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon; return lat != null && inside(lat, lng); }));
  }
  if (!els) { console.error(`${p}: atlandı, eski dosya duruyor`); continue; }
  const seen = new Set(), rows = [], perCat = new Map(); // the cap is applied after the border filter, per category
  for (const e of els) {
    const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon, cats = categorizeAll(t, keys);
    if (!t.name || lat == null || !cats.length) continue;
    const dup = `${t.name.toLocaleLowerCase("tr")}|${lat.toFixed(3)}|${lng.toFixed(3)}`;
    const open = cats.filter((c) => (perCat.get(c) ?? 0) < PER_CATEGORY); // a full "restaurant" quota mustn't block "local"
    if (seen.has(dup) || !open.length) continue;
    seen.add(dup); for (const c of open) perCat.set(c, (perCat.get(c) ?? 0) + 1);
    const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
    const web = t.website ?? t["contact:website"] ?? "";
    rows.push({
      id: `osm-${e.type}-${e.id}`, name: t.name, lat: +lat.toFixed(6), lng: +lng.toFixed(6), category: cats[0], categories: cats,
      address: [street, t["addr:district"] ?? t["addr:suburb"], t["addr:city"]].filter(Boolean).join(", ") || null,
      phone: t.phone ?? t["contact:phone"] ?? null, website: /^https?:\/\//.test(web) ? web : null,
      openingHours: t.opening_hours ?? null, osmUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
    });
  }
  fs.writeFileSync(new URL(`${isoCode(p)}.json`, OUT), JSON.stringify({ province: p, fetchedAt: new Date().toISOString(), places: rows }));
  ok++;
  console.log(`${p}: ${rows.length} yer, ${Math.round((Date.now() - t0) / 1000)} sn`);
  await new Promise((res) => setTimeout(res, 3000)); // fair use
}
console.log(`bitti: ${ok}/${todo.length} il`);
