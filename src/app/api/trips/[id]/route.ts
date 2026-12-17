import { getLang } from "@/lib/lang-server";
import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { getOwnerHash, recoverKey, safeEqual, shareKey, validShareKey } from "@/lib/session";
import { hasFull, hasGroup } from "@/lib/packages";
import { tripView } from "@/lib/view";
import { isSandbox } from "@/lib/iyzico";
import { refundable, settle, settleIfPaid } from "@/lib/settle";
import { isDemo } from "@/lib/demo";

export async function GET(req: Request, ctx: RouteContext<"/api/trips/[id]">) {
  const { id } = await ctx.params;
  const owner = await getOwnerHash();
  let trip = await store.getTrip(id);
  // Group package share link: read only, no payment state, no owner actions (those routes still check the owner cookie).
  if (trip && !(owner && safeEqual(trip.ownerHash, owner)) && hasGroup(trip.packageId) && validShareKey(trip.id, new URL(req.url).searchParams.get("k"))) {
    return NextResponse.json({ ...tripView(trip, await getLang()), shared: true }, { headers: { "Cache-Control": "private, no-store" } });
  }
  // Same answer for "missing" and "not yours", so ids can't be probed.
  if (!trip || !owner || !safeEqual(trip.ownerHash, owner)) return NextResponse.json({ error: (await getLang()) === "en" ? "Not found." : "Bulunamadı." }, { status: 404 });
  // A payment iyzico hadn't confirmed yet: ask again on every visit, so a charged card unlocks without waiting for a webhook.
  const unsure = trip.packageId === "tam-takvim" ? null : await store.uncertainOrder(trip.id);
  // At most 4 s: a hanging iyzico call must never keep a paid plan from loading.
  // A page still open: the buyer may have paid and closed the tab before returning, with no webhook yet.
  const open = unsure ? null : (await Promise.all(["tam", "tam-takvim"].map((k) => store.openOrder(trip!.id, k)))).find((o) => o?.status === "pending" && o.token);
  // A page older than the 25-minute reuse window is still a card that may have been charged: ask about the newest one too.
  const stale = unsure || open ? null : (await store.pendingTokens(trip.id))[0];
  const check = unsure?.token ? settle(unsure.token) : open?.token ? settleIfPaid(open.token, open.id) : stale?.token ? settleIfPaid(stale.token, stale.id) : null;
  if (check) { await Promise.race([check.catch(() => {}), new Promise((r) => setTimeout(r, 4000))]); const fresh = await store.getTrip(id); if (!fresh) return NextResponse.json({ error: await getLang() === "en" ? "Plan not found." : "Plan bulunamadı." }, { status: 404 }); trip = fresh; } // deleted meanwhile: never hand back (or cache offline) the old copy
  // Demo view (admin cookie, owner's own plan only): every day on screen, nothing stored; paid routes still check the real package.
  if (!hasFull(trip.packageId) && await isDemo()) return NextResponse.json({ ...tripView({ ...trip, packageId: "tam" }, await getLang()), demo: true }, { headers: { "Cache-Control": "private, no-store" } });
  return NextResponse.json({ ...tripView(trip, await getLang()), sandbox: isSandbox(), refundable: await refundable(trip.id), ...(hasGroup(trip.packageId) ? { shareKey: shareKey(trip.id) } : {}), ...(hasFull(trip.packageId) ? { recoverKey: recoverKey(trip.id, trip.ownerHash) } : {}) }, { headers: { "Cache-Control": "private, no-store" } });
}
