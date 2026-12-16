import { describe, expect, it } from "vitest";
import { holidaysIn } from "./holidays";

describe("holidaysIn", () => {
  it("names a bayram or public holiday inside the trip, once", () => {
    expect(holidaysIn("2027-03-08", 3).map((h) => h[0])).toEqual(["Ramazan Bayramı"]);
    expect(holidaysIn("2027-04-22", 2).map((h) => h[0])).toEqual(["23 Nisan"]);
    expect(holidaysIn("2027-05-18", 2).map((h) => h[0])).toEqual(["Kurban Bayramı"]); // 19 May is also Kurban 4 in 2027
    expect(holidaysIn("2027-02-01", 5)).toEqual([]);
    expect(holidaysIn("2027-13-01", 3)).toEqual([]); // broken draft date: no crash
  });
});
