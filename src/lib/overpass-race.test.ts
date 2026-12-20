import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { findPlaces } from "./providers/overpass";

afterEach(() => { vi.unstubAllGlobals(); });

it("takes the first mirror that answers instead of waiting out a slow one, and cancels the rest", async () => {
  let aborted = false;
  vi.stubGlobal("fetch", vi.fn((url: string, init: RequestInit) => {
    if (url.includes("overpass-api.de")) return new Promise((_, rej) => init.signal!.addEventListener("abort", () => { aborted = true; rej(new Error("aborted")); }));
    if (url.includes("kumi")) return Promise.resolve(new Response("<html>error</html>"));
    return Promise.resolve(Response.json({ elements: [{ type: "way", id: 1, center: { lat: 41.01, lon: 28.98 }, tags: { name: "Gülhane Parkı", leisure: "park", wikidata: "Q1" } }] }));
  }));
  const r = await findPlaces({ lat: 41.0123, lng: 28.9811, radius: 1000 }, ["park"]);
  expect(r.places.map((p) => [p.name, p.wikidata])).toEqual([["Gülhane Parkı", "Q1"]]);
  expect(aborted).toBe(true);
});

it("falls back to the weekly snapshot around the point when every mirror is full", async () => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response("at capacity", { status: 502 }))));
  const r = await findPlaces({ lat: 41.0129, lng: 28.9813, radius: 1500 }, ["park"]);
  expect(r.snapshot).toBe(true);
  expect(r.places.map((p) => p.name)).toContain("Gülhane Parkı");
});
