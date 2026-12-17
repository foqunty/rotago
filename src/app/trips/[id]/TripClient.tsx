"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { teaser, type TripView } from "@/lib/view";
import { STATUS_LABEL } from "@/lib/engine";
import { PACKAGES, STUDENT_OFF_TRY } from "@/lib/packages";
import { RecoverLink } from "@/components/RecoverLink";
import { PhotoCredit } from "@/components/PhotoCredit";
import type { Photo } from "@/lib/photos";

// A café or dessert stop is a break with a bill, not a ticketed visit; parks, mosques and the like have no ticket to price.
const FOOD = new Set(["cafe", "dessert", "restaurant", "burger", "pizza", "streetfood", "local", "breakfast", "international"]);
const NO_TICKET = new Set(["park", "mall", "beach", "worship", "viewpoint", "nature", "camping"]);

export type StopPhoto = Photo;
import { useLang } from "@/components/LangProvider";
import { interestLabel, locale, pick, zoneLabel } from "@/lib/lang";
import { abVariant, directionsUrl, getSaved, readDone, track } from "@/lib/client";
import { routeUrls } from "@/lib/local-share";

const TripMap = dynamic(() => import("@/components/TripMap"), { ssr: false, loading: () => <div className="h-72 md:min-h-[480px] rounded-2xl bg-tint animate-pulse" /> });

const DAY_COLORS = ["#1F3D2B", "#3A6EA5", "#8A5A9E", "#876000", "#2F7D7A"]; // no Signal red: that color means an error

