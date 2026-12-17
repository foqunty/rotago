"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const googleLoginOn = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";
let c: SupabaseClient | null = null;
/** Browser client only for the Google sign-in redirect (PKCE). The session is not kept: our own httpOnly cookie is the login. */
export const supabaseBrowser = () => (c ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
  auth: { flowType: "pkce", persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "rg_sb_auth" },
}));
export const ACCOUNT_KEY = "rg_account"; // the signed-in email, shown on this device only
