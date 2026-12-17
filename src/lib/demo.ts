import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { safeEqual } from "./session";

// Demo view for the owner's presentations: unlocks the full plan on screen only. Nothing is written: no order, no package change.
export const DEMO_COOKIE = "rg_demo";
const demoToken = (key: string) => crypto.createHmac("sha256", process.env.APP_SECRET!).update("demo:" + key).digest("hex");
export const demoCookie = () => ({ name: DEMO_COOKIE, value: demoToken(process.env.ADMIN_KEY!), options: { httpOnly: true, sameSite: "strict" as const, secure: process.env.NODE_ENV === "production", maxAge: 8 * 3600, path: "/" } });
export async function isDemo() {
  const admin = process.env.ADMIN_KEY, c = (await cookies()).get(DEMO_COOKIE)?.value;
  return !!admin && !!c && safeEqual(c, demoToken(admin));
}
