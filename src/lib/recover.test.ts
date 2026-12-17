import { test, expect, vi, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rg-recover-"));
beforeAll(() => { process.env.DATA_DIR = dir; process.env.APP_SECRET = "x".repeat(40); });

test("recovery key: bound to trip and owner, moves the trip and its orders once", async () => {
  const { recoverKey, validRecoverKey } = await import("./session");
  const { store } = await import("./store");
  const k = recoverKey("t1", "ownerA");
  expect(validRecoverKey("t1", "ownerA", k)).toBe(true);
  expect(validRecoverKey("t2", "ownerA", k)).toBe(false);
  expect(validRecoverKey("t1", "ownerB", k)).toBe(false);
  expect(validRecoverKey("t1", "ownerA", "zz")).toBe(false);
  await store.saveTrip({ id: "t1", ownerHash: "ownerA", answers: {} as never, plan: { days: [] } as never, createdAt: new Date().toISOString(), packageId: "tam" });
  await store.saveOrder({ id: "o1", tripId: "t1", ownerHash: "ownerA", packageId: "tam", amountTRY: 100, status: "paid", provider: "iyzico", createdAt: new Date().toISOString() } as never);
  expect(await store.transferTrip("t1", "ownerA", "ownerB")).toBe(true);
  expect((await store.getTrip("t1"))?.ownerHash).toBe("ownerB");
  expect((await store.getOrder("o1"))?.ownerHash).toBe("ownerB");
  expect(await store.transferTrip("t1", "ownerA", "ownerC")).toBe(false); // the old link's owner no longer matches: used once
  expect(validRecoverKey("t1", (await store.getTrip("t1"))!.ownerHash, k)).toBe(false);
});
