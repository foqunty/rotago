"use client";
import { useEffect, useState } from "react";
import { useT } from "./LangProvider";
import { getSaved, setSaved, track } from "@/lib/client";

export function SaveButton({ id, card }: { id: string; card?: { name: string; district: string; lat: number; lng: number } }) {
  const t = useT();
  const [saved, setS] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const sync = () => setS(getSaved().some((s) => s.id === id));
    // "storage" fires when another tab saves, removes or deletes everything.
    sync(); window.addEventListener("rg-saved", sync); window.addEventListener("storage", sync);
    return () => { window.removeEventListener("rg-saved", sync); window.removeEventListener("storage", sync); };
  }, [id]);
  const toggle = () => {
    const list = getSaved();
    let ok = true;
    if (saved) ok = setSaved(list.filter((s) => s.id !== id));
    else if (list.some((s) => s.id === id)) setS(true); // saved meanwhile in another tab
    else { ok = setSaved([...list, { id, note: "", savedAt: new Date().toISOString(), ...card }]); if (ok) track("location_saved"); }
    setFailed(!ok);
  };
  return (
    <>
      <button onClick={toggle} className={`btn ${saved ? "btn-primary" : "btn-ghost"}`} aria-pressed={saved}>{saved ? t("Kaydedildi", "Saved") : t("Kaydet", "Save")}</button>
      {failed && <span role="alert" className="text-sm text-signal-ink">{t("Kaydedilemedi. Tarayıcı depolamasını kontrol et.", "Couldn’t save. Check your browser storage.")}</span>}
    </>
  );
}
