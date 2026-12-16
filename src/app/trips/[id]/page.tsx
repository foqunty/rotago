import { notFound } from "next/navigation";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import TripClient from "./TripClient";

// A missing (or someone else's) trip answers 404, the same rule as the API; the page itself loads on the client.
export default async function TripPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  let missing = false;
  try {
    const owner = await getOwnerHash(), trip = await store.getTrip(id);
    missing = !trip || !owner || !safeEqual(trip.ownerHash, owner);
  } catch { /* store down: the client shows its own "couldn't load" message */ }
  if (missing) notFound();
  return <TripClient params={props.params} />;
}
