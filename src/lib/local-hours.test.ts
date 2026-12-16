import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { planLocal, type LocalPlace } from "./local";
import { fits, hoursOn } from "./province-plan";
import { localHours } from "./local-hours";

const P = (openingHours: string): LocalPlace => ({ id: "x", name: "x", lat: 0, lng: 0, category: "museum", openingHours });
// 2027-01-13 is a Wednesday; times are Türkiye (UTC+3).
const at = (iso: string) => new Date(iso + "+03:00");

describe("localHours", () => {
  it("never starts a breakfast stop in the evening, even at an all-day place", () => {
    const { open } = localHours(at("2027-01-13T19:30:00"), false);
    expect(open(P("Mo-Su 08:00-23:00"), 0, 30, 75, "breakfast")).toBe(false);
    expect(open(P("Mo-Su 08:00-23:00"), 0, 30, 75, "cafe")).toBe(true);
    expect(localHours(at("2027-01-13T09:00:00"), false).open(P("Mo-Su 08:00-23:00"), 0, 0, 75, "breakfast")).toBe(true);
  });
  it("refuses a visit across a lunch break", () => {
    const { open } = localHours(at("2027-01-13T11:30:00"), false);
    expect(open(P("Mo-Fr 09:30-12:00,14:00-17:00"), 0, 0, 90)).toBe(false);
    expect(open(P("Mo-Fr 09:30-12:00,14:00-17:00"), 0, 0, 30)).toBe(true);
  });
  it("counts the previous evening's late window after midnight", () => {
    const { open } = localHours(at("2027-01-15T23:30:00"), false); // Friday 23:30, visit at 00:30 Saturday
    expect(open(P("Fr 18:00-02:00"), 0, 60, 60)).toBe(true);
  });
  it("right after midnight (plan made at 00:20) a place open 11:00-04:00 is still open", () => {
    const { open } = localHours(at("2027-01-16T00:20:00"), false); // Saturday 00:20
    expect(open(P("Mo-Su 11:00-04:00"), 0, 10, 60)).toBe(true);
    expect(open(P("Mo-Su 11:00-01:00"), 0, 10, 60)).toBe(false);
  });
  it("no visit starts after the official last entry", () => {
    const { open } = localHours(at("2027-01-13T16:45:00"), false);
    const m = { ...P("Mo-Su 08:30-17:30"), official: { boxOffice: "16:30" } };
    expect(open(m, 0, 0, 30)).toBe(false);
    expect(open({ ...m, official: { boxOffice: "17:00" } }, 0, 0, 30)).toBe(true);
  });
  it("reads the planned day's month for the weekend", () => {
    const { open } = localHours(at("2027-04-30T12:00:00"), true); // Friday 30 April → Saturday 1 May
    expect(open(P("Apr 09:00-18:00; May off"), 0, 0, 60)).toBe(false);
  });
  it("plans only what is left of Sunday", () => {
    const h = localHours(at("2027-01-17T15:00:00"), true);
    expect(h.days(2)).toBe(1);
    expect(h.when(0, 0)).toMatchObject({ dow: 6, min: 15 * 60 });
  });
});

it("all 81 provinces: every planned stop is open when visited (7 weekdays × 4 start times + weekend)", () => {
  const files = fs.readdirSync("src/data/places").filter((f) => /^TR-\d+\.json$/.test(f));
  const combos = [["restaurant", "cafe"], ["museum", "historic"], ["park", "viewpoint"]];
  let stops = 0; const bad: string[] = [];
  for (const f of files) {
    const all = JSON.parse(fs.readFileSync(`src/data/places/${f}`, "utf8")).places as (LocalPlace & { categories: string[] })[];
    for (const cats of combos) {
      const places = all.filter((p) => p.categories.some((k) => cats.includes(k))).map((p) => ({ ...p, category: cats.find((k) => p.categories.includes(k))! }));
      for (let d = 0; d < 7; d++) for (const hh of ["08:00", "12:30", "18:00", "23:00"]) for (const weekend of [false, true]) {
        if (weekend && hh !== "12:30") continue;
        const now = at(`2027-01-${String(11 + d).padStart(2, "0")}T${hh}:00`);
        const h = localHours(now, weekend);
        const plan = planLocal({ places, wants: cats, who: "friends", budget: 2, minutes: weekend ? 540 : 300, days: h.days(weekend ? 2 : 1), open: h.open });
        for (const s of plan.stops) {
          stops++;
          const w = h.when(s.day, s.startMin);
          const prev = w.roll ? hoursOn(s.place.openingHours, (w.dow + 6) % 7, w.prevMonth) : null;
          const cur = hoursOn(s.place.openingHours, w.dow, w.month);
          const ok = (prev && !(prev.parts ?? [prev]).some((x) => x.close - x.open > 1200) && fits(prev, w.min + 1440, s.minutes)) || cur === null || (cur !== false && fits(cur, w.min, s.minutes));
          if (!ok) bad.push(`${f} ${hh} d${d} ${s.place.name} (${s.place.openingHours})`);
        }
      }
    }
  }
  expect(bad.slice(0, 5)).toEqual([]);
  expect(stops).toBeGreaterThan(10_000);
}, 120_000);
