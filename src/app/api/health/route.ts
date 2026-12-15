import { NextResponse } from "next/server";
import { store, storeBackend } from "@/lib/store";
import { paymentsEnabled } from "@/lib/iyzico";

export const dynamic = "force-dynamic";

/** For uptime checks after deploy: is the app up and can it reach its database. No secrets or error details. */
export async function GET() {
  let db = true;
  try { await store.getTrip("00000000-0000-0000-0000-000000000000"); } catch { db = false; }
  return NextResponse.json({ ok: db, store: storeBackend(), db, payments: paymentsEnabled(), version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local" }, { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
