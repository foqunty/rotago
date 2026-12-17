"use client";
import { GoogleLogin } from "@/components/GoogleLogin";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Answers } from "@/lib/types";
import { INTERESTS, ZONES, type Zone } from "@/lib/labels";
import { getSaved, track } from "@/lib/client";
import { maskDate, parseDate, parseDuration } from "@/lib/date";
import { holidaysIn } from "@/lib/holidays";
import { LAST_STEP, STEP_COUNT, STEP_ORDER as ORDER } from "@/lib/onboarding";
import { PROVINCES, isProvince } from "@/lib/provinces";
import { packagePrice } from "@/lib/packages";
import { useLang } from "@/components/LangProvider";
import { interestLabel, locale, pick, zoneLabel, type Lang } from "@/lib/lang";
import { MEAL_ESTIMATE_TRY } from "@/lib/engine";
import { MUSEUM_CARD_PROVINCES } from "@/lib/museum-card";

type Draft = Partial<Answers>;
type Opt = { id: string; name: string; zone: Zone };
const KEY = "rg_onboarding";

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // Istanbul is UTC+3
// Editing a trip that has already started: its own start date stays allowed (the server accepts it too).
let editStart = "";
const minStart = () => (editStart && editStart < today() ? editStart : today());
const PROOF_KEY = "rg_student_proof"; // 24-hour school-email proof, bound to this browser; kept so a reload keeps the student price

type T = (tr: string, en: string) => string;
// Ten screens; each one asks what it needs and everything else starts on a sensible default.
const steps = (t: T) => [
  { title: t("Ne zaman başlıyorsun?", "When do you start?"), valid: (d: Draft) => !!d.startDate && d.startDate >= minStart() },
  { title: t("Kaç kişisiniz?", "How many of you?"), valid: (d: Draft) => !!d.people && (d.people === 1 || !!d.group) },
  { title: t("Toplam bütçen ne kadar?", "What's your total budget?"), valid: (d: Draft) => (d.budgetTRY ?? 0) > 0 },
  { title: t("Nereye gidiyorsun?", "Where are you going?"), valid: (d: Draft) => !!d.city && (d.city !== "İstanbul" || !!d.stay) },
  { title: t("Sana uyanları seç", "Pick what applies"), valid: () => true },
  { title: t("Neler ilgini çeker?", "What are you into?"), valid: (d: Draft) => !!d.interests?.length },
  { title: t("Yemek için ne kadar harcamak istersin?", "How much do you want to spend on food?"), skip: true, valid: () => true },
  { title: t("Nasıl gezmek istersin?", "How do you like to get around?"), skip: true, valid: () => true },
  { title: t("Günün temposu", "Pace of the day"), skip: true, valid: () => true },
  { title: t("Mutlaka görmek istediğin yer var mı?", "Anywhere you must see?"), skip: true, valid: () => true },
  { title: t("Kaç gün kalacaksın?", "How many days?"), valid: (d: Draft) => !!d.days },
];

const DEFAULTS: Draft = {
  people: 1, budgetTRY: 6000, mustSee: [], interests: [], visitor: "local", student: false, museumCard: false,
  foodLevel: 3, vegetarian: false, evening: false, walking: "medium", transport: "public", pace: "normal", startTime: "09:00",
};
const QUICK_DAYS = [1, 2, 3, 4, 5, 7];
// The city comes first (budget and the rest depend on it). Outside İstanbul step 4 (discounts) is folded into the city step.
const flow = (d: Draft) => (void d, ORDER); // step 4 (citizen / student / Müzekart) in every province since 17.12: student price and euro tickets need it

