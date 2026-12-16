import "server-only";
import fs from "node:fs";
import path from "node:path";
import { PROVINCES, isoCode } from "./provinces";
import { category } from "./taxonomy";

export interface ProvinceHit { id: string; name: string; city: string; category: string; categoryTr: string; categoryEn: string; osmUrl: string }
type Row = Omit<ProvinceHit, "categoryTr" | "categoryEn">;
let cache: Row[] | null = null;
const norm = (s: string) => s.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

// The 80 province snapshots (OSM, unverified) by name, for a search that started on the 81-province home page.
// shortcut: plain substring match over ~5 MB parsed once per server process; move to an index if the data grows.
export function searchProvinces(q: string, limit = 24): ProvinceHit[] {
  const nq = norm(q.trim());
  if (nq.length < 3) return [];
  cache ??= PROVINCES.filter((c) => c !== "İstanbul").flatMap((city) => {
    try {
      const f = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "places", `${isoCode(city)}.json`), "utf8"));
      return (f.places as { id: string; name: string; category: string; osmUrl: string }[]).map((p) => ({ id: p.id, name: p.name, city, category: p.category, osmUrl: p.osmUrl }));
    } catch { return []; }
  });
  const seen = new Set<string>();
  // Best matches first: the province itself, then names starting with the query, then a word in the name, then anywhere.
  const rank = (p: Row) => { const n = norm(p.name); return norm(p.city) === nq ? 0 : n.startsWith(nq) ? 1 : n.includes(` ${nq}`) ? 2 : 3; };
  return cache
    .filter((p) => { const k = `${norm(p.name)}|${p.city}`; return norm(`${p.name} ${p.city}`).includes(nq) && !seen.has(k) && !!seen.add(k); }) // one row per name and city: OSM has many places twice
    .map((p) => ({ p, r: rank(p) })).sort((x, y) => x.r - y.r).map((x) => x.p)
    .slice(0, limit)
    .map((p) => ({ ...p, categoryTr: category(p.category)?.tr ?? p.category, categoryEn: category(p.category)?.en ?? p.category }));
}

// Where each province is on the home map: the median of its listed places (OSM), so no coordinates are typed in by hand.
let centers: { city: string; lat: number; lng: number }[] | null = null;
export function provinceCenters(istanbul: { lat: number; lng: number }[]) {
  const mid = (xs: number[]) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  centers ??= PROVINCES.flatMap((city) => {
    try {
      const ps: { lat: number; lng: number }[] = city === "İstanbul" ? istanbul
        : JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "places", `${isoCode(city)}.json`), "utf8")).places;
      return ps.length ? [{ city, lat: mid(ps.map((p) => p.lat)), lng: mid(ps.map((p) => p.lng)) }] : [];
    } catch { return []; }
  });
  return centers;
}
