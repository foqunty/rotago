// One-time copy of the local .data/db.json into Supabase. Trips, orders and payment keys are upserted;
// events and feedback are appended, so run it once.
// Usage: node --env-file=.env.local scripts/import-db-json.mjs
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
const db = createClient(url, key, { auth: { persistSession: false } });
const src = JSON.parse(fs.readFileSync(process.env.DATA_FILE ?? ".data/db.json", "utf8"));
const must = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`); };

const trips = Object.values(src.trips ?? {}).map((t) => ({
  id: t.id, owner_hash: t.ownerHash, answers: t.answers, plan: t.plan, plan_en: t.planEn ?? null,
  package_id: t.packageId, consent: t.consent ?? null, created_at: t.createdAt,
}));
const orders = Object.values(src.orders ?? {}).map((o) => ({
  id: o.id, trip_id: o.tripId, owner_hash: o.ownerHash, package_id: o.packageId, amount_try: o.amountTRY, status: o.status,
  provider: o.provider ?? "iyzico", payment_id: o.paymentId ?? null, token: o.token ?? null, payment_page_url: o.paymentPageUrl ?? null,
  created_at: o.createdAt, paid_at: o.paidAt ?? null,
}));
const keys = Object.entries(src.processed ?? {}).map(([event_key, processed_at]) => {
  const o = orders.find((x) => x.payment_id && event_key === `payment:${x.payment_id}`);
  return o ? { event_key, order_id: o.id, processed_at } : null;
}).filter(Boolean);

if (trips.length) must(await db.from("trips").upsert(trips), "trips");
if (orders.length) must(await db.from("payment_orders").upsert(orders), "orders");
if (keys.length) must(await db.from("payment_events").upsert(keys), "payment_events");
for (let i = 0; i < (src.events ?? []).length; i += 500) {
  must(await db.from("analytics_events").insert(src.events.slice(i, i + 500).map((e) => ({ name: e.name, sid: e.sid, at: e.at, props: e.props ?? null }))), "events");
}
if (src.feedback?.length) must(await db.from("feedback").insert(src.feedback), "feedback");
console.log(`imported trips=${trips.length} orders=${orders.length} keys=${keys.length} events=${src.events?.length ?? 0} feedback=${src.feedback?.length ?? 0}`);
