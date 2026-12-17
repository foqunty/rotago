import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { Answers, Plan } from "./types";
import { supabaseStore, supabaseConfigured } from "./store-supabase";
import { PACKAGES, sumOnePerPackage } from "./packages";
import { OrderConflict } from "./order-conflict";

// Local fallback: single JSON file, for development without Supabase. Production requires Supabase (see bottom).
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
const STALE_PENDING_MS = 30 * 60_000; // iyzico's payment page is gone by then; also the uncertain-result hold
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
export interface AuthLogRow { at: string; userId: string; ownerHash: string; event: "login" | "signup" | "logout" | "account_deleted"; ipHash: string | null; userAgent: string | null }
export interface EventRow { name: string; at: string; sid: string; props?: Record<string, string | number | boolean> }
interface DB {
  trips: Record<string, Trip>;
  orders: Record<string, Order>;
  processed: Record<string, string>; // idempotency keys for payment events
  events: EventRow[];
  feedback: { at: string; message: string }[];
  authLog?: AuthLogRow[];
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

const fileStore = {
  getTrip: (id: string) => {
    const t = Object.hasOwn(load().trips, id) ? load().trips[id] : null;
    return t && Date.now() - Date.parse(t.createdAt) <= TRIP_TTL_MS ? t : null; // expired = gone, even before the next cleanup
  },
  /** Trips this browser created in the last 24h: free-preview quota so a plan can't be rebuilt day by day for free. */
  /** Ids of every live plan this owner has (a Google account's plans on any device). */
  ownerTrips: (ownerHash: string) => Object.values(load().trips).filter((t) => t.ownerHash === ownerHash).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((t) => t.id),
  recentTrips: (ownerHash: string) => Object.values(load().trips).filter((t) => t.ownerHash === ownerHash && Date.now() - Date.parse(t.createdAt) < 24 * 3600_000).length,
  /** Rewrites answers and plans only, and only if the package is still the one read before; false if a payment landed meanwhile. */
  /** Saves only if neither the package nor the answers changed since they were read: two tabs swapping at once can't erase each other's swap. */
  updatePlan: (id: string, answers: Trip["answers"], plan: Trip["plan"], planEn: Trip["planEn"], expectedPackage: Trip["packageId"], expectedAnswers: Trip["answers"]) => tx((db) => {
    const x = db.trips[id];
    if (!x || x.packageId !== expectedPackage || JSON.stringify(x.answers) !== JSON.stringify(expectedAnswers)) return false;
    Object.assign(x, { answers, plan, planEn });
    return true;
  }),
  /** max: the free-plan quota, checked and saved in one step (two parallel requests can't both take the last slot). false = over quota, not saved. */
  saveTrip: (t: Trip, max?: number) => tx((db) => {
    for (const [id, x] of Object.entries(db.trips)) if (Date.now() - Date.parse(x.createdAt) > TRIP_TTL_MS) delete db.trips[id];
    if (max != null && Object.values(db.trips).filter((x) => x.ownerHash === t.ownerHash && Date.now() - Date.parse(x.createdAt) < 24 * 3600_000).length >= max) return false;
    db.trips[t.id] = t;
    return true;
  }),
  getOrder: (id: string): Order | null => (Object.hasOwn(load().orders, id) ? load().orders[id] : null),
  getOrderByToken: (token: string) => Object.values(load().orders).find((o) => o.token === token) ?? null,
  saveOrder: (o: Order) => tx((db) => {
    if (o.status === "pending" && Object.values(db.orders).some((x) => x.id !== o.id && x.tripId === o.tripId && x.status === "pending")) throw new OrderConflict();
    db.orders[o.id] = o;
  }),
  /** Pending orders older than 30 minutes are abandoned: closed so they don't block a new checkout. */
  expireStalePending: (tripId: string) => tx((db) => {
    for (const o of Object.values(db.orders)) if (o.tripId === tripId && o.status === "pending" && Date.now() - Date.parse(o.createdAt) > STALE_PENDING_MS) o.status = "failed";
  }),
  /** Marks the order paid and unlocks the trip exactly once. Returns false if it was already processed. */
  grant: (orderId: string, paymentId: string, eventKey: string) =>
    tx((db) => {
      const o = db.orders[orderId];
      if (!o) return false as const;
      if (db.processed[eventKey] || o.status === "paid") return o.status === "paid" ? ("already" as const) : (false as const);
      const cur = db.trips[o.tripId]?.packageId; // same rule as grant_order: a second purchase of an open package goes to review
      const fullCalendarAfterTam = cur === "tam" && o.packageId === "tam-takvim" && o.amountTRY !== PACKAGES["tam-takvim"].priceTRY - PACKAGES.tam.priceTRY;
      if (cur === o.packageId || cur === "tam-takvim" || fullCalendarAfterTam) { o.status = "review"; o.paymentId = paymentId; return "duplicate" as const; }
      db.processed[eventKey] = new Date().toISOString();
      o.status = "paid";
      o.paymentId = paymentId;
      o.paidAt = new Date().toISOString();
      const t = db.trips[o.tripId];
      if (!t) { o.status = "review"; delete o.paidAt; return false as const; } // plan deleted while paying: a refund case, never an ordinary sale
      if (t.packageId !== "tam-takvim") t.packageId = o.packageId;
      return "new" as const;
    }),
  /** After a non-final failure the order can still be paid by a late verified success, but its payment page is not offered again. */
  retireCheckout: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o) delete o.paymentPageUrl; }),
  /** Adds iyzico's token and page to an order only if it is still pending and still this owner's: a deletion during checkout must not be undone. */
  attachCheckout: (orderId: string, ownerHash: string, token: string, paymentPageUrl: string) => tx((db) => {
    const o = db.orders[orderId];
    if (!o || o.status !== "pending" || o.ownerHash !== ownerHash) return false;
    o.token = token; o.paymentPageUrl = paymentPageUrl; return true;
  }),
  /** Pending orders with a token, newest first, whatever their age: a card charged on a page nobody came back from. */
  pendingTokens: (tripId: string) => Object.values(load().orders).filter((o) => o.tripId === tripId && o.status === "pending" && !!o.token)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt)).slice(0, 3),
  markReview: (orderId: string, paymentId?: string) => tx((db) => { const o = db.orders[orderId]; if (o && (o.status === "pending" || o.status === "failed")) { o.status = "review"; if (paymentId) o.paymentId = paymentId; } }), // a "failed" link that later charged must not be lost
  /** An open checkout for the same trip+package, so a double click cannot create two payable orders. iyzico tokens live 30 min. */
  openOrder: (tripId: string, packageId: string) =>
    Object.values(load().orders).find((o) => o.tripId === tripId && (o.packageId === packageId || o.status === "review")
      && (o.status === "review" /* blocks until resolved, however long (the page promises that) */ || (o.status === "pending" && !!o.paymentPageUrl && Date.now() - Date.parse(o.createdAt) < 25 * 60_000 /* reuse a link only while iyzico's 30-minute page has 5+ minutes left; every hold elsewhere is 30 */))) ?? null,
  /** Pending orders of a trip and package from the last 2 minutes that are being opened or are open (not retired), oldest first: two tabs clicking Pay at once. */
  recentPending: (tripId: string, packageId: string) => Object.values(load().orders)
    .filter((o) => o.tripId === tripId && o.packageId === packageId && o.status === "pending" && !(o.token && !o.paymentPageUrl) && Date.now() - Date.parse(o.createdAt) < 120_000)
    .sort((x, y) => x.createdAt.localeCompare(y.createdAt) || x.id.localeCompare(y.id)),
  /** Any checkout that can still be paid (being opened, open or unconfirmed): iyzico tokens live 30 minutes. */
  activeCheckout: (tripId: string) => Object.values(load().orders)
    .some((o) => o.tripId === tripId && o.status === "pending" && Date.now() - Date.parse(o.createdAt) < 30 * 60_000),
  /** A checkout whose result iyzico hasn't confirmed yet (retired after a transient answer) in the last 30 minutes: the card may have been charged. */
  uncertainOrder: (tripId: string) => Object.values(load().orders)
    .find((o) => o.tripId === tripId && o.status === "pending" && !!o.token && !o.paymentPageUrl && Date.now() - Date.parse(o.createdAt) < 30 * 60_000) ?? null,
  /** Sum of paid orders for a trip: what the plan's size is allowed to cost after payment. */
  paidOrders: (tripId: string) => Object.values(load().orders).filter((o) => o.tripId === tripId && o.status === "paid"),
  paidTotal: (tripId: string) => sumOnePerPackage(Object.values(load().orders).filter((o) => o.tripId === tripId && o.status === "paid")),
  failOrder: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o && (o.status === "pending" || o.status === "review")) o.status = "failed"; }),
  deleteOwner: (ownerHash: string, sid: string | null) =>
    tx((db) => {
      let n = 0;
      for (const [id, t] of Object.entries(db.trips)) if (t.ownerHash === ownerHash) { delete db.trips[id]; n++; }
      // Orders keep only package, amount, date and iyzico payment id for accounting; every link to the person or trip goes.
      for (const o of Object.values(db.orders)) if (o.ownerHash === ownerHash) {
        o.ownerHash = "silindi"; o.tripId = "silindi"; delete o.paymentPageUrl;
        if (o.status !== "pending" && o.status !== "review") delete o.token; // an open payment keeps its token so iyzico's callback can still settle it
      }
      if (sid) db.events = db.events.filter((e) => e.sid !== sid);
      return n;
    }),
  // Pruning drops old analytics only; refund requests are money owed and must survive a flood of events.
  addEvent: (e: EventRow) => tx((db) => { db.events.push(e); if (db.events.length > 50000) { const keep = db.events.slice(0, 10000).filter((x) => x.name === "refund_requested"); db.events.splice(0, 10000, ...keep); } }),
  refundRequests: () => load().events.filter((e) => e.name === "refund_requested"),
  events: () => load().events,
  /** Recovery link: the trip and its orders move to the browser that opened it, only if the owner is still the one the link was made for. */
  transferTrip: (id: string, from: string, to: string) => tx((db) => {
    const x = db.trips[id];
    if (!x || x.ownerHash !== from) return false;
    x.ownerHash = to;
    for (const o of Object.values(db.orders)) if (o.tripId === id && o.ownerHash === from) o.ownerHash = to;
    return true;
  }),
  addFeedback: (message: string) => tx((db) => void db.feedback.push({ at: new Date().toISOString(), message })),
  feedback: () => load().feedback,
  /** Sign-in log (Google accounts), kept 2 years. */
  addAuthLog: (r: AuthLogRow) => tx((db) => { const cut = Date.now() - 730 * 864e5; db.authLog = [...(db.authLog ?? []).filter((x) => Date.parse(x.at) >= cut), r]; }),
  /** Auth users that ever signed in with this owner (for deleting the account with the data). */
  authUsers: (ownerHash: string) => [...new Set((load().authLog ?? []).filter((r) => r.ownerHash === ownerHash).map((r) => r.userId))],
  authLog: (userId: string) => (load().authLog ?? []).filter((r) => r.userId === userId),
};

// Every method async so the Supabase backend is a drop-in. Picked once from env; in production a missing
// Supabase config throws instead of silently writing to a file that Vercel would lose.
type Async<T> = { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<Awaited<R>> : never };
export type Store = Async<typeof fileStore>;

function pickStore(): Store {
  if (supabaseConfigured()) return supabaseStore;
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_FILE_STORE !== "1") {
    throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY). Refusing to use the local file store in production.");
  }
  return Object.fromEntries(Object.entries(fileStore).map(([k, f]) => [k, async (...a: unknown[]) => (f as (...x: unknown[]) => unknown)(...a)])) as Store;
}
let current: Store | null = null; // picked on first use, so `next build` (no runtime env) can import this file
export const store: Store = new Proxy({} as Store, { get: (_, k) => (current ??= pickStore())[k as keyof Store] });
export const storeBackend = () => (supabaseConfigured() ? "supabase" : "file");
