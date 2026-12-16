import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { test, expect } from "vitest";
import { cleanMustSee } from "./must-see";
import { getPlaces } from "./data";
import { AnswersSchema } from "./types";

test("must-see ids per province", () => {
  const ist = getPlaces()[0].id;
  expect(cleanMustSee([ist, "nope", ist], true)).toEqual([ist]);
  expect(cleanMustSee(["osm-node-123", "osm-way-9", "javascript:x", ist, "osm-node-123"], false)).toEqual(["osm-node-123", "osm-way-9"]);
});
test("base stays inside Türkiye", () => {
  const ok = { lat: 38.72, lng: 35.48, name: "Otel" };
  expect(AnswersSchema.shape.base.safeParse(ok).success).toBe(true);
  expect(AnswersSchema.shape.base.safeParse({ ...ok, lat: 48.8 }).success).toBe(false);
  expect(AnswersSchema.shape.base.safeParse({ ...ok, name: "x".repeat(81) }).success).toBe(false);
});
