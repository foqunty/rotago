import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { provincePlaces } from "./overpass";
import { PROVINCES } from "../provinces";
import { category } from "../taxonomy";

// Keşfet outside İstanbul lists each province's snapshot: every one of the 80 must have places in a known category.
describe("provincePlaces (Keşfet, 80 provinces)", () => {
  for (const city of PROVINCES.filter((c) => c !== "İstanbul")) {
    it(city, () => {
      const ps = provincePlaces(city);
      expect(ps.length).toBeGreaterThan(0);
      for (const p of ps) {
        expect(category(p.category), `${city}: ${p.name} has unknown category ${p.category}`).toBeTruthy();
        expect(Number.isFinite(p.lat) && Number.isFinite(p.lng)).toBe(true);
        if (p.official) expect(p.official.source).toMatch(/^https:\/\/muze\.gov\.tr\//);
      }
    });
  }
});
