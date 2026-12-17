"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "./LangProvider";
import { istanbulToday, tripStatus } from "@/lib/trip-status";
import { track } from "@/lib/client";

/** Returning visitor: one link back to the latest plan made in this browser. Shown at once from the last answer cached here (rg_last), then checked with the server: a 404 removes it. */
export function ResumeTrip() {
  const t = useT();
  const [trip, setTrip] = useState<{ id: string; city: string; startDate: string; days: number } | null>(null);
  const [, setSeen] = useState(0); // back on screen (phone unlocked next morning): re-render so "N gün kaldı" uses today's date
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") setSeen((n) => n + 1); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => {
    let id: string | undefined;
    try { id = JSON.parse(localStorage.getItem("rg_trips") ?? "[]")[0]; } catch {}
    if (!id) return;
    try { const c = JSON.parse(localStorage.getItem("rg_last") ?? "null"); if (c?.id === id && c.city && c.startDate && c.days) setTrip(c); } catch {}
    fetch(`/api/trips/${id}`, { cache: "no-store" }).then(async (r) => {
      if (r.status === 404) { setTrip(null); localStorage.removeItem("rg_last"); return; } // expired or not ours any more
      const v = r.ok ? await r.json().catch(() => null) : null;
      if (!v?.answers) return;
      const next = { id: id!, city: v.answers.city ?? "İstanbul", startDate: v.answers.startDate, days: v.answers.days };
      setTrip(next);
      try { localStorage.setItem("rg_last", JSON.stringify(next)); } catch {}
    }, () => {});
  }, []);
  if (!trip) return null;
  const s = tripStatus(trip.startDate, trip.days, istanbulToday());
  return (
    <Link href={`/trips/${trip.id}`} onClick={() => track("resume_clicked")} className="mb-5 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-tint px-4 py-3 font-semibold text-pine hover:underline">
      <span>{t(`${trip.city} rotana devam et`, `Back to your ${trip.city} trip`)}{s.kind !== "past" && <span className="block text-sm font-normal text-ink/80">{s.kind === "now" ? t(`Gezidesin · ${s.day}. gün`, `On your trip · day ${s.day}`) : s.daysLeft === 1 ? t("Yarın başlıyor", "Starts tomorrow") : t(`${s.daysLeft} gün kaldı`, `${s.daysLeft} days to go`)}</span>}</span>
      <span aria-hidden>→</span>
    </Link>
  );
}
