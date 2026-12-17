import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { allCats, fits, hoursOn, planProvince, type ProvincePlace } from "./province-plan";
const toMin = (s: string) => +s.slice(0, 2) * 60 + +s.slice(3);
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

  it("waits for a museum that opens later than 20 minutes after the start instead of leaving the morning empty", () => {
    const m: ProvincePlace = { id: "osm-node-1", name: "Kent Müzesi", category: "museum", lat: 39.93, lng: 32.85, openingHours: "Tu-Su 10:00-17:00", osmUrl: "" } as ProvincePlace;
    const p = planProvince([m], { ...a, days: 1, startDate: "2026-12-19", interests: ["tarih"] }, "Ankara");
    expect(p.days[0].items.some((it) => it.placeId === m.id && it.start >= "10:00")).toBe(true);
  });

  it("keeps mosques out of the Friday noon prayer (12:00-14:30, estimate)", () => {
    const p = planProvince(load("TR-06", cats), { ...a, startDate: "2026-12-18", days: 3, interests: ["tarih"] }, "Ankara"); // 18.12.2026 is a Friday
    const bad = p.days[0].items.filter((it) => it.kind === "visit" && /cami|mescit/i.test(it.name) && it.start < "14:30" && it.end > "12:00");
    expect(bad).toEqual([]);
  });

  it("converts official euro tickets for foreign visitors with the TCMB rate and adds them to the estimate", () => {
    const m: ProvincePlace = { id: "osm-way-1", name: "Kent Müzesi", category: "museum", lat: 39.93, lng: 32.85, openingHours: "Tu-Su 09:00-17:00", osmUrl: "",
      official: { name: "Kent Müzesi", source: "https://muze.gov.tr/x", checkedAt: "2026-12-16", boxOffice: null, priceEUR: 12, free: null, museumCard: null } } as ProvincePlace;
    const fo = { ...a, days: 1, visitor: "foreign" as const, interests: ["tarih" as const] };
    const it = planProvince([m], fo, "Ankara", "tr", new Date(), { rate: 50, date: "16.12.2026" }).days[0].items.find((x) => x.placeId === m.id)!;
    expect(it.cost).toMatchObject({ perPerson: 600, total: 1200, status: "tahmin" });
    expect(it.cost.note).toMatch(/TCMB 16\.12\.2026/);
    expect(planProvince([m], fo, "Ankara").days[0].items.find((x) => x.placeId === m.id)!.cost.total).toBeNull(); // no rate: stays out of the TL total
    expect(planProvince([m], fo, "Ankara").days[0].warnings.join(" ")).toMatch(/toplam 24 € \(2 kişi\)/); // and the sum is said where the budget is read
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
    expect(p.totals.unknownCount).toBe(all.filter((it) => it.cost.status === "bilinmiyor").length + all.filter((it) => it.travel.mode !== "walk" && it.travel.costTotal == null).length); // official town bus fares are known (Ankara)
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
  }, 180_000); // 80 provinces × 5 interests; slow on a loaded machine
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
    const legs = p.days.flatMap((d) => d.items.map((it) => it.travel));
    expect(p.totals.transportTRY).toBe(legs.some((tr) => tr.mode !== "walk" && tr.costTotal == null) ? null : legs.reduce((s, tr) => s + (tr.costTotal ?? 0), 0));
  });
});

