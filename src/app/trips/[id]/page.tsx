import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pick } from "@/lib/lang";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasFull, hasGroup } from "@/lib/packages";
import { eurTry } from "@/lib/fx";
import { getLang } from "@/lib/lang-server";
import { provincePhoto } from "@/lib/province-photos";
import { photo } from "@/lib/photos";
import { tripView } from "@/lib/view";
import TripClient, { type StopPhoto } from "./TripClient";

// The tab says which trip it is, for its owner only; never indexed (a private plan).
export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const t = pick(await getLang());
  const robots = { index: false, follow: false };
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip((await props.params).id);
    if (trip && owner && safeEqual(trip.ownerHash, owner)) { const city = trip.answers.city ?? "İstanbul"; return { title: t(`${city} rotan · ${trip.answers.days} gün`, `Your ${city} trip · ${trip.answers.days} day${trip.answers.days === 1 ? "" : "s"}`), robots }; }
  } catch { /* store down: the generic title */ }
  return { title: t("Rotan", "Your trip"), robots };
}

// A missing (or someone else's) trip answers 404, the same rule as the API; the page itself loads on the client.
export default async function TripPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await props.params;
  let missing = false, shared: string | undefined, eur: number | undefined;
  const photos: Record<string, StopPhoto> = {};
  const k = (await props.searchParams).k;
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip(id);
    if (trip && hasGroup(trip.packageId) && validShareKey(trip.id, k)) shared = k;
    // euro hint on the price: only for a paywall an English reader or a foreign visitor will see (TCMB is cached 6 h)
    if (trip && !hasFull(trip.packageId) && (trip.answers.visitor === "foreign" || (await getLang()) === "en")) eur = (await eurTry())?.rate;
    // Commons photos of the stops the reader can see (locked days stay hidden); server-only list, so only these reach the client.
    // shortcut: a stop swapped in later shows no photo until the page reloads; the swap answer would need the same field.
    if (trip) for (const it of tripView(trip).days.flatMap((d) => d.items)) { if (it.kind === "meal") continue; const ph = provincePhoto(it.placeId), own = photo(it.placeId); if (ph) photos[it.placeId] = { src: ph.url, file: ph.file, page: ph.page, license: ph.license, licenseUrl: ph.licenseUrl ?? "", author: ph.author }; else if (own) photos[it.placeId] = own; }
    missing = !trip || ((!owner || !safeEqual(trip.ownerHash, owner)) && !(hasGroup(trip.packageId) && validShareKey(trip.id, k))); // a group share link opens it read only
  } catch { if (typeof k === "string" && /^[a-f0-9]{32}$/.test(k)) shared = k; /* store down: the client shows its own "couldn't load" message and the API checks the key once it is back */ }
  if (missing) notFound();
  return <TripClient params={props.params} k={shared} eur={eur} photos={photos} />;
}