export default function TripClient(props: { params: Promise<{ id: string }>; k?: string; eur?: number; photos?: Record<string, StopPhoto> }) {
  const { id } = use(props.params);
  const q = props.k ? `?k=${props.k}` : ""; // Group share link: read only, the API answers it without the owner cookie
  const [copied, setCopied] = useState(false);
  const lang = useLang();
  const t = pick(lang);
  const loc = locale(lang);
  const MODE = { walk: t("Yürüyerek", "Walk"), public: t("Toplu taşıma", "Public transport"), taxi: t("Taksi", "Taxi"), car: t("Araçla", "By car") };
  const fmtDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString(loc, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
  const zl = (z: Parameters<typeof zoneLabel>[1]) => zoneLabel(lang, z);
  const [trip, setTrip] = useState<TripView | null>(null);
  const [err, setErr] = useState<"notfound" | "error" | null>(null);
  const [day, setDay] = useState(0);
  const [sel, setSel] = useState<number | null>(null);
  const [refund, setRefund] = useState<Record<string, "sending" | "done" | string>>({});
  const [paying, setPaying] = useState<string | null>(null);
  const [payErr, setPayErr] = useState("");
  const [cal, setCal] = useState(false);

  // Every load and every swap takes a number; only the newest may write the plan, so a slow refresh can't undo a swap.
  const langRef = useRef(lang); langRef.current = lang;
  const gen = useRef(0), hadTrip = useRef(false);
  useEffect(() => {
    let live = true; // a late answer in the previous language must not overwrite the new one
    const load = () => { const g = ++gen.current; return fetch(`/api/trips/${id}${q}`, { cache: "no-store" })
      .then(async (r) => { const j = r.ok ? await r.json() : null; if (!live || g !== gen.current) return; if (r.status === 404) setErr("notfound"); else if (!r.ok) setErr((e) => (hadTrip.current ? e : "error")); else { setErr(null); setTrip(j); hadTrip.current = true; } })
      .catch(() => { if (live && g === gen.current && !hadTrip.current) setErr("error"); }); }; // weak signal on a refresh: keep the plan already on screen
    load();
    // Coming back from iyzico with the browser's back button restores a stale page: reset and re-check the lock.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) { setPaying(null); load(); } };
    // Paid in another tab, then came back to this one: re-check the lock.
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener("pageshow", onShow);
    document.addEventListener("visibilitychange", onVisible);
    return () => { live = false; window.removeEventListener("pageshow", onShow); document.removeEventListener("visibilitychange", onVisible); };
  }, [id, lang, q]); // the API answers in the cookie language, so a language switch refetches the plan text
  const viewedRef = useRef(false);
  const tripId = trip?.id, unlocked = trip?.unlocked;
  useEffect(() => { if (tripId) track(unlocked ? "itinerary_unlocked" : "preview_viewed", { trip: tripId.slice(0, 8) }); }, [tripId, unlocked]);
  // Today mode: on a trip day, open that day and point at the next stop (Istanbul time).
  const [now, setNow] = useState<{ date: string; time: string } | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({}); // personal notes from Saved: this phone only, never sent, shared or printed
  useEffect(() => {
    const read = () => setNotes(Object.fromEntries(getSaved().filter((x) => x.note.trim()).map((x) => [x.id, x.note])));
    read();
    const sync = (e: StorageEvent) => { if (e.key === "rg_saved" || e.key === null) read(); }; // a note removed or "Verimi sil" in another tab leaves this screen too
    addEventListener("storage", sync);
    return () => removeEventListener("storage", sync);
  }, []);
  const [done, setDoneState] = useState<Record<string, 1>>({}); // "I went": this phone only, never sent anywhere
  useEffect(() => {
    setDoneState(readDone());
    const sync = (e: StorageEvent) => { if (e.key === "rg_done" || e.key === null) setDoneState(readDone()); }; // another tab ticked a stop or deleted the data
    addEventListener("storage", sync);
    return () => removeEventListener("storage", sync);
  }, []);
  const [late, setLateState] = useState<Record<string, { from: number; min: number }[]>>({});
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem("rg_late") ?? "{}"); setLateState(Object.fromEntries(Object.entries(v).filter(([, x]) => Array.isArray(x))) as Record<string, { from: number; min: number }[]>); } catch { /* unreadable: start clean */ } }, []);
  useEffect(() => {
    const tick = () => { const n = new Date(); setNow({ date: n.toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" }), time: n.toLocaleTimeString("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) }); };
    tick(); const iv = setInterval(tick, 60_000); return () => clearInterval(iv);
  }, []);
  const todayIdx = trip && now ? trip.days.findIndex((x) => x.date === now.date) : -1;
  // A hidden (unfilled) day is never opened by today mode; the selected stop belongs to the old day.
  useEffect(() => { if (todayIdx >= 0 && (todayIdx === 0 || !trip?.emptyDays.includes(todayIdx))) { setDay(todayIdx); setSel(null); } }, [todayIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // A swap or refresh can empty the open day, whose tab then disappears: step back to the nearest visible day.
  useEffect(() => { if (trip && day > 0 && (trip.emptyDays.includes(day) || !trip.days[day])) { let k = Math.min(day, trip.days.length - 1); while (k > 0 && trip.emptyDays.includes(k)) k--; setDay(k); setSel(null); } }, [trip, day]);
  const d = trip?.days[day];
  const [ab, setAb] = useState<"A" | "B">("A");
  useEffect(() => setAb(abVariant()), []);
  const nPaid = trip?.lockedDays.length ?? 0;
  // T10: both versions show the same total price first; B only adds a small "about … per day" line under it.
  const shown = nPaid > 1 ? ab : "none"; // one locked day has no per-day line: outside the T10 test (src/lib/ab-stats.ts)
  const pins = useMemo(() => (d ? d.items.map((it, i) => ({ lat: it.lat, lng: it.lng, label: `${i + 1}. ${it.name}`, n: i + 1, color: DAY_COLORS[day % 5], selected: sel === i })) : []), [d, day, sel]);
  const onSelect = useCallback((i: number) => { setSel(i); document.getElementById(`stop-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, []);

  const [swapping, setSwapping] = useState<string | null>(null);
  // "Değiştir" first shows up to 3 places that fit instead (the server tries each); picking one swaps to it.
  const [opts, setOpts] = useState<{ placeId: string; name: string; list: { id: string; name: string; day: number; km: number | null }[] | null; err?: string } | null>(null);
  async function options(placeId: string, name: string) {
    setOpts({ placeId, name, list: null });
    try {
      const r = await fetch(`/api/trips/${id}/replace`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ placeId, list: true }), signal: AbortSignal.timeout(30_000) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error);
      setOpts((o) => (o?.placeId === placeId ? { placeId, name, list: j.candidates ?? [] } : o));
    } catch (e) {
      setOpts((o) => (o?.placeId === placeId ? { placeId, name, list: [], err: e instanceof Error && e.message && e.name !== "TimeoutError" && e.name !== "AbortError" ? e.message : t("Seçenekler yüklenemedi; bağlantını kontrol edip tekrar dene.", "Couldn’t load options; check your connection and try again.") } : o));
    }
  }
  const [swapMsg, setSwapMsg] = useState("");
  const [lastSwap, setLastSwap] = useState<{ placeId: string; name: string } | null>(null);
  useEffect(() => setSwapMsg(""), [lang]); // the message was written in the old language
  async function swap(placeId: string, name: string, undo = false, target?: string, targetName?: string) {
    setOpts(null);
    setSwapping(placeId); setSwapMsg("");
    const g = ++gen.current, startLang = lang;
    try {
      // Undo names the stop it expects to bring back: if another tab swapped since, the server refuses instead of undoing that one.
      const r = await fetch(`/api/trips/${id}/replace`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(undo ? { undo: true, expect: placeId || trip?.answers.skip?.at(-1) } : target ? { placeId, target } : { placeId }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? t("Durak değiştirilemedi.", "Couldn’t swap the stop."));
      if (g !== gen.current || startLang !== langRef.current) { const f = await fetch(`/api/trips/${id}`, { cache: "no-store" }).then((x) => x.json()).catch(() => null); if (f) setTrip(f); } else setTrip((prev) => ({ ...j, recoverKey: j.recoverKey ?? prev?.recoverKey })); // the swap answer carries no recovery key; language switched meanwhile: take the current-language copy
      setSel(null);
      fetch(`/api/trips/${id}`, { cache: "no-store" }).catch(() => {}); // refreshes the offline copy kept by the service worker
      setSwapMsg(undo ? t(`${name} geri geldi.`, `${name} is back.`) : targetName ? t(`${name} yerine ${targetName} geldi; saatler ve bütçe yeniden hesaplandı.`, `${targetName} replaces ${name}; times and budget recalculated.`) : t(`${name} çıkarıldı; plan saatler ve bütçe yeniden hesaplanarak kuruldu.`, `${name} removed; the plan was rebuilt with times and budget recalculated.`));
      setLastSwap(undo ? null : { placeId, name });
      track(undo ? "stop_swap_undone" : "stop_swapped"); // no place id in analytics (privacy page)
    } catch (e) {
      setSwapMsg(e instanceof Error ? e.message : t("Durak değiştirilemedi.", "Couldn’t swap the stop."));
    } finally {
      setSwapping(null);
      // The swap button sits far down the list on a phone: bring the result and its "Geri al" into view.
      requestAnimationFrame(() => document.getElementById("swap-status")?.scrollIntoView({ behavior: "smooth", block: "center" }));
    }
  }

  async function buy(packageId: string) {
    setPaying(packageId); setPayErr("");
    track("package_selected", { packageId });
    try {
      const r = await fetch("/api/checkout", { method: "POST", signal: AbortSignal.timeout(25_000), headers: { "content-type": "application/json" }, body: JSON.stringify({ tripId: id, packageId, expectedTRY: trip?.prices[packageId as keyof typeof trip.prices] }) });
      const j = await r.json();
      if (!r.ok || !j.url) throw new Error(j.error ?? t("Ödeme sayfası açılamadı.", "Couldn’t open the payment page."));
      track("checkout_started", { packageId, ab: shown, upgrade: !!trip?.unlocked }); // a calendar upgrade is not a paywall conversion
      window.location.assign(j.url);
    } catch (e) {
      setPayErr(e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? t("Bağlantı çok yavaş, ödeme başlamadı. Tekrar dene.", "The connection is too slow; the payment didn’t start. Try again.") : e instanceof Error ? e.message : t("Ödeme sayfası açılamadı.", "Couldn’t open the payment page."));
      setPaying(null);
    }
  }

  if (err === "notfound") return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <h1 className="font-display text-3xl font-bold text-pine">{t("Bu rota bulunamadı", "Trip not found")}</h1>
      <p className="mt-2 text-ink/80">{t("Rotalar onları oluşturan tarayıcıya bağlıdır. Başka bir cihazdaysan ya da verini sildiysen yeni bir rota oluştur.", "Trips are tied to the browser that created them. If you’re on another device or deleted your data, create a new trip.")}</p>
      <Link className="btn btn-primary mt-6" href="/onboarding">{t("Yeni rota oluştur", "Create a new trip")}</Link>
    </div>
  );
  if (err) return <div className="mx-auto max-w-xl px-5 pt-16 text-center"><p>{t("Rota yüklenemedi. Bağlantını kontrol edip tekrar dene; ödenmiş plan bu telefonda bir kez açıldıysa internetsiz de açılır.", "Couldn’t load the trip. Check your connection and try again; a paid plan opened once on this phone also opens offline.")}</p><button type="button" className="btn btn-primary mt-4" onClick={() => location.reload()}>{t("Tekrar dene", "Try again")}</button></div>;
  if (!trip || !d) return <div className="mx-auto max-w-6xl px-5 pt-10" role="status"><p className="text-sm font-semibold text-muted">{t("Rotan yükleniyor…", "Loading your trip…")}</p><div className="mt-2 h-10 w-64 bg-tint rounded animate-pulse" /><div className="mt-6 h-96 bg-tint/60 rounded-2xl animate-pulse" /></div>;

  const allDays = [...trip.days.map((x) => ({ index: x.index, date: x.date, zone: x.zone, locked: false, stops: undefined as number | undefined, preview: teaser(x.items) })), ...trip.lockedDays.map((x) => ({ ...x, locked: true }))];
  const dayCost = d.items.reduce((s, it) => s + (it.cost.total ?? 0) + (it.travel.costTotal ?? 0), 0);
  // Counted apart: "2/6 hours checked" next to "6 stops unverified hours or price" read as a contradiction.
  const hoursUnchecked = d.items.filter((it) => !it.hoursVerified).length, priceUnknown = d.items.filter((it) => it.cost.status === "bilinmiyor").length;
  // "Running late": shifts today's remaining stops on this screen only (the plan, PDF and calendar keep their times).
  // Each press moves only the stops still ahead at that moment; earlier presses keep their own starting stop.
  const lateKey = `${id}:${d.date}`, steps = late[lateKey] ?? [], lateMin = steps.reduce((s, x) => s + x.min, 0);
  const add = (hhmm: string, m: number) => { const x = +hhmm.slice(0, 2) * 60 + +hhmm.slice(3) + m; return `${String(Math.floor(x / 60) % 24).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
  const shift = (i: number) => steps.reduce((s, x) => s + (i >= x.from ? x.min : 0), 0);
  const at = (it: { start: string; end: string }, i: number) => shift(i) ? { start: add(it.start, shift(i)), end: add(it.end, shift(i)) } : it;
  const nextIdx = day === todayIdx && now ? d.items.findIndex((it, i) => at(it, i).end > now.time) : -1;
  const lastEntry = (flags: string[]) => flags.map((f) => f.match(/(?:Son giriş|Last entry) (\d\d:\d\d)/)?.[1]).find(Boolean); // official last entry, when the stop has one
  const mins = (hhmm: string) => +hhmm.slice(0, 2) * 60 + +hhmm.slice(3);
  const missed = d.items.filter((it, i) => shift(i) > 0 && it.kind !== "meal" && ((le) => le && mins(it.start) + shift(i) > mins(le))(lastEntry(it.flags))).map((it) => it.name); // in minutes: a shift past midnight still counts as late
  const doneKey = (placeId: string) => `${id}:${d.date}:${placeId}`, nDone = d.items.filter((it) => done[doneKey(it.placeId)]).length;
  const toggleDone = (placeId: string) => {
    const k = doneKey(placeId), flip = (m: Record<string, 1>) => { const n = { ...m }; if (done[k]) delete n[k]; else n[k] = 1; return n; };
    if (!done[k]) track("stop_marked_done"); // ticking only, no place or trip id
    const next = flip(readDone()); // latest copy: another tab may have ticked stops of another plan
    try { localStorage.setItem("rg_done", JSON.stringify(next)); setDoneState(next); } catch { setDoneState(flip(done)); /* storage refused (private mode): keep this screen's marks */ }
  };
  const setLate = (min: number) => { const next = { ...late }; if (min && nextIdx >= 0) next[lateKey] = [...steps, { from: nextIdx, min }]; else if (!min) delete next[lateKey]; setLateState(next); try { localStorage.setItem("rg_late", JSON.stringify(next)); } catch { /* private mode: this screen only */ } };

  return (
    <div className="mx-auto max-w-6xl px-5 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted">{t(`${trip.answers.days} gün · ${trip.answers.people} kişi`, `${trip.answers.days} day${trip.answers.days === 1 ? "" : "s"} · ${trip.answers.people} ${trip.answers.people === 1 ? "person" : "people"}`)} {(trip.answers.city ?? "İstanbul") === "İstanbul" && <> · {trip.base.recommended ? t("Önerilen bölge", "Suggested area") : t("Konaklama bölgesi", "Staying in")}: {zl(trip.base.zone)}</>}</p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-pine">{t(`${trip.answers.city ?? "İstanbul"} rotan`, `Your ${trip.answers.city ?? "Istanbul"} trip`)}</h1>
          {(trip as { demo?: boolean }).demo && <p className="no-print mt-1"><span className="tag tag-info">{t("Demo görünümü: bütün günler yalnız bu ekranda açık", "Demo view: every day is open on this screen only")}</span></p>}
          <p className="mt-1 text-sm text-muted">{trip.answers.interests.map((i) => interestLabel(lang, i)).join(", ")} · {t("bütçe", "budget")} {trip.answers.budgetTRY.toLocaleString(locale(lang))} TL{!trip.shared && <> · <Link className="inline-flex min-h-11 items-center font-semibold text-pine underline no-print" href={`/onboarding?s=3&edit=${trip.id}`}>{t("Cevaplarını değiştir", "Change your answers")}</Link></>}</p>
          {trip.proof.stops > 0 && <p className="mt-1 text-sm text-muted">{trip.proof.verified === trip.proof.stops ? t("Bütün durakların saati resmî kaynaktan doğrulandı.", "Every stop's hours are checked against an official source.") : t(`${trip.proof.stops} durağın ${trip.proof.verified} tanesinin saati resmî kaynaktan doğrulandı; diğerlerinin saati doğrulanamadı, gitmeden kontrol et.`, `${trip.proof.verified} of ${trip.proof.stops} stops have hours checked against an official source; the rest are unverified, check before you go.`)}</p>}
        </div>
        {trip.unlocked && (
          <div className="flex flex-wrap gap-2 no-print [&_.btn]:whitespace-nowrap">
            <Link className="btn btn-ghost" href={`/trips/${id}/print${q}`} onClick={() => track("print_opened")}>{t("Yazdır / PDF", "Print / PDF")}</Link>
            {trip.calendar && <a className="btn btn-ghost" href={`/api/trips/${id}/calendar${q}`} onClick={() => track("calendar_downloaded")}>{t("Takvime ekle", "Add to calendar")}</a>}
            {!trip.shared && !trip.shareKey && trip.answers.people > 1 && <button className="btn btn-ghost" disabled={!!paying} onClick={() => buy("tam-takvim")}>{paying ? t("Açılıyor…", "Opening…") : t(`Paylaşım linki +${trip.prices["tam-takvim"]} TL`, `Share link +${trip.prices["tam-takvim"]} TL`)}</button>}
            {payErr && <p role="alert" className="self-center text-sm text-signal-ink">{payErr}</p>}
          </div>
        )}
        {!trip.unlocked && <a className="btn btn-ghost no-print self-start whitespace-nowrap" href={`/api/trips/${id}/calendar${q}`} onClick={() => track("calendar_downloaded", { free: true })}>{t("1. günü takvime ekle", "Add day 1 to calendar")}</a>}
        {trip.shareKey && (
          <p className="no-print w-full text-sm text-muted">{t("Paylaşım linki: gönderdiğin herkes tam planı görür ve takvimine ekler; değiştiremez.", "Share link: anyone you send it to sees the full plan and can add it to their calendar; they can't change it.")}{" "}
            <button type="button" className="inline-flex min-h-11 items-center font-semibold text-pine underline" onClick={async () => { const url = `${location.origin}/trips/${id}?k=${trip.shareKey}`; if (navigator.share && await navigator.share({ url }).then(() => true, (e) => e?.name === "AbortError")) return; if (await navigator.clipboard?.writeText(url).then(() => true, () => false)) setCopied(true); else window.prompt(t("Linki kopyala", "Copy the link"), url); }}>{copied ? t("Kopyalandı", "Copied") : t("Linki paylaş", "Share the link")}</button></p>
        )}
        {trip.shared && <p className="no-print w-full text-sm text-muted">{t("Sana paylaşılan bir plan: görüntüleyebilir ve takvimine ekleyebilirsin.", "A plan shared with you: you can view it and add it to your calendar.")}{" "}<Link href={`/onboarding?city=${encodeURIComponent(trip.answers.city ?? "İstanbul")}`} onClick={() => track("shared_guest_plan_clicked")} className="inline-flex min-h-11 items-center font-semibold text-pine underline">{t("Kendi rotanı planla", "Plan your own trip")}</Link></p>}
        {(trip.refundable ?? []).map((o) => (
          <p key={o.id} className="no-print w-full text-sm text-muted" aria-live="polite">
            {refund[o.id] === "done" || o.requested ? (trip.sandbox ? t("İade isteğin kaydedildi. Bu bir test ödemesi: gerçek para çekilmedi, iade gerekmez.", "Your refund request is recorded. This was a test payment: no real money was taken, so nothing to refund.")
              : t("İade isteğin kaydedildi. İncelendikten sonra onaylanan iade ödeme yaptığın karta gönderilir.", "Your refund request is recorded. Once reviewed, an approved refund goes back to the card you paid with."))
              : <>{t(`${o.amountTRY} TL ödemen için ${new Date(o.paidAt).toLocaleDateString(loc, { timeZone: "Europe/Istanbul" })} tarihinden sonraki 14 gün içinde iade isteyebilirsin.`, `You can ask for a refund of your ${o.amountTRY} TL payment within 14 days of ${new Date(o.paidAt).toLocaleDateString(loc, { timeZone: "Europe/Istanbul" })}.`)}{" "}
                <button type="button" className="inline-flex min-h-11 items-center font-semibold underline" disabled={refund[o.id] === "sending"} onClick={async () => {
                  setRefund((r) => ({ ...r, [o.id]: "sending" }));
                  const res = await fetch(`/api/trips/${id}/refund`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId: o.id }) }).catch(() => null);
                  const msg = res?.ok ? "done" : (await res?.json().catch(() => null))?.error ?? t("İstek gönderilemedi, tekrar dene.", "Couldn’t send the request, try again.");
                  setRefund((r) => ({ ...r, [o.id]: msg }));
                }}>{refund[o.id] === "sending" ? t("Gönderiliyor…", "Sending…") : t("İade iste", "Ask for a refund")}</button>
                {refund[o.id] && refund[o.id] !== "sending" && <span role="alert" className="block text-signal-ink">{refund[o.id]}</span>}</>}
          </p>
        ))}
      </div>

      {trip.emptyDays.length > 0 && <p className="mt-3 text-sm rounded-xl bg-tint p-3">{t(`Kayıtlı yerler ${trip.emptyDays.length} güne yetmedi (${trip.emptyDays.map((x) => x + 1).join(", ")}. gün). ${trip.emptyDays.length === 1 ? "Bu gün" : "Bu günler"} serbest ve ücrete dahil değil.`, `We ran out of listed places for ${trip.emptyDays.length === 1 ? "1 day" : `${trip.emptyDays.length} days`} (day ${trip.emptyDays.map((x) => x + 1).join(", ")}). Those days are free time and not part of the price.`)}</p>}
      {trip.base.recommended && <p className="mt-3 text-sm rounded-xl bg-tint p-3">{t(`Konaklama yerini bilmiyordun: rotan en çok ${zl(trip.base.zone)} bölgesinde geçtiği için orada kalmak yolları kısaltır.`, `You weren’t sure where to stay: most of your trip is in ${zl(trip.base.zone)}, so staying there shortens your journeys.`)}</p>}

      <div className={`mt-5 flex gap-2 pb-1 ${allDays.length <= 4 ? "flex-wrap" : "overflow-x-auto"}`} role="group" aria-label={t("Günler", "Days")}>
        {allDays.filter((x) => x.index === 0 || !trip.emptyDays.includes(x.index)).map((x) => ( /* an unfilled day has nothing to show; the note above lists it */
          x.locked ? (
          <a key={x.index} href="#paywall" aria-label={t(`${x.index + 1}. gün kilitli: açmak için ödeme bölümüne git`, `Day ${x.index + 1} is locked: go to the payment section to unlock`)}
            onClick={(e) => { e.preventDefault(); document.getElementById("paywall")?.scrollIntoView({ behavior: "smooth" }); document.getElementById("paywall-title")?.focus({ preventScroll: true }); if (!viewedRef.current) { viewedRef.current = true; track("paywall_viewed", { from: "tab", ab: shown }); } }}
            className={`shrink-0 max-w-full min-h-12 rounded-xl border-2 px-4 py-2 text-left cursor-pointer transition-colors ${!x.locked && day === x.index ? "border-pine bg-pine text-sage" : x.locked ? "border-dashed border-line bg-white/60" : "border-line bg-white hover:border-moss"}`}>
            <span className="block text-sm font-bold">{t(`${x.index + 1}. gün`, `Day ${x.index + 1}`)} {x.locked ? t("· kilitli", "· locked") : !x.locked && x.index === todayIdx ? t("· bugün", "· today") : ""}</span>
            <span className={`block text-xs ${!x.locked && day === x.index ? "text-sage/75" : "text-muted"}`}>{new Date(x.date + "T12:00:00Z").toLocaleDateString(loc, { timeZone: "UTC", day: "numeric", month: "short" })}{zl(x.zone) !== (trip.answers.city ?? "İstanbul") ? ` · ${zl(x.zone)}` : ""}{x.preview.length ? ` · ${x.preview.join(" · ")}${x.stops != null && x.stops > x.preview.length ? ` +${x.stops - x.preview.length}` : ""}` : x.stops != null ? t(` · ${x.stops} durak hazır`, ` · ${x.stops} stop${x.stops === 1 ? "" : "s"} ready`) : ""}{x.stops === 1 ? t(" (kısa gün)", " (short day)") : ""}</span>
          </a>
          ) : (
          <button key={x.index} aria-pressed={day === x.index} onClick={() => { setDay(x.index); setSel(null); }}
            className={`shrink-0 max-w-full min-h-12 rounded-xl border-2 px-4 py-2 text-left cursor-pointer transition-colors ${!x.locked && day === x.index ? "border-pine bg-pine text-sage" : x.locked ? "border-dashed border-line bg-white/60" : "border-line bg-white hover:border-moss"}`}>
            <span className="block text-sm font-bold">{t(`${x.index + 1}. gün`, `Day ${x.index + 1}`)} {x.locked ? t("· kilitli", "· locked") : !x.locked && x.index === todayIdx ? t("· bugün", "· today") : ""}</span>
            <span className={`block text-xs ${!x.locked && day === x.index ? "text-sage/75" : "text-muted"}`}>{new Date(x.date + "T12:00:00Z").toLocaleDateString(loc, { timeZone: "UTC", day: "numeric", month: "short" })}{zl(x.zone) !== (trip.answers.city ?? "İstanbul") ? ` · ${zl(x.zone)}` : ""}{x.preview.length ? ` · ${x.preview.join(" · ")}${x.stops != null && x.stops > x.preview.length ? ` +${x.stops - x.preview.length}` : ""}` : x.stops != null ? t(` · ${x.stops} durak hazır`, ` · ${x.stops} stop${x.stops === 1 ? "" : "s"} ready`) : ""}{x.stops === 1 ? t(" (kısa gün)", " (short day)") : ""}</span>
          </button>
          )
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-label={t(`${day + 1}. gün planı`, `Day ${day + 1} plan`)}>
          <h2 className="font-display text-3xl font-bold text-pine">{day === todayIdx && t("Bugün, ", "Today, ")}{fmtDate(d.date)}</h2>
          <div id="swap-status" className="mt-2 flex flex-wrap items-center gap-2 scroll-mt-24">
            <p role="status" className="text-sm font-semibold text-pine empty:hidden">{swapMsg}</p>
            {!trip.shared && (lastSwap || (trip.answers.skip?.length ?? 0) > 0) && <button type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" disabled={swapping !== null} onClick={() => swap(lastSwap?.placeId ?? "", lastSwap?.name ?? t("Son değiştirdiğin durak", "The last stop you swapped"), true)}>{t("Geri al", "Undo")}</button>}
          </div>
          {day === todayIdx && (nextIdx >= 0 || lateMin > 0) && d.items.length > 0 && <div className="mt-3 rounded-xl bg-tint p-3">
            <p className="text-sm font-semibold">{lateMin ? t(`Kalan duraklar toplam ${lateMin} dk kaydırıldı (sadece bu ekranda; PDF, takvim ve WhatsApp metni planın saatleriyle kalır).`, `Remaining stops moved by ${lateMin} min in all (this screen only; the PDF, calendar and WhatsApp text keep the plan’s times).`) : t("Geç mi kaldın? Kalan durakların saatini kaydır:", "Running late? Move the remaining stops:")}</p>
            {missed.length > 0 && <p className="mt-1 text-sm text-signal-ink font-semibold">{t(`Son girişe yetişmeyebilir: ${missed.join(", ")}. Bunu atlayıp sıradakine geçebilirsin.`, `May miss last entry: ${missed.join(", ")}. You can skip it and go on to the next stop.`)}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {nextIdx >= 0 && [15, 30, 60].map((m) => <button key={m} type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" onClick={() => setLate(m)}>+{m} {t("dk", "min")}</button>)}
              {lateMin > 0 && <button type="button" className="btn btn-ghost !min-h-11 !px-4 !text-sm" onClick={() => setLate(0)}>{t("Planın saatine dön", "Back to plan times")}</button>}
            </div>
          </div>}
          {d.items.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-pine p-4 text-sage tnum">
              <div><dt className="text-xs text-sage/75">{t("Çıkış", "Start")}</dt><dd className="font-display text-2xl font-bold text-sun">{at(d.items[0], 0).start}</dd></div>
              <div><dt className="text-xs text-sage/75">{t("Bitiş", "Finish")}</dt><dd className="font-display text-2xl font-bold text-sun">{at(d.items.at(-1)!, d.items.length - 1).end}</dd></div>
              <div><dt className="text-xs text-sage/75">{t("Durak · yürüme", "Stops · walking")}</dt><dd className="font-display text-2xl font-bold">{d.items.length} · {d.walkedKm.toLocaleString(loc)} km</dd></div>
              <div><dt className="text-xs text-sage/75">{t("Tahmini toplam", "Estimated total")}</dt><dd className="font-display text-2xl font-bold">{dayCost === 0 && priceUnknown > 0 ? t("hesaplanamadı", "not known") : `${Math.round(dayCost).toLocaleString(loc)} TL`}</dd></div>
            </dl>
          )}
          {nDone > 0 && <p className="no-print mt-2 text-sm font-semibold text-pine" aria-live="polite">{t(`Tamamlanan durak: ${nDone}/${d.items.length}`, `Stops done: ${nDone}/${d.items.length}`)}</p>}
          {d.items.some((it) => it.travel.minutes > 0) && <p className="mt-2 text-xs text-muted">{t("Yol süreleri ve mesafeler tahmindir (kuş uçuşu × 1,3).", "Travel times and distances are estimates (straight line × 1.3).")}</p>}
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer min-h-11 flex items-center gap-2 text-muted">
              <span>{d.items.some((i) => i.hoursVerified) ? t(`${d.items.filter((i) => i.hoursVerified).length}/${d.items.length} durağın saati resmî kaynaktan`, `${d.items.filter((i) => i.hoursVerified).length}/${d.items.length} stops have official hours`) : t("Saatler doğrulanmadı", "Hours not verified")}{priceUnknown > 0 && t(` · ${priceUnknown} durakta ücret bilinmiyor`, ` · ${priceUnknown} unknown ${priceUnknown === 1 ? "price" : "prices"}`)}</span>
              <span className="font-semibold text-pine underline">{t("neden?", "why?")}</span>
            </summary>
            <ul className="mt-2 space-y-1 rounded-xl bg-white p-4 text-muted">
              <li>{d.items.some((i) => i.hoursVerified) ? <>{d.items.filter((i) => i.hoursVerified).length}/{d.items.length} {t("durağın açılış saati resmî kaynaktan kontrol edildi ve plan bu saatlere göre kuruldu.", "stops have opening hours checked against an official source, and the plan follows them.")}</> : t("Bu günün hiçbir durağının açılış saati resmî kaynaktan doğrulanmadı; gitmeden kontrol et.", "No stop on this day has opening hours checked against an official source; check before you go.")}</li>
              {hoursUnchecked > 0 && d.items.some((i) => i.hoursVerified) && <li>{t(`Kalan ${hoursUnchecked} durağın saati doğrulanmadı; gitmeden kontrol et.`, `The other ${hoursUnchecked} ${hoursUnchecked === 1 ? "stop has" : "stops have"} unchecked hours; check before you go.`)}</li>}
              {priceUnknown > 0 && <li>{t(`${priceUnknown} durakta ücret bilinmiyor.`, `${priceUnknown} ${priceUnknown === 1 ? "stop has" : "stops have"} an unknown price.`)}</li>}
              <li>{t(`Yürüme: ${d.walkedKm.toLocaleString("tr-TR")} km (kuş uçuşu × 1,3 tahmini).`, `Walking: ${d.walkedKm} km (straight line × 1.3 estimate).`)}</li>
              {d.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </details>

          {!d.items.some((i) => i.kind !== "meal") && <p className="mt-4 text-sm rounded-xl bg-tint p-3">{t("Bu gün için katalogda uygun yer kalmadı; serbest gün.", "No places left in our catalogue for this day; free time.")}</p>}
          {day === todayIdx && nextIdx >= 0 && ((it) => <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-pine px-4 py-3 text-sage" role="status">
            <span><span className="text-sm font-semibold text-sun tnum">{now && at(it, nextIdx).start <= now.time ? t("Şu an", "Now") : t(`Sıradaki · ${at(it, nextIdx).start}`, `Up next · ${at(it, nextIdx).start}`)}</span><span className="block font-display text-xl font-bold leading-tight">{it.name}</span></span>
            <a className="inline-flex min-h-11 items-center text-sm font-bold underline" href={directionsUrl(it.lat, it.lng)} target="_blank" rel="noopener noreferrer" onClick={() => track("external_navigation_launched", { app: "next_card" })}>{t("Yol tarifi al", "Get directions")}</a>
          </div>)(d.items[nextIdx])}
          <ol className="mt-4 space-y-3">
            {d.items.map((it, i) => (
              <li key={i} id={`stop-${i}`}>
                {it.travel.minutes > 0 && (
                  <p className="text-sm text-muted mb-2 pl-[5.5rem] flex flex-wrap items-center gap-x-1.5">
                    <span aria-hidden className="inline-block h-4 border-l-2 border-dotted border-moss mr-1" />
                    {MODE[it.travel.mode]} ~{it.travel.minutes} {t("dk", "min")} · {it.travel.km < 0.1 ? "<100 m" : `${it.travel.km.toLocaleString(lang === "en" ? "en-GB" : "tr-TR")} km`}
                    {it.travel.mode !== "walk" && it.travel.mode !== "car" && (it.travel.costTotal != null ? ` · ${it.travel.costTotal} TL` : t(" · ücret bilinmiyor", " · fare unknown"))}
                  </p>
                )}
                {/* Ferry-ticket card: time stub | perforation | details */}
                <div className={`ticket ticket-notch grid grid-cols-[5.5rem_minmax(0,1fr)] transition-shadow ${sel === i ? "ring-2 ring-pine" : ""}`}>
                  <div className="p-3 pr-2 text-center">
                    <span className="sr-only">{t(`Durak ${i + 1}, ${at(it, i).start}–${at(it, i).end}`, `Stop ${i + 1}, ${at(it, i).start}–${at(it, i).end}`)}</span>
                    <span aria-hidden="true" className="mx-auto grid size-7 place-items-center rounded-full text-white text-sm font-bold" style={{ background: DAY_COLORS[day % 5] }}>{i + 1}</span>
                    <span aria-hidden="true" className="mt-1 block font-display text-2xl font-bold leading-none tnum text-pine">{at(it, i).start}</span>
                    <span aria-hidden="true" className="block text-xs text-muted tnum mt-0.5">{at(it, i).end}</span>
                  </div>
                  <div className="ticket-perf p-4 min-w-0">
                    <p className="text-xs font-semibold text-muted">{it.kind === "meal" ? t("Yemek", "Meal") : it.kind === "evening" ? t("Akşam", "Evening") : FOOD.has(it.category ?? "") ? t("Mola", "Break") : t("Ziyaret", "Visit")}{i === nextIdx && <span className="tag tag-info ml-2">{now && at(it, i).start <= now.time ? t("Şu an", "Now") : t("Sıradaki", "Up next")}</span>}</p>
                    {/* Province plans hold OpenStreetMap places, which have no page of ours: link to their OSM page. */}
                    <Link href={it.placeId.startsWith("venue-") ? `https://www.openstreetmap.org/search?query=${encodeURIComponent(`${it.name} ${trip.answers.city ?? ""}`)}` : it.kind === "meal" && /^osm-(node|way|relation)-\d+$/.test(it.placeId) ? `https://www.openstreetmap.org/${it.placeId.slice(4).replace("-", "/")}` : `/places/${it.placeId}`} className="font-display text-xl font-bold leading-tight hover:underline">{it.name}</Link>
                    <p className="text-sm text-ink/80 mt-1">{it.reason}</p>
                    {!trip.shared && notes[it.placeId] && <p className="no-print mt-1 rounded-lg bg-tint px-2 py-1 text-sm"><span className="font-semibold">{t("Notun: ", "Your note: ")}</span>{notes[it.placeId]}</p>}
                    {props.photos?.[it.placeId] && (
                      <figure className="mt-2">
                        {/* eslint-disable-next-line @next/next/no-img-element -- Wikimedia original, no remotePatterns for next/image */}
                        <img src={props.photos[it.placeId].src} alt={it.name} loading="lazy" className="aspect-[16/9] w-full max-w-sm rounded-lg bg-tint object-cover" />
                        <figcaption className="mt-1 text-xs text-muted"><PhotoCredit p={props.photos[it.placeId]} label={t("Fotoğraf", "Photo")} /></figcaption>
                      </figure>
                    )}
                    {d.date <= (now?.date ?? "") && <label className="no-print mt-1 inline-flex min-h-11 items-center gap-2 text-sm font-semibold cursor-pointer"><input type="checkbox" className="size-5 accent-[var(--color-pine)]" checked={!!done[doneKey(it.placeId)]} onChange={() => toggleDone(it.placeId)} />{t("Gittim", "I went")}</label>}
                    <p className="text-sm mt-2">
                      {it.cost.total == null ? (FOOD.has(it.category ?? "") ? t("Harcama", "Spending") : it.kind === "visit" && !NO_TICKET.has(it.category ?? "") ? t("Giriş ücreti", "Ticket price") : t("Ücret", "Price")) : it.cost.total === 0 ? t("Ücretsiz", "Free") : `${it.cost.total.toLocaleString(loc)} TL ${t("toplam", "total")}`}
                      {" "}<span className={`tag ${it.cost.status === "dogrulandi" ? "tag-ok" : it.cost.status === "tahmin" ? "tag-est" : "tag-unk"}`}>{it.cost.status === "dogrulandi" ? t("Resmî fiyat", "Official price") : lang === "en" ? ({ tahmin: "estimate", bilinmiyor: "unknown" })[it.cost.status] : STATUS_LABEL[it.cost.status]} {/* same words as the place page: "Resmî saat" / "Resmî fiyat" */}</span>
                      {it.cost.savingsTotal > 0 && <span className="tag tag-info ml-1">{it.cost.savingsTotal} TL {t("tasarruf", "saved")}</span>}
                    </p>
                    {it.cost.note && <p className="text-xs text-muted mt-1">{it.cost.note}</p>}
                    {it.hoursVerified && it.hoursSource ? <p className="text-xs text-muted mt-1"><span className="tag tag-ok">{t("Resmî saat", "Official hours")}</span> <a className="underline" href={it.hoursSource} target="_blank" rel="noopener noreferrer">{t("kaynak", "source")}</a>, {t("kontrol", "checked")} {it.hoursCheckedAt}</p>
                      : !it.flags.some((f) => /saatleri doğrulanmadı|hours not verified/i.test(f)) && <p className="text-sm text-muted mt-1">{t("Saati gitmeden kontrol et.", "Check the hours before you go.")}</p>}
                    {it.flags.map((f) => <p key={f} className="text-sm text-muted mt-1">{f}</p>)}
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <a className="inline-flex min-h-11 items-center text-sm font-bold text-pine underline" href={directionsUrl(it.lat, it.lng)} target="_blank" rel="noopener noreferrer"
                        onClick={() => track("external_navigation_launched", { app: "google" })}>{t("Yol tarifi al", "Get directions")}</a>
                      <button type="button" className="min-h-11 text-sm font-semibold text-pine underline cursor-pointer" aria-pressed={sel === i} aria-label={t(`${it.name}: haritada göster`, `Show ${it.name} on map`)} onClick={() => { setSel(i); if (!matchMedia("(min-width: 768px)").matches) document.getElementById("trip-map")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}>{t("Haritada", "On map")}</button>
                      {it.kind !== "meal" && !trip.shared && <button type="button" className="min-h-11 text-sm font-semibold text-pine underline cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed" disabled={swapping !== null || (trip.answers.skip?.length ?? 0) >= 10} aria-label={t(`${it.name}: bunu değiştir`, `Swap ${it.name}`)} title={(trip.answers.skip?.length ?? 0) >= 10 ? t("En fazla 10 durak değiştirebilirsin; önce birini geri al.", "You can swap at most 10 stops; undo one first.") : undefined} onClick={() => (opts?.placeId === it.placeId ? setOpts(null) : options(it.placeId, it.name))} aria-expanded={opts?.placeId === it.placeId}>{swapping === it.placeId ? t("Yeni durak aranıyor", "Finding another stop") : t("Değiştir", "Swap")}</button>}
                      {opts?.placeId === it.placeId && <div className="mt-2 rounded-xl bg-tint p-3 text-sm" role="region" aria-label={t(`${it.name} yerine`, `Instead of ${it.name}`)} aria-live="polite">
                        {!opts.list ? <p>{t("Plana uyan seçenekler aranıyor…", "Looking for places that fit the plan…")}</p>
                          : opts.err ? <p className="text-signal-ink font-semibold">{opts.err}</p>
                          : !opts.list.length ? <><p>{t("Burada yerine koyacak uygun yer yok.", "There’s no suitable place to put here instead.")}</p>
                            <button type="button" className="btn btn-ghost !min-h-11 mt-2 !text-sm" disabled={swapping !== null} onClick={() => swap(it.placeId, it.name)}>{t("Bu durağı çıkar", "Remove this stop")}</button></>
                          : <><p className="font-semibold">{t(`${it.name} yerine:`, `Instead of ${it.name}:`)}</p>
                            <div className="mt-2 flex flex-col gap-2">{opts.list.map((c) => <button key={c.id} type="button" className="btn btn-ghost !min-h-11 !justify-start text-left !text-sm" disabled={swapping !== null} onClick={() => swap(it.placeId, it.name, false, c.id, c.name)}>{c.name} <span className="text-muted font-normal">· {t(`${c.day}. gün`, `day ${c.day}`)}{c.km != null ? ` · ${c.km.toLocaleString(loc)} km` : ""}</span></button>)}</div></>}
                        <button type="button" className="mt-2 min-h-11 text-sm font-semibold underline" onClick={() => setOpts(null)}>{t("Vazgeç", "Cancel")}</button>
                      </div>}
                    </div>
                  </div>
                </div>
                {/* Slim, in the flow (no popup): on a phone the paywall sits thousands of pixels down. */}
                {i === 2 && d.index === 0 && !trip.unlocked && !trip.shared && trip.lockedDays.length > 0 && (
                  <a href="#paywall" className="no-print mt-3 flex min-h-12 items-center justify-between gap-3 rounded-xl bg-pine px-4 py-2 text-sm font-semibold text-sage">
                    <span>{t(`Kalan ${trip.lockedDays.length} gün hazır · ${trip.prices.tam} TL`, `${trip.lockedDays.length === 1 ? "1 more day" : `${trip.lockedDays.length} more days`} ready · ${trip.prices.tam} TL`)}</span>
                    <span className="text-sun underline underline-offset-4">{t("Aç", "Unlock")}</span>
                  </a>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted">{t("Günün tahmini toplamı yukarıdaki panoda", "The day’s estimated total is on the board above")} {d.items.some((it) => it.kind === "meal" && it.cost.total != null) && t("(yemek tahmini dahil)", "(incl. meal estimate)")}{d.items.some((it) => it.cost.status === "bilinmiyor") && t(`; ücreti bilinmeyen ${d.items.filter((it) => it.cost.status === "bilinmiyor").length} durak toplama eklenmedi`, `; ${((n) => (n === 1 ? "1 stop" : `${n} stops`))(d.items.filter((it) => it.cost.status === "bilinmiyor").length)} with unknown prices not included`)}{d.items.some((it) => it.travel.mode !== "walk" && it.travel.costTotal == null) && t("; ulaşım ücretleri bilinmiyor, eklenmedi", "; transport fares unknown, not included")}</p>
          {/* Google Maps can't do transit with stops, so public-transport plans open as a walking route */}
          {d.items.length > 1 && <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">{((u) => u.map((url, k) => <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline">{trip.answers.transport !== "public" ? t("Günün rotası (araçla) · Google Haritalar", "Day route (driving) · Google Maps") : t("Günün rotası (yürüyüş) · Google Haritalar", "Day route (walking) · Google Maps")}{u.length > 1 ? ` (${k + 1}/${u.length})` : ""}</a>))(routeUrls(d.items, trip.answers.transport === "public"))}</p>}
          {routeUrls(d.items, trip.answers.transport === "public").length > 1 && <p className="text-xs text-muted">{t("Google Haritalar bir linkte sınırlı sayıda durak açar; günün rotası bu yüzden parçalara bölündü.", "Google Maps opens a limited number of stops per link, so the day’s route is split into parts.")}</p>}
          {/* Only this (already visible) day goes out: names, times, map links. No notes, nothing from locked days. */}
          {d.items.length > 0 && <p className="mt-2 text-sm"><a className="inline-flex min-h-11 items-center font-semibold underline" target="_blank" rel="noopener noreferrer"
            href={`https://wa.me/?text=${encodeURIComponent([`${trip.answers.city ?? "İstanbul"} · ${t(`${d.index + 1}. gün`, `Day ${d.index + 1}`)} · ${new Date(d.date + "T12:00:00Z").toLocaleDateString(loc, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })}`, ...d.items.map((it) => `${it.start}–${it.end} ${it.name}`), ...routeUrls(d.items, trip.answers.transport !== "taxi"), t("RotaGo ile planlandı", "Planned with RotaGo")].join("\n"))}`}>
            {t("Bu günü WhatsApp’ta paylaş", "Share this day on WhatsApp")}</a></p>}
        </section>

        <div id="trip-map" className="scroll-mt-20 md:sticky md:top-20 md:self-start">
          <TripMap pins={pins} base={trip.base} onSelect={onSelect} />
        </div>
      </div>

      {trip.unlocked && trip.totals && (
        <section className="mt-10 ticket p-5">
          <h2 className="font-display text-2xl font-bold">{t("Bütçe", "Budget")}</h2>
          <dl className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 tnum">
            <div><dt className="text-sm text-muted">{t("Bütçen", "Your budget")}</dt><dd className="font-display text-2xl">{trip.totals.budgetTRY.toLocaleString(loc)} TL</dd></div>
            <div><dt className="text-sm text-muted">{t("Doğrulanmış girişler", "Verified tickets")}</dt><dd className="font-display text-2xl">{trip.totals.verifiedTRY.toLocaleString(loc)} TL</dd></div>
            <div><dt className="text-sm text-muted">{trip.answers.visitor === "foreign" && trip.days.some((d) => d.items.some((x) => x.kind !== "meal" && x.cost.status === "tahmin" && x.cost.total)) ? t("Yemek ve euro biletler (tahmin)", "Food and euro tickets (estimate)") : t("Yemek (tahmin)", "Food (estimate)")}</dt><dd className="font-display text-2xl">{trip.totals.estimatedTRY.toLocaleString(loc)} TL</dd></div>
            <div><dt className="text-sm text-muted">{t("Ulaşım (tahmin)", "Transport (estimate)")}</dt><dd className="font-display text-2xl">{trip.totals.transportTRY == null ? t("bilinmiyor", "unknown") : `${trip.totals.transportTRY.toLocaleString(loc)} TL`}</dd></div>
          </dl>
          {(trip.shared || trip.shareKey) && trip.answers.people > 1 && ((sum) => <p className="mt-3 text-sm">{t(`Kişi başı yaklaşık ${Math.round(sum / trip.answers.people).toLocaleString(loc)} TL (tahmin; ücreti bilinmeyen kalemler dahil değil)`, `About ${Math.round(sum / trip.answers.people).toLocaleString(loc)} TL per person (estimate; items with unknown prices not included)`)}</p>)(trip.totals.verifiedTRY + trip.totals.estimatedTRY + (trip.totals.transportTRY ?? 0))}
          <p className="mt-3 text-sm">
            {trip.totals.overBudget ? <span className="text-signal-ink font-semibold">{t("Tahmini harcama bütçeni aşıyor. ", "Estimated spending exceeds your budget. ")}</span>
              : trip.totals.unknownCount > 0 ? <span className="font-semibold">{t("Bilinen kalemler bütçen içinde; ücreti bilinmeyenler eklenince aşabilir. ", "Known items fit your budget; unknown prices could push it over. ")}</span>
              : <span className="font-semibold">{t("Bütçen içinde. ", "Within budget. ")}</span>}
            {trip.totals.savingsTRY > 0 && t(`İndirimlerle ${trip.totals.savingsTRY.toLocaleString(loc)} TL tasarruf. `, `${trip.totals.savingsTRY.toLocaleString(loc)} TL saved with discounts. `)}
            {trip.totals.unknownCount > 0 && t(`${trip.totals.unknownCount} kalemin ücreti bilinmiyor ve toplama eklenmedi.`, `${trip.totals.unknownCount} ${trip.totals.unknownCount === 1 ? "item has an unknown price and isn’t" : "items have unknown prices and aren’t"} in the total.`)}
          </p>
        </section>
      )}
      {(trip.adjustments.length > 0 || trip.museumCardNote) && (
        <section className="mt-6 rounded-2xl bg-tint p-5 text-sm space-y-1">
          <h2 className="font-display text-xl font-bold">{t("Planda yaptığımız değişiklikler", "Changes we made to the plan")}</h2>
          {trip.adjustments.map((a) => <p key={a}>{a}</p>)}
          {trip.museumCardNote && <p>{trip.museumCardNote}</p>}
        </section>
      )}

      {trip.recoverKey && !trip.shared && <RecoverLink recoverKey={trip.recoverKey} tripId={id} />}
      {!trip.unlocked && (trip.lockedDays.length > 0 || trip.days[0]?.items.some((i) => i.kind !== "meal")) && (
        <section id="paywall" className="mt-10 scroll-mt-20 rounded-2xl bg-pine text-sage p-6 md:p-8" ref={(el) => {
          if (!el || viewedRef.current) return; // once per page: the ref callback runs again on every re-render (the clock ticks each minute)
          const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !viewedRef.current) { viewedRef.current = true; track("paywall_viewed", { from: "scroll", ab: shown }); io.disconnect(); } }, { threshold: 0.15 });
          io.observe(el);
          return () => io.disconnect();
        }}>
          <h2 id="paywall-title" tabIndex={-1} className="font-display text-4xl font-bold outline-none">{trip.lockedDays.length ? t(`Kalan ${trip.lockedDays.length} günü aç`, trip.lockedDays.length === 1 ? "Unlock the remaining day" : `Unlock the remaining ${trip.lockedDays.length} days`) : t("Bütçe özetini ve yazdırılabilir planı aç", "Unlock the budget summary and printable plan")}</h2>
          {trip.lockedDays.length > 0 && <ul className="mt-3 max-w-2xl divide-y divide-sage/20 border-y border-sage/20" aria-label={t("Hazır kilitli günler", "Locked days, ready")}>
            {trip.lockedDays.map((x) => <li key={x.index} className="py-2 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2"><span className="font-bold text-sun">{t(`${x.index + 1}. gün`, `Day ${x.index + 1}`)}</span><span>{x.preview.join(" · ") || zl(x.zone)} <span className="text-sage/75 text-sm whitespace-nowrap">· {t(`${x.stops} durak${x.stops === 1 ? ", kısa gün" : ""}`, `${x.stops} stop${x.stops === 1 ? ", short day" : "s"}`)}</span></span></li>)}
          </ul>}
          <p className="mt-2 text-sage/85 max-w-2xl">{t("Ödeme yapmasan da ilk gün, Keşfet ve yol tarifleri ücretsiz kalır.", "Without paying, day one, Explore and directions stay free.")}</p>
          <details className="mt-3 max-w-2xl text-sm text-sage/85">
            <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-sage underline">{t("Kilitli günlerin ayrıntısı", "What the locked days hold")}</summary>
            {trip.lockedSum && trip.lockedDays.length > 0 && <p className="mt-2 tnum">{t(`Kilitli günlerde toplam yaklaşık ${trip.lockedSum.km.toLocaleString(loc)} km ve ${trip.lockedSum.travelMin} dk yol (tahmin); bilinen harcama yaklaşık ${Math.round(trip.lockedSum.knownTRY).toLocaleString(loc)} TL${trip.lockedSum.unknown ? `, ${trip.lockedSum.unknown} durağın ücreti bilinmiyor` : ""}.`, `The locked days hold about ${trip.lockedSum.km.toLocaleString(loc)} km and ${trip.lockedSum.travelMin} min of travel (estimate); known spending about ${Math.round(trip.lockedSum.knownTRY).toLocaleString(loc)} TL${trip.lockedSum.unknown ? `, ${trip.lockedSum.unknown} ${trip.lockedSum.unknown === 1 ? "stop has an unknown price" : "stops have unknown prices"}` : ""}.`)}</p>}
            {trip.proof.stops > 0 && <p className="mt-2">{t(`Bu plan ${trip.proof.stops} durak${trip.proof.verified ? `; ${trip.proof.verified} tanesinin saati resmî kaynaktan, kaynağı ve kontrol tarihiyle` : ""}. O gün kapalı olan yerler plana konmadı; ödedikten sonra plan internetsiz de açılır.`, `This plan has ${trip.proof.stops} stops${trip.proof.verified ? `; ${trip.proof.verified} with hours from an official source, with the source and check date` : ""}. Places closed that day were left out; once paid, the plan opens offline too.`)}</p>}
          </details>
          {trip.sandbox === true && <p className="mt-4 inline-block rounded-lg bg-sun/90 px-3 py-1 text-sm font-semibold text-ink">{t("Test ödemesi: gerçek para çekilmez.", "Test payment: no real money is charged.")}</p>}
          {((pid: "tam" | "tam-takvim") => { const p = PACKAGES.tam, price = trip.prices[pid], extra = trip.prices["tam-takvim"] - trip.prices.tam; return (
            <div className="mt-6 ticket text-ink p-5 flex flex-col max-w-xl">
              <p className="font-display text-2xl font-bold">{t(p.name, p.nameEn)}</p>
              <ul className="mt-2 text-sm space-y-1 list-disc pl-5">{(lang === "en" ? p.featuresEn : p.features).filter((f) => trip.lockedDays.length > 0 || !/Bütün günlerin|Her günün haritası|every day|each day/i.test(f)) /* a one-day plan already shows its only day */.map((f) => (trip.answers.city ?? "İstanbul") !== "İstanbul" && /öğrenci|student/i.test(f) ? t("Yemek bütçesi tahmini ve ücreti bilinmeyen kalem sayısı", "Meal budget estimate and the number of items with unknown prices") : f).map((f) => <li key={f}>{f}</li>)}</ul>
              {trip.answers.people > 1 && <label className="mt-4 flex min-h-11 items-center gap-3 rounded-xl border-2 border-line px-3 py-2 text-sm cursor-pointer has-[:checked]:border-pine">
                <input type="checkbox" className="size-5 accent-[var(--color-pine)]" checked={cal} disabled={!!paying} onChange={(e) => setCal(e.target.checked)} />
                <span>{t(`Grup Rotası (+${extra} TL): paylaşım linkiyle gruptaki herkes tam planı görür`, `Group Trip (+${extra} TL): everyone in your group sees the full plan from a share link`)}{cal && <span className="block font-semibold">{t(`${trip.answers.people} kişiyle kişi başı ${Math.ceil(trip.prices["tam-takvim"] / trip.answers.people)} TL`, `${Math.ceil(trip.prices["tam-takvim"] / trip.answers.people)} TL per person for ${trip.answers.people}`)}</span>}</span>
              </label>}
              <p className="mt-4 font-display text-5xl font-bold tnum text-pine border-t-2 border-dashed border-line pt-3">{price} TL{props.eur && (lang === "en" || trip.answers.visitor === "foreign") && <>{" "}<span className="ml-1 align-middle font-sans text-lg font-semibold text-muted">≈ €{(price / props.eur).toFixed(2)}</span></>}</p>
              {trip.answers.studentEdu && <p className="text-sm font-semibold text-ink">{t(`Öğrenci fiyatı: ${STUDENT_OFF_TRY} TL indirim uygulandı (okul e-postan doğrulandı).`, `Student price: ${STUDENT_OFF_TRY} TL off (school email verified).`)}</p>}
              {shown === "B" && <p className="text-sm font-semibold text-ink">{t(`Kilitli ${nPaid} gün için gün başına yaklaşık ${Math.round(price / nPaid)} TL`, `About ${Math.round(price / nPaid)} TL per locked day (${nPaid} days)`)}</p>}
              <p className="text-sm text-muted text-pretty">{(trip.sandbox ? t("Planın tamamı için toplam tutar. Tek seferlik ödeme; abonelik ve otomatik yenileme yok.", "Total for the whole plan. One-off payment; no subscription or auto-renewal.") : t("Planın tamamı için toplam tutar. Tek seferlik ödeme; abonelik ve otomatik yenileme yok. Ödemeden sonraki 14 gün içinde bu sayfadaki “İade iste” ile iade isteyebilirsin.", "Total for the whole plan. One-off payment; no subscription or auto-renewal. Within 14 days of paying you can ask for a refund with “Ask for a refund” on this page."))}</p>
              <button className="btn btn-accent mt-3" disabled={!!paying} onClick={() => buy(pid)}>
                {paying === pid ? t("Ödeme sayfası açılıyor", "Opening payment page") : t(`${price} TL öde ve aç`, `Pay ${price} TL and unlock`)}
              </button>
              <p className="mt-2 text-sm text-muted text-pretty">{t("Sonraki ekran iyzico’nun güvenli ödeme sayfası; kart bilgin bize gelmez.", "The next screen is iyzico’s secure payment page; your card details never reach us.")}</p>
            </div>
          );})(cal ? "tam-takvim" : "tam")}
          {payErr && <p role="alert" className="mt-4 font-semibold text-[#ffb4a3]">{payErr}</p>}
                  </section>
      )}
    </div>
  );
}