function Choice<T extends string | number | boolean>({ value, options, onChange, cols = 2, label }: {
  value: T | undefined; options: { v: T; label: string }[]; onChange: (v: T) => void; cols?: number; label?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`grid gap-2 ${cols === 3 ? "grid-cols-3" : cols === 1 ? "" : "sm:grid-cols-2"}`}>
      {options.map((o) => (
        <button key={String(o.v)} aria-pressed={value === o.v} onClick={() => onChange(o.v)}
          className={`text-left rounded-[10px] border-2 px-4 py-3 min-h-12 font-semibold transition-colors ${value === o.v ? "border-pine bg-pine text-white" : "border-line bg-white hover:border-moss"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return <button className="chip" aria-pressed={on} onClick={() => onChange(!on)}>{children}</button>;
}

const Label = ({ children }: { children: React.ReactNode }) => <h2 className="mt-6 first:mt-0 mb-2 text-sm font-semibold text-ink">{children}</h2>;

function DaysField({ lang, value, onChange, city }: { lang: Lang; value?: number; onChange: (v: number | undefined) => void; city?: string }) {
  const t = pick(lang);
  const [text, setText] = useState(value && !QUICK_DAYS.includes(value) ? String(value) : "");
  const n = parseDuration(text);
  const bad = text.trim() !== "" && (n == null || n < 1 || n > 14);
  return (
    <div>
      <div role="group" aria-label={t("Gün sayısı", "Number of days")} className="flex flex-wrap gap-2">
        {QUICK_DAYS.map((k) => (
          <button key={k} className="chip" aria-pressed={value === k && !text}
            onClick={() => { setText(""); onChange(k); }}>{k === 7 ? t("1 hafta", "1 week") : t(`${k} gün`, k === 1 ? "1 day" : `${k} days`)}</button>
        ))}
      </div>
      <label htmlFor="days-free" className="mt-3 block text-sm text-muted">{t("Ya da kendin yaz", "Or type it")}</label>
      <input id="days-free" value={text} placeholder={t("ör. 4", "e.g. 4")} autoComplete="off" aria-invalid={bad} aria-describedby="days-hint"
        onChange={(e) => { setText(e.target.value); const v = parseDuration(e.target.value); onChange(v && v >= 1 && v <= 14 ? v : undefined); }}
        className="mt-1 h-12 w-full sm:w-72 rounded-2xl border-2 border-field bg-white px-4" />
      <p id="days-hint" className={`mt-1 text-sm ${bad ? "text-signal" : "text-muted"}`} aria-live="polite">
        {bad ? t("1 ile 14 gün arası olmalı.", "It must be 1 to 14 days.") : n ? t(`${n} gün`, n === 1 ? "1 day" : `${n} days`) : " "}
        {/* shortcut: the 27-place catalogue fills about 6 days; later days stay free until the catalogue grows */}
        {!bad && city === "İstanbul" && (n ?? value ?? 0) > 6 && <span className="block">{t("İstanbul’daki doğrulanmış yerler yaklaşık 6 güne yetiyor; sonraki günler serbest kalır.", "Istanbul’s verified places cover about 6 days; later days stay free.")}</span>}
      </p>
    </div>
  );
}

export function Wizard({ options }: { options: Opt[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const lang = useLang();
  const t = pick(lang);
  const STEPS = useMemo(() => steps(pick(lang)), [lang]);
  const [d, setD] = useState<Draft>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [consent, setConsent] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);
  const [error, setError] = useState("");
  const [quota, setQuota] = useState(false); // hit the 3-plans-a-day limit: point to the plans already made
  const [left, setLeft] = useState<number | null>(null); // plans this browser can still make today
  const [sending, setSending] = useState(false);
  const [proof, setProof] = useState(""); // school email checked: the server gives the student price only with this
  // "Cevaplarını değiştir" on a plan: the same trip rebuilt from its answers, no new plan and no draft overwritten.
  const [editFailed, setEditFailed] = useState(false);
  const editId = editFailed ? null : params.get("edit")?.match(/^[0-9a-f-]{36}$/i)?.[0] ?? null;
  useEffect(() => { if (d.city && isProvince(d.city)) try { localStorage.setItem("rg_local_city", d.city); document.cookie = `rg_city=${encodeURIComponent(d.city)}; path=/; max-age=31536000; samesite=lax`; } catch {} }, [d.city]); // Bugün and Keşfet open on this city
  useEffect(() => { if (!editId) fetch("/api/trips").then((r) => (r.ok ? r.json() : null)).then((j) => { if (typeof j?.left === "number") setLeft(j.left); }).catch(() => {}); }, [editId]);
  const sfx = editId ? `&edit=${editId}` : "";
  // Editing a plan opens on the summary, where each answer has its own "değiştir": no walking through every screen again.
  const step = Math.min(Math.max(Math.trunc(Number(params.get("s") ?? (params.get("edit") ? LAST_STEP : ORDER[0]))) || 0, 0), STEP_COUNT - 1);
  // Moving between steps puts focus on the new question, so screen readers announce it.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstStep = useRef(true);
  useEffect(() => { if (firstStep.current) { firstStep.current = false; return; } window.scrollTo(0, 0); titleRef.current?.focus({ preventScroll: true }); }, [step]);
  const s = STEPS[step];

  const restoreDraft = () => {
    try { const pr = localStorage.getItem(PROOF_KEY); if (pr && Number(pr.split(".")[0]) > Date.now()) setProof(pr); } catch {}
    try { const raw = localStorage.getItem(KEY); if (raw) { const r = JSON.parse(raw); setD({ ...DEFAULTS, ...r, interests: Array.isArray(r.interests) ? r.interests : [], mustSee: Array.isArray(r.mustSee) ? [...new Set<string>(r.mustSee)] : [] }); } else if (lang === "en") setD((x) => ({ ...x, visitor: "foreign", museumCard: false })); } catch {} // English UI: don't price a tourist as a citizen by default // an old or broken draft must not crash a step
  };
  useEffect(() => {
    if (editId) {
      fetch(`/api/trips/${editId}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((j) => { editStart = j.answers.startDate ?? ""; setD({ ...DEFAULTS, ...j.answers, city: j.answers.city ?? "İstanbul" }); setConsent(true); setLoaded(true); }) // older İstanbul trips have no city
        .catch(() => { restoreDraft(); setEditFailed(true); setError(t("Bu plan açılamadı; yeni bir rota oluşturabilirsin.", "Couldn’t open this plan; you can make a new trip.")); router.replace(`/onboarding?s=${ORDER[0]}`); setLoaded(true); }); // not this browser's plan: a new trip, consent box back
      return;
    }
    restoreDraft();
    const c = params.get("city"); // "Rotanı planla" from a city page or the home form
    if (c && isProvince(c)) setD((x) => (x.city === c ? x : { ...x, city: c as Answers["city"], mustSee: [], base: undefined })); // another province: old must-see ids and stay don't belong there
    setLoaded(true);
    track("onboarding_started");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- runs once on load; lang only picks the first default
  // "Verimi sil" in another tab removes the draft: start over here too, so the next keystroke can't write the old answers back.
  useEffect(() => {
    // Only a real deletion ("Verimi sil" writes rg_deleted every time), not another tab finishing its own plan; reload so every field and the consent box start empty.
    const sync = (e: StorageEvent) => { if (e.key === "rg_deleted" || e.key === null) location.reload(); };
    addEventListener("storage", sync);
    return () => removeEventListener("storage", sync);
  }, []);
  // Nothing answered yet (or just reset by "Verimi sil" in another tab): keep no draft, so the deleted key stays deleted.
  useEffect(() => { if (loaded && !editId) try { if (JSON.stringify(d) === JSON.stringify(DEFAULTS)) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode: draft just isn't kept */ } }, [d, loaded, editId]);

  // Never land on a step whose earlier steps are unanswered (e.g. a shared ?s=5 link).
  const order = flow(d);
  const pos = Math.max(order.indexOf(step), 0);
  const firstInvalidPos = order.findIndex((i) => !STEPS[i].valid(d));
  const firstInvalid = firstInvalidPos === -1 ? -1 : order[firstInvalidPos];
  useEffect(() => {
    if (loaded && firstInvalidPos !== -1 && firstInvalidPos < pos) router.replace(`/onboarding?s=${firstInvalid}${sfx}`);
    else if (loaded && !order.includes(step)) router.replace(`/onboarding?s=${ORDER.slice(ORDER.indexOf(step) + 1).find((i) => order.includes(i)) ?? LAST_STEP}${sfx}`); // a step this city doesn't need: the next one
  }, [loaded, firstInvalidPos, firstInvalid, pos, step, order, router, sfx]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setD((x) => ({ ...x, [k]: v }));
  const go = (n: number) => router.push(`/onboarding?s=${n}${sfx}`, { scroll: true });
  const last = step === LAST_STEP;
  const next = () => {
    if (!s.valid(d)) return;
    track("onboarding_step_completed", { step });
    go(editId ? LAST_STEP : order[pos + 1]); // editing: one answer changed, straight back to the summary
  };

  const saved = useMemo(() => (loaded ? getSaved().map((x) => x.id) : []), [loaded]);
  const sortedOpts = useMemo(() => [...options].sort((a, b) => Number(saved.includes(b.id)) - Number(saved.includes(a.id))), [options, saved]);

  async function submit() {
    setSending(true); setError(""); setQuota(false);
    // One person travels solo; the engine still needs a group.
    const answers = { ...d, stay: d.stay ?? "unknown", vegetarian: false, group: d.people === 1 ? "solo" : d.group, museumCard: d.visitor === "local" && !!d.museumCard };
    try {
      const r = await fetch(editId ? `/api/trips/${editId}/edit` : "/api/trips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers, consent, studentProof: proof || undefined }) });
      const j = await r.json().catch(() => ({})); // a server error page is not JSON: show our own message, not "Unexpected end of JSON input"
      if (r.status === 429 && j.code === "browser") setQuota(true); // the per-connection limit has no plans of this browser to point to
      if (r.status === 401 && j.login) { localStorage.setItem("rg_after_login", `/onboarding?s=${LAST_STEP}`); setNeedLogin(true); }
      if (r.status === 429 && j.code === "ip" && j.retryAt) { const r0 = new Date(j.retryAt), day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }); const at = (day(r0) !== day(new Date()) ? t("yarın ", "tomorrow ") : "") + r0.toLocaleTimeString(locale(lang), { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }); throw new Error(t(`Bu bağlantıdan son 24 saatte çok fazla plan oluşturuldu. ${at} sonrasında tekrar dene.`, `Too many plans from this connection in the last 24 hours. Try again after ${at}.`)); }
      if (!r.ok) throw new Error(j.error ?? t("Plan oluşturulamadı.", "Couldn’t create the plan."));
      try {
        const ids: string[] = JSON.parse(localStorage.getItem("rg_trips") ?? "[]");
        localStorage.setItem("rg_trips", JSON.stringify([j.id, ...ids.filter((x) => x !== j.id)].slice(0, 20)));
        if (!editId) localStorage.removeItem(KEY); // the next trip starts from blank questions
      } catch { /* the trip exists on the server; the local list is only a shortcut */ }
      track("onboarding_completed");
      track("itinerary_generated");
      router.push(`/trips/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Plan oluşturulamadı.", "Couldn’t create the plan."));
      setSending(false);
    }
  }

  if (!loaded) return <div className="mx-auto max-w-2xl px-5 pt-10 text-muted">{t("Yükleniyor", "Loading")}</div>;

  const body = (() => {
    switch (step) {
      case 0:
        return (<>
          <Label>{t("Başlangıç tarihi", "Start date")}</Label>
          <DateField lang={lang} value={d.startDate} onChange={(v) => setD((x) => ({ ...x, startDate: v }))} />
        </>);
      case 10:
        return (<>
          <DaysField lang={lang} city={d.city} value={d.days} onChange={(v) => setD((x) => ({ ...x, days: v }))} />
          {d.startDate && d.days && holidaysIn(d.startDate, d.days).length > 0 && <p role="status" className="mt-4 rounded-2xl bg-white border border-line p-4 text-sm">
            {t(`Gezin ${holidaysIn(d.startDate, d.days).map((h) => h[0]).join(", ")} tatiline denk geliyor. Bazı müze ve dükkânlar kapalı ya da farklı saatte olabilir; gitmeden kontrol et.`,
              `Your trip falls on ${holidaysIn(d.startDate, d.days).map((h) => h[1]).join(", ")}. Some museums and shops may be closed or keep different hours; check before you go.`)}</p>}
        </>);
      case 1:
        return (<>
          <div className="flex items-center gap-4">
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label={t("Azalt", "Decrease")} onClick={() => set("people", Math.max(1, (d.people ?? 1) - 1))}>−</button>
            <output className="font-display text-5xl tnum w-16 text-center" aria-live="polite">{d.people}</output>
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label={t("Artır", "Increase")} onClick={() => set("people", Math.min(12, (d.people ?? 1) + 1))}>+</button>
          </div>
          {(d.people ?? 1) > 1 && <>
            <Label>{t("Kiminle?", "Who with?")}</Label>
            <Choice label={t("Kiminle?", "Who with?")} value={d.group} onChange={(v) => set("group", v)} options={[
              { v: "friends", label: t("Arkadaşlarla", "Friends") }, { v: "couple", label: t("Sevgilimle / eşimle", "Partner") }, { v: "family", label: t("Ailemle", "Family") }]} />
          </>}
        </>);
      case 2:
        return (<>
          <p className="mb-2 text-sm font-semibold">{t("Konaklama hariç, tüm grup için", "Excluding accommodation, for the whole group")}</p>
          <output className="font-display text-4xl tnum text-pine" aria-live="polite">{(d.budgetTRY ?? 0).toLocaleString(locale(lang))} TL</output>
          <input type="range" min={250} max={Math.max(50000, d.budgetTRY ?? 0)} step={250} value={d.budgetTRY ?? 0} onChange={(e) => set("budgetTRY", Number(e.target.value))}
            aria-label={t("Bütçe", "Budget")} className="w-full mt-3 accent-[#1F3D2B] h-11" />
          <label className="mt-2 flex items-center gap-2 text-sm">{t("Elle yaz:", "Type it:")}
            <input type="number" inputMode="numeric" min={1} max={1000000} value={d.budgetTRY ?? 0}
              onChange={(e) => set("budgetTRY", Math.max(0, Math.min(1_000_000, Math.round(Number(e.target.value) || 0))))}
              className="h-11 w-36 rounded-xl border-2 border-field px-3" /> TL
          </label>
          {(() => {
            // Anchor: two meals a day per person at the engine's mid estimate, plus entries/transport at about half that. An estimate, said so.
            const low = (d.people ?? 1) * (d.days ?? 1) * MEAL_ESTIMATE_TRY[2] * 2, high = Math.round((low * 1.5) / 250) * 250;
            return <div className="mt-4 rounded-xl bg-tint p-4 text-sm">
              <p>{t(`${d.city ?? "Bu ilde"} ${d.days ?? 1} gün, ${d.people ?? 1} kişi için kabaca ${low.toLocaleString(locale(lang))}–${high.toLocaleString(locale(lang))} TL`, `For ${d.days ?? 1} day(s), ${d.people ?? 1} people: roughly ${low.toLocaleString(locale(lang))}–${high.toLocaleString(locale(lang))} TL`)} <span className="tag tag-est">{t("Tahmin", "Estimate")}</span></p>
              <p className="text-muted mt-1">{t("Kişi başı günde 2 yemek (~650 TL) ve giriş ile ulaşım payı. Bütçe, plandaki yemek yerlerini ve ücretli durakları belirler.", "Two meals a day per person (~650 TL) plus entries and transport. The budget decides the food stops and paid places in the plan.")}</p>
              <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("Hazır bütçeler", "Preset budgets")}>
                {[low, high, Math.round((high * 1.5) / 250) * 250].map((v) => <button key={v} className="chip tnum" aria-pressed={d.budgetTRY === v} onClick={() => set("budgetTRY", v)}>{v.toLocaleString(locale(lang))} TL</button>)}
              </div>
            </div>;
          })()}
        </>);
      case 3:
        return (
          <>
            <label htmlFor="trip-city" className="block text-sm font-semibold">{t("İl", "Province")}</label>
            <select id="trip-city" disabled={!!editId} value={d.city ?? ""} onChange={(e) => setD((x) => ({ ...x, city: e.target.value as Answers["city"], base: undefined, mustSee: [] }))} className="mt-1 h-12 w-full sm:w-80 rounded-[10px] border-2 border-field bg-white px-3 text-base">
              <option value="" disabled>{t("İl seç", "Pick a province")}</option>
              {[...PROVINCES].sort((a, b) => a.localeCompare(b, "tr")).map((c) => <option key={c}>{c}</option>)}
            </select>
            {editId && <p className="mt-1 text-sm text-muted">{t("Bu planın ili değişmez; başka il için yeni rota oluştur.", "This plan’s province stays; make a new trip for another one.")}</p>}
            {!d.city ? null : d.city === "İstanbul" ? (<>
              <Label>{t("Nerede kalıyorsun?", "Where are you staying?")}</Label>
              <Choice label={t("Nerede kalıyorsun?", "Where are you staying?")} value={d.stay} onChange={(v) => set("stay", v)} options={[
                ...ZONES.map((z) => ({ v: z as Answers["stay"], label: zoneLabel(lang, z) })),
                { v: "unknown" as const, label: t("Henüz bilmiyorum", "Not sure yet") }]} />
            </>) : (
              <>
                {/* Citizenship is asked on the next step ("Sana uyanları seç"), now shown in every province */}
                <StayPicker city={d.city} value={d.base} onChange={(b) => set("base", b)} />
                <SavedPicker city={d.city} value={d.mustSee ?? []} onChange={(ids) => set("mustSee", ids)} />
                <p className="mt-4 text-sm text-muted">{t("Müze saatleri muze.gov.tr’den alınır ve “Resmî saat” diye işaretlenir. Diğer yerlerin saatleri OpenStreetMap’ten gelir ve resmî olmadığı yanında yazar.", "Museum hours come from muze.gov.tr and are marked “Official hours”. Other hours come from OpenStreetMap and say so next to them.")}</p>
              </>
            )}
          </>
        );
      case 4:
        return (
          <div className="flex flex-wrap gap-2">
            <div className="basis-full">
              <Choice label={t("Vatandaşlık", "Citizenship")} value={d.visitor} onChange={(v) => setD((x) => ({ ...x, visitor: v, museumCard: v === "local" && x.museumCard }))} options={[
                { v: "local" as const, label: (d.people ?? 1) > 1 ? t("Hepimiz T.C. vatandaşıyız", "We’re all Turkish citizens") : t("T.C. vatandaşıyım", "Turkish citizen") },
                { v: "foreign" as const, label: t("Yabancı ziyaretçi", "Foreign visitor") }]} />
              <p className="mt-1 mb-3 text-sm text-muted">{t("Müze giriş fiyatları buna göre yazılır.", "Museum entry prices follow this.")}</p>
            </div>
            <Toggle on={!!d.student} onChange={(v) => set("student", v)}>{(d.people ?? 1) > 1 ? t("Grubun hepsi öğrenci", "Everyone in the group is a student") : t("Öğrenciyim", "I’m a student")}</Toggle>
            <p className="basis-full -mt-1 text-sm text-muted">{t("Öğrenciysen müzelerde öğrenci fiyatı kullanılır; okul e-postanı doğrularsan plan da 40 TL ucuzlar.", "Students get museum student prices; verify a school email and the plan is 40 TL cheaper too.")}</p>
            {d.student && <StudentEmail verified={!!proof || !!d.studentEdu} onProof={(p) => { setProof(p); try { localStorage.setItem(PROOF_KEY, p); } catch {} }} />}
            {d.visitor === "local" && MUSEUM_CARD_PROVINCES.includes(d.city ?? "İstanbul") && <Toggle on={!!d.museumCard} onChange={(v) => set("museumCard", v)}>{(d.people ?? 1) > 1 ? t("Gruptaki herkesin geçerli Müzekart’ı var", "Everyone in the group has a valid Müzekart") : t("Müzekart’ım var", "I have a Müzekart")}</Toggle>}
          </div>
        );
      case 5: {
        const all = INTERESTS.every((i) => d.interests?.includes(i));
        return (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("İlgi alanları", "Interests")}>
            <button className="chip" aria-pressed={all} onClick={() => set("interests", all ? [] : [...INTERESTS])}>{t("Hepsi", "All")}</button>
            {INTERESTS.map((i) => {
              const on = d.interests?.includes(i);
              return <button key={i} className="chip" aria-pressed={!!on}
                onClick={() => set("interests", on ? d.interests!.filter((x) => x !== i) : [...(d.interests ?? []), i])}>{interestLabel(lang, i)}</button>;
            })}
          </div>
        );
      }
      case 6:
        return (<>
          <Choice cols={3} label={t("Yemek bütçesi", "Food budget")} value={d.foodLevel} onChange={(v) => set("foodLevel", v)} options={[
            { v: 1, label: t("Uygun", "Cheap") }, { v: 2, label: t("Orta", "Mid-range") }, { v: 3, label: t("Fark etmez", "Any") }]} />
        </>);
      case 7:
        return (<>
          <Label>{t("Yürüme", "Walking")}</Label>
          <Choice cols={3} label={t("Yürüme", "Walking")} value={d.walking} onChange={(v) => set("walking", v)} options={[
            { v: "low", label: t("Az", "A little") }, { v: "medium", label: t("Orta", "Moderate") }, { v: "high", label: t("Çok", "A lot") }]} />
          <Label>{t("Uzak yerlere", "Longer trips")}</Label>
          <Choice label={t("Uzak yerlere", "Longer trips")} value={d.transport} onChange={(v) => set("transport", v)} options={[
            { v: "public", label: t("Toplu taşıma", "Public transport") }, { v: "taxi", label: t("Taksi", "Taxi") }, { v: "car", label: t("Kendi aracımla", "My own car") }]} />
        </>);
      case 8:
        return (<>
          <Label>{t("Tempo", "Pace")}</Label>
          <Choice cols={3} label={t("Tempo", "Pace")} value={d.pace} onChange={(v) => set("pace", v)} options={[
            { v: "relaxed", label: t("Sakin", "Relaxed") }, { v: "normal", label: t("Dengeli", "Balanced") }, { v: "packed", label: t("Yoğun", "Packed") }]} />
          <Label>{t("Güne başlama saati", "Start of the day")}</Label>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("Güne başlama saati", "Start of the day")}>
            {(["08:00", "09:00", "10:00", "11:00"] as const).map((h) => <button key={h} className="chip tnum" aria-pressed={d.startTime === h} onClick={() => set("startTime", h)}>{h}</button>)}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Toggle on={!!d.evening} onChange={(v) => set("evening", v)}>{t("Akşam yemekten sonra da gezerim", "I stay out after dinner")}</Toggle>
          </div>
        </>);
      default:
        return (<>
          <p className="mb-3 text-sm text-muted">{t("İsteğe bağlı: en fazla 6 yer seç, plana açık oldukları güne girer. Boş bırakırsan plan ilgi alanlarına göre kurulur.", "Optional: pick up to 6 places; they go in on a day they are open. Leave it empty and the plan follows your interests.")}</p>
          {(d.city ?? "İstanbul") !== "İstanbul" ? <ProvinceMustSee city={d.city!} value={d.mustSee ?? []} saved={saved} onChange={(ids) => set("mustSee", ids)} /> :
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("Mutlaka görmek istediklerin", "Must-see places")}>
            {sortedOpts.map((o) => {
              const on = d.mustSee?.includes(o.id);
              const full = (d.mustSee ?? []).filter((x) => sortedOpts.some((s) => s.id === x)).length >= 6 && !on; // places gone from the list don't count
              return <button key={o.id} className="chip" aria-pressed={!!on} disabled={full}
                onClick={() => set("mustSee", on ? d.mustSee!.filter((x) => x !== o.id) : [...(d.mustSee ?? []), o.id])}>
                {saved.includes(o.id) && <><span aria-hidden>★ </span><span className="sr-only">{t("Kaydettiğin yer:", "Saved place:")} </span></>}{o.name}</button>;
            })}
          </div>}
          <section aria-labelledby="ozet" className="mt-8 ticket p-4">
            <h2 id="ozet" className="font-display text-xl font-bold">{t("Cevapların", "Your answers")}</h2>
            <dl className="mt-2 grid grid-cols-[auto_1fr_auto] gap-x-3 text-sm">
              {([
                [3, t("İl", "Province"), `${d.city ?? "—"}${d.city === "İstanbul" && d.stay ? ` · ${d.stay === "unknown" ? t("konaklama belli değil", "stay not set") : zoneLabel(lang, d.stay as Zone)}` : ""}`],
                [0, t("Tarih", "Dates"), d.startDate ? `${new Date(d.startDate + "T12:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "long", timeZone: "UTC" })} · ${t(`${d.days} gün`, `${d.days} day(s)`)}` : "—"],
                [1, t("Kişi", "People"), String(d.people ?? 1)],
                [2, t("Bütçe", "Budget"), `${(d.budgetTRY ?? 0).toLocaleString(locale(lang))} TL`],
                [5, t("İlgi", "Interests"), (d.interests ?? []).map((i) => interestLabel(lang, i)).join(", ") || "—"],
              ] as [number, string, string][]).map(([k, label, v]) => <div key={k} className="contents">
                <dt className="py-2 font-semibold">{label}</dt><dd className="py-2">{v}</dd>
                <dd><button className="min-h-11 underline text-moss" onClick={() => go(k)}>{t("değiştir", "change")}</button></dd>
              </div>)}
            </dl>
            <details className="mt-2 text-sm">
              <summary className="min-h-11 flex items-center cursor-pointer font-semibold text-pine underline">{t("Diğer cevapların ve varsayılanlar", "Your other answers and defaults")}</summary>
              <dl className="mt-1 grid grid-cols-[auto_1fr_auto] gap-x-3">
                {([
                  ...(d.city && d.city !== "İstanbul" ? [[3, t("Kaldığın yer", "Stay"), d.base?.name ?? t("belli değil", "not set")]] : []),
                  [4, t("İndirimler", "Discounts"), [d.visitor === "foreign" ? t("yabancı ziyaretçi", "foreign visitor") : t("T.C. vatandaşı", "Turkish citizen"), d.student ? t("öğrenci", "student") : "", d.museumCard ? "Müzekart" : ""].filter(Boolean).join(", ")],
                  [6, t("Yemek", "Food"), [t("uygun", "cheap"), t("orta", "mid-range"), t("fark etmez", "any")][(d.foodLevel ?? 2) - 1]],
                  [7, t("Yürüme / ulaşım", "Walking / transport"), `${({ low: t("az", "a little"), medium: t("orta", "moderate"), high: t("çok", "a lot") } as Record<string, string>)[d.walking ?? "medium"]} · ${d.transport === "taxi" ? t("taksi", "taxi") : d.transport === "car" ? t("kendi aracınla", "own car") : t("toplu taşıma", "public transport")}`],
                  [8, t("Tempo", "Pace"), `${({ relaxed: t("sakin", "relaxed"), normal: t("dengeli", "balanced"), packed: t("yoğun", "packed") } as Record<string, string>)[d.pace ?? "normal"]} · ${d.startTime ?? "09:00"}${d.evening ? t(" · akşam da", " · evenings too") : ""}`],
                ] as [number, string, string][]).map(([k, label, v]) => <div key={k} className="contents">
                  <dt className="py-2 font-semibold">{label}</dt><dd className="py-2">{v}</dd>
                  <dd><button className="min-h-11 underline text-moss" onClick={() => go(k)}>{t("değiştir", "change")}</button></dd>
                </div>)}
              </dl>
            </details>
          </section>
          {!editId && <label className="mt-8 flex gap-3 items-start rounded-2xl bg-white border border-line p-4">
            <input id="consent" type="checkbox" className="mt-1 size-5 accent-[#1F3D2B]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span className="text-sm">{t("Cevaplarımın plan oluşturmak için işlenmesine ve bu tarayıcıyla ilişkilendirilerek saklanmasına açık rıza veriyorum.", "I give explicit consent for my answers to be processed to create a plan and stored linked to this browser.")}
              <Link href="/privacy" className="underline ml-1" target="_blank">{t("KVKK aydınlatma metni", "Privacy notice (KVKK)")}</Link>. {t("İstediğim zaman “Verimi sil” ile silebilirim.", "I can delete it any time with “Delete my data”.")}</span>
          </label>}
          {((price) => <p className="mt-4 text-sm font-semibold">{t(`1. gün ücretsiz. Bu plan (${d.days ?? 1} gün) tamamı en fazla ${price} TL, tek seferlik; abonelik yok.`, `Day 1 is free. This plan (${d.days ?? 1} day${(d.days ?? 1) === 1 ? "" : "s"}) costs at most ${price} TL in full, one-off; no subscription.`)}</p>)(packagePrice("tam", d.days ?? 1, !!(d.student && (proof || d.studentEdu))))}
          {!editId && left != null && left <= 1 && <p className="mt-1 text-sm text-muted">{left ? t("Bu tarayıcıyla bugün 1 plan hakkın kaldı.", "You have 1 plan left in this browser today.") : t("Bu tarayıcıyla bugünkü 3 plan hakkın doldu; ilki 24 saati doldurunca yenisini oluşturabilirsin.", "You’ve used today’s 3 plans in this browser; you can make a new one 24 hours after the first.")}</p>}
          {error && <p role="alert" className="mt-3 text-sm font-semibold text-signal-ink">{error}{quota && <> <Link href="/trips" className="underline">{t("Rotalarım’a git", "Go to My trips")}</Link></>}</p>}
        </>);
    }
  })();

  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 pb-10 min-h-[calc(100dvh-8rem)]"> {/* keeps the footer and feedback form below the fold on short steps */}
      <div className="flex justify-end text-sm font-semibold text-muted"><span className="tnum">{pos + 1} / {order.length}</span></div>
      <div className="mt-2 h-2 rounded-full bg-tint overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={order.length} aria-valuenow={pos + 1} aria-label={t("İlerleme", "Progress")}>
        <div className="h-full bg-pine transition-[width] duration-300" style={{ width: `${((pos + 1) / order.length) * 100}%` }} />
      </div>
      {pos === 0 && !editId && left === 0 && <p className="mt-4 text-sm font-semibold text-signal-ink">{t("Bu tarayıcıyla bugünkü 3 plan hakkın doldu; ilki 24 saati doldurunca yenisini oluşturabilirsin.", "You’ve used today’s 3 plans in this browser; you can make a new one 24 hours after the first.")} <Link href="/trips" className="underline">{t("Rotalarım", "My trips")}</Link></p>}
      <h1 ref={titleRef} tabIndex={-1} className="font-display text-3xl md:text-4xl font-bold text-pine mt-8 leading-tight focus:outline-none">{s.title}</h1>
      <div className="mt-6">{body}</div>

      <div className="sticky z-30 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:static mt-8 -mx-5 px-5 py-3 md:mx-0 md:px-0 md:py-0 bg-sage md:bg-transparent border-t border-line md:border-0 flex flex-wrap items-center gap-3">
        {pos > 0 && <button className="btn btn-ghost" disabled={sending} onClick={() => go(order[pos - 1])}>{t("Geri", "Back")}</button>}
        {!last ? (<>
          <button className="btn btn-primary flex-1 sm:flex-none sm:px-8" disabled={!s.valid(d)} onClick={next}>{editId ? t("Özete dön", "Back to summary") : t("Devam", "Continue")}</button>
          {("skip" in s || firstInvalid === -1 || firstInvalid === LAST_STEP) && !editId && <button className="min-h-11 px-3 underline text-moss text-sm" onClick={() => go(LAST_STEP)}>{t("Son adıma geç", "Go to the last step")}</button>}
        </>) : (
          <button className="btn btn-accent flex-1 sm:flex-none sm:px-8" disabled={!consent || sending || firstInvalid !== -1 && firstInvalid !== LAST_STEP} onClick={submit}>
            {sending ? t("Rotan hazırlanıyor", "Building your trip") : editId ? t("Planı güncelle", "Update the plan") : t("Rotanı planla", "Plan your trip")}
          </button>
        )}
        {/* Say why the button is disabled instead of leaving it silently grey. */}
        {/* The line keeps its space once answered, so the bar doesn't jump and a second tap can't land on another option. */}
        {!last && <p className={`w-full text-sm text-muted ${s.valid(d) ? "invisible" : ""}`} aria-live="polite">{t("Devam etmek için bu soruyu cevapla.", "Answer this question to continue.")}</p>}
        {last && sending && <Building />}
        {last && needLogin && <GoogleLogin className="w-full" />}
        {last && !consent && !editId && <button type="button" className="w-full text-left text-sm text-muted underline min-h-11" onClick={() => { const c = document.getElementById("consent"); c?.scrollIntoView({ block: "center" }); c?.focus(); }}>{t("Rotayı oluşturmak için onay kutusunu işaretle.", "Tick the consent box to create your trip.")}</button>}
      </div>
    </div>
  );
}

/** Must-see in the other 80 provinces: Ministry museums first, then the province's named sights (OpenStreetMap), at most 6 like İstanbul. */
function ProvinceMustSee({ city, value, saved, onChange }: { city: string; value: string[]; saved: string[]; onChange: (ids: string[]) => void }) {
  const t = pick(useLang());
  const [opts, setOpts] = useState<{ id: string; name: string; official: boolean }[] | null>(null);
  const [failed, setFailed] = useState(false), [more, setMore] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    fetch(`/api/places?city=${encodeURIComponent(city)}&cats=museum,historic&named=1`, { signal: c.signal }).then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j: { places: { id: string; name: string; official?: unknown }[] }) => setOpts(j.places
        .filter((p) => /^osm-(node|way|relation)-\d+$/.test(p.id) && p.name.trim().length > 3)
        .map((p) => ({ id: p.id, name: p.name.trim(), official: !!p.official }))
        .sort((a, b) => Number(b.official) - Number(a.official) || Number(saved.includes(b.id)) - Number(saved.includes(a.id)))
        .slice(0, 24)))
      .catch(() => { if (!c.signal.aborted) setFailed(true); });
    return () => c.abort();
  }, [city, saved]);
  if (failed) return <p className="text-sm text-muted">{t("Yer listesi şu an yüklenemedi; plan ilgi alanlarına göre kurulur, durakları sonra değiştirebilirsin.", "Couldn’t load the place list right now; the plan follows your interests and you can swap stops afterwards.")}</p>;
  if (!opts) return <p className="text-sm text-muted" aria-live="polite">{t("Yerler yükleniyor…", "Loading places…")}</p>;
  if (!opts.length) return <p className="text-sm text-muted">{t("Plan ilgi alanlarına göre kurulur; durakları sonra tek tek değiştirebilirsin.", "The plan follows your interests; you can swap stops afterwards.")}</p>;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t("Mutlaka görmek istediklerin", "Must-see places")}>
      {opts.filter((o, i) => more || i < 8 || value.includes(o.id)).map((o) => {
        const on = value.includes(o.id), full = value.length >= 6 && !on;
        return <button key={o.id} className="chip" aria-pressed={on} disabled={full} onClick={() => onChange(on ? value.filter((x) => x !== o.id) : [...value, o.id])}>
          {saved.includes(o.id) && <><span aria-hidden>★ </span><span className="sr-only">{t("Kaydettiğin yer:", "Saved place:")} </span></>}{o.name}</button>;
      })}
      {!more && opts.length > 8 && <button type="button" className="min-h-11 px-2 text-sm font-semibold underline text-pine" onClick={() => setMore(true)}>{t(`${opts.length - 8} yer daha göster`, `Show ${opts.length - 8} more`)}</button>}
    </div>
  );
}

