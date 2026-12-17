import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { clearOwner, getOwnerHash, hashIp } from "@/lib/session";
import { deleteAuthUser, googleLoginReady } from "@/lib/google-auth";

export async function DELETE(req: Request) {
  const body = await req.json().catch(() => null);
  const sid = typeof body?.sid === "string" && /^[0-9a-f-]{36}$/.test(body.sid) ? body.sid : null;
  const owner = await getOwnerHash();
  // A Google account linked to this browser is deleted too (the sign-in log keeps the deletion, as the privacy page says).
  const users = owner && googleLoginReady() ? await store.authUsers(owner) : []; // off until the auth_log table exists
  for (const userId of users) await deleteAuthUser(userId);
  const deleted = owner || sid ? await store.deleteOwner(owner ?? "", sid) : 0;
  for (const userId of users) await store.addAuthLog({ at: new Date().toISOString(), userId, ownerHash: owner!, event: "account_deleted", ipHash: hashIp(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null), userAgent: null });
  await clearOwner();
  return NextResponse.json({ deletedTrips: deleted });
}
