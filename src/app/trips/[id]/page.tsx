import { notFound } from "next/navigation";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasFull, hasGroup } from "@/lib/packages";
import { eurTry } from "@/lib/fx";
import { getLang } from "@/lib/lang-server";
import TripClient from "./TripClient";

// A missing (or someone else's) trip answers 404, the same rule as the API; the page itself loads on the client.
export default async function TripPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await props.params;
  let missing = false, shared: string | undefined, eur: number | undefined;
  const k = (await props.searchParams).k;
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip(id);
    if (trip && hasGroup(trip.packageId) && validShareKey(trip.id, k)) shared = k;
    // euro hint on the price: only for a paywall an English reader or a foreign visitor will see (TCMB is cached 6 h)
    if (trip && !hasFull(trip.packageId) && (trip.answers.visitor === "foreign" || (await getLang()) === "en")) eur = (await eurTry())?.rate;
    missing = !trip || ((!owner || !safeEqual(trip.ownerHash, owner)) && !(hasGroup(trip.packageId) && validShareKey(trip.id, k))); // a group share link opens it read only
  } catch { if (typeof k === "string" && /^[a-f0-9]{32}$/.test(k)) shared = k; /* store down: the client shows its own "couldn't load" message and the API checks the key once it is back */ }
  if (missing) notFound();
  return <TripClient params={props.params} k={shared} eur={eur} />;
}
