"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLang } from "@/components/LangProvider";
import { pick } from "@/lib/lang";
import { PROVINCES, isProvince } from "@/lib/provinces";
import { CATEGORIES, GROUPS, NO_DATA, category, safeWebsite, type Group, type Who } from "@/lib/taxonomy";
import { km, planLocal, surprise, tonightMinutes, TIME_OPTIONS, type LocalPlan } from "@/lib/local";
import { localHours } from "@/lib/local-hours";
import { hoursText, readShare, routeUrls, shareQuery } from "@/lib/local-share";
import type { OfficialSite } from "@/lib/province-plan";
import { appleMapsUrl, directionsUrl, track } from "@/lib/client";

const TripMap = dynamic(() => import("@/components/TripMap"), { ssr: false, loading: () => <div className="h-72 rounded-2xl bg-tint animate-pulse" /> });

interface Place { id: string; name: string; lat: number; lng: number; category: string; address: string | null; phone: string | null; website: string | null; openingHours: string | null; osmUrl: string; official?: OfficialSite }
const WHO: [Who, string, string][] = [["solo", "Tek başıma", "Solo"], ["friends", "Arkadaşlarla", "Friends"], ["couple", "Sevgilimle", "Partner"], ["family", "Aileyle", "Family"], ["group", "Kalabalık grup", "Big group"]];
const BUDGET: [0 | 1 | 2 | 3, string, string][] = [[0, "Ücretsiz", "Free"], [1, "Uygun", "Cheap"], [2, "Orta", "Mid"], [3, "Fark etmez", "Any"]];
const INTENT: Record<string, Group | "surprise" | undefined> = { food: "food", fun: "fun", outdoor: "outdoor", stay: "stay", culture: "culture", surprise: "surprise" };

