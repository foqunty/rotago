// Adds sights the first snapshot's tags missed (türbe/kümbet, kervansaray, tarihi köprü, kilise, manastır, şelale,
// mağara, kaplıca) to the thinnest provinces, appending to src/data/places/TR-xx.json without touching existing rows.
// node --experimental-strip-types --no-warnings scripts/thin-extra.mjs Iğdır Bingöl …
import fs from "node:fs";
import { PROVINCES, isoCode } from "../src/lib/provinces.ts";
import { CATEGORIES, categorizeAll, safeWebsite } from "../src/lib/taxonomy.ts";

const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const keys = CATEGORIES.filter((c) => c.group !== "stay").map((c) => c.key);
// Same business-name filter as places-from-pbf.mjs, plus plain grave/memorial words that a tomb tag brings in.
const NOT_A_PLACE = /gayrimenkul|emlak|veteriner|klinik|eczane|hastane|sağlık ocağı|noter|avukat|sigorta|kuaför|berber|market\b|bakkal|şube|müdürlüğü|şehitli|mezarlı|anıt mezar|kabristan|h[öü]y[üu][kğ]|otel\b|değirmen/; // a mound or a hotel is no sight (Gaziantep run brought 20 of them)
async function overpass(q) {
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(ENDPOINTS[i % 2], { method: "POST", body: new URLSearchParams({ data: q }), headers: { "User-Agent": "RotaGoDataFetch/1.0" }, signal: AbortSignal.timeout(150_000) });
      const j = r.ok ? await r.json().catch(() => null) : null;
      if (j?.elements && !j.remark) return j.elements;
      console.error("  overpass", r.status);
    } catch (e) { console.error("  overpass", e.message); }
    await new Promise((res) => setTimeout(res, Math.min(20_000 * 2 ** i, 300_000)));
  }
  return null;
}
const SEL = ['["historic"~"^(tomb|caravanserai|bridge|church|monastery|castle|ruins|archaeological_site|fort)$"]', '["waterway"="waterfall"]', '["natural"~"^(waterfall|cave_entrance|hot_spring)$"]', '["tourism"="museum"]', '["tourism"="viewpoint"]'];
for (const p of PROVINCES.filter((x) => process.argv.slice(2).includes(x))) {
  const file = new URL(`../src/data/places/${isoCode(p)}.json`, import.meta.url), j = JSON.parse(fs.readFileSync(file));
  const els = await overpass(`[out:json][timeout:120];area["ISO3166-2"="${isoCode(p)}"]->.a;(${SEL.map((s) => `nwr${s}["name"](area.a);`).join("")});out center tags;`);
  if (!els) { console.error(`${p}: Overpass yanıt vermedi, dosya aynı`); continue; }
  const have = new Set(j.places.map((x) => x.id)), near = (a, b) => Math.abs(a.lat - b.lat) < 0.002 && Math.abs(a.lng - b.lng) < 0.002;
  const added = [];
  for (const e of els) {
    const t = e.tags ?? {}, lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon, id = `osm-${e.type}-${e.id}`, cats = categorizeAll(t, keys);
    if (!t.name || lat == null || !cats.length || have.has(id) || NOT_A_PLACE.test(t.name.toLocaleLowerCase("tr"))) continue;
    if ([...j.places, ...added].some((x) => x.name.toLocaleLowerCase("tr") === t.name.toLocaleLowerCase("tr") && near(x, { lat, lng }))) continue; // node + way of one place
    added.push({ id, name: t.name, lat: +lat.toFixed(6), lng: +lng.toFixed(6), category: cats[0], categories: cats, address: null, phone: t.phone ?? null,
      website: safeWebsite(t.website ?? t["contact:website"] ?? ""), openingHours: t.opening_hours ?? null, osmUrl: `https://www.openstreetmap.org/${e.type}/${e.id}`,
      ...(t["name:en"] ? { nameEn: t["name:en"] } : {}), ...(t.wikidata ? { wikidata: t.wikidata } : {}) });
  }
  j.places.push(...added);
  fs.writeFileSync(file, JSON.stringify(j));
  console.log(`${p}: +${added.length} (${added.map((x) => `${x.name} [${x.category}]`).join(", ")})`);
  await new Promise((res) => setTimeout(res, 5000));
}
