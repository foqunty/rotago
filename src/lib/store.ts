import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Answers, Plan } from "./types";

// shortcut: single JSON file store; fine for local runs and one server. Move to Supabase before multi-instance deploys (Vercel).
const FILE = path.join(process.env.DATA_DIR ?? path.join(process.cwd(), ".data"), "db.json");

export interface Trip {
  id: string;
  ownerHash: string;
  answers: Answers;
  plan: Plan;
  /** Same plan with English texts; missing on trips created before the language option. */
  planEn?: Plan;
  createdAt: string;
  packageId: PackageId | null;
  consent?: { at: string; version: string };
}
const TRIP_TTL_MS = 90 * 24 * 3600_000; // same as the owner cookie: after that nobody could delete it, so we do
export type PackageId = "tam" | "tam-takvim";
export interface Order {
  id: string;
  tripId: string;
  ownerHash: string;
  packageId: PackageId;
  amountTRY: number;
  status: "pending" | "review" | "paid" | "failed";
  provider: "iyzico";
  paymentId?: string;
  token?: string;
  paymentPageUrl?: string;
  createdAt: string;
  paidAt?: string;
}
export interface EventRow { name: string; at: string; sid: string; props?: Record<string, string | number | boolean> }
interface DB {
  trips: Record<string, Trip>;
  orders: Record<string, Order>;
  processed: Record<string, string>; // idempotency keys for payment events
  events: EventRow[];
  feedback: { at: string; message: string }[];
}

function load(): DB {
  let raw: string;
  try {
    raw = fs.readFileSync(FILE, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { trips: {}, orders: {}, processed: {}, events: [], feedback: [] };
    throw e;
  }
  return JSON.parse(raw); // a corrupt file throws instead of being overwritten with an empty DB
}
function save(db: DB) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, FILE); // atomic replace: a crash never leaves a half-written file
}
function tx<T>(fn: (db: DB) => T): T {
  const db = load();
  const out = fn(db);
  save(db);
  return out;
}

export const store = {
  getTrip: (id: string) => {
    const t = Object.hasOwn(load().trips, id) ? load().trips[id] : null;
    return t && Date.now() - Date.parse(t.createdAt) <= TRIP_TTL_MS ? t : null; // expired = gone, even before the next cleanup
  },
  /** Trips this browser created in the last 24h: free-preview quota so a plan can't be rebuilt day by day for free. */
  recentTrips: (ownerHash: string) => Object.values(load().trips).filter((t) => t.ownerHash === ownerHash && Date.now() - Date.parse(t.createdAt) < 24 * 3600_000).length,
  saveTrip: (t: Trip) => tx((db) => {
    for (const [id, x] of Object.entries(db.trips)) if (Date.now() - Date.parse(x.createdAt) > TRIP_TTL_MS) delete db.trips[id];
    db.trips[t.id] = t;
  }),
  getOrder: (id: string) => load().orders[id] ?? null,
  getOrderByToken: (token: string) => Object.values(load().orders).find((o) => o.token === token) ?? null,
  saveOrder: (o: Order) => tx((db) => void (db.orders[o.id] = o)),
  /** Marks the order paid and unlocks the trip exactly once. Returns false if it was already processed. */
  grant: (orderId: string, paymentId: string, eventKey: string) =>
    tx((db) => {
      const o = db.orders[orderId];
      if (!o) return false as const;
      if (db.processed[eventKey] || o.status === "paid") return o.status === "paid" ? ("already" as const) : (false as const);
      db.processed[eventKey] = new Date().toISOString();
      o.status = "paid";
      o.paymentId = paymentId;
      o.paidAt = new Date().toISOString();
      const t = db.trips[o.tripId];
      if (t && (t.packageId !== "tam-takvim")) t.packageId = o.packageId;
      return t ? ("new" as const) : (false as const);
    }),
  /** After a non-final failure the order can still be paid by a late verified success, but its payment page is not offered again. */
  retireCheckout: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o) delete o.paymentPageUrl; }),
  markReview: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o && o.status === "pending") o.status = "review"; }),
  /** An open checkout for the same trip+package, so a double click cannot create two payable orders. iyzico tokens live 30 min. */
  openOrder: (tripId: string, packageId: string) =>
    Object.values(load().orders).find((o) => o.tripId === tripId && (o.packageId === packageId || o.status === "review")
      && ((o.status === "review" && Date.now() - Date.parse(o.createdAt) < 48 * 3600_000) || (o.status === "pending" && !!o.paymentPageUrl && Date.now() - Date.parse(o.createdAt) < 25 * 60_000))) ?? null,
  failOrder: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o && (o.status === "pending" || o.status === "review")) o.status = "failed"; }),
  deleteOwner: (ownerHash: string, sid: string | null) =>
    tx((db) => {
      let n = 0;
      for (const [id, t] of Object.entries(db.trips)) if (t.ownerHash === ownerHash) { delete db.trips[id]; n++; }
      // Orders keep only package, amount, date and iyzico payment id for accounting; every link to the person or trip goes.
      for (const o of Object.values(db.orders)) if (o.ownerHash === ownerHash) {
        o.ownerHash = "silindi"; o.tripId = "silindi"; delete o.token; delete o.paymentPageUrl;
      }
      if (sid) db.events = db.events.filter((e) => e.sid !== sid);
      return n;
    }),
  addEvent: (e: EventRow) => tx((db) => { db.events.push(e); if (db.events.length > 50000) db.events.splice(0, 10000); }),
  events: () => load().events,
  addFeedback: (message: string) => tx((db) => void db.feedback.push({ at: new Date().toISOString(), message })),
  feedback: () => load().feedback,
};
