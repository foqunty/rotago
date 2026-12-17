"use client";
import { useState } from "react";
import { useT } from "./LangProvider";

export function DeleteData() {
  const [state, setState] = useState<"idle" | "confirm" | "deleting" | "done" | "error">("idle");
  const [leftover, setLeftover] = useState(false); // offline copies we couldn't remove
  const [n, setN] = useState(0);
  const t = useT();
  async function run() {
    setState("deleting");
    try {
      const r = await fetch("/api/me", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: localStorage.getItem("rg_sid") }) });
      if (!r.ok) throw new Error();
      const j = await r.json();
      setN(j.deletedTrips); // the server part is done; a failing browser cleanup below must not say "couldn't delete"
      ["rg_trips", "rg_saved", "rg_onboarding", "rg_sid", "rg_student_proof", "rg_late", "rg_done", "rg_last", "rg_account", "rg_sb_auth", "rg_sb_auth-code-verifier"].forEach((k) => localStorage.removeItem(k));
      // Offline copies of the deleted plans go too.
      // Each step on its own: a failing cache delete must not skip unregistering the worker, and is said out loud.
      let ok = true;
      if ("caches" in window) await caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("rotago-")).map((k) => caches.delete(k)))).catch(() => { ok = false; });
      if ("serviceWorker" in navigator) await navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.filter((r) => r.active?.scriptURL.endsWith("/sw.js")).map((r) => r.unregister()))).catch(() => { ok = false; });
      setLeftover(!ok);
      localStorage.setItem("rg_optout", "1"); // don't start a new analytics id right after deletion
      localStorage.setItem("rg_deleted", String(Date.now())); // after rg_optout: tells other open tabs (the plan wizard) to drop what they hold, even on a second deletion
      setState("done");
    } catch { setState("error"); }
  }
  if (state === "done") return <p role="status" className="mt-3 font-semibold">{t(`Silindi: ${n} plan ve bu tarayıcıdaki kayıtlar.`, `Deleted: ${n} plan${n === 1 ? "" : "s"} and this browser’s records.`)}{leftover && <span className="block font-normal text-signal-ink">{t("Çevrimdışı kopyalar silinemedi; tarayıcı ayarlarından bu sitenin verilerini temizle.", "Offline copies couldn’t be removed; clear this site’s data in your browser settings.")}</span>}</p>;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {state === "deleting" ? <span role="status">{t("Siliniyor…", "Deleting…")}</span> : state !== "confirm" ? (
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
