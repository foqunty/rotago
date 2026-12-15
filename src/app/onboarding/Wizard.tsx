"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Answers, INTERESTS, Interest, Zone, ZONES } from "@/lib/types";
import { getSaved, track } from "@/lib/client";
import { maskDate, parseDate } from "@/lib/date";
import { useLang } from "@/components/LangProvider";
import { interestLabel, locale, pick, zoneLabel, type Lang } from "@/lib/lang";

type Draft = Partial<Answers>;
type Opt = { id: string; name: string; zone: Zone };
const KEY = "rg_onboarding";

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // Istanbul is UTC+3

interface Step {
  section: string;
  title: string;
  effect: string; // shown to the user: what this answer changes
  field?: keyof Answers;
  optional?: boolean;
  valid: (d: Draft) => boolean;
}

type T = (tr: string, en: string) => string;
const steps = (t: T): Step[] => [
  { section: t("Seyahatin", "Your trip"), title: t("Hangi gün başlıyorsun?", "Which day do you start?"), effect: t("Haftanın günü hangi müzelerin kapalı olduğunu belirler.", "The weekday decides which museums are closed."), field: "startDate", valid: (d) => !!d.startDate && d.startDate >= today() },
  { section: t("Seyahatin", "Your trip"), title: t("Kaç gün kalacaksın?", "How many days are you staying?"), effect: t("Plandaki gün sayısı.", "The number of days in the plan."), field: "days", valid: (d) => !!d.days },
  { section: t("Seyahatin", "Your trip"), title: t("Kaç kişisiniz?", "How many of you are there?"), effect: t("Bilet ve ulaşım toplamları kişi sayısıyla çarpılır; taksi 4 kişide bir araç sayılır.", "Ticket and transport totals are multiplied by the group size; a taxi counts as one car per 4 people."), field: "people", valid: (d) => !!d.people },
  { section: t("Seyahatin", "Your trip"), title: t("Kiminle gidiyorsun?", "Who are you travelling with?"), effect: t("Aile seçersen yalnız aile dostu yerler; arkadaş grubunda eğlence, çiftlerde manzara öne çıkar.", "Family keeps only family-friendly places; friends favour fun, couples favour views."), field: "group", valid: (d) => !!d.group },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("Konaklama hariç toplam bütçen ne kadar?", "What’s your total budget, excluding accommodation?"), effect: t("Aşılırsa en pahalı ücretli duraklar çıkarılır, ücretsiz olanlar öne alınır. Fiyatlar asla düşürülmez.", "If exceeded, the most expensive paid stops are removed and free ones move up. Prices are never lowered."), field: "budgetTRY", valid: (d) => d.budgetTRY != null && d.budgetTRY >= 0 },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("Nerede kalıyorsun ya da kalmayı düşünüyorsun?", "Where are you staying, or planning to stay?"), effect: t("Her gün buradan başlar; ilk gün bu bölgede geçer. Bilmiyorsan rotana göre bölge öneririz.", "Every day starts here and day one is spent in this area. If you don’t know, we suggest an area based on your route."), field: "stay", valid: (d) => !!d.stay },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("Uzun mesafelerde neyle gideceksin?", "How will you cover longer distances?"), effect: t("Yürüme sınırını aşan yollar için süre ve ücret hesabı.", "Time and fare for legs beyond your walking limit."), field: "transport", valid: (d) => !!d.transport },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("T.C. vatandaşı mısın?", "Are you a Turkish citizen?"), effect: t("Müzelerde yerli ve yabancı ziyaretçi tarifesi farklı.", "Museums charge different prices for Turkish citizens and foreign visitors."), field: "visitor", valid: (d) => !!d.visitor },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("Hepiniz Türkiye’de kayıtlı öğrenci misiniz?", "Are you all students registered in Türkiye?"), effect: t("Evet dersen öğrenci fiyatı olan yerlerde o fiyat ve öğrenci İstanbulkart ücreti kullanılır. Yabancı ziyaretçilere yerli öğrenci tarifesi uygulanmaz.", "If yes, student prices and the student İstanbulkart fare are used where they exist. Domestic student prices don’t apply to foreign visitors."), field: "student", valid: (d) => d.student != null },
  { section: t("Bütçen ve konaklaman", "Budget and stay"), title: t("Hepinizin Müzekart’ı var mı?", "Do you all have a Müzekart?"), effect: t("Müzekart yalnız T.C. vatandaşları içindir. Geçtiği yerlerde giriş 0 TL sayılır; yoksa almanın kazandırıp kazandırmadığını hesaplarız.", "Müzekart is for Turkish citizens only. Where it’s valid, entry counts as 0 TL; if you don’t have one, we work out whether buying it would pay off."), field: "museumCard", valid: (d) => d.museumCard != null },
  { section: t("Tercihlerin", "Your preferences"), title: t("Neler ilgini çeker?", "What are you interested in?"), effect: t("Durakların puanı: her eşleşen ilgi alanı yeri öne taşır.", "Stop scoring: each matching interest moves a place up."), field: "interests", valid: (d) => !!d.interests?.length },
  { section: t("Tercihlerin", "Your preferences"), title: t("Yemekte nasıl bir yer?", "What kind of places to eat?"), effect: t("Öğle ve akşam yemeğinde seçilen yerlerin fiyat seviyesi.", "The price level of lunch and dinner places."), field: "foodLevel", valid: (d) => !!d.foodLevel },
  { section: t("Tercihlerin", "Your preferences"), title: t("Vejetaryen misin?", "Are you vegetarian?"), effect: t("Evet dersen yalnız vejetaryen seçeneği olan restoranlar.", "If yes, only restaurants with vegetarian options."), field: "vegetarian", valid: (d) => d.vegetarian != null },
  { section: t("Tercihlerin", "Your preferences"), title: t("Akşam yemekten sonra da dışarıda olmak ister misin?", "Do you want to stay out after dinner?"), effect: t("Evet dersen günün sonuna bir akşam durağı eklenir. Saatini doğrulayamadığımız yerler (ör. İstiklal Caddesi gibi sokaklar) öyle işaretlenir.", "If yes, an evening stop is added at the end of the day. Places whose hours we couldn’t verify (e.g. streets like İstiklal Avenue) are marked."), field: "evening", valid: (d) => d.evening != null },
  { section: t("Seyahat tarzın", "Travel style"), title: t("Günde ne kadar yürüyebilirsin?", "How much can you walk per day?"), effect: t("Hangi mesafelerin yürünüp hangilerinin araçla gidileceğini ve günlük yürüme sınırını belirler.", "Decides which legs you walk, which you ride, and your daily walking limit."), field: "walking", valid: (d) => !!d.walking },
  { section: t("Seyahat tarzın", "Travel style"), title: t("Güne saat kaçta başlamak istersin?", "What time do you want to start the day?"), effect: t("Planın ilk saati. Açılıştan önce varırsan bekleme süresi gösterilir.", "The plan’s first time slot. If you arrive before opening, the wait is shown."), field: "startTime", valid: (d) => !!d.startTime },
  { section: t("Seyahat tarzın", "Travel style"), title: t("Tempon nasıl olsun?", "What pace do you want?"), effect: t("Günde 3, 4 ya da 5 durak.", "3, 4 or 5 stops a day."), field: "pace", valid: (d) => !!d.pace },
  { section: t("Seyahat tarzın", "Travel style"), title: t("Mutlaka görmek istediğin yerler var mı?", "Any places you must see?"), effect: t("Seçtiklerin, açık oldukları güne mutlaka konur. Kapalıysa uyarırız.", "Your picks are placed on a day they’re open. If closed, we warn you."), field: "mustSee", optional: true, valid: () => true },
  { section: t("Son kontrol", "Final check"), title: t("Cevaplarını kontrol et", "Check your answers"), effect: "", valid: () => true },
];

