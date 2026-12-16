import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { allCats, planProvince, type ProvincePlace } from "./province-plan";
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
  const cats = allCats(a);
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

  it("today's plan starts after the moment it was made; evening stop comes after dinner; low walking keeps legs short", () => {
    const p = planProvince(load("TR-06", cats), { ...a, startDate: "2026-12-16", evening: true, walking: "low" }, "Ankara", "tr", new Date("2026-12-16T15:00:00Z")); // 18:00 in Türkiye
    expect(p.days[0].items.every((it) => it.start >= "18:00")).toBe(true);
    const all = p.days.flatMap((d) => d.items);
    expect(all.filter((it) => it.travel.mode === "walk").every((it) => it.travel.km <= 0.8)).toBe(true);
    for (const d of p.days) { const ev = d.items.find((it) => it.kind === "evening"); if (ev) expect(ev.start >= "19:00").toBe(true); }
    expect(p.totals.unknownCount).toBe(all.filter((it) => it.cost.status === "bilinmiyor").length + all.filter((it) => it.travel.mode !== "walk").length);
  });

  it("a thin province with an unmatched interest still gets stops, said as such", () => {
    const b = { ...a, city: "Iğdır" as const, interests: ["alisveris" as const] };
    const p = planProvince(load("TR-76", allCats(b)), b, "Iğdır");
    const visits = p.days.flatMap((d) => d.items).filter((it) => it.kind === "visit");
    expect(visits.length).toBeGreaterThan(0);
    expect(visits.some((it) => /ilgi alanına uyan yer kalmadı/.test(it.reason))).toBe(true);
  });

  it("old answers without a city still parse (as İstanbul)", () => {
    const { city: _c, ...old } = a; void _c;
    const r = AnswersSchema.safeParse({ ...old, stay: "beyoglu" });
    expect(r.success && r.data.city).toBe(undefined);
  });
});

describe("every province", () => {
  it("gets stops on day 1 with no overlap, no repeated stop and nothing past 22:00, for each kind of interest", async () => {
    const { PROVINCES, isoCode } = await import("./provinces");
    for (const city of PROVINCES.filter((c) => c !== "İstanbul")) {
      for (const interests of [["tarih"], ["doga", "manzara"], ["yemek"], ["eglence", "alisveris"]] as Answers["interests"][]) {
        const b = { ...a, city, interests, evening: true };
        const p = planProvince(load(isoCode(city), allCats(b)), b, city);
        const visits = p.days.flatMap((d) => d.items).filter((it) => it.kind !== "meal");
        expect(p.days[0].items.some((it) => it.kind !== "meal"), `${city} ${interests}`).toBe(true);
        expect(new Set(visits.map((it) => it.placeId)).size, `${city} repeats a stop`).toBe(visits.length);
        for (const d of p.days) d.items.forEach((it, k) => {
          expect(it.end <= "22:00", `${city} ends late`).toBe(true);
          if (k) expect(it.start >= d.items[k - 1].end, `${city} overlap`).toBe(true);
        });
      }
    }
  });
});

describe("Codex round on 42f7336", () => {
  it("reads OSM opening days", async () => {
    const { openDays } = await import("./province-plan");
    expect([...openDays("Tu-Su 09:00-17:00")!].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...openDays("Mo-Fr 09:00-17:00; Sa 10:00-14:00; Su off")!].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect([...openDays("Fr-Mo 10:00-18:00")!].sort()).toEqual([0, 4, 5, 6]);
    expect(openDays("08:00-18:00")).toBeNull();
    expect(openDays("24/7")).toBeNull();
  });
  it("never puts a Tu-Su place on a Monday; a late start still gets a short stop; evening fits short places; transport unknown", () => {
    const b = { ...a, startDate: "2027-01-04", days: 1, interests: ["sanat" as const, "tarih" as const] }; // Monday
    const p = planProvince(load("TR-06", allCats(b)), b, "Ankara");
    const placesById = new Map(load("TR-06", allCats(b)).map((x) => [x.id, x as ProvincePlace & { openingHours?: string }]));
    for (const it of p.days[0].items) { const oh = placesById.get(it.placeId)?.openingHours; if (oh && /^Tu-Su/.test(oh)) throw new Error(`${it.name} closed on Monday`); }
    expect(p.days[0].zone).toBe("Ankara");
    const late = { ...a, startDate: "2026-12-16", days: 1, interests: ["alisveris" as const] };
    const q = planProvince(load("TR-06", allCats(late)), late, "Ankara", "tr", new Date("2026-12-16T16:00:00Z")); // 19:00
    expect(q.days[0].items.some((it) => it.kind !== "meal")).toBe(true);
    expect(p.totals.transportTRY === null || p.days[0].items.every((it) => it.travel.mode === "walk")).toBe(true);
  });
});
