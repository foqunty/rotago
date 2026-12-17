import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AuthLogRow, EventRow, Order, Store, Trip } from "./store";
import { sumOnePerPackage } from "./packages";
import { OrderConflict } from "./order-conflict";

// Server-only client with the secret key. Tables have RLS on and no public policies, so this is the only way in.
export const supabaseConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
let client: SupabaseClient | null = null;
const db = () => (client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
}));

const TRIP_TTL_MS = 90 * 24 * 3600_000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

/** Any Supabase error is thrown: callers return 500, nothing falls back to other data. */
function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`Supabase: ${r.error.message}`);
  return r.data;
}

type TripRow = { id: string; owner_hash: string; answers: Trip["answers"]; plan: Trip["plan"]; plan_en: Trip["plan"] | null; package_id: Trip["packageId"]; consent: Trip["consent"] | null; created_at: string };
const toTrip = (r: TripRow): Trip => ({
  id: r.id, ownerHash: r.owner_hash, answers: r.answers, plan: r.plan, planEn: r.plan_en ?? undefined,
  packageId: r.package_id, consent: r.consent ?? undefined, createdAt: r.created_at,
});
type OrderRow = { id: string; trip_id: string; owner_hash: string; package_id: Order["packageId"]; amount_try: number | string; status: Order["status"]; provider: "iyzico"; payment_id: string | null; token: string | null; payment_page_url: string | null; created_at: string; paid_at: string | null };
const toOrder = (r: OrderRow): Order => ({
  id: r.id, tripId: r.trip_id, ownerHash: r.owner_hash, packageId: r.package_id, amountTRY: Number(r.amount_try), status: r.status,
  provider: r.provider, paymentId: r.payment_id ?? undefined, token: r.token ?? undefined, paymentPageUrl: r.payment_page_url ?? undefined,
  createdAt: r.created_at, paidAt: r.paid_at ?? undefined,
});
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const supabaseStore: Store = {
  async getTrip(id) {
    if (!UUID.test(id)) return null; // uuid column: a malformed id would be a query error, not "not found"
    const r = must(await db().from("trips").select("*").eq("id", id).gte("created_at", ago(TRIP_TTL_MS)).maybeSingle());
    return r ? toTrip(r as TripRow) : null;
  },
  async ownerTrips(ownerHash) {
    const rows = must(await db().from("trips").select("id").eq("owner_hash", ownerHash).gte("created_at", ago(TRIP_TTL_MS)).order("created_at", { ascending: false }).limit(200)) as { id: string }[];
    return rows.map((r) => r.id);
  },
  async recentTrips(ownerHash) {
    const r = await db().from("trips").select("id", { count: "exact", head: true }).eq("owner_hash", ownerHash).gte("created_at", ago(24 * 3600_000));
    if (r.error) throw new Error(`Supabase: ${r.error.message}`);
    return r.count ?? 0;
  },
  async transferTrip(id, from, to) {
    const rows = must(await db().from("trips").update({ owner_hash: to }).eq("id", id).eq("owner_hash", from).select("id"));
    if ((rows ?? []).length !== 1) return false;
    must(await db().from("payment_orders").update({ owner_hash: to }).eq("trip_id", id).eq("owner_hash", from)); // refunds check the order's owner too
    return true;
  },
  async updatePlan(id, answers, plan, planEn, expectedPackage, expectedAnswers) {
    const q = db().from("trips").update({ answers, plan, plan_en: planEn ?? null }).eq("id", id).eq("answers", JSON.stringify(expectedAnswers)); // jsonb equality
    const rows = must(await (expectedPackage ? q.eq("package_id", expectedPackage) : q.is("package_id", null)).select("id"));
    return (rows ?? []).length === 1;
  },
  async saveTrip(t, max) {
    const sweep = Promise.resolve(db().from("trips").delete().lt("created_at", ago(TRIP_TTL_MS))).then(must); // old plans go in parallel with the save: different rows
    sweep.catch(() => {}); // awaited below
    const row = {
      id: t.id, owner_hash: t.ownerHash, answers: t.answers, plan: t.plan, plan_en: t.planEn ?? null,
      package_id: t.packageId, consent: t.consent ?? null, created_at: t.createdAt,
    };
    if (max != null) {
      // Quota check and insert under one per-browser lock (migration 20261218).
      const r = await db().rpc("insert_trip_capped", { p_row: row, p_max: max });
      await sweep;
      if (!r.error) return r.data === true;
      if (r.error.code !== "PGRST202") throw new Error(`Supabase: ${r.error.message}`);
      // shortcut: migration not applied yet, so save then recount (the later of two racing plans takes itself back; a rare
      // interleaving can still let a 4th through). Goes away once 20261218 is applied.
      must(await db().from("trips").upsert(row));
      const c = await db().from("trips").select("id", { count: "exact", head: true }).eq("owner_hash", t.ownerHash).gte("created_at", ago(24 * 3600_000)).lte("created_at", t.createdAt);
      if (!c.error && (c.count ?? 0) > max) { must(await db().from("trips").delete().eq("id", t.id)); return false; }
      return true; // a failed recount keeps the plan: better one plan too many than a lost one
    }
    must(await db().from("trips").upsert(row));
    await sweep;
    return true;
  },
  async getOrder(id) {
    if (!UUID.test(id)) return null;
    const r = must(await db().from("payment_orders").select("*").eq("id", id).maybeSingle());
    return r ? toOrder(r as OrderRow) : null;
  },
  async getOrderByToken(token) {
    const r = must(await db().from("payment_orders").select("*").eq("token", token).maybeSingle());
    return r ? toOrder(r as OrderRow) : null;
  },
  async saveOrder(o) {
    const r = await db().from("payment_orders").upsert({
      id: o.id, trip_id: o.tripId, owner_hash: o.ownerHash, package_id: o.packageId, amount_try: o.amountTRY, status: o.status,
      provider: o.provider, payment_id: o.paymentId ?? null, token: o.token ?? null, payment_page_url: o.paymentPageUrl ?? null,
      created_at: o.createdAt, paid_at: o.paidAt ?? null,
    });
    if (r.error?.code === "23505" && r.error.message.includes("orders_one_pending_per_trip")) throw new OrderConflict();
    must(r);
  },
  async grant(orderId, paymentId, eventKey) {
    // Atomic in Postgres (row lock + unique event key): safe when callback and webhook arrive together.
    const r = must(await db().rpc("grant_order", { p_order_id: orderId, p_payment_id: paymentId, p_event_key: eventKey })) as string;
    return r === "new" ? ("new" as const) : r === "already" ? ("already" as const) : r === "duplicate" ? ("duplicate" as const) : (false as const);
  },
  async attachCheckout(orderId, ownerHash, token, paymentPageUrl) {
    const rows = must(await db().from("payment_orders").update({ token, payment_page_url: paymentPageUrl }).eq("id", orderId).eq("owner_hash", ownerHash).eq("status", "pending").select("id")) as { id: string }[];
    return rows.length > 0;
  },
  async pendingTokens(tripId) {
    const rows = must(await db().from("payment_orders").select("*").eq("trip_id", tripId).eq("status", "pending").not("token", "is", null).order("created_at", { ascending: false }).limit(3)) as OrderRow[];
    return rows.map(toOrder);
  },
  async retireCheckout(orderId) {
    must(await db().from("payment_orders").update({ payment_page_url: null }).eq("id", orderId));
  },
  async markReview(orderId, paymentId) {
    must(await db().from("payment_orders").update({ status: "review", ...(paymentId ? { payment_id: paymentId } : {}) }).eq("id", orderId).in("status", ["pending", "failed"])); // a "failed" link that later charged must not be lost
  },
  async openOrder(tripId, packageId) {
    // No age limit for review: it blocks a new charge until resolved, however long (the failed page promises that).
    const rows = must(await db().from("payment_orders").select("*").eq("trip_id", tripId).in("status", ["pending", "review"])
      .order("created_at", { ascending: false })) as OrderRow[];
    const o = rows.map(toOrder).find((o) => (o.packageId === packageId || o.status === "review")
      && ((o.status === "review") || (o.status === "pending" && !!o.paymentPageUrl && Date.now() - Date.parse(o.createdAt) < 25 * 60_000 /* reuse a link only while iyzico's 30-minute page has 5+ minutes left; every hold elsewhere is 30 */)));
    return o ?? null;
  },
  async recentPending(tripId, packageId) {
    const rows = must(await db().from("payment_orders").select("*").eq("trip_id", tripId).eq("package_id", packageId).eq("status", "pending")
      .gte("created_at", ago(120_000)).order("created_at", { ascending: true }).order("id", { ascending: true })) as OrderRow[];
    return rows.map(toOrder).filter((o) => !(o.token && !o.paymentPageUrl)); // retired checkouts don't count
  },
  async activeCheckout(tripId) {
    const rows = must(await db().from("payment_orders").select("id").eq("trip_id", tripId).eq("status", "pending").gte("created_at", ago(30 * 60_000)).limit(1)) as { id: string }[];
    return rows.length > 0;
  },
  async uncertainOrder(tripId) {
    const rows = must(await db().from("payment_orders").select("*").eq("trip_id", tripId).eq("status", "pending")
      .not("token", "is", null).is("payment_page_url", null).gte("created_at", ago(30 * 60_000)).limit(1)) as OrderRow[];
    return rows[0] ? toOrder(rows[0]) : null;
  },
  async paidOrders(tripId) {
    const rows = must(await db().from("payment_orders").select("*").eq("trip_id", tripId).eq("status", "paid")) as OrderRow[];
    return rows.map(toOrder);
  },
  async paidTotal(tripId) {
    const rows = must(await db().from("payment_orders").select("package_id, amount_try").eq("trip_id", tripId).eq("status", "paid")) as { package_id: string; amount_try: number | string }[];
    return sumOnePerPackage(rows.map((r) => ({ packageId: r.package_id, amountTRY: Number(r.amount_try) })));
  },
  async expireStalePending(tripId) {
    must(await db().from("payment_orders").update({ status: "failed" }).eq("trip_id", tripId).eq("status", "pending").lt("created_at", ago(30 * 60_000)));
  },
  async failOrder(orderId) {
    must(await db().from("payment_orders").update({ status: "failed" }).eq("id", orderId).in("status", ["pending", "review"]));
  },
  async deleteOwner(ownerHash, sid) {
    return must(await db().rpc("delete_owner", { p_owner: ownerHash, p_sid: sid })) as number;
  },
  async addAuthLog(r: AuthLogRow) {
    must(await db().from("auth_log").insert({ at: r.at, user_id: r.userId, owner_hash: r.ownerHash, event: r.event, ip_hash: r.ipHash, user_agent: r.userAgent }));
    must(await db().from("auth_log").delete().lt("at", ago(730 * 24 * 3600_000))); // kept 2 years (privacy page)
  },
  async authUsers(ownerHash: string) {
    const rows = must(await db().from("auth_log").select("user_id").eq("owner_hash", ownerHash)) as { user_id: string }[];
    return [...new Set(rows.map((r) => r.user_id))];
  },
  async authLog(userId: string) {
    const rows = must(await db().from("auth_log").select("at, user_id, owner_hash, event, ip_hash, user_agent").eq("user_id", userId).order("at")) as { at: string; user_id: string; owner_hash: string; event: AuthLogRow["event"]; ip_hash: string | null; user_agent: string | null }[];
    return rows.map((r) => ({ at: r.at, userId: r.user_id, ownerHash: r.owner_hash, event: r.event, ipHash: r.ip_hash, userAgent: r.user_agent }));
  },
  async addEvent(e) {
    must(await db().from("analytics_events").insert({ name: e.name, sid: e.sid, at: e.at, props: e.props ?? null }));
  },
  async refundRequests() {
    // Own query by name, no row cap from the newest-20k window: client events can't push these out of sight.
    return must(await db().from("analytics_events").select("name, sid, at, props").eq("name", "refund_requested").order("at", { ascending: true })) as EventRow[];
  },
  async events() {
    // PostgREST returns at most 1000 rows per request; page through the newest 20k for the stats page.
    const out: EventRow[] = [];
    for (let from = 0; from < 20000; from += 1000) {
      const page = must(await db().from("analytics_events").select("name, sid, at, props").order("at", { ascending: false }).range(from, from + 999)) as EventRow[];
      out.push(...page);
      if (page.length < 1000) break;
    }
    return out.reverse(); // oldest first, like the file store
  },
  async addFeedback(message) {
    must(await db().from("feedback").insert({ message }));
  },
  async feedback() {
    return (must(await db().from("feedback").select("at, message").order("at", { ascending: false }).limit(1000)) as { at: string; message: string }[]).reverse(); // newest 1000, oldest first
  },
};
