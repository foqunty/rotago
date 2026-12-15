"use client";
import { useEffect, useState } from "react";
import { useT } from "./LangProvider";

/** Registers the offline worker (production only) and says when the page is a saved copy. */
export function Offline() {
  const t = useT();
  const [offline, setOffline] = useState(false);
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
      {t("İnternet yok. Daha önce açtığın planlar kayıtlı kopyadan gösteriliyor; harita, durak değiştirme ve ödeme bağlantı ister.", "You’re offline. Plans you opened before are shown from a saved copy; the map, swaps and payment need a connection.")}
    </p>
  );
}