const STEP_COUNT = steps(pick("tr")).length;
const DEFAULTS: Draft = { days: 3, people: 2, budgetTRY: 6000, mustSee: [], interests: [] };

function Choice<T extends string | number | boolean>({ value, options, onChange, cols = 2 }: {
  value: T | undefined; options: { v: T; label: string; sub?: string }[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div role="radiogroup" className={`grid gap-2 ${cols === 3 ? "sm:grid-cols-3" : cols === 1 ? "" : "sm:grid-cols-2"}`}>
      {options.map((o) => (
        <button key={String(o.v)} role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className={`text-left rounded-2xl border-2 p-4 min-h-14 transition-colors ${value === o.v ? "border-pine bg-tint" : "border-line bg-white hover:border-pine/50"}`}>
          <span className="block font-semibold">{o.label}</span>
          {o.sub && <span className="block text-sm text-muted mt-0.5">{o.sub}</span>}
        </button>
      ))}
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
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const step = Math.min(Math.max(Number(params.get("s") ?? 0) || 0, 0), STEP_COUNT - 1);
  const s = STEPS[step];

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setD({ ...DEFAULTS, ...JSON.parse(raw) }); } catch {}
    setLoaded(true);
    track("onboarding_started");
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* private mode: draft just isn't kept */ } }, [d, loaded]);

  // Never land on a step whose earlier steps are unanswered (e.g. a shared ?s=12 link).
  const firstInvalid = STEPS.findIndex((x) => !x.valid(d));
  useEffect(() => {
    if (loaded && firstInvalid !== -1 && firstInvalid < step) router.replace(`/onboarding?s=${firstInvalid}`);
  }, [loaded, firstInvalid, step, router]);

  const set = <K extends keyof Answers>(k: K, v: Answers[K]) => setD((x) => ({ ...x, [k]: v }));
  const editing = params.get("edit") === "1";
  const go = (n: number, edit = false) => router.push(`/onboarding?s=${n}${edit ? "&edit=1" : ""}`, { scroll: true });
  const next = () => {
    if (!s.valid(d)) return;
    track("onboarding_step_completed", { step, field: String(s.field ?? "review") });
    go(editing ? STEPS.length - 1 : step + 1); // after "Değiştir", straight back to the review
  };

  const saved = useMemo(() => (loaded ? getSaved().map((x) => x.id) : []), [loaded]);
  const sortedOpts = useMemo(() => [...options].sort((a, b) => Number(saved.includes(b.id)) - Number(saved.includes(a.id))), [options, saved]);

  async function submit() {
    setSending(true); setError("");
    try {
      const r = await fetch("/api/trips", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ answers: d, consent }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? t("Plan oluşturulamadı.", "Couldn’t create the plan."));
      try {
        const ids: string[] = JSON.parse(localStorage.getItem("rg_trips") ?? "[]");
        localStorage.setItem("rg_trips", JSON.stringify([j.id, ...ids.filter((x) => x !== j.id)].slice(0, 20)));
      } catch { /* the trip exists on the server; the local list is only a shortcut */ }
      track("onboarding_completed");
      track("itinerary_generated", { days: d.days ?? 0 });
      router.push(`/trips/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : t("Plan oluşturulamadı.", "Couldn’t create the plan."));
      setSending(false);
    }
  }

  if (!loaded) return <div className="mx-auto max-w-2xl px-5 pt-10 text-muted">{t("Yükleniyor", "Loading")}</div>;
  const yesNo = (k: "student" | "museumCard" | "vegetarian" | "evening", yes: string, no: string) =>
    <Choice value={d[k]} onChange={(v) => set(k, v)} options={[{ v: true, label: yes }, { v: false, label: no }]} />;

  const body = (() => {
    switch (s.field) {
      case "startDate":
        return <DateField lang={lang} value={d.startDate} onChange={(v) => setD((x) => ({ ...x, startDate: v }))} />;
      case "days":
        return <Choice cols={3} value={d.days} onChange={(v) => set("days", v)} options={[1, 2, 3, 4, 5].map((n) => ({ v: n, label: t(`${n} gün`, n === 1 ? "1 day" : `${n} days`) }))} />;
      case "people":
        return (
          <div className="flex items-center gap-4">
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label={t("Azalt", "Decrease")} onClick={() => set("people", Math.max(1, (d.people ?? 1) - 1))}>−</button>
            <output className="font-display text-5xl tnum w-16 text-center" aria-live="polite">{d.people}</output>
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label={t("Artır", "Increase")} onClick={() => set("people", Math.min(12, (d.people ?? 1) + 1))}>+</button>
          </div>
        );
      case "group":
        return <Choice value={d.group} onChange={(v) => set("group", v)} options={[
          { v: "solo", label: t("Tek başıma", "On my own") }, { v: "friends", label: t("Arkadaşlarla", "With friends") }, { v: "couple", label: t("Partnerimle", "With my partner") }, { v: "family", label: t("Ailemle, çocuklarla", "With family and kids") }]} />;
      case "budgetTRY":
        return (
          <div>
            <output className="font-display text-5xl tnum text-pine" aria-live="polite">{(d.budgetTRY ?? 0).toLocaleString(locale(lang))} TL</output>
            <p className="text-sm text-muted">{t("Bütün grup için; yeme-içme, giriş ücretleri ve şehir içi ulaşım.", "For the whole group: food and drink, tickets and city transport.")}</p>
            <input type="range" min={0} max={50000} step={250} value={d.budgetTRY ?? 0} onChange={(e) => set("budgetTRY", Number(e.target.value))}
              aria-label={t("Bütçe", "Budget")} className="w-full mt-4 accent-[#1F3D2B] h-8" />
            <label className="mt-3 flex items-center gap-2 text-sm">{t("Elle yaz:", "Type it:")}
              <input type="number" inputMode="numeric" min={0} max={1000000} value={d.budgetTRY ?? 0}
                onChange={(e) => set("budgetTRY", Math.max(0, Math.min(1_000_000, Math.round(Number(e.target.value) || 0))))}
                className="h-11 w-36 rounded-xl border border-line px-3" /> TL
            </label>
          </div>
        );
      case "stay":
        return <Choice value={d.stay} onChange={(v) => set("stay", v)} options={[
          ...ZONES.map((z) => ({ v: z as Answers["stay"], label: zoneLabel(lang, z) })),
          { v: "unknown" as const, label: t("Henüz bilmiyorum", "Not sure yet"), sub: t("Rotana göre bir bölge önerelim", "We’ll suggest an area based on your route") }]} />;
      case "transport":
        return <Choice value={d.transport} onChange={(v) => set("transport", v)} options={[
          { v: "public", label: t("Toplu taşıma", "Public transport"), sub: t("Metro, tramvay, vapur, otobüs", "Metro, tram, ferry, bus") }, { v: "taxi", label: t("Taksi", "Taxi"), sub: t("Daha hızlı, daha pahalı", "Faster, more expensive") }]} />;
      case "visitor":
        return <Choice value={d.visitor} onChange={(v) => set("visitor", v)} options={[{ v: "local", label: t("Evet", "Yes") }, { v: "foreign", label: t("Hayır, yabancı ziyaretçiyim", "No, I’m a foreign visitor") }]} />;
      case "student": return yesNo("student", t("Evet, öğrenciyim", "Yes"), t("Hayır", "No"));
      case "museumCard": return yesNo("museumCard", t("Evet, var", "Yes"), t("Hayır", "No"));
      case "interests":
        return (
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("İlgi alanları", "Interests")}>
            {INTERESTS.map((i) => {
              const on = d.interests?.includes(i);
              return <button key={i} className="chip" aria-pressed={!!on}
                onClick={() => set("interests", on ? d.interests!.filter((x) => x !== i) : [...(d.interests ?? []), i])}>{interestLabel(lang, i)}</button>;
            })}
          </div>
        );
      case "foodLevel":
        return <Choice cols={3} value={d.foodLevel} onChange={(v) => set("foodLevel", v)} options={[
          { v: 1, label: t("Ucuz", "Cheap"), sub: t("Esnaf lokantası, sokak lezzeti", "Local canteens, street food") }, { v: 2, label: t("Orta", "Mid-range"), sub: t("Oturmalı restoran", "Sit-down restaurant") }, { v: 3, label: t("Fark etmez", "Any"), sub: t("Her seviye olabilir", "Any price level") }]} />;
      case "vegetarian": return yesNo("vegetarian", t("Evet", "Yes"), t("Hayır", "No"));
      case "evening": return yesNo("evening", t("Evet", "Yes"), t("Hayır, erken dönerim", "No, I’ll head back early"));
      case "walking":
        return <Choice cols={3} value={d.walking} onChange={(v) => set("walking", v)} options={[
          { v: "low", label: t("Az", "A little"), sub: t("Tek seferde en çok ~800 m", "At most ~800 m at a time") }, { v: "medium", label: t("Orta", "Moderate"), sub: "~1.5 km" }, { v: "high", label: t("Çok", "A lot"), sub: "~2.5 km" }]} />;
      case "startTime":
        return <Choice value={d.startTime} onChange={(v) => set("startTime", v)} options={(["08:00", "09:00", "10:00", "11:00"] as const).map((t) => ({ v: t, label: t }))} />;
      case "pace":
        return <Choice cols={3} value={d.pace} onChange={(v) => set("pace", v)} options={[
          { v: "relaxed", label: t("Sakin", "Relaxed"), sub: t("Günde 3 durak", "3 stops a day") }, { v: "normal", label: t("Dengeli", "Balanced"), sub: t("Günde 4 durak", "4 stops a day") }, { v: "packed", label: t("Yoğun", "Packed"), sub: t("Günde 5 durak", "5 stops a day") }]} />;
      case "mustSee":
        return (
          <div>
            {saved.length > 0 && <p className="text-sm text-muted mb-2">{t("Kaydettiğin yerler en üstte.", "Your saved places are at the top.")}</p>}
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("Mutlaka görmek istediklerin", "Must-see places")}>
              {sortedOpts.map((o) => {
                const on = d.mustSee?.includes(o.id);
                const full = (d.mustSee?.length ?? 0) >= 6 && !on;
                return <button key={o.id} className="chip" aria-pressed={!!on} disabled={full}
                  onClick={() => set("mustSee", on ? d.mustSee!.filter((x) => x !== o.id) : [...(d.mustSee ?? []), o.id])}>
                  {saved.includes(o.id) && <><span aria-hidden>★ </span><span className="sr-only">{t("Kaydettiğin yer:", "Saved place:")} </span></>}{o.name}</button>;
              })}
            </div>
            <p className="text-sm text-muted mt-2">{t("En çok 6 yer. Boş bırakabilirsin.", "Up to 6 places. You can leave this empty.")}</p>
          </div>
        );
      default:
        return (
          <div>
            <dl className="divide-y divide-line rounded-2xl bg-white border border-line">
              {STEPS.slice(0, -1).map((x, i) => (
                <div key={i} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-3 p-3">
                  <dt className="text-sm text-muted sm:text-ink min-w-0">{x.title}</dt>
                  <dd className="text-base sm:text-sm font-semibold sm:text-right flex items-center justify-between gap-3 min-w-0">
                    <span className="min-w-0 break-words">{summary(x.field!, d, options, lang)}</span>
                    <button className="shrink-0 min-h-11 px-3 rounded-lg underline text-moss text-sm cursor-pointer hover:bg-tint" aria-label={`${t("Değiştir", "Change")}: ${x.title}`} onClick={() => go(i, true)}>{t("Değiştir", "Change")}</button>
                  </dd>
                </div>
              ))}
            </dl>
            <label className="mt-6 flex gap-3 items-start rounded-2xl bg-white border border-line p-4">
              <input type="checkbox" className="mt-1 size-5 accent-[#1F3D2B]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span className="text-sm">{t("Cevaplarımın plan oluşturmak için işlenmesine ve bu tarayıcıyla ilişkilendirilerek saklanmasına açık rıza veriyorum.", "I give explicit consent for my answers to be processed to create a plan and stored linked to this browser.")}
                <Link href="/privacy" className="underline ml-1" target="_blank">{t("KVKK aydınlatma metni", "Privacy notice (KVKK)")}</Link>. {t("İstediğim zaman “Verimi sil” ile silebilirim.", "I can delete it any time with “Delete my data”.")}</span>
            </label>
            {error && <p role="alert" className="mt-3 text-sm font-semibold text-signal-ink">{error}</p>}
          </div>
        );
    }
  })();

  const total = STEPS.length;
  return (
    <div className="mx-auto max-w-2xl px-5 pt-6 pb-10">
      <div className="flex items-center justify-between text-sm font-semibold text-muted">
        <span>{s.section}</span><span className="tnum">{step + 1} / {total}</span>
      </div>
      <div className="mt-2 h-2 rounded-full bg-tint overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-label={t("İlerleme", "Progress")}>
        <div className="h-full bg-pine transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <h1 className="font-display text-3xl md:text-4xl font-bold text-pine mt-8 leading-tight">{s.title}</h1>
      {s.effect && <p className="mt-2 text-sm text-muted">{t("Bu cevap neyi değiştirir:", "What this changes:")} {s.effect}</p>}
      <div className="mt-6">{body}</div>

      <div className="sticky z-30 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] md:static mt-8 -mx-5 px-5 py-3 md:mx-0 md:px-0 md:py-0 bg-sage/95 backdrop-blur md:bg-transparent flex items-center gap-3">
        {step > 0 && <button className="btn btn-ghost" onClick={() => go(editing ? STEPS.length - 1 : step - 1)}>{t("Geri", "Back")}</button>}
        {step < total - 1 ? (
          <button className="btn btn-primary flex-1 sm:flex-none sm:px-8" disabled={!s.valid(d)} onClick={next}>
            {s.optional && !(d.mustSee?.length) ? t("Atla", "Skip") : t("Devam", "Continue")}
          </button>
        ) : (
          <button className="btn btn-accent flex-1 sm:flex-none sm:px-8" disabled={!consent || sending || firstInvalid !== -1 && firstInvalid < total - 1} onClick={submit}>
            {sending ? t("Rotan hazırlanıyor", "Building your trip") : t("Rotamı oluştur", "Create my trip")}
          </button>
        )}
      </div>
    </div>
  );
}

function summary(f: keyof Answers, d: Draft, options: Opt[], lang: Lang): string {
  const t = pick(lang);
  const v = d[f];
  if (v == null) return "—";
  switch (f) {
    case "startDate": return new Date(String(v) + "T12:00:00Z").toLocaleDateString(locale(lang), { day: "numeric", month: "long", weekday: "long" });
    case "days": return t(`${v} gün`, `${v} day${v === 1 ? "" : "s"}`);
    case "people": return t(`${v} kişi`, `${v} ${v === 1 ? "person" : "people"}`);
    case "group": return ({ solo: t("Tek başıma", "On my own"), friends: t("Arkadaşlarla", "With friends"), couple: t("Partnerimle", "With my partner"), family: t("Ailemle", "With family") } as Record<string, string>)[String(v)];
    case "budgetTRY": return `${Number(v).toLocaleString(locale(lang))} TL`;
    case "stay": return v === "unknown" ? t("Bilmiyorum", "Not sure") : zoneLabel(lang, v as Zone);
    case "transport": return v === "public" ? t("Toplu taşıma", "Public transport") : t("Taksi", "Taxi");
    case "visitor": return v === "local" ? t("T.C. vatandaşı", "Turkish citizen") : t("Yabancı ziyaretçi", "Foreign visitor");
    case "interests": return (v as string[]).map((i) => interestLabel(lang, i as Interest)).join(", ");
    case "foodLevel": return ["", t("Ucuz", "Cheap"), t("Orta", "Mid-range"), t("Fark etmez", "Any")][Number(v)];
    case "walking": return ({ low: t("Az", "A little"), medium: t("Orta", "Moderate"), high: t("Çok", "A lot") } as Record<string, string>)[String(v)];
    case "pace": return ({ relaxed: t("Sakin", "Relaxed"), normal: t("Dengeli", "Balanced"), packed: t("Yoğun", "Packed") } as Record<string, string>)[String(v)];
    case "mustSee": return (v as string[]).length ? (v as string[]).map((id) => options.find((o) => o.id === id)?.name ?? id).join(", ") : t("Yok", "None");
    default: return typeof v === "boolean" ? (v ? t("Evet", "Yes") : t("Hayır", "No")) : String(v);
  }
}

function DateField({ lang, value, onChange }: { lang: Lang; value?: string; onChange: (v: string | undefined) => void }) {
  const t = pick(lang);
  const [text, setText] = useState(value ? value.split("-").reverse().join("/") : "");
  const iso = parseDate(text);
  const past = iso != null && iso < today();
  const error = text.length === 10 && (iso == null ? t("Böyle bir tarih yok.", "That date doesn’t exist.") : past ? t("Geçmiş bir tarih seçemezsin.", "Pick a date that isn’t in the past.") : "");
  return (
    <div>
      <label htmlFor="start-date" className="block text-sm text-muted">{t("Gün / Ay / Yıl", "Day / Month / Year")}</label>
      <input id="start-date" inputMode="numeric" autoComplete="off" placeholder={t("GG/AA/YYYY", "DD/MM/YYYY")} value={text}
        aria-invalid={!!error} aria-describedby="start-date-hint"
        onChange={(e) => { const v = maskDate(e.target.value); setText(v); const ok = parseDate(v); onChange(ok && ok >= today() ? ok : undefined); }}
        className="mt-1 h-14 w-full sm:w-72 rounded-2xl border-2 border-field bg-white px-4 text-lg tnum tracking-wide" />
      <p id="start-date-hint" className={`mt-2 text-sm ${error ? "text-signal" : "text-muted"}`} aria-live="polite">
        {error || (iso && !past ? new Date(iso + "T12:00:00Z").toLocaleDateString(locale(lang), { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : t("Örnek: 19/12/2026", "Example: 19/12/2026"))}
      </p>
    </div>
  );
}
