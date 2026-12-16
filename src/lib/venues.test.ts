import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const venues = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "venues.json"), "utf8"));

describe("venues.json", () => {
  it("has unique ids, a source and city for every row, coords inside Türkiye and stars only 1-5", () => {
    expect(venues.length).toBeGreaterThan(1000);
    expect(new Set(venues.map((v: { id: string }) => v.id)).size).toBe(venues.length);
    for (const v of venues) {
      expect(["stay", "food", "fun"]).toContain(v.kind);
      expect(v.osm || v.ktb).toBeTruthy();
      expect(v.city).toBeTruthy();
      if (v.osm) expect(v.osm).toMatch(/^(node|way|relation)\/\d+$/);
      if (v.lat != null) { expect(v.lat).toBeGreaterThan(35.8); expect(v.lat).toBeLessThan(42.2); expect(v.lng).toBeGreaterThan(25.6); expect(v.lng).toBeLessThan(44.9); }
      if (v.stars != null) expect([1, 2, 3, 4, 5]).toContain(v.stars);
      expect([true, null]).toContain(v.alcohol);
    }
  });
});
