"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LangProvider";

/** Opens a recovery link: the key stays in the #fragment (never in server logs or referrers), and nothing moves until the person confirms. */
export default function Recover() {
  const t = useT();
  const router = useRouter();
  const [link, setLink] = useState<{ trip: string; key: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const [trip, key] = location.hash.slice(1).split(".");
    history.replaceState(null, "", "/recover"); // the key leaves the address bar at once
    if (trip && key) setLink({ trip, key }); else setError(t("Link eksik.", "The link is incomplete."));
  }, [t]);
  const move = () => {
    if (!link) return;
    setBusy(true);
    fetch("/api/recover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(link) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error);
        try { const ids: string[] = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); if (!ids.includes(j.id)) localStorage.setItem("rg_trips", JSON.stringify([j.id, ...ids])); } catch {}
        router.replace(`/trips/${j.id}`);
      })
      .catch((e) => { setError(e.message || t("Plan getirilemedi.", "Couldn’t bring the plan over.")); setBusy(false); });
  };
  return (
    <section className="mx-auto max-w-xl px-5 py-20">
      <h1 className="font-display text-3xl">{t("Ödediğin planı bu cihaza taşı", "Move your paid plan to this device")}</h1>
      {error ? <><p className="mt-3 text-muted">{error}</p><Link className="btn btn-ghost mt-6" href="/trips">{t("Rotalarım", "My trips")}</Link></> : (<>
        <p className="mt-3 text-muted">{t("Plan bu tarayıcıya geçer; önceki cihazda artık açılmaz. Bu tarayıcıdaki diğer planların olduğu gibi kalır. Linki sen almadıysan devam etme.", "The plan moves to this browser and no longer opens on the old device. Your other plans here stay as they are. If this link isn’t yours, don’t continue.")}</p>
        <button className="btn btn-primary mt-6" disabled={!link || busy} onClick={move}>{busy ? t("Taşınıyor…", "Moving…") : t("Planı bu cihaza taşı", "Move the plan here")}</button>
      </>)}
    </section>
  );
}
