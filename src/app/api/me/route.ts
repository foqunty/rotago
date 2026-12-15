import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { clearOwner, getOwnerHash } from "@/lib/session";

export async function DELETE(req: Request) {
  const body = await req.json().catch(() => null);
  const sid = typeof body?.sid === "string" && /^[0-9a-f-]{36}$/.test(body.sid) ? body.sid : null;
  const owner = await getOwnerHash();
  const deleted = owner || sid ? await store.deleteOwner(owner ?? "", sid) : 0;
  await clearOwner();
  return NextResponse.json({ deletedTrips: deleted });
}
