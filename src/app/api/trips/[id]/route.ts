import { getLang } from "@/lib/lang-server";
import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { tripView } from "@/lib/view";
import { isSandbox } from "@/lib/iyzico";

export async function GET(_req: Request, ctx: RouteContext<"/api/trips/[id]">) {
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  const trip = await store.getTrip(id);
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: "Bulunamadı." }, { status: 404 });
  return NextResponse.json({ ...tripView(trip, await getLang()), sandbox: isSandbox() }, { headers: { "Cache-Control": "private, no-store" } });
}
