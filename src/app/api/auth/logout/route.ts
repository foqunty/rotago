import { NextResponse } from "next/server";
import { store } from "@/lib/store";
import { clearOwner, getOwnerHash, hashIp } from "@/lib/session";

/** Sign out: this browser forgets the account (its plans stay in the account for the next sign-in). */
export async function POST(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(req.url).host) return NextResponse.json({ error: "forbidden" }, { status: 403 }); // no forced sign-out from other sites
  const owner = await getOwnerHash();
  if (owner) for (const userId of await store.authUsers(owner)) {
    await store.addAuthLog({ at: new Date().toISOString(), userId, ownerHash: owner, event: "logout", ipHash: hashIp(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null), userAgent: req.headers.get("user-agent")?.slice(0, 160) ?? null });
  }
  await clearOwner();
  return NextResponse.json({ ok: true });
}
