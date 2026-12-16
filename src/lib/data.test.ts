import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { generatePlan } from "./engine";
import { ZONES, INTERESTS, type Fares, type Place, type Answers } from "./types";

const dir = path.join(__dirname, "..", "data");
const places: Place[] = JSON.parse(fs.readFileSync(path.join(dir, "places.json"), "utf8"));
const fares: Fares = JSON.parse(fs.readFileSync(path.join(dir, "fares.json"), "utf8"));
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

// Plans skip the past when a trip starts today: freeze the clock before every fixture date.
beforeAll(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-01T06:00:00Z")); });
afterAll(() => { vi.useRealTimers(); });

describe("places.json", () => {
  it("has unique ids and valid zones/interests/coords", () => {
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    for (const p of places) {
      expect(ZONES, p.id).toContain(p.zone);
      for (const i of p.interests) expect(INTERESTS, p.id).toContain(i);
      expect(p.lat, p.id).toBeGreaterThan(40.8); expect(p.lat, p.id).toBeLessThan(41.3);
      expect(p.lng, p.id).toBeGreaterThan(28.6); expect(p.lng, p.id).toBeLessThan(29.4);
      expect(p.visitMinutes, p.id).toBeGreaterThan(0);
    }
  });
  it("every hours/price block has a source and date", () => {
    for (const p of places) {
      if (p.hours) {
        expect(p.hours.source, p.id).toMatch(/^https?:\/\//);
        expect(p.hours.checkedAt, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        for (const k of ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const) {
          const w = p.hours[k];
          if (w) { expect(w[0], `${p.id} ${k}`).toMatch(HHMM); expect(w[1], `${p.id} ${k}`).toMatch(HHMM); }
        }
      }
      if (p.price) {
        expect(p.price.source, p.id).toMatch(/^https?:\/\//);
        expect(p.price.checkedAt, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
  it("food places have no invented prices", () => {
    for (const p of places.filter((x) => x.category === "food" || x.category === "cafe")) expect(p.price, p.id).toBeNull();
  });
  it("a 3-day student plan builds on the real data", () => {
    const a: Answers = {
      startDate: "2026-12-19", days: 3, people: 2, group: "friends", budgetTRY: 6000, stay: "tarihi-yarimada", transport: "public",
      visitor: "local", student: true, museumCard: false, interests: ["tarih", "yemek", "eglence"], foodLevel: 1, vegetarian: false,
      evening: true, walking: "low", startTime: "09:00", pace: "normal", mustSee: [],
    };
    const plan = generatePlan(places, a, fares);
    expect(plan.days).toHaveLength(3);
    for (const d of plan.days) expect(d.items.filter((i) => i.kind === "visit").length).toBeGreaterThan(0);
  });
});

describe("real-data date and access rules", () => {
  const base: Answers = {
    startDate: "2027-01-01", days: 1, people: 2, group: "friends", budgetTRY: 20000, stay: "beyoglu", transport: "public",
    visitor: "local", student: false, museumCard: false, interests: ["sanat", "kultur", "manzara"], foodLevel: 2, vegetarian: false,
    evening: true, walking: "high", startTime: "09:00", pace: "packed", mustSee: ["pera-muzesi"],
  };
  it("skips places closed on 1 January and warns for must-see", () => {
    const plan = generatePlan(places, base, fares);
    const ids = plan.days.flatMap((d) => d.items.map((i) => i.placeId));
    for (const id of ["pera-muzesi", "istanbul-modern", "salt-galata"]) expect(ids).not.toContain(id);
    expect(plan.days[0].warnings.join(" ")).toMatch(/kapalı/);
  });
  it("Kız Kulesi never starts before the first boat and includes the boat fare", () => {
    const plan = generatePlan(places, { ...base, startDate: "2026-12-19", stay: "kadikoy-uskudar", mustSee: ["kiz-kulesi"], interests: ["manzara", "tarih"] }, fares);
    const k = plan.days.flatMap((d) => d.items).find((i) => i.placeId === "kiz-kulesi");
    expect(k).toBeDefined();
    expect(k!.start >= "09:30").toBe(true);
    expect(k!.cost.note).toMatch(/tekne/);
  });
});