describe("Codex round on ffb82b6", () => {
  it("reads the day's opening window", async () => {
    const { hoursOn } = await import("./province-plan");
    expect(hoursOn("Mo-Su 10:00-22:00", 0)).toEqual({ open: 600, close: 1320 });
    expect(hoursOn("Mo-Su 09:00-18:00; Fr 09:00-13:00", 4)).toEqual({ open: 540, close: 780 });
    expect(hoursOn("Tu-Su 09:00-17:00", 0)).toBe(false);
    expect(hoursOn("08:00-18:00", 3)).toEqual({ open: 480, close: 1080 });
    expect(hoursOn("Mo-Fr 09:30-12:00,14:00-17:00", 0)).toMatchObject({ open: 570, close: 1020 }); // midday break: whole span, not just the morning
    expect(hoursOn("10:00-02:00", 3)).toEqual({ open: 600, close: 1560 });
    expect(hoursOn(null, 3)).toBeNull();
    // Codex 8: past midnight, midday breaks, holiday selectors mixed with days, seasons.
    expect(hoursOn("Mo-Su 18:00-02:00", 3)).toEqual({ open: 1080, close: 1560 });
    const lunchBreak = hoursOn("Tu-Su 08:00-12:00, 13:00-17:00", 2) as Exclude<ReturnType<typeof hoursOn>, false | null>;
    expect(fits(lunchBreak, 11 * 60, 60)).toBe(true);
    expect(fits(lunchBreak, 11 * 60 + 30, 60)).toBe(false); // would run into the break
    expect(hoursOn("Tu-Su 08:00-12:00, 13:00-17:00", 0)).toBe(false);
    expect(hoursOn("Mo,PH off; Tu-Su 10:00-22:00", 0)).toBe(false); // read in either order
    expect(hoursOn("Mo-Su 10:00-22:00; Mo,PH off", 0)).toBe(false);
    expect(hoursOn("Mo-Su 10:00-22:00; Mo,PH off", 1)).toEqual({ open: 600, close: 1320 });
    expect(hoursOn("Apr-Oct 08:30-19:30; Nov-Mar 08:30-17:30", 3, 11)).toEqual({ open: 510, close: 1050 });
    expect(hoursOn("Apr-Oct 08:30-19:30; Nov-Mar 08:30-17:30", 3, 6)).toEqual({ open: 510, close: 1170 });
    expect(hoursOn("Apr-Oct: Tu-Su 09:00-19:00", 0, 6)).toBe(false);
    expect(hoursOn("Apr 01-Oct 31 09:00-19:00", 3)).toBeNull(); // dates: unreadable, stays unverified
    expect(hoursOn("Mo-PH 09:00-17:00", 0)).toBeNull(); // used to loop forever
    // Codex 9
    expect(hoursOn("09:00-17:00; Mo 09:00-11:00 off", 0)).toBeNull(); // a trailing modifier is not silently dropped
    expect(hoursOn('Tu-Fr 08:30-19:00 "Summer"; Tu-Fr 08:30-17:00 "Winter"', 0)).toBe(false); // comments are fine, Monday stays closed
    expect(hoursOn("Mo-Su 10:00-18:00 open", 2)).toEqual({ open: 600, close: 1080 });
    expect(hoursOn("09:00-10:00,".repeat(150000) + "11:00-12:00", 0)).toMatchObject({ open: 540, close: 720 }); // no stack overflow
    expect(hoursOn("PH-Fr 09:00-17:00", 0)).toBeNull();
    expect(hoursOn("Mo-Fr 08:00-17:00, Sa,Su 08:00-19:00", 5)).toEqual({ open: 480, close: 1140 }); // Saturday is not cut off as its own rule
  });
  const day = { ...a, startDate: "2027-01-04", days: 1 };
  it("no visit before its readable opening time", () => {
    const b = { ...day, city: "Karabük" as const, startTime: "08:00" as const, interests: ["tarih" as const] };
    const ps = load("TR-78", allCats(b)) as (ProvincePlace & { openingHours?: string })[];
    const p = planProvince(ps, b, "Karabük");
    for (const it of p.days[0].items) {
      const w = hoursOn(ps.find((x) => x.id === it.placeId)?.openingHours, 0);
      if (w) { expect(toMin(it.start) >= w.open, `${it.name} before opening`).toBe(true); expect(toMin(it.end) <= w.close).toBe(true); }
    }
  });
  it("a swap keeps the trip where it was and never brings back the same place", () => {
    for (const [iso, city] of [["TR-12", "Bingöl"], ["TR-60", "Tokat"]] as const) {
      const b = { ...day, city, interests: ["tarih" as const] };
      const ps = load(iso, allCats(b));
      const p0 = planProvince(ps, b, city), first = p0.days[0].items.find((it) => it.kind === "visit")!;
      const p1 = planProvince(ps, { ...b, skip: [first.placeId] }, city);
      const v1 = p1.days[0].items.filter((it) => it.kind === "visit");
      expect(v1.some((it) => it.name.toLocaleLowerCase("tr") === first.name.toLocaleLowerCase("tr")), `${city} brought ${first.name} back`).toBe(false);
      const o0 = p0.days[0].items[0], o1 = v1[0] ?? p1.days[0].items[0];
      expect(Math.hypot(o0.lat - o1.lat, o0.lng - o1.lng) < 0.15, `${city} moved`).toBe(true); // ~15 km
    }
  });
  it("two interests both get stops", () => {
    const b = { ...day, city: "Sivas" as const, pace: "relaxed" as const, interests: ["tarih" as const, "doga" as const] };
    const p = planProvince(load("TR-58", allCats(b)), b, "Sivas");
    const cats = new Set(p.days[0].items.filter((it) => it.kind === "visit").map((it) => it.reason));
    expect([...cats].some((r) => /Park|Doğa|Göl|Nature/i.test(r)), [...cats].join(" | ")).toBe(true);
  });
});

