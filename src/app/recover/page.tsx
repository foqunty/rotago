"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LangProvider";

/** Opens a recovery link: the token stays in the #fragment, so it never reaches server logs or referrers. */
export default function Recover() {
  const t = useT();
  const router = useRouter();
  const [error, setError] = useState("");
  useEffect(() => {
    const [token, trip] = location.hash.slice(1).split(".");
    history.replaceState(null, "", "/recover"); // the key leaves the address bar at once
    fetch("/api/recover", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, trip }) })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error);
        try { const ids: string[] = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); if (!ids.includes(j.id)) localStorage.setItem("rg_trips", JSON.stringify([j.id, ...ids])); } catch {}
        router.replace(`/trips/${j.id}`);
      })
      .catch((e) => setError(e.message || t("Plan geri getirilemedi.", "Couldn’t bring the plan back.")));
  }, [router, t]);
  return (
    <section className="mx-auto max-w-xl px-5 py-20">
      <h1 className="font-display text-3xl">{error ? t("Plan açılamadı", "Couldn’t open the plan") : t("Planın geri getiriliyor…", "Bringing your plan back…")}</h1>
      {error && <><p className="mt-3 text-muted">{error}</p><Link className="btn btn-ghost mt-6" href="/trips">{t("Rotalarım", "My trips")}</Link></>}
    </section>
  );
}
