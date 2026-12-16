import { notFound } from "next/navigation";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasGroup } from "@/lib/packages";
import TripClient from "./TripClient";

// A missing (or someone else's) trip answers 404, the same rule as the API; the page itself loads on the client.
export default async function TripPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await props.params;
  let missing = false, shared: string | undefined;
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip(id);
    const k = (await props.searchParams).k;
    if (trip && hasGroup(trip.packageId) && validShareKey(trip.id, k)) shared = k;
    missing = !trip || ((!owner || !safeEqual(trip.ownerHash, owner)) && !(hasGroup(trip.packageId) && validShareKey(trip.id, k))); // a group share link opens it read only
  } catch { /* store down: the client shows its own "couldn't load" message */ }
  if (missing) notFound();
  return <TripClient params={props.params} k={shared} />;
}
