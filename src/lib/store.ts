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
  createdAt: string;
  packageId: PackageId | null;
}
export type PackageId = "tam" | "tam-takvim";
export interface Order {
  id: string;
  tripId: string;
  ownerHash: string;
  packageId: PackageId;
  amountTRY: number;
  status: "pending" | "paid" | "failed";
  provider: "iyzico";
  paymentId?: string;
  token?: string;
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
  getTrip: (id: string) => load().trips[id] ?? null,
  saveTrip: (t: Trip) => tx((db) => void (db.trips[t.id] = t)),
  getOrder: (id: string) => load().orders[id] ?? null,
  getOrderByToken: (token: string) => Object.values(load().orders).find((o) => o.token === token) ?? null,
  saveOrder: (o: Order) => tx((db) => void (db.orders[o.id] = o)),
  /** Marks the order paid and unlocks the trip exactly once. Returns false if it was already processed. */
  grant: (orderId: string, paymentId: string, eventKey: string) =>
    tx((db) => {
      const o = db.orders[orderId];
      if (!o) return false;
      if (db.processed[eventKey] || o.status === "paid") return o.status === "paid";
      db.processed[eventKey] = new Date().toISOString();
      o.status = "paid";
      o.paymentId = paymentId;
      o.paidAt = new Date().toISOString();
      const t = db.trips[o.tripId];
      if (t && (t.packageId !== "tam-takvim")) t.packageId = o.packageId;
      return !!t;
    }),
  failOrder: (orderId: string) => tx((db) => { const o = db.orders[orderId]; if (o && o.status === "pending") o.status = "failed"; }),
  deleteOwner: (ownerHash: string) =>
    tx((db) => {
      let n = 0;
      for (const [id, t] of Object.entries(db.trips)) if (t.ownerHash === ownerHash) { delete db.trips[id]; n++; }
      // Orders are kept without trip content for accounting; owner link is removed.
      for (const o of Object.values(db.orders)) if (o.ownerHash === ownerHash) o.ownerHash = "silindi";
      return n;
    }),
  addEvent: (e: EventRow) => tx((db) => { db.events.push(e); if (db.events.length > 50000) db.events.splice(0, 10000); }),
  events: () => load().events,
  addFeedback: (message: string) => tx((db) => void db.feedback.push({ at: new Date().toISOString(), message })),
  feedback: () => load().feedback,
};
