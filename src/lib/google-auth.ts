import "server-only";
import { createClient } from "@supabase/supabase-js";

export const googleLoginReady = () => process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1" && !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.SUPABASE_SECRET_KEY;
const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

/** A Supabase access token from the Google sign-in, checked with Supabase itself: only a Google user with a verified email passes. */
export async function verifyGoogleUser(accessToken: string): Promise<{ id: string; email: string; isNew: boolean } | null> {
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(accessToken) || accessToken.length > 4096) return null;
  const { data, error } = await admin().auth.getUser(accessToken);
  const u = data?.user;
  if (error || !u?.email || !u.email_confirmed_at) return null;
  if (!(u.app_metadata?.providers ?? [u.app_metadata?.provider]).includes("google")) return null;
  const isNew = !!u.created_at && Date.now() - Date.parse(u.created_at) < 10 * 60_000 && (!u.last_sign_in_at || Date.parse(u.last_sign_in_at) - Date.parse(u.created_at) < 60_000);
  return { id: u.id, email: u.email, isNew };
}

export async function deleteAuthUser(userId: string) {
  const { error } = await admin().auth.admin.deleteUser(userId);
  if (error && !/not.?found/i.test(error.message)) throw new Error("Supabase auth: " + error.message);
}
