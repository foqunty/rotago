// Photos for the 80 provinces, as İstanbul has: Wikidata P18 image of places tagged with a Wikidata id (scripts/osm-extra.mjs),
// only freely licensed Commons files, with author and license for PhotoCredit. Writes src/data/province-photos.json.
// node scripts/province-photos.mjs
import fs from "node:fs";

const DIR = new URL("../src/data/places/", import.meta.url), OUT = new URL("../src/data/province-photos.json", import.meta.url);
const UA = { "User-Agent": "RotaGo-data/1.0 (trip planner; photo credits)" };
const SIGHTS = new Set(["museum", "historic", "worship", "viewpoint", "park", "nature", "beach", "gallery", "castle", "lake", "nationalpark", "monument", "ruins", "theatre", "culturecentre"]);
const FREE = /^(cc0|cc[ -]by(-sa)?([ -]\d(\.\d)?)?|public domain|pd)/i;
const want = new Map(); // wikidata → [placeId]
for (const f of fs.readdirSync(DIR).filter((x) => /^TR-\d+\.json$/.test(x))) for (const p of JSON.parse(fs.readFileSync(new URL(f, DIR))).places) {
  if (p.wikidata && (p.categories ?? [p.category]).some((c) => SIGHTS.has(c))) want.set(p.wikidata, [...(want.get(p.wikidata) ?? []), p.id]);
}
const get = async (u) => { for (let i = 0; i < 4; i++) { const r = await fetch(u, { headers: UA }).catch(() => null); if (r?.ok) return r.json(); await new Promise((s) => setTimeout(s, 2000 * (i + 1))); } return null; };
const qids = [...want.keys()], file = new Map();
for (let i = 0; i < qids.length; i += 50) {
  const j = await get(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${qids.slice(i, i + 50).join("|")}`);
  for (const [q, e] of Object.entries(j?.entities ?? {})) { const v = e.claims?.P18?.[0]?.mainsnak?.datavalue?.value; if (typeof v === "string") file.set(q, v); }
  process.stdout.write(`\rwikidata ${Math.min(i + 50, qids.length)}/${qids.length}`);
}
console.log();
const strip = (h) => String(h ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
const files = [...new Set(file.values())], info = new Map();
for (let i = 0; i < files.length; i += 50) {
  const titles = files.slice(i, i + 50).map((f) => "File:" + f).join("|");
  const j = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&titles=${encodeURIComponent(titles)}`);
  const norm = new Map((j?.query?.normalized ?? []).map((n) => [n.to, n.from]));
  for (const pg of Object.values(j?.query?.pages ?? {})) {
    const ii = pg.imageinfo?.[0], m = ii?.extmetadata ?? {};
    const lic = strip(m.LicenseShortName?.value), author = strip(m.Artist?.value) || "Bilinmiyor";
    if (!ii?.thumburl || !FREE.test(lic)) continue;
    if (author === "Bilinmiyor" && !/^(cc0|public domain|pd)/i.test(lic)) continue; // CC BY needs a name to credit
    info.set((norm.get(pg.title) ?? pg.title).replace(/^File:/, ""), { url: ii.thumburl.split("?")[0], page: ii.descriptionurl, file: pg.title, license: lic, licenseUrl: strip(m.LicenseUrl?.value) || null, author });
  }
  process.stdout.write(`\rcommons ${Math.min(i + 50, files.length)}/${files.length}`);
}
console.log();
const out = {};
for (const [q, ids] of want) { const f = file.get(q), x = f && (info.get(f) ?? info.get(f.replace(/_/g, " "))); if (x) for (const id of ids) out[id] = x; }
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`places with wikidata ${qids.length}, with P18 ${file.size}, free photos ${Object.keys(out).length}`);
