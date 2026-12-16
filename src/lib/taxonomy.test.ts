import { describe, expect, it } from "vitest";
import { categorize, matches, CATEGORIES, safeWebsite } from "./taxonomy";
import { isoCode, PROVINCES } from "./provinces";

describe("safeWebsite", () => {
  it("drops e-mails and non-http links", () => {
    expect(safeWebsite("https://x@outlook.com")).toBeNull();
    expect(safeWebsite("javascript:alert(1)")).toBeNull();
    expect(safeWebsite("https://localhost")).toBeNull();
    expect(safeWebsite("https://ornek.com.tr/a")).toBe("https://ornek.com.tr/a");
  });
});
describe("taxonomy", () => {
  it("matches OSM tags to the chosen categories only", () => {
    expect(categorize({ amenity: "cafe", name: "X" }, ["cafe", "park"])).toBe("cafe");
    expect(categorize({ leisure: "park", name: "X" }, ["cafe", "park"])).toBe("park");
    expect(categorize({ tourism: "museum", name: "X" }, ["cafe", "park"])).toBeUndefined();
    expect(categorize({ amenity: "restaurant", cuisine: "burger;american" }, ["burger"])).toBe("burger");
    expect(matches({ historic: "castle" }, '["historic"~"^(castle|ruins)$"]')).toBe(true);
    expect(matches({ historic: "memorial" }, '["historic"~"^(castle|ruins)$"]')).toBe(false);
  });
  it("every selector parses into at least one tag test", () => {
    for (const c of CATEGORIES) for (const s of c.osm) expect([...s.matchAll(/\["([^"]+)"/g)].length).toBeGreaterThan(0);
  });
  it("81 provinces with plate-code ISO ids", () => {
    expect(PROVINCES).toHaveLength(81);
    expect(isoCode("Adana")).toBe("TR-01");
    expect(isoCode("Gaziantep")).toBe("TR-27");
    expect(isoCode("İstanbul")).toBe("TR-34");
    expect(isoCode("Mardin")).toBe("TR-47");
    expect(isoCode("Düzce")).toBe("TR-81");
  });
});