export function LocalClient({ intent, city: initialCity, shared: sharedRaw = {} }: { intent: string; city: string; shared?: Record<string, string | undefined> }) {
  const [shared] = useState(() => readShare(sharedRaw)); // a link from "Planı paylaş": same choices, planned on open
  const lang = useLang();
  const t = pick(lang);
  const preset = INTENT[intent];
  const [city, setCity] = useState(shared.city ?? (isProvince(initialCity) ? initialCity : "İstanbul"));
  const [district, setDistrict] = useState(shared.district ?? "");
  // The last city is remembered on this device, unless the link names one.
  useEffect(() => { const c = localStorage.getItem("rg_local_city"); if (!shared.city && !isProvince(initialCity) && c && isProvince(c)) setCity(c); }, [shared.city, initialCity]);
  useEffect(() => { localStorage.setItem("rg_local_city", city); document.cookie = `rg_city=${encodeURIComponent(city)}; path=/; max-age=31536000; samesite=lax`; }, [city]); // Keşfet opens on the same city
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState("");
  const [who, setWho] = useState<Who>(shared.who ?? "friends");
  const [group, setGroup] = useState<Group>(shared.group ?? (preset && preset !== "surprise" ? preset : "food"));
  const [wants, setWants] = useState<string[]>(shared.wants ?? []);
  const [pickedGroup, setPickedGroup] = useState(false); // a group chosen on the surprise page means "plan this", not a surprise
  const [budget, setBudget] = useState<0 | 1 | 2 | 3>(shared.budget ?? 2);
  // After 16:00 in Türkiye "today" most likely means tonight (Istanbul time, not the device clock: same answer on the server render).
  const [time, setTime] = useState<(typeof TIME_OPTIONS)[number]["key"]>(shared.time ?? (Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Istanbul" }).format(new Date())) >= 16 ? "tonight" : "3h"));
  const [usedSeed, setUsedSeed] = useState<number | undefined>(); // the surprise behind the plan on screen, for the share link
  const [copied, setCopied] = useState("");
  const [sel, setSel] = useState<number | null>(null); // stop picked on the map
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const req = useRef(0);
  const [err, setErr] = useState("");
  const [places, setPlaces] = useState<Place[]>([]);
  const [plan, setPlan] = useState<LocalPlan | null>(null);
  const [when, setWhen] = useState<((day: number, startMin: number) => number) | null>(null); // minute of day each stop starts
  const [tap, setTap] = useState(1);
  const [lastMinutes, setLastMinutes] = useState(0);
  const [meta, setMeta] = useState<{ fetchedAt: string; cached: boolean } | null>(null);
  const stayMode = group === "stay";

  const toggle = (k: string) => setWants((w) => (w.includes(k) ? w.filter((x) => x !== k) : [...w, k].slice(0, 6)));
  function useLocation() {
    setGeoMsg("");
    if (!navigator.geolocation) return setGeoMsg(t("Tarayıcın konum paylaşmayı desteklemiyor; il seç.", "Your browser can’t share location; pick a city."));
    navigator.geolocation.getCurrentPosition(
      // Rounded to ~1 km before it leaves the device: enough for "near me", not a precise location.
      (p) => setHere({ lat: Math.round(p.coords.latitude * 100) / 100, lng: Math.round(p.coords.longitude * 100) / 100 }),
      () => setGeoMsg(t("Konum izni verilmedi. Sorun değil, il seçerek devam et.", "Location wasn’t shared. That’s fine, pick a city instead.")),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  }

  async function go(surpriseMe = false, sharedSeed?: number) {
    const opt = TIME_OPTIONS.find((o) => o.key === time)!;
    const minutes = opt.key === "tonight" ? tonightMinutes() : opt.minutes;
    setLastMinutes(minutes);
    const seed = sharedSeed ?? tap * 7919 + 1; // a new surprise each tap (or the one from a shared link)
    setTap(tap + 1);
    setUsedSeed(surpriseMe ? seed : undefined);
    // Nothing ticked: the group on screen, cheapest-fitting first (never another group). Surprise: any group but culture.
    const groupCats = CATEGORIES.filter((c) => c.group === group && c.cost <= budget).sort((a, b) => Number(b.fits.includes(who)) - Number(a.fits.includes(who))).slice(0, 4).map((c) => c.key);
    const chosen = surpriseMe ? surprise(who, budget, seed) : wants.length ? wants : groupCats;
    const cats = stayMode ? (wants.length ? wants : ["hotel", "hostel", "apartment"]) : chosen;
    if (!cats.length) { setErr(t("En az bir şey seç ya da “Bana sürpriz yap”a bas.", "Pick at least one thing or tap “Surprise me”.")); setState("error"); return; }
    const my = ++req.current; // a newer search (or a place change) makes this answer stale
    setState("loading"); setErr(""); setPlan(null); setSel(null);
    const qs = new URLSearchParams({ cats: cats.join(",") });
    if (here) { qs.set("lat", String(here.lat)); qs.set("lng", String(here.lng)); qs.set("radius", "4000"); }
    else { qs.set("city", city); if (district.trim()) qs.set("district", district.trim()); }
    try {
      const r = await fetch(`/api/places?${qs}`, { signal: AbortSignal.timeout(65_000) });
      const j = await r.json();
      if (my !== req.current) return;
      if (!r.ok) throw new Error(j.error);
      setPlaces(j.places); setMeta({ fetchedAt: j.fetchedAt, cached: j.cached });
      // Readable OSM hours are respected: closed then, across a lunch break or out of season means not in the plan.
      const hrs = localHours(new Date(), "days" in opt);
      if (!stayMode) setWhen(() => (day: number, m: number) => hrs.when(day, m).min);
      if (!stayMode) setPlan(planLocal({ places: j.places, wants: cats, who, budget, minutes, days: hrs.days("days" in opt ? opt.days : 1), start: here, seed, open: hrs.open }));
      setState("done");
      track("local_plan_created", { mode: stayMode ? "stay" : surpriseMe ? "surprise" : "chosen" }); // no answers in analytics (privacy page)
    } catch (e) {
      if (my !== req.current) return;
      setErr(e instanceof DOMException && e.name === "TimeoutError" ? t("Yer verisi 1 dakikada gelmedi (sunucu yoğun). Biraz sonra tekrar dene ya da ilçe yaz.", "Places took over a minute (the server is busy). Try again shortly or add a district.") : e instanceof Error && e.message ? e.message : t("Yerler alınamadı. Bağlantını kontrol edip tekrar dene.", "Couldn’t load places. Check your connection and try again."));
      setState("error");
    }
  }

  // Another city, district or "near me": the old results and pins are for somewhere else, and a pending answer is stale.
  useEffect(() => { req.current++; setPlan(null); setPlaces([]); setState("idle"); setErr(""); setCopied(""); }, [city, district, here, group, budget, time, who, wants]);
  // Opened from a shared link: plan once with its choices (after the reset above, which also runs on the first render).
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || !shared.go) return;
    autoRan.current = true;
    void go(shared.seed != null && !(shared.wants ?? []).length, shared.seed);
    return () => { autoRan.current = false; }; // a dev remount resets the form (stale answer), so it plans again
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per mount
  async function share() {
    const url = `${location.origin}/local?${shareQuery({ city, district, who, group, wants: usedSeed != null ? [] : wants, budget, time, seed: usedSeed })}`; // a surprise ignores the ticks
    const done = () => track("local_plan_shared", {});
    if (navigator.share) {
      try { await navigator.share({ title: "RotaGo", url }); done(); return; }
      catch (e) { if (e instanceof DOMException && e.name === "AbortError") return; } // closed the sheet; otherwise copy instead
    }
    try {
      await navigator.clipboard.writeText(url);
      done();
      setCopied(t("Link kopyalandı. Açan kişi aynı seçimlerle, kendi saatine göre plan görür.", "Link copied. Whoever opens it gets a plan with the same choices, for their own time."));
    } catch {
      setCopied(t(`Kopyalanamadı; bu linki elle kopyala: ${url}`, `Couldn’t copy; copy this link by hand: ${url}`));
    }
  }

  const pins = useMemo(() => (plan ? plan.stops.map((s, i) => ({ lat: s.place.lat, lng: s.place.lng, label: `${plan.usedMinutes.length > 1 ? t(`${s.day + 1}. gün · `, `Day ${s.day + 1} · `) : ""}${i + 1}. ${s.place.name}`, n: i + 1, color: s.day ? "#4A6B33" : "#1F3D2B", selected: i === sel })) : places.slice(0, 40).map((p, i) => ({ lat: p.lat, lng: p.lng, label: p.name, n: i + 1, color: "#1F3D2B", selected: i === sel }))), [sel, plan, places, t]);
  const full = (id: string) => places.find((p) => p.id === id);
  // Tapping a numbered pin highlights its card and scrolls to it (the map and the list are the same places).
  // The result opens below the fold (under the phone's bottom menu): bring it into view and move focus there, so it is seen and announced.
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state === "done") { resultRef.current?.scrollIntoView({ block: "start" }); resultRef.current?.focus({ preventScroll: true }); } }, [state]);
  const onSelect = useCallback((i: number) => { setSel(i); document.getElementById(`stop-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }, []);
  // The weekend button names its days: next Saturday–Sunday, or "today" on a Sunday.
  const weekendLabel = useMemo(() => {
    const day = (d: Date) => new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short" }).format(d);
    const now = new Date(), dow = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Istanbul", weekday: "short" }).format(now));
    if (dow === 6) return t(`Hafta sonu (bugün, ${day(now)})`, `Weekend (today, ${day(now)})`);
    const sat = new Date(now.getTime() + (5 - dow) * 86_400_000), sun = new Date(sat.getTime() + 86_400_000);
    return t(`Hafta sonu (${day(sat)}–${day(sun)})`, `Weekend (${day(sat)}–${day(sun)})`);
  }, [lang]); // eslint-disable-line react-hooks/exhaustive-deps -- t derives from lang
  const clock = (m: number) => t(`${Math.floor(m / 60)} sa ${m % 60} dk`, `${Math.floor(m / 60)} h ${m % 60} min`);

  return (
    <section className="mx-auto max-w-6xl px-5 pt-10 pb-36 md:pb-10">
      <h1 className="font-display text-4xl font-bold text-pine">{stayMode ? t("Nerede kalsam?", "Where should I stay?") : preset === "food" ? t("Ne yesek, nerede kahve içsek?", "Where shall we eat?") : preset === "surprise" ? t("Bana sürpriz yap", "Surprise me") : t("Bugün ne yapsak?", "What shall we do today?")}</h1>
      <p className="mt-2 text-muted max-w-2xl">{t("Ücretsiz, hesap gerekmez, 81 ilde. Saat ve fiyatı gitmeden kontrol et.", "Free, no account, all 81 provinces. Check hours and prices before you go.")}</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <fieldset className="min-w-0">
          <legend className="font-semibold">{t("1. Neredesin?", "1. Where are you?")}</legend>
          <div className="mt-2 flex flex-wrap gap-2 items-end">
            <label className="text-sm">{t("İl", "Province")}
              <select className="block mt-1 h-11 rounded-xl border border-field bg-white px-3" value={city} disabled={!!here} onChange={(e) => setCity(e.target.value as typeof city)}>
                {[...PROVINCES].sort((a, b) => a.localeCompare(b, "tr")).map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
            <label className="text-sm">{t("İlçe (isteğe bağlı)", "District (optional)")}
              <input placeholder={t("İlçe adı", "District name")} className="block mt-1 h-11 w-44 rounded-xl border border-field bg-white px-3" value={district} disabled={!!here} onChange={(e) => setDistrict(e.target.value)} />
            </label>
            {here
              ? <button className="btn btn-ghost" onClick={() => setHere(null)}>{t("Konumu bırak, il seç", "Stop using my location")}</button>
              : <button className="btn btn-ghost" onClick={useLocation}>{t("Yakınımdakiler", "Near me")}</button>}
          </div>
          {here && <p role="status" className="text-sm mt-2">{t("Konumunun yaklaşık 4 km çevresi aranıyor.", "Searching about 4 km around you.")}</p>}
          {!here && <p className="text-xs text-muted mt-2">{t("“Yakınımdakiler”: yaklaşık konumun (1 km’ye yuvarlanır) yer aramak için harita veri sunucusuna gönderilir; kaydedilmez.", "“Near me”: your rough location (rounded to 1 km) is sent to the map data server to find places; it isn’t saved.")}</p>}
          {geoMsg && <p role="alert" className="text-sm mt-2 text-signal-ink">{geoMsg}</p>}
        </fieldset>

        <fieldset className="min-w-0 lg:col-span-2">
          <legend className="font-semibold">{t("2. Ne yapmak istersin?", "2. What do you want to do?")}</legend>
          <div className="mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none">{GROUPS.map((g) => <button key={g.key} className="chip shrink-0" aria-pressed={group === g.key} onClick={() => { if ((g.key === "stay") !== stayMode) setWants([]); setGroup(g.key); setPickedGroup(true); }}>{t(g.tr, g.en)}</button>)}</div>
          <div className="mt-3 flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.group === group).map((c) => <button key={c.key} className="chip" aria-pressed={wants.includes(c.key)} onClick={() => toggle(c.key)}>{t(c.tr, c.en)}</button>)}
          </div>
          <p className="text-sm text-muted mt-2">{stayMode ? t("Konaklama ayrı listelenir; başka gruba geçince seçimin sıfırlanır. ", "Stays are listed on their own; switching group clears your picks. ") : t("Birden fazla grubu karıştırabilirsin (konaklama hariç); en fazla 6 seçim. ", "You can mix groups (except stays); up to 6 picks. ")}{wants.length > 0 && t(`Seçili: ${wants.map((k) => category(k)!.tr).join(", ")}`, `Picked: ${wants.map((k) => category(k)!.en).join(", ")}`)}</p>
          {group === "fun" && <p className="text-sm text-muted mt-1">{t(NO_DATA.tr, NO_DATA.en)}</p>}
        </fieldset>

        {!stayMode && <details className="min-w-0 lg:col-span-2 rounded-xl border border-line bg-white [&[open]>summary]:border-b [&[open]>summary]:border-line">
          <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 font-semibold">
            <span>{t("3. Kiminle, bütçe, süre", "3. Company, budget, time")}: <span className="font-normal text-muted">{t(WHO.find((w) => w[0] === who)![1], WHO.find((w) => w[0] === who)![2])} · {t(BUDGET.find((b) => b[0] === budget)![1], BUDGET.find((b) => b[0] === budget)![2])} · {time === "weekend" ? weekendLabel : t(TIME_OPTIONS.find((o) => o.key === time)!.tr, TIME_OPTIONS.find((o) => o.key === time)!.en)}</span></span>
            <span className="text-sm underline">{t("değiştir", "change")}</span>
          </summary>
          <div className="grid gap-6 p-4 lg:grid-cols-3">
<fieldset className="min-w-0">
          <legend className="font-semibold">{t("Kiminlesin?", "Who are you with?")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">{WHO.map(([k, tr, en]) => <button key={k} className="chip" aria-pressed={who === k} onClick={() => setWho(k)}>{t(tr, en)}</button>)}</div>
        </fieldset>
          <fieldset className="min-w-0">
            <legend className="font-semibold">{t("Bütçen?", "Budget?")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">{BUDGET.map(([k, tr, en]) => <button key={k} className="chip" aria-pressed={budget === k} onClick={() => setBudget(k)}>{t(tr, en)}</button>)}</div>
            <p className="text-xs text-muted mt-1">{t("Fiyat seviyesi kategoriye göre tahmindir.", "Price level is an estimate per category.")}</p>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="font-semibold">{t("Ne kadar vaktin var?", "How much time?")}</legend>
            <div className="mt-2 flex flex-wrap gap-2">{TIME_OPTIONS.map((o) => <button key={o.key} className="chip" aria-pressed={time === o.key} onClick={() => setTime(o.key)}>{o.key === "weekend" ? weekendLabel : t(o.tr, o.en)}</button>)}</div>
          </fieldset>
          </div>
        </details>}
      </div>

      <div className="sticky z-30 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:static mt-8 -mx-5 px-5 py-3 md:mx-0 md:px-0 md:py-0 bg-sage md:bg-transparent flex flex-wrap gap-3">
        <button className="btn btn-primary" disabled={state === "loading"} onClick={() => go(preset === "surprise" && !pickedGroup && !wants.length)}>{state === "loading" ? t("Yerler aranıyor…", "Finding places…") : stayMode ? t("Konaklama yerlerini göster", "Show places to stay") : t("Planımı çıkar", "Make my plan")}</button>
        {!stayMode && <button className="btn btn-ghost" disabled={state === "loading"} onClick={() => go(true)}>{t("Bana sürpriz yap", "Surprise me")}</button>}
        {Object.values(shared).some((v) => v != null && v !== "") && <a className="btn btn-ghost" href="/local">{t("Sıfırla", "Reset")}</a>}
      </div>
      {state === "loading" && <p role="status" className="mt-3 text-sm text-muted">{t("Yoğun saatlerde 1 dakikaya kadar sürebilir.", "This can take up to a minute at busy times.")}</p>}
      {state === "error" && <p role="alert" className="mt-3 text-signal-ink">{err}</p>}

      {state === "done" && (
        <div ref={resultRef} tabIndex={-1} aria-label={t("Sonuçlar", "Results")} className="mt-10 grid scroll-mt-20 gap-8 outline-none lg:grid-cols-[1fr_minmax(0,520px)]">
          <div>
            {plan && plan.dropped.length > 0 && <p className="mb-4 rounded-xl bg-tint p-4 text-sm">{t(`Bütçen için pahalı olabileceği için plana eklenmedi: ${plan.dropped.map((k) => category(k)!.tr).join(", ")}.`, `Left out as likely over budget: ${plan.dropped.map((k) => category(k)!.en).join(", ")}.`)}</p>}
            {plan && plan.stops.length > 0 && plan.missing.some((k) => wants.includes(k)) && <p className="mb-4 rounded-xl bg-tint p-4 text-sm">{t(`Planda yok: ${plan.missing.filter((k) => wants.includes(k)).map((k) => category(k)!.tr).join(", ")}. Bu bölgede şu saatlerde açık ya da yakın yer bulamadık. İlçeyi boş bırak, süreyi uzat ya da başka tür seç.`, `Not in the plan: ${plan.missing.filter((k) => wants.includes(k)).map((k) => category(k)!.en).join(", ")}. We found nothing open or nearby for these times. Clear the district, allow more time or pick another type.`)}</p>}
            {plan && plan.stops.length === 0 && places.length > 0 && <p className="rounded-2xl border border-dashed border-line p-8 text-center">{t("Bu seçimlerle süreye sığan yer bulunamadı. Başka kategori ekle, süreyi uzat ya da ilçeyi boş bırak.", "Nothing matched in this time. Add a category, allow more time or clear the district.")}</p>}
            {state === "done" && places.length === 0 && <p className="rounded-2xl border border-dashed border-line p-8 text-center">{t("Seçtiğin kategorilerde bu bölgede kayıtlı yer yok. Başka kategori seç ya da komşu ili dene.", "No places in these categories here. Pick another category or try a neighbouring province.")}</p>}
            <ol className="space-y-4">
              {(plan ? plan.stops.map((s) => ({ s, p: full(s.place.id)! })) : places.slice(0, 40).map((p) => ({ s: null, p }))).map(({ s, p }, i) => (
                <li key={p.id} id={`stop-${i}`} className={`ticket p-5 scroll-mt-24 ${sel === i ? "!border-pine ring-2 ring-pine" : ""}`}>
                  {s && (i === 0 || plan!.stops[i - 1].day !== s.day) && plan!.usedMinutes.length > 1 && <p className="font-display text-xl mb-2">{s.day ? t("2. gün", "Day 2") : t("1. gün", "Day 1")}</p>}
                  {s && s.travelMin > 0 && <p className="text-sm text-muted mb-2">{s.travel === "walk" ? t(`Yürüyerek ~${s.travelMin} dk`, `~${s.travelMin} min walk`) : t(`Araçla ~${s.travelMin} dk`, `~${s.travelMin} min by car/taxi`)} · {s.km} km <span className="tag tag-est">{t("Tahmin", "Estimate")}</span></p>}
                  <p className="text-sm text-muted">{s && when && <span className="mr-2 font-display text-2xl font-bold leading-none tnum text-pine">{((m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`)(when(s.day, s.startMin))}</span>}{t(category(s?.place.category ?? p.category)!.tr, category(s?.place.category ?? p.category)!.en)}{s && ` · ${t("yaklaşık", "about")} ${s.minutes} ${t("dk", "min")}`}</p>
                  <h2 className="font-display text-2xl">{i + 1}. {p.name}</h2>
                  {p.address && <p className="text-sm mt-1">{p.address}</p>}
                  {!here && i === 0 && plan?.center && km(plan.center, p) > 3 && <p className="text-sm mt-1 text-muted">{t(`Şehir merkezine ~${Math.round(km(plan.center, p))} km`, `~${Math.round(km(plan.center, p))} km from the centre`)}</p>}
                  <p className="text-sm mt-1">{p.official
                    ? p.openingHours === "off"
                      ? <><span className="tag tag-unk">{t("Ziyarete kapalı", "Closed to visitors")}</span> <a className="underline" href={p.official.source} target="_blank" rel="noopener noreferrer">{t("resmî sayfa", "official page")}</a></>
                      : <><span className="tag tag-ok">{t("Resmî saat", "Official hours")}</span> {hoursText(p.openingHours ?? "", lang)}{p.official.boxOffice && t(` · son giriş ${p.official.boxOffice}`, ` · last entry ${p.official.boxOffice}`)} · <a className="underline" href={p.official.source} target="_blank" rel="noopener noreferrer">muze.gov.tr</a></>
                    : p.openingHours ? <>{t("Saatler", "Hours")}: {hoursText(p.openingHours, lang)} <span className="tag tag-unk">{t("doğrulanmadı, gitmeden kontrol et", "unverified, check before you go")}</span></> : <span className="tag tag-unk">{t("Saat: Bilinmiyor", "Hours: unknown")}</span>}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold [&_a:not(.btn)]:inline-flex [&_a:not(.btn)]:min-h-11 [&_a:not(.btn)]:items-center [&_a:not(.btn)]:underline">
                    <a className="btn btn-ghost" href={directionsUrl(p.lat, p.lng)} target="_blank" rel="noopener noreferrer" onClick={() => track("external_navigation_launched", { app: "google" })}>{t("Yol tarifi", "Directions")}</a>
                    <a href={appleMapsUrl(p.lat, p.lng, p.name)} target="_blank" rel="noopener noreferrer" onClick={() => track("external_navigation_launched", { app: "apple" })}>{t("Apple Haritalar", "Apple Maps")}</a>
                    {p.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}>{t("Telefonla ara", "Call")}</a>}
                    {safeWebsite(p.website) && <a href={safeWebsite(p.website)!} target="_blank" rel="noopener noreferrer nofollow">{t("Web sitesi", "Website")}</a>}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:sticky lg:top-24 self-start">
            <TripMap pins={pins} onSelect={onSelect} />
            {plan && plan.stops.length > 0 && <div className="mt-3 flex flex-wrap gap-2">
              {plan.usedMinutes.map((_, d) => {
                const day = plan.stops.filter((s) => s.day === d);
                // The first stop's leg is from where you are; the link starts at that stop.
                const urls = routeUrls(day.map((s) => s.place), day.slice(1).every((s) => s.travel === "walk"));
                const name = plan.usedMinutes.length > 1 ? t(`${d + 1}. günün rotası`, `Day ${d + 1} route`) : t("Rota", "Route");
                return urls.map((url, k) => <a key={`${d}-${k}`} className="btn btn-ghost" href={url} target="_blank" rel="noopener noreferrer" onClick={() => track("external_navigation_launched", { app: "google_route" })}>{name}{urls.length > 1 ? ` (${k + 1}/${urls.length})` : ""} · Google {t("Haritalar", "Maps")}</a>);
              })}
              {!here && <button className="btn btn-primary" onClick={share}>{t("Planı paylaş", "Share this plan")}</button>}
            </div>}
            {copied && <p role="status" className="text-sm mt-2 break-all">{copied}</p>}
            {plan && plan.usedMinutes.length === 1 && plan.stops.length > 0 && lastMinutes > 0 && plan.usedMinutes[0] < lastMinutes / 2 && <p className="text-sm mt-3 rounded-xl bg-tint p-3">{t("Plan vaktinin yarısını doldurmuyor: bu saatlerde seçtiğin türlerde açık ve yakın başka yer bulamadık.", "The plan fills less than half your time: we found nothing else open and near in the kinds you picked.")}{!(wants.includes("cafe") && wants.includes("dessert")) && <> <button type="button" className="inline-flex min-h-11 items-center font-semibold underline" onClick={() => setWants((w) => [...new Set([...w, "cafe", "dessert"])])}>{t("Kafe ve tatlıcı ekle", "Add cafés and desserts")}</button></>}</p>}
            {plan && plan.usedMinutes.length === 1 && <p className="text-sm mt-3 font-semibold">{t(`Plan ${clock(plan.usedMinutes[0])} sürüyor (${clock(lastMinutes)} vaktin var)`, `The plan takes ${clock(plan.usedMinutes[0])} (you have ${clock(lastMinutes)})`)}</p>}
            {plan && <p className="text-sm mt-1">{plan.usedMinutes.map((m, d) => `${plan.usedMinutes.length > 1 ? t(`${d + 1}. gün: `, `Day ${d + 1}: `) : ""}${clock(m)}`).join(" · ")} {t("(yol dahil, tahmin)", "(incl. travel, estimate)")}</p>}
            {plan && !here && <p className="text-sm mt-3"><a href={`/onboarding?city=${encodeURIComponent(city)}`} onClick={() => track("local_to_plan_clicked")} className="inline-flex min-h-11 items-center font-semibold text-pine underline">{t("Birkaç gün kalacaksan gün gün bir gezi planı da çıkarabiliriz.", "Staying a few days? We can map out a day-by-day trip too.")}</a></p>}
            {meta && <p className="text-xs text-muted mt-2">{t("Veri tarihi", "Data date")}: {new Date(meta.fetchedAt).toLocaleDateString(lang === "en" ? "en-GB" : "tr-TR")}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