/** "Kaldığın yer": licensed stays of the province (Kültür ve Turizm Bakanlığı list); each day starts there. Optional. */
function StayPicker({ city, value, onChange }: { city: string; value?: Answers["base"]; onChange: (b: Answers["base"]) => void }) {
  const t = pick(useLang());
  const [q, setQ] = useState("");
  const [list, setList] = useState<{ id: string; name: string; type: string; district: string | null; lat: number; lng: number }[] | null>(null);
  useEffect(() => {
    if (value) return;
    if (q.trim().length < 2) { setList(null); return; } // an empty query listed unrelated hotels above "Devam" and moved it
    const c = new AbortController(), timer = setTimeout(() => fetch(`/api/stays?city=${encodeURIComponent(city)}&q=${encodeURIComponent(q)}`, { signal: c.signal })
      .then((r) => (r.ok ? r.json() : { stays: [] })).then((j) => setList(j.stays)).catch(() => {}), 250);
    return () => { clearTimeout(timer); c.abort(); };
  }, [city, q, value]);
  return (
    <div className="mt-6">
      <Label>{t("Kaldığın yer (isteğe bağlı)", "Where you stay (optional)")}</Label>
      {value ? (
        <p className="mt-2 flex flex-wrap items-center gap-3"><span className="font-semibold">{value.name}</span>
          <button className="min-h-11 underline" onClick={() => onChange(undefined)}>{t("Kaldır", "Remove")}</button></p>
      ) : (<>
        <label htmlFor="stay-q" className="block text-sm text-muted">{t("Otel ya da pansiyon adı yaz; günler oradan başlar.", "Type a hotel or guesthouse name; each day starts there.")}</label>
        <input id="stay-q" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" className="mt-1 h-12 w-full sm:w-80 rounded-[10px] border-2 border-field bg-white px-3 text-base" />
        {list && (list.length ? (
          <ul className="mt-2 space-y-1 max-h-64 overflow-y-auto">{list.map((s) => <li key={s.id}>
            <button className="chip text-left gap-1 py-2 h-auto" onClick={() => onChange({ lat: s.lat, lng: s.lng, name: s.name })}>{s.name}<span className="text-muted">· {[s.type, s.district].filter(Boolean).join(", ")}</span></button></li>)}</ul>
        ) : <p className="mt-2 text-sm text-muted">{t("Bakanlık listesinde konumu bilinen bir eşleşme yok; boş bırakabilirsin.", "No match with a known location on the Ministry list; you can leave it empty.")}</p>)}
      </>)}
    </div>
  );
}

