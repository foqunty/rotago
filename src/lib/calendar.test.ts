import { test, expect, vi, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
vi.mock("server-only", () => ({}));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }), headers: async () => new Headers() }));
beforeAll(() => { process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "rg-cal-")); process.env.APP_SECRET = "y".repeat(40); });

test("calendar is free: a locked plan exports day 1 only, a paid plan every day, a stranger nothing", async () => {
  const { store } = await import("./store");
  const { hashOwner } = await import("./session");
  const { GET } = await import("../app/api/trips/[id]/calendar/route");
  const day = (i: number) => ({ index: i, date: `2026-12-2${i}`, items: [{ kind: "visit", placeId: `p${i}`, name: `P${i}`, start: "10:00", end: "11:00", lat: 41, lng: 29 }] });
  jar.set("rg_owner", "a".repeat(64));
  for (const [id, packageId] of [["c1", null], ["c2", "tam"]] as const)
    await store.saveTrip({ id, ownerHash: hashOwner("a".repeat(64)), answers: {} as never, plan: { days: [day(1), day(2), day(3)] } as never, createdAt: new Date().toISOString(), packageId });
  const get = (id: string) => GET(new Request(`http://x/api/trips/${id}/calendar`), { params: Promise.resolve({ id }) } as never);
  const free = await get("c1");
  expect(free.status).toBe(200);
  expect((await free.text()).match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect((await (await get("c2")).text()).match(/BEGIN:VEVENT/g)).toHaveLength(3);
  jar.set("rg_owner", "b".repeat(64));
  expect((await get("c1")).status).toBe(404);
});
