import { getLang } from "@/lib/lang-server";
import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { tripView } from "@/lib/view";
import { isSandbox } from "@/lib/iyzico";
import { settle } from "@/lib/settle";

export async function GET(_req: Request, ctx: RouteContext<"/api/trips/[id]">) {
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  let trip = await store.getTrip(id);
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: "Bulunamadı." }, { status: 404 });
  // A payment iyzico hadn't confirmed yet: ask again on every visit, so a charged card unlocks without waiting for a webhook.
  const unsure = trip.packageId === "tam-takvim" ? null : await store.uncertainOrder(trip.id);
  // At most 4 s: a hanging iyzico call must never keep a paid plan from loading.
  if (unsure?.token) { await Promise.race([settle(unsure.token).catch(() => {}), new Promise((r) => setTimeout(r, 4000))]); trip = (await store.getTrip(id)) ?? trip; }
  return NextResponse.json({ ...tripView(trip, await getLang()), sandbox: isSandbox() }, { headers: { "Cache-Control": "private, no-store" } });
}