/** "Kaydettiklerin": places saved in this province go into the plan on a day they are open (at most 6). */
function SavedPicker({ city, value, onChange }: { city: string; value: string[]; onChange: (ids: string[]) => void }) {
  const t = pick(useLang());
  const saved = useMemo(() => getSaved().filter((s) => s.district === city && /^osm-(node|way|relation)-\d+$/.test(s.id)), [city]);
  if (!saved.length) return null;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id].slice(0, 6));
  return (
    <div className="mt-6">
      <Label>{t("Kaydettiklerin: plana kesin girsin", "Your saved places: put them in the plan")}</Label>
      <div className="mt-2 flex flex-wrap gap-2">{saved.map((s) => <Toggle key={s.id} on={value.includes(s.id)} onChange={() => toggle(s.id)}>{s.name ?? s.id}</Toggle>)}</div>
      {value.length >= 6 && <p className="mt-1 text-sm text-muted">{t("En fazla 6 yer seçebilirsin.", "You can pick up to 6.")}</p>}
    </div>
  );
}

function DateField({ lang, value, onChange }: { lang: Lang; value?: string; onChange: (v: string | undefined) => void }) {
  const t = pick(lang);
  const [text, setText] = useState(value ? value.split("-").reverse().join("/") : "");
  const iso = parseDate(text);
  const past = iso != null && iso < minStart();
  const error = text.length === 10 && (iso == null ? t("Böyle bir tarih yok.", "That date doesn’t exist.") : past ? t("Geçmiş bir tarih seçemezsin.", "Pick a date that isn’t in the past.") : "");
  const shift = (n: number) => new Date(Date.parse(today() + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  // Dates are worked out on click too: a screen left open past midnight must not pick yesterday.
  const weekend = () => { const w = new Date(today() + "T12:00:00Z").getUTCDay(); return shift(w === 0 ? 0 : 6 - w); }; // this Saturday; today when it is already Saturday or Sunday
  const quick: [() => string, string, string][] = [[() => shift(0), "Bugün", "Today"], [() => shift(1), "Yarın", "Tomorrow"], [weekend, "Bu hafta sonu", "This weekend"]];
  const pickDay = (iso: string) => { setText(iso.split("-").reverse().join("/")); onChange(iso); };
  return (
    <div>
      <div role="group" aria-label={t("Hızlı tarih", "Quick date")} className="mb-3 flex flex-wrap gap-2">
        {quick.map(([iso, tr, en]) => <button key={tr} className="chip" aria-pressed={value === iso()} onClick={() => pickDay(iso())}>{t(tr, en)}</button>)}
      </div>
      <label htmlFor="start-date" className="block text-sm text-muted">{t("Ya da gün / ay / yıl yaz", "Or type day / month / year")}</label>
      <input id="start-date" inputMode="numeric" placeholder={t("gün/ay/yıl", "dd/mm/yyyy")} autoComplete="off" value={text}
        aria-invalid={!!error} aria-describedby="start-date-hint"
        onChange={(e) => { const v = maskDate(e.target.value); setText(v); const ok = parseDate(v); onChange(ok && ok >= minStart() ? ok : undefined); }}
        className="mt-1 h-14 w-full sm:w-72 rounded-2xl border-2 border-field bg-white px-4 text-lg tnum tracking-wide" />
      <p id="start-date-hint" className={`mt-2 text-sm ${error ? "text-signal" : "text-muted"}`} aria-live="polite">
        {error || (iso && !past ? new Date(iso + "T12:00:00Z").toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : t("Eğik çizgiler kendiliğinden eklenir.", "Slashes are added for you."))}
      </p>
    </div>
  );
}

/** "Öğrenciyim" + a school email (.edu / .edu.tr) code: opens the student price. Optional: museums' student prices apply either way. */
function StudentEmail({ verified, onProof }: { verified: boolean; onProof: (p: string) => void }) {
  const t = pick(useLang());
  const [email, setEmail] = useState(""), [code, setCode] = useState(""), [token, setToken] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const post = async (url: string, body: object) => { setBusy(true); setMsg(""); try { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) setMsg(j.error ?? t("Bir sorun oldu.", "Something went wrong.")); return r.ok ? j : null; } catch { setMsg(t("Bağlantı yok.", "No connection.")); return null; } finally { setBusy(false); } };
  if (verified) return <p className="basis-full text-sm font-semibold text-pine">{t("Okul e-postan doğrulandı: öğrenci fiyatı açık.", "School email verified: student price on.")}</p>;
  return (
    <div className="basis-full mt-1 rounded-[10px] border border-line p-3">
      <p className="text-sm">{t("Öğrenci fiyatı için okul e-postanı (.edu ya da .edu.tr) doğrula. E-postan saklanmaz; doğrulamasan da müzelerin öğrenci fiyatları planda kalır.", "Verify your school email (.edu or .edu.tr) for the student price. Your email isn't stored; museums' student prices stay in the plan either way.")}</p>
      {!token ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="edu-email">{t("Okul e-postası", "School email")}</label>
          <input id="edu-email" type="email" inputMode="email" autoComplete="email" placeholder="ad@ogr.universite.edu.tr" value={email} onChange={(e) => setEmail(e.target.value)} className="h-11 flex-1 min-w-56 rounded-[10px] border-2 border-field bg-white px-3 text-base" />
          <button type="button" className="btn btn-ghost" disabled={busy || email.length > 120 || !/^[^\s@]+@([a-z0-9-]+\.)+edu(\.[a-z]{2})?$/i.test(email.trim())} onClick={async () => { const j = await post("/api/student/code", { email }); if (j?.token) setToken(j.token); }}>{t("Kod gönder", "Send code")}</button>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="edu-code">{t("E-postadaki 8 haneli kod", "8-digit code from the email")}</label>
          <input id="edu-code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="12345678" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="h-11 w-36 rounded-[10px] border-2 border-field bg-white px-3 text-base tracking-widest" />
          <button type="button" className="btn btn-ghost" disabled={busy || code.length !== 8} onClick={async () => { const j = await post("/api/student/verify", { email, code, token }); if (j?.proof) onProof(j.proof); }}>{t("Doğrula", "Verify")}</button>
          <button type="button" className="text-sm underline" onClick={() => { setToken(""); setCode(""); }}>{t("Adresi değiştir", "Change address")}</button>
        </div>
      )}
      {token && !msg && <p role="status" className="mt-2 text-sm text-muted">{t(`Kod ${email} adresine gönderildi (15 dakika geçerli).`, `Code sent to ${email} (valid 15 minutes).`)}</p>}
      {msg && <p role="alert" className="mt-2 text-sm font-semibold text-signal-ink">{msg}</p>}
    </div>
  );
}

// The build takes 20–40 s; a button label alone looks frozen. Stages follow elapsed time, not server progress (the API answers once).
function Building() {
  const t = pick(useLang());
  const [sec, setSec] = useState(0);
  useEffect(() => { const id = setInterval(() => setSec((x) => x + 1), 1000); return () => clearInterval(id); }, []);
  const stage = sec < 6 ? t("İldeki yerleri topluyoruz", "Gathering places in the province") : sec < 18 ? t("Günlere sığdırıyoruz: açılış saatleri, yol süreleri", "Fitting the days: opening hours, travel times") : t("Fiyatları ve bütçeyi kontrol ediyoruz", "Checking prices and the budget");
  return (
    <div role="status" className="w-full text-sm">
      <p className="font-semibold">{stage}…</p>
      <p className="text-muted">{t("Genelde 20–40 saniye sürer. Bu sayfada kal.", "Usually takes 20–40 seconds. Stay on this page.")}</p>
    </div>
  );
}
