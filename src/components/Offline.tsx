"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLang, useT } from "./LangProvider";

/** Registers the offline worker (production only) and says when the page is a saved copy. */
export function Offline() {
  const t = useT();
  const [offline, setOffline] = useState(false);
  const path = usePathname();
  const lang = useLang();
  // Keep a copy of the page just opened (a plan opened from the wizard comes by in-app navigation, which the worker doesn't see).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || !navigator.onLine) return;
    const assets = performance.getEntriesByType("resource").map((x) => new URL(x.name).pathname).filter((p) => p.startsWith("/_next/static/"));
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ save: path, assets })).catch(() => {});
  }, [path, lang]); // saved again after a language switch, so the offline copy matches the language the plan data is in
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const set = () => setOffline(!navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => { window.removeEventListener("online", set); window.removeEventListener("offline", set); };
  }, []);
  if (!offline) return null;
  return (
    <p role="status" className="bg-ink text-white text-sm px-5 py-2 text-center">
      {t("İnternet yok. Bu cihazda daha önce açtığın planlar çevrimdışı açılabilir; açılmayan sayfa için Rotalarım listesi gösterilir. Harita, durak değiştirme ve ödeme bağlantı ister.", "You’re offline. Plans you opened on this device before can open offline; for any other page you’ll see My trips. The map, swaps and payment need a connection.")}
    </p>
  );
}
