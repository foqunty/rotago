"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSaved, setSaved, Saved, track } from "@/lib/client";
import { DirectionsLinks } from "@/components/DirectionsLinks";
import { useT } from "@/components/LangProvider";

type P = { id: string; name: string; district: string; lat: number; lng: number };

export function SavedClient({ places }: { places: P[] }) {
  const t = useT();
  const [list, setList] = useState<Saved[] | null>(null);
  const [removed, setRemoved] = useState<{ item: Saved; at: number; name: string } | null>(null); // last removal, until undone or another one
  useEffect(() => {
    setList(getSaved());
    // Another tab saved, removed or deleted everything ("Verimi sil"): show what is stored now, not stale notes.
    const sync = (e: StorageEvent) => { if (e.key === "rg_saved" || e.key === null) setList(getSaved()); if (e.key === "rg_deleted" || e.key === null) setRemoved(null); }; // after "Verimi sil" an undo must not bring a deleted note back
    addEventListener("storage", sync);
    return () => removeEventListener("storage", sync);
  }, []);
  const [failed, setFailed] = useState(false); // the browser refused the write (private mode, storage full)
  const update = (next: Saved[]) => { const ok = setSaved(next); setFailed(!ok); if (ok) setList(next); return ok; };
  const remove = (id: string, name: string) => { const now = getSaved(), at = now.findIndex((x) => x.id === id); if (at < 0) return; if (update(now.filter((x) => x.id !== id))) setRemoved({ item: now[at], at, name }); }; // a refused write removed nothing: no undo bar
  const undo = () => { if (!removed) return; const now = getSaved(); if (now.some((x) => x.id === removed.item.id)) return setRemoved(null); /* already back (another tab) */ if (update([...now.slice(0, removed.at), removed.item, ...now.slice(removed.at)])) { setRemoved(null); track("saved_undo"); } };
  const undoBar = removed && <p role="status" className="mt-4 flex flex-wrap items-center gap-x-3 rounded-xl bg-tint px-4 py-2 text-sm">{removed.name} {t("kaldırıldı.", "removed.")}<button type="button" className="min-h-11 font-semibold text-pine underline" onClick={undo}>{t("Geri al", "Undo")}</button></p>;
  if (!list) return null;
  const byId = new Map(places.map((p) => [p.id, p]));
  const rows = list.filter((s) => byId.has(s.id) || (s.name && s.lat != null && s.lng != null));
  const failedBar = failed && <p role="alert" className="mt-4 text-sm font-semibold text-signal-ink">{t("Kaydedilemedi. Tarayıcı depolamasını kontrol et.", "Couldn’t save. Check your browser’s storage.")}</p>;
  if (!rows.length) return (<>
    {undoBar}{failedBar}
    <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
      <p className="font-semibold">{t("Henüz bir yer kaydetmedin.", "You haven’t saved a place yet.")}</p>
      <p className="text-sm text-muted mt-1">{t("Keşfet’te bir yerin sayfasında “Kaydet”e bas.", "Open a place in Explore and press “Save”.")}</p>
      <Link href="/explore" className="btn btn-primary mt-4">{t("Keşfet’e git", "Go to Explore")}</Link>
    </div>
  </>);
  return (<>
    {undoBar}
    {failedBar}
    <ul className="mt-6 space-y-3">
      {rows.map((s) => {
        const p = byId.get(s.id) ?? { id: s.id, name: s.name!, district: s.district ?? "", lat: s.lat!, lng: s.lng! };
        return (
          <li key={s.id} className="rounded-2xl bg-white border border-line p-4">
            <div className="flex items-start justify-between gap-3">
              <Link href={`/places/${p.id}`} className="font-display text-xl font-bold hover:underline">{p.name}</Link>
              <button className="min-h-11 px-2 text-sm underline text-muted" onClick={() => remove(s.id, p.name)}>{t("Kaldır", "Remove")}</button>
            </div>
            <p className="text-sm text-muted">{p.district}</p>
            <label className="block mt-3 text-sm font-semibold" htmlFor={`n-${s.id}`}>{t("Kişisel not", "Personal note")}</label>
            <textarea key={s.note} id={`n-${s.id}`} placeholder={t("Bu yer için notun", "Your note about this place")} defaultValue={s.note} rows={2} maxLength={500}
              onChange={(e) => setFailed(!setSaved(getSaved().map((x) => (x.id === s.id ? { ...x, note: e.target.value } : x))))}
              onBlur={(e) => {
                if (e.target.value === s.note) return;
                update(getSaved().map((x) => (x.id === s.id ? { ...x, note: e.target.value } : x))); // latest list: another tab may have saved a place meanwhile
                if (e.target.value) track("personal_note_added");
              }}
              className="mt-1 w-full rounded-xl border border-line p-2 text-base" />
            <div className="mt-2 flex gap-2"><DirectionsLinks compact lat={p.lat} lng={p.lng} name={p.name} placeId={p.id} /></div>
          </li>
        );
      })}
    </ul>
  </>);
}
