"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/LangProvider";
import { ACCOUNT_KEY, googleLoginOn, supabaseBrowser } from "@/lib/supabase-browser";
import { track } from "@/lib/client";

/** "Google ile devam et": plans follow the account to any device. Signed in: shows the email and a sign-out button. */
export function GoogleLogin({ className = "" }: { className?: string }) {
  const t = useT();
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { setEmail(localStorage.getItem(ACCOUNT_KEY)); }, []);
  if (!googleLoginOn) return null;
  if (email) return (
    <div className={`text-sm ${className}`}>
      <p>{t("Google hesabınla giriş yaptın:", "Signed in with Google:")} <strong>{email}</strong>. {t("Planların bu hesaba bağlı; başka cihazda da giriş yapınca görünür.", "Your plans are tied to this account and show up when you sign in on another device.")}</p>
      <button className="mt-2 underline min-h-11" disabled={busy} onClick={async () => {
        setBusy(true);
        // Not signed out on the server (offline, error): say so instead of looking signed out on a shared device.
        const r = await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
        if (!r?.ok) { setBusy(false); setErr(t("Çıkış yapılamadı. İnternet bağlantını kontrol edip tekrar dene.", "Couldn’t sign out. Check your connection and try again.")); return; }
        // Offline copies of the account's plans (with their recovery links) must not stay for the next person on this device.
        if ("caches" in window) await caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rotago-")).map((k) => caches.delete(k)))).catch(() => {});
        localStorage.removeItem(ACCOUNT_KEY); localStorage.setItem("rg_trips", "[]");
        location.href = "/";
      }}>{t("Çıkış yap", "Sign out")}</button>
      {err && <p role="alert" className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  );
  return (
    <div className={className}>
      <button className="btn btn-ghost" disabled={busy} onClick={async () => {
        setBusy(true); setErr(""); track("login_started");
        const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/auth/callback`, queryParams: { prompt: "select_account" } } });
        if (error) { setBusy(false); setErr(t("Google girişi başlatılamadı. Tekrar dene.", "Couldn’t start Google sign-in. Try again.")); }
      }}>
        <svg aria-hidden width="18" height="18" viewBox="0 0 48 48" className="mr-2"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>
        {t("Google ile devam et", "Continue with Google")}
      </button>
      <p className="mt-1 text-xs text-muted">{t("Planların hesabına bağlanır, telefonu değiştirsen de kaybolmaz. Yalnız e-posta adresin alınır.", "Your plans are tied to your account, so a new phone won’t lose them. Only your email is used.")}</p>
      {err && <p role="alert" className="mt-1 text-sm text-red-700">{err}</p>}
    </div>
  );
}
