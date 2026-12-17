"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useT } from "@/components/LangProvider";
import { ACCOUNT_KEY, supabaseBrowser } from "@/lib/supabase-browser";
import { track } from "@/lib/client";

/** Back from Google: exchange the one-time code (PKCE), hand the token to our server once, then forget the Supabase session. */
export default function AuthCallback() {
  const t = useT();
  const [err, setErr] = useState("");
  useEffect(() => {
    const code = new URLSearchParams(location.search).get("code");
    history.replaceState(null, "", "/auth/callback");
    (async () => {
      const sb = supabaseBrowser();
      const { data, error } = code ? await sb.auth.exchangeCodeForSession(code) : { data: null, error: new Error("no code") };
      const token = data?.session?.access_token;
      await sb.auth.signOut({ scope: "local" }).catch(() => {});
      if (error || !token) throw new Error("exchange");
      const r = await fetch("/api/auth/google", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accessToken: token }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "server");
      localStorage.setItem(ACCOUNT_KEY, j.email);
      let mine: string[] = [];
      try { mine = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); } catch {}
      localStorage.setItem("rg_trips", JSON.stringify([...new Set([...(j.trips as string[]), ...mine])]));
      track("login_completed");
      const back = localStorage.getItem("rg_after_login"); localStorage.removeItem("rg_after_login");
      location.replace(back && /^\/onboarding(\?s=\d+)?$/.test(back) ? back : "/trips"); // only our own wizard page: no open redirect
    })().catch((e: Error) => setErr(e.message && !["exchange", "server"].includes(e.message) ? e.message : t("Giriş tamamlanamadı. Tekrar dene.", "Sign-in didn’t complete. Try again.")));
  }, [t]);
  return (
    <div className="mx-auto max-w-md px-5 pt-16 text-center" aria-live="polite">
      {err ? <><p role="alert" className="font-semibold">{err}</p><Link className="btn btn-primary mt-4" href="/trips">{t("Rotalarıma dön", "Back to my trips")}</Link></>
        : <p>{t("Google ile giriş yapılıyor…", "Signing in with Google…")}</p>}
    </div>
  );
}