describe("opening_hours edge cases (Codex round 2)", () => {
  it("reads off/closed, PH rules and comma-separated rules", () => {
    expect(hoursOn("off", 2)).toBe(false);
    expect(hoursOn("closed", 2)).toBe(false);
    expect(hoursOn("Tu-Sa 09:00-18:00; PH off", 0)).toBe(false);
    expect(hoursOn("Tu-Sa 09:00-18:00; PH off", 1)).toEqual({ open: 540, close: 1080 });
    expect(hoursOn("Mo-Fr 08:00-17:00, Sa,Su 08:00-19:00", 6)).toEqual({ open: 480, close: 1140 });
    expect(hoursOn("Mo-Sa", 6)).toBe(false);
    expect(hoursOn("sunrise-sunset", 3)).toBeNull();
  });
  it("a late plan never puts a 09:00-16:00 museum at 19:28, nor a restaurant outside its hours", () => {
    const b = { ...a, city: "Ankara" as const, startDate: "2026-12-16", days: 2, interests: ["kultur" as const] };
    const ps = load("TR-06", allCats(b)) as (ProvincePlace & { openingHours?: string })[];
    const p = planProvince(ps, b, "Ankara", "tr", new Date("2026-12-16T16:15:00Z")); // 19:15
    p.days.forEach((d, i) => {
      const dow = (new Date(d.date + "T12:00:00Z").getUTCDay() + 6) % 7;
      for (const it of d.items) {
        const w = hoursOn(ps.find((x) => x.id === it.placeId)?.openingHours, dow);
        expect(w, `${it.name} closed on day ${i + 1}`).not.toBe(false);
        if (w) expect(toMin(it.start) >= w.open && toMin(it.end) <= w.close, `${it.name} ${it.start}-${it.end}`).toBe(true);
      }
    });
  });
});

describe("afternoon fill keeps later days (Codex on cd9526c)", () => {
  it("Bayburt 4 relaxed days: every day still has stops", () => {
    const b = { ...a, city: "Bayburt" as const, days: 4, pace: "relaxed" as const, startDate: "2026-12-19", interests: ["tarih" as const, "doga" as const] };
    const p = planProvince(load("TR-69", allCats(b)), b, "Bayburt");
    expect(p.days.map((d) => d.items.filter((it) => it.kind === "visit").length).every((n) => n > 0)).toBe(true);
  });
});

