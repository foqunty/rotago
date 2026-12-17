"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "./LangProvider";
import { istanbulToday, tripStatus } from "@/lib/trip-status";
import { track } from "@/lib/client";

/** Returning visitor: one link back to the latest plan made in this browser. Nothing shows until that plan answers. */
export function ResumeTrip() {
  const t = useT();
  const [trip, setTrip] = useState<{ id: string; city: string; startDate: string; days: number } | null>(null);
  const [, setSeen] = useState(0); // back on screen (phone unlocked next morning): re-render so "N gün kaldı" uses today's date
  useEffect(() => { const f = () => { if (document.visibilityState === "visible") setSeen((n) => n + 1); }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  useEffect(() => {
    let id: string | undefined;
    try { id = JSON.parse(localStorage.getItem("rg_trips") ?? "[]")[0]; } catch {}
    if (!id) return;
    fetch(`/api/trips/${id}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((v) => {
      if (v?.answers) setTrip({ id: id!, city: v.answers.city ?? "İstanbul", startDate: v.answers.startDate, days: v.answers.days });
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
