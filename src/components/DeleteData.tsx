"use client";
import { useState } from "react";

export function DeleteData() {
  const [state, setState] = useState<"idle" | "confirm" | "done" | "error">("idle");
  const [n, setN] = useState(0);
  async function run() {
    try {
      const r = await fetch("/api/me", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ sid: localStorage.getItem("rg_sid") }) });
      if (!r.ok) throw new Error();
      const j = await r.json();
      ["rg_trips", "rg_saved", "rg_onboarding", "rg_sid"].forEach((k) => localStorage.removeItem(k));
      localStorage.setItem("rg_optout", "1"); // don't start a new analytics id right after deletion
      setN(j.deletedTrips); setState("done");
    } catch { setState("error"); }
  }
  if (state === "done") return <p role="status" className="mt-3 font-semibold">Silindi: {n} plan ve bu tarayıcıdaki kayıtlar.</p>;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {state !== "confirm" ? (
        <button className="btn btn-ghost !border-signal-ink !text-signal-ink" onClick={() => setState("confirm")}>Verimi sil</button>
      ) : (
        <>
          <span className="font-semibold">Emin misin? Planların kalıcı olarak silinecek.</span>
          <button className="btn btn-primary" onClick={run}>Evet, sil</button>
          <button className="btn btn-ghost" onClick={() => setState("idle")}>Vazgeç</button>
        </>
      )}
      {state === "error" && <p role="alert" className="text-signal-ink">Silinemedi. Tekrar dene.</p>}
    </div>
  );
}
