import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { clearOwner, getOwnerHash, hashIp, sameOrigin } from "@/lib/session";
import { clientKey } from "@/lib/ratelimit";

/** Sign out: this browser forgets the account (its plans stay in the account for the next sign-in). */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "forbidden" }, { status: 403 }); // no forced sign-out from other sites
  const owner = await getOwnerHash();
  if (owner) for (const userId of await store.authUsers(owner)) {
    await store.addAuthLog({ at: new Date().toISOString(), userId, ownerHash: owner, event: "logout", ipHash: hashIp(clientKey(req)), userAgent: req.headers.get("user-agent")?.slice(0, 160) ?? null });
  }
  await clearOwner();
  return NextResponse.json({ ok: true });
}
