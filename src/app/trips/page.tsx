"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/components/LangProvider";

export default function Trips() {
  const t = useT();
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => { try { setIds(JSON.parse(localStorage.getItem("rg_trips") ?? "[]")); } catch { setIds([]); } }, []);
  if (!ids) return null;
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Rotalarım", "My trips")}</h1>
      {ids.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">{t("Bu tarayıcıda henüz rota yok.", "No trips in this browser yet.")}</p>
          <Link href="/onboarding" className="btn btn-accent mt-4">{t("Rotanı oluştur", "Plan my trip")}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {ids.map((id, i) => (
            <li key={id}><Link href={`/trips/${id}`} className="block rounded-2xl bg-white border border-line p-4 font-semibold hover:border-pine">{t("Rota", "Trip")} {ids.length - i}</Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
