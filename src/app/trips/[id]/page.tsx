import { notFound } from "next/navigation";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual, validShareKey } from "@/lib/session";
import { hasGroup } from "@/lib/packages";
import TripClient from "./TripClient";

// A missing (or someone else's) trip answers 404, the same rule as the API; the page itself loads on the client.
export default async function TripPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { id } = await props.params;
  let missing = false, shared: string | undefined;
  const k = (await props.searchParams).k;
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip(id);
    if (trip && hasGroup(trip.packageId) && validShareKey(trip.id, k)) shared = k;
    missing = !trip || ((!owner || !safeEqual(trip.ownerHash, owner)) && !(hasGroup(trip.packageId) && validShareKey(trip.id, k))); // a group share link opens it read only
  } catch { if (typeof k === "string" && /^[a-f0-9]{32}$/.test(k)) shared = k; /* store down: the client shows its own "couldn't load" message and the API checks the key once it is back */ }
  if (missing) notFound();
  return <TripClient params={props.params} k={shared} />;
}
