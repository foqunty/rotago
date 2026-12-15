"use client";
import { useState } from "react";
import { useT } from "./LangProvider";

export function DeleteData() {
  const [state, setState] = useState<"idle" | "confirm" | "done" | "error">("idle");
  const [n, setN] = useState(0);
  const t = useT();
  async function run() {
    try {
      const r = await fetch("/api/me", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: localStorage.getItem("rg_sid") }) });
      if (!r.ok) throw new Error();
      const j = await r.json();
      ["rg_trips", "rg_saved", "rg_onboarding", "rg_sid"].forEach((k) => localStorage.removeItem(k));
      // Offline copies of the deleted plans go too.
      if ("caches" in window) await Promise.all((await caches.keys()).filter((k) => k.startsWith("rotago-")).map((k) => caches.delete(k)));
      if ("serviceWorker" in navigator) await Promise.all((await navigator.serviceWorker.getRegistrations()).filter((r) => r.active?.scriptURL.endsWith("/sw.js")).map((r) => r.unregister()));
      localStorage.setItem("rg_optout", "1"); // don't start a new analytics id right after deletion
      setN(j.deletedTrips); setState("done");
    } catch { setState("error"); }
  }
  if (state === "done") return <p role="status" className="mt-3 font-semibold">{t(`Silindi: ${n} plan ve bu tarayıcıdaki kayıtlar.`, `Deleted: ${n} plan${n === 1 ? "" : "s"} and this browser’s records.`)}</p>;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {state !== "confirm" ? (
        <button className="btn btn-ghost !border-signal-ink !text-signal-ink" onClick={() => setState("confirm")}>{t("Verimi sil", "Delete my data")}</button>
      ) : (
        <>
          <span className="font-semibold">{t("Emin misin? Planların kalıcı olarak silinecek.", "Are you sure? Your plans will be permanently deleted.")}</span>
          <button className="btn btn-primary" onClick={run}>{t("Evet, sil", "Yes, delete")}</button>
          <button className="btn btn-ghost" onClick={() => setState("idle")}>{t("Vazgeç", "Cancel")}</button>
        </>
      )}
      {state === "error" && <p role="alert" className="text-signal-ink">{t("Silinemedi. Tekrar dene.", "Couldn’t delete. Try again.")}</p>}
    </div>
  );
}
