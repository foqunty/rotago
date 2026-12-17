import { test, expect, vi, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
vi.mock("server-only", () => ({}));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }), headers: async () => new Headers() }));
beforeAll(() => { process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "rg-demo-")); process.env.APP_SECRET = "y".repeat(40); process.env.ADMIN_KEY = "k".repeat(20); });

test("demo cookie shows every day of the owner's own plan, writes nothing, and never opens someone else's", async () => {
  const { store } = await import("./store");
  const { hashOwner } = await import("./session");
  const { demoCookie } = await import("./demo");
  const { GET } = await import("../app/api/trips/[id]/route");
  const day = (i: number) => ({ index: i, items: [{ kind: "visit", placeId: `p${i}`, name: `P${i}` }] });
  jar.set("rg_owner", "a".repeat(64));
  await store.saveTrip({ id: "d1", ownerHash: hashOwner("a".repeat(64)), answers: {} as never, plan: { days: [day(1), day(2), day(3)] } as never, createdAt: new Date().toISOString(), packageId: null });
  const get = async (id: string) => (await GET(new Request(`http://x/api/trips/${id}`), { params: Promise.resolve({ id }) } as never)).json();
  expect((await get("d1")).days).toHaveLength(1); // locked without demo
  const d = demoCookie(); jar.set(d.name, d.value);
  const v = await get("d1");
  expect(v.days).toHaveLength(3);
  expect(v.demo).toBe(true);
  expect((await store.getTrip("d1"))?.packageId).toBeNull(); // nothing stored
  jar.set(d.name, "0".repeat(64)); // forged cookie
  expect((await get("d1")).days).toHaveLength(1);
  jar.set(d.name, d.value); jar.set("rg_owner", "b".repeat(64)); // demo on, but not the owner
  expect((await get("d1")).error).toBeTruthy();
});
