import { test, expect, vi, beforeAll } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
vi.mock("server-only", () => ({}));
const jar = new Map<string, string>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v), delete: (k: string) => void jar.delete(k) }) }));
vi.mock("./google-auth", () => ({ googleLoginReady: () => true, verifyGoogleUser: async (tok: string) => (tok === "good.jwt.token" ? { id: "11111111-1111-1111-1111-111111111111", email: "a@gmail.com", isNew: true } : null), deleteAuthUser: vi.fn(async () => {}) }));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rg-google-"));
beforeAll(() => { process.env.DATA_DIR = dir; process.env.APP_SECRET = "y".repeat(40); });

const post = (body: unknown) => new Request("http://x/api/auth/google", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "1.2.3.4" }, body: JSON.stringify(body) });

test("Google sign-in: guest plans join the account, the account owns them on a new device, every event is logged", async () => {
  const { store } = await import("./store");
  const { hashOwner, accountToken } = await import("./session");
  const { POST } = await import("../app/api/auth/google/route");
  // A guest browser with one plan.
  jar.set("rg_owner", "a".repeat(64));
  const guest = hashOwner("a".repeat(64));
  await store.saveTrip({ id: "g1", ownerHash: guest, answers: {} as never, plan: { days: [] } as never, createdAt: new Date().toISOString(), packageId: null });
  expect((await POST(post({ accessToken: "bad.jwt.token" }))).status).toBe(401);
  const r = await POST(post({ accessToken: "good.jwt.token" }));
  expect(r.status).toBe(200);
  const j = await r.json();
  const acct = hashOwner(accountToken("11111111-1111-1111-1111-111111111111"));
  expect(j).toEqual({ email: "a@gmail.com", trips: ["g1"] });
  expect(jar.get("rg_owner")).toBe(accountToken("11111111-1111-1111-1111-111111111111"));
  expect((await store.getTrip("g1"))?.ownerHash).toBe(acct);
  // Another device: fresh guest cookie, signs in, gets the same plan back.
  jar.set("rg_owner", "b".repeat(64));
  expect((await (await POST(post({ accessToken: "good.jwt.token" }))).json()).trips).toEqual(["g1"]);
  const log = await store.authLog("11111111-1111-1111-1111-111111111111");
  expect(log.map((x) => x.event)).toEqual(["signup", "signup"]);
  expect(log[0].ipHash).toMatch(/^[a-f0-9]{32}$/);
  expect(JSON.stringify(log)).not.toContain("1.2.3.4"); // IP never in clear
  // Delete my data: plans, account and a logged deletion.
  const { DELETE } = await import("../app/api/me/route");
  const { deleteAuthUser } = await import("./google-auth");
  await DELETE(new Request("http://x/api/me", { method: "DELETE", body: "{}" }));
  expect(deleteAuthUser).toHaveBeenCalledWith("11111111-1111-1111-1111-111111111111");
  expect(await store.getTrip("g1")).toBeNull();
  expect((await store.authLog("11111111-1111-1111-1111-111111111111")).at(-1)?.event).toBe("account_deleted");
});
