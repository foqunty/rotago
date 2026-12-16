"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang, useT } from "@/components/LangProvider";

export default function Trips() {
  const t = useT();
  const lang = useLang();
  const [ids, setIds] = useState<string[] | null>(null);
  const [info, setInfo] = useState<Record<string, { startDate: string; days: number; people: number; unlocked: boolean; city: string }>>({});
  useEffect(() => {
    let list: string[] = [];
    try { list = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); } catch {}
    setIds(list);
    // Expired (90 days) or no-longer-owned trips answer 404: drop them so the list never links to a dead page.
    // Network errors keep the entry; only a definite 404 removes it.
    Promise.all(list.map((id) => fetch(`/api/trips/${id}`, { cache: "no-store" }).then(async (r) => {
      if (r.status === 404) return false;
      // The same answer gives the list a date and length, so "Trip 2" can be told apart from "Trip 1".
      const v = r.ok ? await r.json().catch(() => null) : null;
      if (v?.answers) setInfo((m) => ({ ...m, [id]: { startDate: v.answers.startDate, days: v.answers.days, people: v.answers.people, unlocked: !!v.unlocked, city: v.answers.city ?? "İstanbul" } }));
      return true;
    }, () => true)))
      .then((alive) => {
        const dead = new Set(list.filter((_, i) => !alive[i]));
        if (!dead.size) return;
        // Re-read: a trip created in another tab while we checked must not be overwritten.
        let now: string[] = [];
        try { now = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); } catch {}
        const keep = now.filter((id) => !dead.has(id));
        localStorage.setItem("rg_trips", JSON.stringify(keep));
        setIds(keep);
      });
  }, []);
  if (!ids) return null;
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Rotalarım", "My trips")}</h1>
      {ids.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">{t("Bu tarayıcıda henüz rota yok.", "No trips in this browser yet.")}</p>
          <Link href="/onboarding" className="btn btn-accent mt-4">{t("Rotanı planla", "Plan your trip")}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {ids.map((id, i) => (
            <li key={id}><Link href={`/trips/${id}`} className="block rounded-2xl bg-white border border-line p-4 hover:border-pine">
              <span className="font-semibold">{info[id] ? t(`${info[id].city} rotası`, `${info[id].city} trip`) : `${t("Rota", "Trip")} ${ids.length - i}`}</span>
              {info[id] && <span className="block text-sm text-muted">
                {new Date(info[id].startDate + "T12:00:00Z").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" })}
                {" · "}{t(`${info[id].days} gün`, `${info[id].days} ${info[id].days === 1 ? "day" : "days"}`)}
                {" · "}{t(`${info[id].people} kişi`, `${info[id].people} ${info[id].people === 1 ? "person" : "people"}`)}
                {" · "}{info[id].unlocked ? t("Tam plan açık", "Full plan unlocked") : t("1. gün ücretsiz", "Day 1 free")}
              </span>}
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}
