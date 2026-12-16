// Matches muze.gov.tr pages (scraped hours/price/coordinates, JSON from the argument) to the province OSM snapshots.
// Output: src/data/official-sites.json keyed by OSM id. Strict on purpose: a wrong match would show wrong hours as "verified".
// Usage: node scripts/official-sites.mjs /path/official.json
import fs from "node:fs";
const src = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const fold = (s) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9 ]/g, " ");
const STOP = new Set("ve the of il ili".split(" "));
// What kind of place a name says it is. A museum and the mosque next to it share a district name, not a building.
const TYPE = { muze: "muze muzesi muzeleri museum", oren: "oren orenyeri antik kenti", kale: "kale kalesi tabya tabyasi kulesi", cami: "cami camii mosque", kilise: "kilise kilisesi manastir manastiri church bazilika bazilikasi", hamam: "hamam hamami", ev: "evi konak konagi" };
const TYPE_OF = new Map(Object.entries(TYPE).flatMap(([k, v]) => v.split(" ").map((w) => [w, k])));
const files = fs.readdirSync("src/data/places").filter((f) => /^TR-\d+\.json$/.test(f));
const snaps = files.map((f) => JSON.parse(fs.readFileSync(`src/data/places/${f}`, "utf8")));
// City and district names say where, not which building: "Ankara Etnografya" and "Ankara Resim Heykel" share only "ankara".
// A district is the one-word part right before the province in an OSM address ("…, Altındağ, Ankara").
const district = (j, addr) => { const parts = (addr ?? "").split(",").map((x) => fold(x).trim()); return parts.at(-1) === fold(j.province).trim() && /^[a-z]+$/.test(parts.at(-2) ?? "") ? [parts.at(-2)] : []; };
const PLACE = new Set(snaps.flatMap((j) => [...fold(j.province).trim().split(/\s+/), ...j.places.flatMap((p) => district(j, p.address))]));
const WEAK = new Set("arkeoloji arkeolojik etnografya sit alani alan acik hava yeri yerleri ataturk kongre ulu tarihi tarih sanat resim heykel".split(" "));
for (const w of [...TYPE_OF.keys(), ...WEAK]) PLACE.delete(w);
const words = (s) => fold(s).split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t) && !PLACE.has(t));
const parse = (s) => { const w = words(s); return { types: new Set(w.map((t) => TYPE_OF.get(t)).filter(Boolean)), name: new Set(w.filter((t) => !TYPE_OF.has(t))), core: new Set(w.filter((t) => !TYPE_OF.has(t) && !WEAK.has(t) && t.length > 2)) }; };
// Transliterations differ by a letter (Afrodisias/Afrodisyas, Sardis/Sardes, Sobesos/Sobessos).
const close = (a, b) => { if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1); };
const same = (a, b) => a.size === b.size && [...a].every((t) => b.has(t));
const compatible = (a, b) => !a.size || !b.size || [...a].some((t) => b.has(t)) || (a.has("ev") && b.has("muze")) || (b.has("ev") && a.has("muze")) || (a.has("oren") && !b.has("muze")) || (b.has("oren") && !a.has("muze"));
/** Same place? A distinctive word in common ("Aspendos"), or the same name once city names drop out ("Atatürk Evi" = "Adana Atatürk Evi Müzesi"); and the kinds must agree. */
// A name made only of generic words ("Manisa Müzesi") must also sit close: official pins can be a few hundred metres off.
const sameSite = (a, b, d) => compatible(a.types, b.types) && ([...a.core].some((t) => [...b.core].some((u) => close(t, u))) || (!a.core.size && !b.core.size && same(a.name, b.name) && d < 0.15));
const exact = (a, b) => fold(a).replace(/\s+/g, " ").trim() === fold(b).replace(/\s+/g, " ").trim(); // the very same name, within 400 m
// Read by hand (2026-12-16) and rejected: a town name in common, or a part / a neighbour of the official site, not the site itself.
const REJECT = new Set(["Mucur Emine Hatun Camii|Mucur Yeraltı Şehri", "Muratlı Belediyesi Sanat Atölyesi|Muratlı Atatürk Evi", "İkinci İznik Konsili|İznik Göl Bazilikası", "Küçük Yazilikaya|Midas Yazılıkaya Örenyeri", "Andriake-Plakoma|Likya Uygarlıkları Müzesi ve Andriake Örenyeri", "Hacıbektaş-ı Veli|Hacıbektaş Arkeoloji ve Etnografya Müzesi"]);
const CULTURAL = new Set(["museum", "historic", "worship", "nature", "gallery", "culturecentre"]);
const km = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos(((a.lat + b.lat) / 2) * r), y = (b.lat - a.lat) * r; return Math.hypot(x, y) * 6371; };
const DAYS = { Monday: "Mo", Tuesday: "Tu", Wednesday: "We", Thursday: "Th", Friday: "Fr", Saturday: "Sa", Sunday: "Su" };
const ORDER = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
/** Official hours in OSM syntax, or null when the page doesn't say enough to call them verified. */
function osmHours(o) {
  if (o.status === "closed") return "off"; // closure notice on the page at checkedAt
  if (!o.open || !o.close || o.open === "00:00" || o.close <= o.open || !o.closed) return null;
  const txt = o.closed.join(", ");
  const off = new Set(txt === "Open every day" ? [] : txt.split(/,\s*/).map((d) => DAYS[d.trim()]));
  if ([...off].some((d) => !d)) return null; // a closed-day phrase we can't read
  const open = ORDER.filter((d) => !off.has(d));
  if (!open.length) return "off";
  // consecutive runs: Tu-Su, or Mo,We-Su
  const runs = []; for (const d of open) { const i = ORDER.indexOf(d), last = runs.at(-1); if (last && ORDER.indexOf(last.at(-1)) === i - 1) last.push(d); else runs.push([d]); }
  return `${runs.map((r) => (r.length > 1 ? `${r[0]}-${r.at(-1)}` : r[0])).join(",")} ${o.open}-${o.close}`;
}
const byProvince = new Map(snaps.map((j) => [fold(j.province).trim(), j.places]));
const out = {}, report = { matched: 0, unmatched: [], noHours: 0, provinces: new Set() };
for (const o of src.sites) {
  const hours = osmHours(o);
  if (!hours) { report.noHours++; continue; }
  const places = byProvince.get(fold(o.province).trim());
  if (!places || o.lat == null) { report.unmatched.push(`${o.province}: ${o.name} (no snapshot/coords)`); continue; }
  const want = parse(o.name);
  let best = null;
  for (const p of places) {
    const d = km(o, p); if (d > 0.4) continue;
    if (REJECT.has(`${p.name}|${o.name}`)) continue;
    if (!(p.categories ?? [p.category]).some((k) => CULTURAL.has(k)) || !(exact(p.name, o.name) || sameSite(parse(p.name), want, d))) continue;
    const score = -d; if (!best || score > best.score) best = { p, score, d };
  }
  if (!best) { report.unmatched.push(`${o.province}: ${o.name}`); continue; }
  if (out[best.p.id]) continue; // one official page per OSM place: keep the first (strictest is the nearest name match)
  out[best.p.id] = { openingHours: hours, official: { name: o.name, source: o.url, checkedAt: src.checkedAt, boxOffice: hours === "off" ? null : o.box ?? null, priceEUR: o.priceEUR ?? null, free: o.free ?? null, museumCard: null } };
  report.matched++; report.provinces.add(o.province);
}
fs.writeFileSync("src/data/official-sites.json", JSON.stringify({ source: "muze.gov.tr", checkedAt: src.checkedAt, sites: out }, null, 1) + "\n");
console.log(`matched ${report.matched} in ${report.provinces.size} provinces; no usable hours ${report.noHours}; unmatched ${report.unmatched.length}`);
fs.writeFileSync(process.argv[2].replace(/\.json$/, "-unmatched.txt"), report.unmatched.join("\n"));
