"use client";
import { useEffect, useState } from "react";
import { useT } from "./LangProvider";
import { getSaved, setSaved, track } from "@/lib/client";

export function SaveButton({ id }: { id: string }) {
  const t = useT();
  const [saved, setS] = useState(false);
  useEffect(() => {
    const sync = () => setS(getSaved().some((s) => s.id === id));
    sync(); window.addEventListener("rg-saved", sync);
    return () => window.removeEventListener("rg-saved", sync);
  }, [id]);
  const toggle = () => {
    const list = getSaved();
    if (saved) setSaved(list.filter((s) => s.id !== id));
    else if (list.some((s) => s.id === id)) setS(true); // saved meanwhile in another tab
    else { setSaved([...list, { id, note: "", savedAt: new Date().toISOString() }]); track("location_saved", { place: id }); }
  };
  return <button onClick={toggle} className={`btn ${saved ? "btn-primary" : "btn-ghost"}`} aria-pressed={saved}>{saved ? t("Kaydedildi", "Saved") : t("Kaydet", "Save")}</button>;
}
