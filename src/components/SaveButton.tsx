"use client";
import { useEffect, useState } from "react";
import { getSaved, setSaved, track } from "@/lib/client";

export function SaveButton({ id }: { id: string }) {
  const [saved, setS] = useState(false);
  useEffect(() => {
    const sync = () => setS(getSaved().some((s) => s.id === id));
    sync(); window.addEventListener("rg-saved", sync);
    return () => window.removeEventListener("rg-saved", sync);
  }, [id]);
  const toggle = () => {
    const list = getSaved();
    if (saved) setSaved(list.filter((s) => s.id !== id));
    else { setSaved([...list, { id, note: "", savedAt: new Date().toISOString() }]); track("location_saved", { place: id }); }
  };
  return <button onClick={toggle} className={`btn ${saved ? "btn-primary" : "btn-ghost"}`} aria-pressed={saved}>{saved ? "Kaydedildi" : "Kaydet"}</button>;
}
