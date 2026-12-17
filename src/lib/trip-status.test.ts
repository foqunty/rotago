import { describe, expect, it } from "vitest";
import { istanbulToday, statusRank, tripStatus } from "./trip-status";

describe("tripStatus", () => {
  it("counts days left, the running day and finished trips", () => {
    expect(tripStatus("2026-12-20", 3, "2026-12-17")).toEqual({ kind: "soon", daysLeft: 3 });
    expect(tripStatus("2026-12-17", 3, "2026-12-17")).toEqual({ kind: "now", day: 1 });
    expect(tripStatus("2026-12-15", 3, "2026-12-17")).toEqual({ kind: "now", day: 3 });
    expect(tripStatus("2026-12-15", 2, "2026-12-17")).toEqual({ kind: "past" });
    expect(tripStatus("2027-01-02", 1, "2026-12-31")).toEqual({ kind: "soon", daysLeft: 2 }); // across the year
  });
  it("orders running, then nearest upcoming, then past", () => {
    const r = [tripStatus("2026-12-10", 1, "2026-12-17"), tripStatus("2026-12-25", 2, "2026-12-17"), tripStatus("2026-12-17", 2, "2026-12-17"), tripStatus("2026-12-19", 2, "2026-12-17")].map(statusRank);
    expect([...r].sort((a, b) => a - b)).toEqual([r[2], r[3], r[1], r[0]]);
  });
  it("uses the Istanbul date, not UTC", () => {
    expect(istanbulToday(new Date("2026-12-17T22:30:00Z"))).toBe("2026-12-18"); // 01:30 in İstanbul
  });
});
