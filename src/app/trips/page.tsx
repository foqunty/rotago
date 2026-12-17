"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLang, useT } from "@/components/LangProvider";
import { InstallApp } from "@/components/InstallApp";
import { GoogleLogin } from "@/components/GoogleLogin";
import { readDone } from "@/lib/client";
import { istanbulToday, statusRank, tripStatus } from "@/lib/trip-status";

export default function Trips() {
  const t = useT();
  const lang = useLang();
  const [ids, setIds] = useState<string[] | null>(null);
  const [done, setDone] = useState<Record<string, 1>>({});
  const [, setSeen] = useState(0); // back on screen (phone unlocked next morning): re-render so "N gün kaldı" uses today's date
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") setSeen((n) => n + 1); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  const [info, setInfo] = useState<Record<string, { startDate: string; days: number; people: number; unlocked: boolean; city: string }>>({});
  useEffect(() => {
    let list: string[] = [];
    try { list = JSON.parse(localStorage.getItem("rg_trips") ?? "[]"); } catch {}
    setIds(list);
    setDone(readDone());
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
  const today = istanbulToday();
  const st = (id: string) => info[id] && tripStatus(info[id].startDate, info[id].days, today);
  // Running trip first, then the nearest upcoming one; unknown and finished keep the list order (stable sort).
  const shown = [...ids].sort((a, b) => statusRank(st(a) || { kind: "past" }) - statusRank(st(b) || { kind: "past" }));
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Rotalarım", "My trips")}</h1>
      <GoogleLogin className="mt-4" />
      {ids.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line p-8 text-center">
          <p className="font-semibold">{t("Bu tarayıcıda henüz rota yok.", "No trips in this browser yet.")}</p>
          <Link href="/onboarding" className="btn btn-accent mt-4">{t("Rotanı planla", "Plan your trip")}</Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-2">
          {shown.map((id) => { const s = st(id), went = Object.keys(done).filter((k) => k.startsWith(`${id}:`)).length; return (
            <li key={id}><Link href={`/trips/${id}`} className="block rounded-2xl bg-white border border-line p-4 hover:border-pine">
              <span className="font-semibold">{info[id] ? t(`${info[id].city} rotası`, `${info[id].city} trip`) : `${t("Rota", "Trip")} ${ids.length - ids.indexOf(id)}`}</span>
              {s && s.kind !== "past" && <span className="ml-2 rounded-full bg-sun/90 px-2 py-0.5 text-xs font-bold text-ink">{s.kind === "now" ? t(`Gezin sürüyor · ${s.day}. gün`, `On your trip · day ${s.day}`) : s.daysLeft === 1 ? t("Yarın", "Tomorrow") : t(`${s.daysLeft} gün kaldı`, `${s.daysLeft} days to go`)}</span>}
              {s?.kind === "past" && <span className="ml-2 rounded-full bg-tint px-2 py-0.5 text-xs font-bold text-muted">{t("Bitti", "Done")}</span>}
              {info[id] && <span className="block text-sm text-muted">
                {new Date(info[id].startDate + "T12:00:00Z").toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" })}
                {" · "}{t(`${info[id].days} gün`, `${info[id].days} ${info[id].days === 1 ? "day" : "days"}`)}
                {" · "}{t(`${info[id].people} kişi`, `${info[id].people} ${info[id].people === 1 ? "person" : "people"}`)}
                {" · "}{info[id].unlocked ? t("Tam plan açık", "Full plan unlocked") : t("1. gün ücretsiz", "Day 1 free")}
                {went > 0 && <span className="no-print">{" · "}{t(`${went} durağa gittin`, `you went to ${went} stop${went === 1 ? "" : "s"}`)}</span>}
              </span>}
            </Link>
            {s?.kind === "now" && <Link href={`/local?intent=today&city=${encodeURIComponent(info[id].city)}`} className="inline-flex min-h-11 items-center px-4 text-sm font-semibold text-pine underline">{t(`${info[id].city}: plan dışında bugün ne yapsak?`, `${info[id].city}: something else to do today?`)}</Link>}</li>
          ); })}
        </ul>
      )}
      {ids.length > 0 && <InstallApp className="mt-8" />}
    </div>
  );
}
