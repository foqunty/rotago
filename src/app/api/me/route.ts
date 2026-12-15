import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { clearOwner, getOwnerHash } from "@/lib/session";

export async function DELETE() {
  const owner = await getOwnerHash();
  const deleted = owner ? store.deleteOwner(owner) : 0;
  await clearOwner();
  return NextResponse.json({ deletedTrips: deleted });
}
