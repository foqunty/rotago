"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Answers, INTERESTS, INTEREST_LABEL, Zone, ZONES, ZONE_LABEL } from "@/lib/types";
import { getSaved, track } from "@/lib/client";

type Draft = Partial<Answers>;
type Opt = { id: string; name: string; zone: Zone };
const KEY = "rg_onboarding";

const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // Istanbul is UTC+3

interface Step {
  section: "Seyahatin" | "Bütçen ve konaklaman" | "Tercihlerin" | "Seyahat tarzın" | "Son kontrol";
  title: string;
  effect: string; // shown to the user: what this answer changes
  field?: keyof Answers;
  optional?: boolean;
  valid: (d: Draft) => boolean;
}

const STEPS: Step[] = [
  { section: "Seyahatin", title: "Hangi gün başlıyorsun?", effect: "Haftanın günü hangi müzelerin kapalı olduğunu belirler.", field: "startDate", valid: (d) => !!d.startDate && d.startDate >= today() },
  { section: "Seyahatin", title: "Kaç gün kalacaksın?", effect: "Plandaki gün sayısı.", field: "days", valid: (d) => !!d.days },
  { section: "Seyahatin", title: "Kaç kişisiniz?", effect: "Bilet ve ulaşım toplamları kişi sayısıyla çarpılır; taksi 4 kişide bir araç sayılır.", field: "people", valid: (d) => !!d.people },
  { section: "Seyahatin", title: "Kiminle gidiyorsun?", effect: "Aile seçersen yalnız aile dostu yerler; arkadaş grubunda eğlence, çiftlerde manzara öne çıkar.", field: "group", valid: (d) => !!d.group },
  { section: "Bütçen ve konaklaman", title: "Konaklama hariç toplam bütçen ne kadar?", effect: "Aşılırsa en pahalı ücretli duraklar çıkarılır, ücretsiz olanlar öne alınır. Fiyatlar asla düşürülmez.", field: "budgetTRY", valid: (d) => d.budgetTRY != null && d.budgetTRY >= 0 },
  { section: "Bütçen ve konaklaman", title: "Nerede kalıyorsun ya da kalmayı düşünüyorsun?", effect: "Her gün buradan başlar; ilk gün bu bölgede geçer. Bilmiyorsan rotana göre bölge öneririz.", field: "stay", valid: (d) => !!d.stay },
  { section: "Bütçen ve konaklaman", title: "Uzun mesafelerde neyle gideceksin?", effect: "Yürüme sınırını aşan yollar için süre ve ücret hesabı.", field: "transport", valid: (d) => !!d.transport },
  { section: "Bütçen ve konaklaman", title: "T.C. vatandaşı mısın?", effect: "Müzelerde yerli ve yabancı ziyaretçi tarifesi farklı.", field: "visitor", valid: (d) => !!d.visitor },
  { section: "Bütçen ve konaklaman", title: "Hepiniz Türkiye’de kayıtlı öğrenci misiniz?", effect: "Evet dersen öğrenci fiyatı olan yerlerde o fiyat ve öğrenci İstanbulkart ücreti kullanılır. Yabancı ziyaretçilere yerli öğrenci tarifesi uygulanmaz.", field: "student", valid: (d) => d.student != null },
  { section: "Bütçen ve konaklaman", title: "Hepinizin Müzekart’ı var mı?", effect: "Müzekart yalnız T.C. vatandaşları içindir. Geçtiği yerlerde giriş 0 TL sayılır; yoksa almanın kazandırıp kazandırmadığını hesaplarız.", field: "museumCard", valid: (d) => d.museumCard != null },
  { section: "Tercihlerin", title: "Neler ilgini çeker?", effect: "Durakların puanı: her eşleşen ilgi alanı yeri öne taşır.", field: "interests", valid: (d) => !!d.interests?.length },
  { section: "Tercihlerin", title: "Yemekte nasıl bir yer?", effect: "Öğle ve akşam yemeğinde seçilen yerlerin fiyat seviyesi.", field: "foodLevel", valid: (d) => !!d.foodLevel },
  { section: "Tercihlerin", title: "Vejetaryen misin?", effect: "Evet dersen yalnız vejetaryen seçeneği olan restoranlar.", field: "vegetarian", valid: (d) => d.vegetarian != null },
  { section: "Tercihlerin", title: "Akşam yemekten sonra da dışarıda olmak ister misin?", effect: "Evet dersen günün sonuna bir akşam durağı eklenir. Saatini doğrulayamadığımız yerler (ör. İstiklal Caddesi gibi sokaklar) öyle işaretlenir.", field: "evening", valid: (d) => d.evening != null },
  { section: "Seyahat tarzın", title: "Günde ne kadar yürüyebilirsin?", effect: "Hangi mesafelerin yürünüp hangilerinin araçla gidileceğini ve günlük yürüme sınırını belirler.", field: "walking", valid: (d) => !!d.walking },
  { section: "Seyahat tarzın", title: "Güne saat kaçta başlamak istersin?", effect: "Planın ilk saati. Açılıştan önce varırsan bekleme süresi gösterilir.", field: "startTime", valid: (d) => !!d.startTime },
  { section: "Seyahat tarzın", title: "Tempon nasıl olsun?", effect: "Günde 3, 4 ya da 5 durak.", field: "pace", valid: (d) => !!d.pace },
  { section: "Seyahat tarzın", title: "Mutlaka görmek istediğin yerler var mı?", effect: "Seçtiklerin, açık oldukları güne mutlaka konur. Kapalıysa uyarırız.", field: "mustSee", optional: true, valid: () => true },
  { section: "Son kontrol", title: "Cevaplarını kontrol et", effect: "", valid: () => true },
];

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
  const [d, setD] = useState<Draft>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const step = Math.min(Math.max(Number(params.get("s") ?? 0) || 0, 0), STEPS.length - 1);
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
      if (!r.ok) throw new Error(j.error ?? "Plan oluşturulamadı.");
      try {
        const ids: string[] = JSON.parse(localStorage.getItem("rg_trips") ?? "[]");
        localStorage.setItem("rg_trips", JSON.stringify([j.id, ...ids.filter((x) => x !== j.id)].slice(0, 20)));
      } catch { /* the trip exists on the server; the local list is only a shortcut */ }
      track("onboarding_completed");
      track("itinerary_generated", { days: d.days ?? 0 });
      router.push(`/trips/${j.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Plan oluşturulamadı.");
      setSending(false);
    }
  }

  if (!loaded) return <div className="mx-auto max-w-2xl px-5 pt-10 text-muted">Yükleniyor</div>;
  const yesNo = (k: "student" | "museumCard" | "vegetarian" | "evening", yes: string, no: string) =>
    <Choice value={d[k]} onChange={(v) => set(k, v)} options={[{ v: true, label: yes }, { v: false, label: no }]} />;

  const body = (() => {
    switch (s.field) {
      case "startDate":
        return <input type="date" aria-label="Başlangıç tarihi" min={today()} value={d.startDate ?? ""} onChange={(e) => set("startDate", e.target.value)}
          className="h-14 w-full sm:w-72 rounded-2xl border-2 border-line bg-white px-4 text-lg" />;
      case "days":
        return <Choice cols={3} value={d.days} onChange={(v) => set("days", v)} options={[1, 2, 3, 4, 5].map((n) => ({ v: n, label: `${n} gün` }))} />;
      case "people":
        return (
          <div className="flex items-center gap-4">
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label="Azalt" onClick={() => set("people", Math.max(1, (d.people ?? 1) - 1))}>−</button>
            <output className="font-display text-5xl tnum w-16 text-center" aria-live="polite">{d.people}</output>
            <button className="btn btn-ghost !w-12 !px-0 text-xl" aria-label="Artır" onClick={() => set("people", Math.min(12, (d.people ?? 1) + 1))}>+</button>
          </div>
        );
      case "group":
        return <Choice value={d.group} onChange={(v) => set("group", v)} options={[
          { v: "solo", label: "Tek başıma" }, { v: "friends", label: "Arkadaşlarla" }, { v: "couple", label: "Partnerimle" }, { v: "family", label: "Ailemle, çocuklarla" }]} />;
      case "budgetTRY":
        return (
          <div>
            <output className="font-display text-5xl tnum text-pine" aria-live="polite">{(d.budgetTRY ?? 0).toLocaleString("tr-TR")} TL</output>
            <p className="text-sm text-muted">Bütün grup için; yeme-içme, giriş ücretleri ve şehir içi ulaşım.</p>
            <input type="range" min={0} max={50000} step={250} value={d.budgetTRY ?? 0} onChange={(e) => set("budgetTRY", Number(e.target.value))}
              aria-label="Bütçe" className="w-full mt-4 accent-[#1F3D2B] h-8" />
            <label className="mt-3 flex items-center gap-2 text-sm">Elle yaz:
              <input type="number" inputMode="numeric" min={0} max={1000000} value={d.budgetTRY ?? 0}
                onChange={(e) => set("budgetTRY", Math.max(0, Math.min(1_000_000, Math.round(Number(e.target.value) || 0))))}
                className="h-11 w-36 rounded-xl border border-line px-3" /> TL
            </label>
          </div>
        );
      case "stay":
        return <Choice value={d.stay} onChange={(v) => set("stay", v)} options={[
          ...ZONES.map((z) => ({ v: z as Answers["stay"], label: ZONE_LABEL[z] })),
          { v: "unknown" as const, label: "Henüz bilmiyorum", sub: "Rotana göre bir bölge önerelim" }]} />;
      case "transport":
        return <Choice value={d.transport} onChange={(v) => set("transport", v)} options={[
          { v: "public", label: "Toplu taşıma", sub: "Metro, tramvay, vapur, otobüs" }, { v: "taxi", label: "Taksi", sub: "Daha hızlı, daha pahalı" }]} />;
      case "visitor":
        return <Choice value={d.visitor} onChange={(v) => set("visitor", v)} options={[{ v: "local", label: "Evet" }, { v: "foreign", label: "Hayır, yabancı ziyaretçiyim" }]} />;
      case "student": return yesNo("student", "Evet, öğrenciyim", "Hayır");
      case "museumCard": return yesNo("museumCard", "Evet, var", "Hayır");
      case "interests":
        return (
          <div className="flex flex-wrap gap-2" role="group" aria-label="İlgi alanları">
            {INTERESTS.map((i) => {
              const on = d.interests?.includes(i);
              return <button key={i} className="chip" aria-pressed={!!on}
                onClick={() => set("interests", on ? d.interests!.filter((x) => x !== i) : [...(d.interests ?? []), i])}>{INTEREST_LABEL[i]}</button>;
            })}
          </div>
        );
      case "foodLevel":
        return <Choice cols={3} value={d.foodLevel} onChange={(v) => set("foodLevel", v)} options={[
          { v: 1, label: "Ucuz", sub: "Esnaf lokantası, sokak lezzeti" }, { v: 2, label: "Orta", sub: "Oturmalı restoran" }, { v: 3, label: "Fark etmez", sub: "Her seviye olabilir" }]} />;
      case "vegetarian": return yesNo("vegetarian", "Evet", "Hayır");
      case "evening": return yesNo("evening", "Evet", "Hayır, erken dönerim");
      case "walking":
        return <Choice cols={3} value={d.walking} onChange={(v) => set("walking", v)} options={[
          { v: "low", label: "Az", sub: "Tek seferde en çok ~800 m" }, { v: "medium", label: "Orta", sub: "~1,5 km" }, { v: "high", label: "Çok", sub: "~2,5 km" }]} />;
      case "startTime":
        return <Choice value={d.startTime} onChange={(v) => set("startTime", v)} options={(["08:00", "09:00", "10:00", "11:00"] as const).map((t) => ({ v: t, label: t }))} />;
      case "pace":
        return <Choice cols={3} value={d.pace} onChange={(v) => set("pace", v)} options={[
          { v: "relaxed", label: "Sakin", sub: "Günde 3 durak" }, { v: "normal", label: "Dengeli", sub: "Günde 4 durak" }, { v: "packed", label: "Yoğun", sub: "Günde 5 durak" }]} />;
      case "mustSee":
        return (
          <div>
            {saved.length > 0 && <p className="text-sm text-muted mb-2">Kaydettiğin yerler en üstte.</p>}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Mutlaka görmek istediklerin">
              {sortedOpts.map((o) => {
                const on = d.mustSee?.includes(o.id);
                const full = (d.mustSee?.length ?? 0) >= 6 && !on;
                return <button key={o.id} className="chip" aria-pressed={!!on} disabled={full}
                  onClick={() => set("mustSee", on ? d.mustSee!.filter((x) => x !== o.id) : [...(d.mustSee ?? []), o.id])}>
                  {saved.includes(o.id) && <span aria-label="Kaydettiğin yer">★ </span>}{o.name}</button>;
              })}
            </div>
            <p className="text-sm text-muted mt-2">En çok 6 yer. Boş bırakabilirsin.</p>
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
                    <span className="min-w-0 break-words">{summary(x.field!, d, options)}</span>
                    <button className="shrink-0 min-h-11 px-3 rounded-lg underline text-moss text-sm cursor-pointer hover:bg-tint" onClick={() => go(i, true)}>Değiştir</button>
                  </dd>
                </div>
              ))}
            </dl>
            <label className="mt-6 flex gap-3 items-start rounded-2xl bg-white border border-line p-4">
              <input type="checkbox" className="mt-1 size-5 accent-[#1F3D2B]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span className="text-sm">Cevaplarımın plan oluşturmak için işlenmesine ve bu tarayıcıyla ilişkilendirilerek saklanmasına açık rıza veriyorum.
                <Link href="/privacy" className="underline ml-1" target="_blank">KVKK aydınlatma metni</Link>. İstediğim zaman “Verimi sil” ile silebilirim.</span>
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
      <div className="mt-2 h-2 rounded-full bg-tint overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-label="İlerleme">
        <div className="h-full bg-pine transition-[width] duration-300" style={{ width: `${((step + 1) / total) * 100}%` }} />
      </div>
      <h1 className="font-display text-3xl md:text-4xl font-bold text-pine mt-8 leading-tight">{s.title}</h1>
      {s.effect && <p className="mt-2 text-sm text-muted">Bu cevap neyi değiştirir: {s.effect}</p>}
      <div className="mt-6">{body}</div>

      <div className="sticky z-30 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] md:static mt-8 -mx-5 px-5 py-3 md:mx-0 md:px-0 md:py-0 bg-sage/95 backdrop-blur md:bg-transparent flex items-center gap-3">
        {step > 0 && <button className="btn btn-ghost" onClick={() => go(editing ? STEPS.length - 1 : step - 1)}>Geri</button>}
        {step < total - 1 ? (
          <button className="btn btn-primary flex-1 sm:flex-none sm:px-8" disabled={!s.valid(d)} onClick={next}>
            {s.optional && !(d.mustSee?.length) ? "Atla" : "Devam"}
          </button>
        ) : (
          <button className="btn btn-accent flex-1 sm:flex-none sm:px-8" disabled={!consent || sending || firstInvalid !== -1 && firstInvalid < total - 1} onClick={submit}>
            {sending ? "Rotan hazırlanıyor" : "Rotamı oluştur"}
          </button>
        )}
      </div>
    </div>
  );
}

function summary(f: keyof Answers, d: Draft, options: Opt[]): string {
  const v = d[f];
  if (v == null) return "—";
  switch (f) {
    case "startDate": return new Date(String(v) + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" });
    case "days": return `${v} gün`;
    case "people": return `${v} kişi`;
    case "group": return ({ solo: "Tek başıma", friends: "Arkadaşlarla", couple: "Partnerimle", family: "Ailemle" } as Record<string, string>)[String(v)];
    case "budgetTRY": return `${Number(v).toLocaleString("tr-TR")} TL`;
    case "stay": return v === "unknown" ? "Bilmiyorum" : ZONE_LABEL[v as Zone];
    case "transport": return v === "public" ? "Toplu taşıma" : "Taksi";
    case "visitor": return v === "local" ? "T.C. vatandaşı" : "Yabancı ziyaretçi";
    case "interests": return (v as string[]).map((i) => INTEREST_LABEL[i as keyof typeof INTEREST_LABEL]).join(", ");
    case "foodLevel": return ["", "Ucuz", "Orta", "Fark etmez"][Number(v)];
    case "walking": return ({ low: "Az", medium: "Orta", high: "Çok" } as Record<string, string>)[String(v)];
    case "pace": return ({ relaxed: "Sakin", normal: "Dengeli", packed: "Yoğun" } as Record<string, string>)[String(v)];
    case "mustSee": return (v as string[]).length ? (v as string[]).map((id) => options.find((o) => o.id === id)?.name ?? id).join(", ") : "Yok";
    default: return typeof v === "boolean" ? (v ? "Evet" : "Hayır") : String(v);
  }
}
