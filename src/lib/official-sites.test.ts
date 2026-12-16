import fs from "node:fs";
import { expect, it } from "vitest";
import { allCats, fits, hoursOn, planProvince, type OfficialSite, type ProvincePlace } from "./province-plan";
import type { Answers } from "./types";

const OFFICIAL = JSON.parse(fs.readFileSync("src/data/official-sites.json", "utf8")).sites as Record<string, { openingHours: string; official: OfficialSite }>;
const toMin = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
const snaps = fs.readdirSync("src/data/places").filter((f) => /^TR-\d+\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(`src/data/places/${f}`, "utf8")));
// As overpass.ts snapshot(): first asked-for category, then the muze.gov.tr match on top.
const load = (j: { places: (ProvincePlace & { categories?: string[] })[] }, cats: string[]): ProvincePlace[] =>
  j.places.flatMap(({ categories, ...p }) => { const c = cats.find((k) => (categories ?? [p.category]).includes(k)); return c ? [{ ...p, category: c, ...OFFICIAL[p.id] }] : []; });

it("every match points at a real snapshot place, an official page and hours the planner can read", () => {
  const ids = new Set(snaps.flatMap((j) => j.places.map((p: { id: string }) => p.id)));
  expect(Object.keys(OFFICIAL).length).toBeGreaterThan(100);
  for (const [id, o] of Object.entries(OFFICIAL)) {
    expect(ids.has(id), id).toBe(true);
    expect(o.official.source).toMatch(/^https:\/\/muze\.gov\.tr\/muze-detay\?/);
    expect(hoursOn(o.openingHours, 1, 11), `${o.official.name}: ${o.openingHours}`).not.toBeNull();
  }
});

it("all 81 provinces: a verified stop is inside its official hours, starts before the box office closes, and a closed site is never planned", () => {
  const a: Answers = { city: "Ankara", startDate: "2026-12-19", days: 3, people: 2, group: "friends", budgetTRY: 10000, stay: "unknown", transport: "public",
    visitor: "foreign", student: false, museumCard: false, interests: ["tarih", "kultur"], foodLevel: 2, vegetarian: false, evening: false,
    walking: "medium", startTime: "09:00", pace: "normal", mustSee: [] };
  let verified = 0; const bad: string[] = [];
  for (const j of snaps) {
    const q = { ...a, city: j.province } as Answers;
    const ps = load(j, allCats(q));
    const plan = planProvince(ps, q, j.province, "tr", new Date("2026-12-16T06:00:00Z"));
    for (const d of plan.days) {
      const dow = (new Date(d.date + "T12:00:00Z").getUTCDay() + 6) % 7;
      for (const it of d.items) {
        const o = OFFICIAL[it.placeId];
        if (!o || it.kind === "meal") { if (it.hoursVerified) bad.push(`${j.province} ${it.name}: verified without a match`); continue; }
        verified++;
        const w = hoursOn(o.openingHours, dow, 11);
        if (!it.hoursVerified || it.hoursSource !== o.official.source) bad.push(`${j.province} ${it.name}: not shown as verified`);
        if (!w || !fits(w, toMin(it.start), toMin(it.end) - toMin(it.start))) bad.push(`${j.province} ${it.name} ${d.date} ${it.start}-${it.end} vs ${o.openingHours}`);
        if (o.official.boxOffice && it.start > o.official.boxOffice) bad.push(`${j.province} ${it.name} starts ${it.start} after last entry ${o.official.boxOffice}`);
      }
    }
  }
  expect(bad).toEqual([]);
  expect(verified).toBeGreaterThan(30);
  console.log(`verified stops across ${snaps.length} provinces: ${verified}`);
}, 60_000);