describe("opening hours in real plans", () => {
  // Every stop with readable OSM hours sits inside one opening window on its day (no closed days, no midday break, no running past closing).
  it.each([["TR-06", "Ankara"], ["TR-72", "Batman"], ["TR-48", "Muğla"], ["TR-27", "Gaziantep"], ["TR-35", "İzmir"]])("%s %s", (iso, city) => {
    const q: Answers = { ...a, city: city as Answers["city"], days: 3, interests: ["tarih", "doga", "yemek", "kultur"], evening: true };
    const ps = load(iso, allCats(q));
    const plan = planProvince(ps, q, city, "tr", new Date("2026-12-16T09:00:00Z"));
    for (const d of plan.days) {
      const dow = (new Date(d.date + "T12:00:00Z").getUTCDay() + 6) % 7, month = +d.date.slice(5, 7) - 1;
      for (const it of d.items) {
        const w = hoursOn(ps.find((x) => x.id === it.placeId)?.openingHours, dow, month);
        expect(w, `${it.name} ${d.date}`).not.toBe(false);
        if (w) expect(fits(w, toMin(it.start), toMin(it.end) - toMin(it.start)), `${it.name} ${it.start}-${it.end}`).toBe(true);
      }
    }
  });
});

it("a plan for today made late in the evening has no stop on day one (the trips route then asks to start tomorrow)", () => {
  const q: Answers = { ...a, startDate: "2026-12-16", days: 2 };
  const late = planProvince(load("TR-06", allCats(q)), q, "Ankara", "tr", new Date("2026-12-16T18:45:00Z")); // 21:45 in Türkiye
  expect(late.days[0].items.some((it) => it.kind !== "meal")).toBe(false);
  expect(late.days[1].items.some((it) => it.kind !== "meal")).toBe(true);
});

it("today at 20:30 with evening plans: an evening stop can still fill day one", () => {
  const q: Answers = { ...a, startDate: "2026-12-16", days: 1, evening: true, interests: ["eglence", "yemek", "kultur"] };
  const p = planProvince(load("TR-06", allCats(q)), q, "Ankara", "tr", new Date("2026-12-16T17:30:00Z"));
  const kinds = p.days[0].items.map((it) => it.kind);
  expect(kinds).toEqual(["evening"]); // no lone dinner eating up the last hour
  expect(kinds.every((k) => k !== "visit")).toBe(true);
});

it("muze.gov.tr matches: verified hours with source, last entry respected, free entry verified, others stay unknown", () => {
  const q: Answers = { ...a, interests: ["tarih", "kultur"], visitor: "foreign" };
  const ps = load("TR-06", allCats(q)).map((p, i) => i % 2 ? p : { ...p, openingHours: "Tu-Su 08:30-17:30", official: { name: p.name, source: "https://muze.gov.tr/muze-detay?SectionId=TEST", checkedAt: "2026-12-16", boxOffice: "16:30", priceEUR: i % 4 ? 15 : null, free: i % 4 === 0, museumCard: true } });
  const plan = planProvince(ps, q, "Ankara", "tr", new Date("2026-12-16T06:00:00Z"));
  const off = plan.days.flatMap((d) => d.items).filter((it) => it.kind !== "meal" && ps.find((p) => p.id === it.placeId)?.official);
  expect(off.length).toBeGreaterThan(0);
  for (const it of off) {
    const o = ps.find((p) => p.id === it.placeId)!.official!;
    expect(it.hoursVerified).toBe(true);
    expect(it.hoursSource).toBe(o.source);
    expect(it.start <= "16:30").toBe(true);
    expect(it.flags).toContain("Son giriş 16:30.");
    if (o.free) expect(it.cost).toMatchObject({ total: 0, status: "dogrulandi" });
    else { expect(it.cost).toMatchObject({ total: null, status: "dogrulandi" }); expect(it.cost.note).toBe("Yabancı ziyaretçi: kişi başı 15 € (resmî sayfa). Avro olduğu için TL toplamına eklenmedi."); } // a known € price is not "unknown"; TL totals leave it out
  }
  const unofficial = plan.days.flatMap((d) => d.items).filter((it) => it.kind !== "meal" && !ps.find((p) => p.id === it.placeId)?.official);
  expect(unofficial.every((it) => !it.hoursVerified && !it.hoursSource)).toBe(true);
});

