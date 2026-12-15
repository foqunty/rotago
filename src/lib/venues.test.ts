import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { ZONES } from "./types";

const dir = path.join(__dirname, "..", "data");
const venues = JSON.parse(fs.readFileSync(path.join(dir, "venues.json"), "utf8"));
const places = JSON.parse(fs.readFileSync(path.join(dir, "places.json"), "utf8"));

describe("venues.json", () => {
  it("has unique ids, known zones, Istanbul coords and an OSM source", () => {
    expect(new Set(venues.map((v: { id: string }) => v.id)).size).toBe(venues.length);
    for (const v of venues) {
      expect(ZONES).toContain(v.zone);
      expect(["stay", "food", "fun"]).toContain(v.kind);
      expect(v.lat).toBeGreaterThan(40.8); expect(v.lat).toBeLessThan(41.3);
      expect(v.lng).toBeGreaterThan(28.6); expect(v.lng).toBeLessThan(29.4);
      expect(v.osm).toMatch(/^(node|way|relation)\/\d+$/);
      expect(places.some((p: { name: string }) => p.name === v.name)).toBe(false);
    }
  });
});
