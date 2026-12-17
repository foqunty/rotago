// Adds English names and Wikidata ids to src/data/places/TR-xx.json from the OpenStreetMap API (bulk: 500 ids a call),
// so the 80 provinces get what İstanbul has: English names and, via Wikidata, licensed photos (scripts/province-photos.mjs).
// node scripts/osm-extra.mjs
import fs from "node:fs";

const DIR = new URL("../src/data/places/", import.meta.url);
const UA = { "User-Agent": "RotaGo-data/1.0 (trip planner; bulk tag refresh)" };
const files = fs.readdirSync(DIR).filter((f) => /^TR-\d+\.json$/.test(f));
const ids = { node: new Set(), way: new Set(), relation: new Set() };
for (const f of files) for (const p of JSON.parse(fs.readFileSync(new URL(f, DIR))).places) {
  const m = p.id.match(/^osm-(node|way|relation)-(\d+)$/); if (m) ids[m[1]].add(m[2]);
}
const tags = new Map();
for (const [type, set] of Object.entries(ids)) {
  const all = [...set];
  for (let i = 0; i < all.length; i += 500) {
    const chunk = all.slice(i, i + 500);
    let j = null;
    for (let tries = 0; tries < 4 && !j; tries++) {
      const r = await fetch(`https://api.openstreetmap.org/api/0.6/${type}s.json?${type}s=${chunk.join(",")}`, { headers: UA }).catch(() => null);
      if (r?.ok) j = await r.json(); else if (r?.status === 404) break; else await new Promise((s) => setTimeout(s, 3000 * (tries + 1)));
    }
    if (!j) { // a deleted element makes the whole batch 404: fall back to one by one
      for (const id of chunk) { const r = await fetch(`https://api.openstreetmap.org/api/0.6/${type}/${id}.json`, { headers: UA }).catch(() => null); if (r?.ok) for (const e of (await r.json()).elements) tags.set(`osm-${type}-${e.id}`, e.tags ?? {}); }
    } else for (const e of j.elements) tags.set(`osm-${type}-${e.id}`, e.tags ?? {});
    process.stdout.write(`\r${type} ${Math.min(i + 500, all.length)}/${all.length}`);
    await new Promise((s) => setTimeout(s, 400)); // polite pace
  }
  console.log();
}
let en = 0, wd = 0;
for (const f of files) {
  const url = new URL(f, DIR), d = JSON.parse(fs.readFileSync(url));
  for (const p of d.places) {
    const t = tags.get(p.id); if (!t) continue;
    const ne = (t["name:en"] ?? "").trim();
    if (ne && ne !== p.name) { p.nameEn = ne.slice(0, 120); en++; } else delete p.nameEn;
    if (/^Q\d+$/.test(t.wikidata ?? "")) { p.wikidata = t.wikidata; wd++; } else delete p.wikidata;
  }
  fs.writeFileSync(url, JSON.stringify(d));
}
console.log(`tags ${tags.size}, nameEn ${en}, wikidata ${wd}`);