it("no morning cinema or dessert, no supermarket or placeholder name as a stop (Çorum, Kırıkkale, Samsun in the 80-province run)", () => {
  for (const [iso, city] of [["TR-19", "Çorum"], ["TR-71", "Kırıkkale"], ["TR-55", "Samsun"]] as const) {
    const b: Answers = { ...a, city, interests: ["eglence", "yemek", "alisveris"], evening: true };
    const its = planProvince(load(iso, allCats(b)), b, city).days.flatMap((d) => d.items).filter((it) => it.kind !== "meal");
    const cat = (id: string) => load(iso, allCats(b)).find((p) => p.id === id)?.category;
    expect(its.filter((it) => cat(it.placeId) === "cinema").every((it) => it.start >= "12:00")).toBe(true);
    expect(its.filter((it) => cat(it.placeId) === "dessert").every((it) => it.start >= "11:00")).toBe(true);
    expect(its.some((it) => /migros|ev yaşam|^(pastry|main|sinema)$/i.test(it.name.toLocaleLowerCase("tr")))).toBe(false);
  }
});

describe("official town bus fares", () => {
  const af = { ...a, city: "Afyonkarahisar", interests: ["tarih"], transport: "public", people: 2 } as Answers;
  it("a bus leg costs the official card fare × people, and the source is named", () => {
    const plan = planProvince(load("TR-03", allCats(af)), af, "Afyonkarahisar");
    const bus = plan.days.flatMap((d) => d.items).filter((it) => it.travel.mode === "public");
    expect(bus.length).toBeGreaterThan(0);
    expect(bus.every((it) => it.travel.costTotal === 60)).toBe(true); // 30 TL AfyonKart × 2
    expect(plan.days[0].warnings.join(" ")).toMatch(/AfyonKart ile tek biniş 30 TL, resmî tarife \(https:\/\/www\.afyon\.bel\.tr/);
    const fares = bus.reduce((s, it) => s + it.travel.costTotal!, 0), spend = plan.totals.verifiedTRY + plan.totals.estimatedTRY;
    expect(planProvince(load("TR-03", allCats(af)), { ...af, budgetTRY: spend + fares - 1 } as Answers, "Afyonkarahisar").totals.overBudget).toBe(true); // fares push it over
  });
  it("students pay the student fare; taxis and provinces without a known fare stay unknown", () => {
    expect(planProvince(load("TR-03", allCats(af)), { ...af, student: true } as Answers, "Afyonkarahisar").days.flatMap((d) => d.items).find((it) => it.travel.mode === "public")!.travel.costTotal).toBe(40);
    expect(planProvince(load("TR-03", allCats(af)), { ...af, transport: "taxi" } as Answers, "Afyonkarahisar").days.flatMap((d) => d.items).every((it) => it.travel.costTotal == null)).toBe(true);
  });
});

describe("stay and saved places", () => {
  it("a stay out in a district (Akkuş, ~60 km from Ordu) still gets full days, and long rides are not at town speed", () => {
    const o = { ...a, city: "Ordu", days: 2, interests: ["doga", "manzara"], base: { lat: 40.79518, lng: 37.018095, name: "Akkuş Öğretmenevi Otel" } } as Answers;
    const plan = planProvince(load("TR-52", allCats(o)), o, "Ordu");
    expect(plan.days.every((d) => d.items.filter((it) => it.kind !== "meal").length >= 3)).toBe(true);
    const [, dist, min] = plan.days[1].warnings.join(" ").match(/merkezinde başlıyor \(yaklaşık ([\d,]+) km, (\d+) dk/)!;
    expect(+min).toBeLessThan(parseFloat(dist.replace(",", ".")) * 1.5); // ~70 km/h out of town, not 20
    expect(plan.days[1].items[0].travel.km).toBeGreaterThan(parseFloat(dist.replace(",", "."))); // the drive is in the first leg
    expect(plan.totals.transportTRY).toBeNull(); // a drive is never "0 TL transport"
  });
  const places = load("TR-06", allCats(a));
  const plain = planProvince(places, a, "Ankara");
  // A real Ankara place the plain plan never uses, in a category the planner knows.
  const far = places.find((p) => p.category === "museum" && !plain.days.some((d) => d.items.some((it) => it.placeId === p.id)) && p.name.length > 6)!;
  it("puts a saved place in the plan and says why", () => {
    const plan = planProvince(places, { ...a, mustSee: [far.id] } as Answers, "Ankara");
    const it2 = plan.days.flatMap((d) => d.items).find((x) => x.placeId === far.id);
    expect(it2?.reason).toBe("Kaydettiğin yer.");
  });
  it("a swapped-out saved place stays out, with no warning", () => {
    const plan = planProvince(places, { ...a, mustSee: [far.id], skip: [far.id] } as Answers, "Ankara");
    expect(plan.days.flatMap((d) => d.items).some((x) => x.placeId === far.id)).toBe(false);
    expect(plan.days[0].warnings.join(" ")).not.toMatch(/Kaydettiğin/);
  });
  it("a saved place a bit outside town (Yılankale, ~37 km) and a park named …su Parkı both make it in", () => {
    const ad = { ...a, city: "Adana", interests: ["tarih"], mustSee: ["osm-node-1301162534"] } as Answers;
    expect(planProvince(load("TR-01", allCats(ad)), ad, "Adana").days.some((d) => d.items.some((x) => x.placeId === "osm-node-1301162534"))).toBe(true);
    const an = { ...a, mustSee: ["osm-way-423602737"] } as Answers;
    expect(planProvince(load("TR-06", allCats(an)), an, "Ankara").days.some((d) => d.items.some((x) => x.placeId === "osm-way-423602737"))).toBe(true);
  });
  it("warns about a saved place it cannot find", () => {
    const plan = planProvince(places, { ...a, mustSee: ["osm-node-0"] } as Answers, "Ankara");
    expect(plan.days[0].warnings.join(" ")).toMatch(/Kaydettiğin 1 yer plana sığmadı/);
  });
  it("starts each day from where they stay, and ignores a stay in another province", () => {
    const stay = { lat: 39.9208, lng: 32.8541, name: "Kızılay'daki otel" };
    const plan = planProvince(places, { ...a, base: stay } as Answers, "Ankara");
    expect(plan.base.label).toBe("Kızılay'daki otel");
    expect(planProvince(places, { ...a, base: { lat: 41.0, lng: 28.97, name: "İstanbul" } } as Answers, "Ankara").base.label).toBe("Ankara");
  });
});

describe("a stay out in a district (Kaş, Antalya)", () => {
  const kas: Answers = { ...a, city: "Antalya", days: 2, transport: "taxi", interests: ["doga", "manzara"], startDate: "2026-12-21", base: { lat: 36.226593, lng: 29.659348, name: "Kaş" } };
  const plan = planProvince(load("TR-07", allCats(kas)), kas, "Antalya", "tr", new Date("2026-12-17T21:00:00Z"));
  const open = ["nature", "lake", "viewpoint", "picnic", "park", "beach"];
  it("hops once past the 12 km around Kaş instead of ending the day at 10:00", () => {
    expect(plan.days[0].items.filter((it) => it.kind !== "meal").length).toBeGreaterThanOrEqual(3);
  });
  it("starts no open-air stop after 16:00 in winter (dark by about 16:30)", () => {
    const late = plan.days.flatMap((d) => d.items).filter((it) => open.includes(it.category ?? "") && toMin(it.start) >= 16 * 60);
    expect(late).toEqual([]);
  });
});
