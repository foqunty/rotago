import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { activityCats, MEAL_CATS, planProvince, type ProvincePlace } from "./province-plan";
import { AnswersSchema, type Answers } from "./types";

// Same category assignment as overpass.ts snapshot(): the first asked-for category the place has.
const load = (iso: string, cats: string[]): ProvincePlace[] =>
  (JSON.parse(fs.readFileSync(`src/data/places/${iso}.json`, "utf8")).places as (ProvincePlace & { categories?: string[] })[])
    .flatMap(({ categories, ...p }) => { const c = cats.find((k) => (categories ?? [p.category]).includes(k)); return c ? [{ ...p, category: c }] : []; });

const a: Answers = {
  city: "Ankara", startDate: "2026-12-19", days: 3, people: 2, group: "friends", budgetTRY: 10000, stay: "unknown", transport: "public",
  visitor: "local", student: false, museumCard: false, interests: ["tarih", "doga"], foodLevel: 2, vegetarian: false, evening: false,
  walking: "medium", startTime: "09:00", pace: "normal", mustSee: [],
};

describe("planProvince", () => {
  const cats = [...activityCats(a), ...MEAL_CATS];
  const plan = planProvince(load("TR-06", cats), a, "Ankara");
  const items = plan.days.flatMap((d) => d.items);

  it("plans every day with real Ankara places and never claims verified data", () => {
    expect(plan.days).toHaveLength(3);
    expect(plan.days.every((d) => d.items.some((it) => it.kind === "visit"))).toBe(true);
    expect(items.every((it) => it.placeId.startsWith("osm-") && !it.hoursVerified)).toBe(true);
    expect(items.filter((it) => it.kind !== "meal").every((it) => it.cost.status === "bilinmiyor" && it.cost.total == null)).toBe(true);
    expect(new Set(items.map((it) => it.placeId)).size).toBe(items.length); // no place twice
    expect(plan.days[0].warnings[0]).toMatch(/doğrulanmadı/);
    expect(items.every((it) => it.end <= "22:00")).toBe(true);
  });

  it("skips a swapped-out stop", () => {
    const first = plan.days[0].items.find((it) => it.kind === "visit")!;
    const again = planProvince(load("TR-06", cats), { ...a, skip: [first.placeId] }, "Ankara");
    expect(again.days.flatMap((d) => d.items).some((it) => it.placeId === first.placeId)).toBe(false);
  });

  it("old answers without a city still parse (as İstanbul)", () => {
    const { city: _c, ...old } = a; void _c;
    const r = AnswersSchema.safeParse({ ...old, stay: "beyoglu" });
    expect(r.success && r.data.city).toBe(undefined);
  });
});
