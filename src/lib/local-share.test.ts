import { expect, it } from "vitest";
import { hoursText, readShare, routeUrls, shareQuery } from "./local-share";

it("a shared link brings back the same choices and never carries a location", () => {
  const c = { city: "Gaziantep", district: "Şahinbey", who: "family" as const, group: "food" as const, wants: ["restaurant", "dessert"], budget: 1 as const, time: "3h" as const, seed: 7920 };
  const q = shareQuery(c);
  expect(q).not.toMatch(/lat|lng/);
  expect(readShare(Object.fromEntries(new URLSearchParams(q)))).toEqual({ ...c, go: true });
});

it("unknown values in a hand-edited link are dropped", () => {
  expect(readShare({ city: "Atlantis", who: "aliens", budget: "9", time: "forever", cats: "restaurant,<script>,restaurant", seed: "-1" })).toEqual({ go: false, wants: ["restaurant"] });
});

it("Maps links cover every stop in order, at most 3 between start and end (phone limit), legs joined end to start", () => {
  const p = (i: number) => ({ lat: 37 + i / 100, lng: 37 });
  expect(routeUrls([p(0)], true)).toEqual([]);
  for (const n of [2, 5, 6, 9, 13]) {
    const urls = routeUrls(Array.from({ length: n }, (_, i) => p(i)), true).map((u) => new URL(u).searchParams);
    const seen = urls.flatMap((q, k) => [...(k ? [] : [q.get("origin")]), ...(q.get("waypoints")?.split("|") ?? []), q.get("destination")]);
    expect(seen).toEqual(Array.from({ length: n }, (_, i) => `${p(i).lat},37`));
    for (let k = 1; k < urls.length; k++) expect(urls[k].get("origin")).toBe(urls[k - 1].get("destination"));
    expect(urls.every((q) => (q.get("waypoints")?.split("|").length ?? 0) <= 3 && q.get("travelmode") === "walking")).toBe(true);
  }
});

it("hours read in Turkish", () => {
  expect(hoursText("Mo-Su 08:30-17:30", "tr")).toBe("Her gün 08:30-17:30");
  expect(hoursText("Tu-Su 08:30-17:00; PH off", "tr")).toBe("Sal–Paz 08:30-17:00; resmî tatil kapalı");
  expect(hoursText("Mo,We-Su 09:00-18:00", "tr")).toBe("Pzt,Çar–Paz 09:00-18:00");
  expect(hoursText("Tu-Su 08:30-17:00", "en")).toBe("Tu-Su 08:30-17:00");
});
