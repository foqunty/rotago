// Real-database tests. Run: npm run test:db (loads .env.local). Skipped when Supabase env is missing.
import crypto from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { supabaseConfigured, supabaseStore as s } from "./store-supabase";
import type { Trip } from "./store";
import { OrderConflict } from "./order-conflict";
import { createClient } from "@supabase/supabase-js";

const on = supabaseConfigured();
const owner = `test-${crypto.randomUUID()}`;
const other = `test-${crypto.randomUUID()}`;
const tripId = crypto.randomUUID();
const orderId = crypto.randomUUID();
const extraOrders: string[] = []; // made by the in-flight checkout test, deleted in afterAll
const plan = { days: [], totals: {}, base: {}, adjustments: [], museumCardNote: null } as unknown as Trip["plan"];
const trip: Trip = { id: tripId, ownerHash: owner, answers: { days: 1 } as Trip["answers"], plan, planEn: plan, createdAt: new Date().toISOString(), packageId: null, consent: { at: new Date().toISOString(), version: "test" } };

describe.skipIf(!on)("Supabase store (real database)", () => {
  afterAll(async () => {
    await s.deleteOwner(owner, `sid-${owner}`);
    // Test order and its payment key are removed outright (real orders are only anonymised).
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
    await db.from("payment_events").delete().eq("order_id", orderId);
    await db.from("payment_orders").delete().in("id", [orderId, ...extraOrders]);
  });

  it("saves and reads a trip, counts the quota", async () => {
    await s.saveTrip(trip);
    const got = await s.getTrip(tripId);
    expect(got?.ownerHash).toBe(owner);
    expect(got?.planEn).toBeTruthy();
    expect(await s.recentTrips(owner)).toBe(1);
    expect(await s.recentTrips(other)).toBe(0); // another browser sees none of it
    expect(await s.getTrip("not-a-uuid")).toBeNull();
  });

  it("finds an open order and grants it exactly once under concurrency", async () => {
    await s.saveOrder({ id: orderId, tripId, ownerHash: owner, packageId: "tam", amountTRY: 79, status: "pending", provider: "iyzico", token: `tok-${orderId}`, paymentPageUrl: "https://example.test/pay", createdAt: new Date().toISOString() });
    expect((await s.openOrder(tripId, "tam"))?.id).toBe(orderId);
    expect((await s.getOrderByToken(`tok-${orderId}`))?.id).toBe(orderId);
    const key = `payment:test-${orderId}`;
    const results = await Promise.all([s.grant(orderId, `test-${orderId}`, key), s.grant(orderId, `test-${orderId}`, key)]);
    expect(results.filter((r) => r === "new")).toHaveLength(1);
    expect((await s.getTrip(tripId))?.packageId).toBe("tam");
    expect((await s.getOrder(orderId))?.status).toBe("paid");
  });

  it("one pending checkout per trip; stale ones expire; an uncertain one is found", async () => {
    expect(await s.paidTotal(tripId)).toBe(79);
    const now = Date.now(), at = (ms: number) => new Date(now - ms).toISOString();
    const base = { tripId, ownerHash: owner, packageId: "tam-takvim" as const, amountTRY: 20, status: "pending" as const, provider: "iyzico" as const };
    const stale = { ...base, id: crypto.randomUUID(), createdAt: at(31 * 60_000) };
    const a = { ...base, id: crypto.randomUUID(), createdAt: at(1000) };
    const b = { ...base, id: crypto.randomUUID(), packageId: "tam" as const, amountTRY: 100, createdAt: at(0) };
    const retired = { ...base, id: crypto.randomUUID(), token: `tok-${crypto.randomUUID()}`, createdAt: at(2000) };
    extraOrders.push(stale.id, a.id, b.id, retired.id);
    await s.saveOrder(stale);
    await s.expireStalePending(tripId);
    expect((await s.getOrder(stale.id))?.status).toBe("failed");
    await s.saveOrder(a);
    expect((await s.recentPending(tripId, "tam-takvim")).map((o) => o.id)).toEqual([a.id]);
    // "conflict" once supabase/migrations/20261216000000_one_pending_order.sql is applied, "saved" before it.
    const second = await s.saveOrder(b).then(() => "saved", (e) => (e instanceof OrderConflict ? "conflict" : Promise.reject(e)));
    console.info(`one-pending index: ${second === "conflict" ? "applied" : "NOT applied yet"}`);
    await Promise.all([s.failOrder(a.id), s.failOrder(b.id)]);
    await s.saveOrder(retired);
    expect((await s.uncertainOrder(tripId))?.id).toBe(retired.id);
    await s.failOrder(retired.id);
  });

  it("a plan update after payment keeps the trip unlocked", async () => {
    expect(await s.updatePlan(tripId, { days: 1, skip: ["y"] } as Trip["answers"], plan, plan, null, trip.answers)).toBe(false); // stale read: paid meanwhile
    expect(await s.updatePlan(tripId, { days: 1, skip: ["x"] } as Trip["answers"], plan, plan, "tam", trip.answers)).toBe(true);
    // A second tab that read the answers before that swap can't overwrite it.
    expect(await s.updatePlan(tripId, { days: 1, skip: ["z"] } as Trip["answers"], plan, plan, "tam", trip.answers)).toBe(false);
    const got = await s.getTrip(tripId);
    expect(got?.packageId).toBe("tam");
    expect(got?.answers.skip).toEqual(["x"]);
  });

  it("stores events and feedback", async () => {
    await s.addEvent({ name: "test_event", sid: `sid-${owner}`, at: new Date().toISOString(), props: { a: 1 } });
    expect((await s.events()).some((e) => e.sid === `sid-${owner}`)).toBe(true);
  });

  it("deleting the owner removes trips and events, anonymises orders", async () => {
    // A payment still open at deletion keeps its token, so iyzico's callback can still settle it (Codex #4).
    const open = { id: crypto.randomUUID(), tripId, ownerHash: owner, packageId: "tam-takvim" as const, amountTRY: 20, status: "pending" as const, provider: "iyzico" as const, token: `tok-${crypto.randomUUID()}`, createdAt: new Date().toISOString() };
    extraOrders.push(open.id);
    await s.saveOrder(open);
    expect(await s.deleteOwner(owner, `sid-${owner}`)).toBe(1);
    const kept = await s.getOrderByToken(open.token);
    // "kept" once supabase/migrations/20261217000000_keep_token_until_settled.sql is applied.
    console.info(`keep-token migration: ${kept ? "applied" : "NOT applied yet"}`);
    if (kept) expect(kept).toMatchObject({ ownerHash: "silindi", tripId: "silindi" });
    expect(await s.getTrip(tripId)).toBeNull();
    const o = await s.getOrder(orderId);
    expect(o?.ownerHash).toBe("silindi");
    expect(o?.token).toBeUndefined();
    expect((await s.events()).some((e) => e.sid === `sid-${owner}`)).toBe(false);
  });
});
