import { describe, expect, it } from "vitest";
import { maskDate, parseDate } from "./date";

describe("date field", () => {
  it("adds slashes while typing", () => {
    expect(maskDate("2")).toBe("2");
    expect(maskDate("251")).toBe("25/1");
    expect(maskDate("25122026")).toBe("25/12/2026");
    expect(maskDate("25.12.2026x99")).toBe("25/12/2026");
  });
  it("reads day/month/year, rejects impossible dates", () => {
    expect(parseDate("19/12/2026")).toBe("2026-12-19");
    expect(parseDate("29/02/2028")).toBe("2028-02-29");
    expect(parseDate("31/02/2027")).toBeNull();
    expect(parseDate("12/2026")).toBeNull();
  });
});
