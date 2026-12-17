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

const post = (body: unknown) => new Request("http://x/api/auth/google", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "1.2.3.4", origin: "http://x" }, body: JSON.stringify(body) });

test("Google sign-in: guest plans join the account, the account owns them on a new device, every event is logged", async () => {
  const { store } = await import("./store");
  const { hashOwner, accountToken } = await import("./session");
  const { POST } = await import("../app/api/auth/google/route");
  // A guest browser with one plan.
  jar.set("rg_owner", "a".repeat(64));
  const guest = hashOwner("a".repeat(64));
  await store.saveTrip({ id: "g1", ownerHash: guest, answers: {} as never, plan: { days: [] } as never, createdAt: new Date().toISOString(), packageId: null });
  expect((await POST(post({ accessToken: "bad.jwt.token" }))).status).toBe(401);
  // Another site posting its own valid token is refused before anything changes.
  const evil = new Request("http://x/api/auth/google", { method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example" }, body: JSON.stringify({ accessToken: "good.jwt.token" }) });
  expect((await POST(evil)).status).toBe(403);
  expect(jar.get("rg_owner")).toBe("a".repeat(64));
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

test("with accounts on, a guest can't create a plan (401 login), a signed-in account can", async () => {
  const { POST } = await import("../app/api/trips/route");
  const { accountToken } = await import("./session");
  const { store } = await import("./store");
  const sd = new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);
  const answers = { city: "İstanbul", startDate: sd, days: 1, people: 1, group: "solo", budgetTRY: 5000, stay: "unknown", transport: "public", visitor: "local", student: false, museumCard: false, interests: ["tarih"], foodLevel: 2, vegetarian: false, evening: false, walking: "medium", startTime: "09:00", pace: "normal", mustSee: [] };
  const req = () => new Request("http://x/api/trips", { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "9.9.9.9" }, body: JSON.stringify({ consent: true, answers }) });
  jar.set("rg_owner", "c".repeat(64));
  const g = await POST(req());
  expect(g.status).toBe(401);
  expect((await g.json()).login).toBe(true);
  const uid = "22222222-2222-2222-2222-222222222222";
  jar.set("rg_owner", accountToken(uid));
  const { hashOwner } = await import("./session");
  await store.addAuthLog({ at: new Date().toISOString(), userId: uid, ownerHash: hashOwner(accountToken(uid)), event: "signup", ipHash: null, userAgent: null });
  expect((await POST(req())).status).toBe(201);
});

test("Sign-in and sign-out: a malformed or 'null' Origin is refused (403, not a 500); the log's IP hash follows the proxy-set address, not a client-sent first hop", async () => {
  const { POST } = await import("../app/api/auth/google/route");
  const { POST: LOGOUT } = await import("../app/api/auth/logout/route");
  const { store } = await import("./store");
  const { hashIp } = await import("./session");
  for (const origin of ["null", "not a url"]) {
    expect((await POST(new Request("http://x/api/auth/google", { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify({ accessToken: "good.jwt.token" }) }))).status).toBe(403);
    expect((await LOGOUT(new Request("http://x/api/auth/logout", { method: "POST", headers: { origin } }))).status).toBe(403);
  }
  jar.delete("rg_owner");
  const r = await POST(new Request("http://x/api/auth/google", { method: "POST", headers: { "content-type": "application/json", origin: "http://x", "x-real-ip": "9.9.9.9", "x-forwarded-for": "6.6.6.6, 9.9.9.9" }, body: JSON.stringify({ accessToken: "good.jwt.token" }) }));
  expect(r.status).toBe(200);
  const log = await store.authLog("11111111-1111-1111-1111-111111111111");
  expect(log.at(-1)!.ipHash).toBe(hashIp("9.9.9.9"));
});
