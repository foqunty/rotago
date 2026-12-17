import Link from "next/link";
import { provincePlaces } from "@/lib/providers/overpass";
import { category, GROUPS, type Group } from "@/lib/taxonomy";
import { hoursText } from "@/lib/local-share";
import { pick, type Lang } from "@/lib/lang";
import type { Province } from "@/lib/provinces";

const directionsUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`; // lib/client is a client module
const SHOWN: Group[] = ["culture", "outdoor", "food", "fun"]; // no stay: the weekly snapshot has no hotels
const MAX = 60;

/** Keşfet for the 80 provinces outside İstanbul: the province's places from the weekly snapshot, by group and category. */
// Second-level filter: text links, so the group chips above read as the main choice.
const SUB = "inline-flex min-h-11 items-center px-2 text-sm font-semibold text-muted underline-offset-4 aria-[current=page]:text-pine aria-[current=page]:underline";

export function ProvinceExplore({ lang, city, group, cat, q = "" }: { lang: Lang; city: Province; group?: string; cat?: string; q?: string }) {
  const t = pick(lang);
  // OSM often has one place twice ("Anzavur Tepe" / "Anzavurtepe"): same letters, a few hundred metres apart.
  const key = (n: string) => n.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]/gu, ""); // "ishak pasa" finds İshak Paşa
  const seen = new Map<string, { lat: number; lng: number }>();
  const all = provincePlaces(city).sort((a, b) => Number(!!b.official) - Number(!!a.official)).filter((p) => { // the copy with official hours survives
    const o = seen.get(key(p.name));
    if (o && Math.abs(o.lat - p.lat) < 0.01 && Math.abs(o.lng - p.lng) < 0.01) return false;
    seen.set(key(p.name), p);
    return true;
  });
  const nq = key(q);
  const g = (SHOWN as string[]).includes(group ?? "") ? (group as Group) : "culture";
  const own = (p: (typeof all)[number]) => (p.categories ?? [p.category]).filter((k) => category(k)?.group === g);
  const inGroup = all.filter((p) => own(p).length > 0);
  const onlyWorship = (p: (typeof all)[number]) => own(p).every((k) => k === "worship");
  const counts = new Map<string, number>();
  for (const p of inGroup) for (const k of own(p)) counts.set(k, (counts.get(k) ?? 0) + 1);
  const cats = [...counts].sort((a, b) => b[1] - a[1]);
  const c = cat && counts.has(cat) ? cat : undefined;
  // Official hours first, then places with any hours, then by name: the most checkable on top.
  const rank = (p: (typeof all)[number]) => (p.official ? 0 : p.openingHours ? 1 : 2);
  // Mosques are most of "Kültür" in many provinces: folded into one line unless asked for, so landmarks are seen first.
  const folded = !c && !nq && g === "culture" ? inGroup.filter(onlyWorship).length : 0;
  const list = (nq ? all.filter((p) => key(p.name).includes(nq) || (!!p.nameEn && key(p.nameEn).includes(nq))) : inGroup.filter((p) => (!c || own(p).includes(c)) && !(folded && onlyWorship(p)))).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "tr"));
  const href = (q: Record<string, string | undefined>) => `/explore?${new URLSearchParams(Object.entries({ il: city as string, ...q }).filter((e): e is [string, string] => !!e[1]))}`;

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <Link className="btn btn-primary" href={`/onboarding?city=${encodeURIComponent(city)}`}>{t(`${city} için rotanı planla`, `Plan your trip to ${city}`)}</Link>
        <Link className="btn btn-ghost" href={`/local?intent=today&city=${encodeURIComponent(city)}`}>{t("Bugün ne yapsak?", "What shall we do today?")}</Link>
      </div>
      {!all.length ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line p-8 text-center">{t(`${city} için yer listesi şu an yok. “Bugün ne yapsak?” ile canlı arayabilirsin.`, `No place list for ${city} right now. “What shall we do today?” searches live.`)}</p>
      ) : (<>
        <form action="/explore" role="search" className="mt-6">
          <input type="hidden" name="il" value={city} />
          <label htmlFor="pq" className="block mb-1 text-sm font-semibold">{t(`${city} içinde yer ara`, `Search places in ${city}`)}</label>
          <input id="pq" name="q" type="search" defaultValue={q} placeholder={t("Yer adı", "Place name")} className="w-full md:max-w-xl h-12 rounded-full border border-field bg-white px-5" />
        </form>
        {nq ? <p className="mt-4 text-sm"><Link className="underline inline-flex min-h-11 items-center" href={href({})}>{t("Aramayı temizle", "Clear search")}</Link></p> : <>
        <nav aria-label={t("Bölümler", "Sections")} className="mt-4 flex flex-wrap gap-2">
          {SHOWN.map((k) => { const gr = GROUPS.find((x) => x.key === k)!; return <Link key={k} href={href({ g: k })} aria-current={g === k ? "page" : undefined} className="chip">{t(gr.tr, gr.en)}</Link>; })}
        </nav>
        {cats.length > 1 && (
          <nav aria-label={t("Türler", "Types")} className="mt-3 flex flex-wrap gap-2">
            <Link href={href({ g })} aria-current={!c ? "page" : undefined} className={SUB}>{t("Hepsi", "All")}</Link>
            {cats.map(([k, n]) => <Link key={k} href={href({ g, cat: k })} aria-current={c === k ? "page" : undefined} className={SUB}>{t(category(k)!.tr, category(k)!.en)} <span className="ml-1 text-xs opacity-70 tnum">{n}</span></Link>)}
          </nav>
        )}
        </>}
        {folded > 0 && <p className="mt-4 text-sm"><Link className="underline inline-flex min-h-11 items-center" href={href({ g, cat: "worship" })}>{t(`İbadet yerleri (${counts.get("worship") ?? folded}) ayrı listede: hepsini gör`, `Places of worship (${counts.get("worship") ?? folded}) are listed apart: see all`)}</Link></p>}
        <p className="mt-5 text-sm text-muted" role="status">{t(`${list.length} yer`, `${list.length} place${list.length === 1 ? "" : "s"}`)}{list.length > MAX ? t(`, ilk ${MAX} tanesi`, `, first ${MAX} shown`) : ""}</p>
        {!list.length && <p className="mt-3 rounded-2xl border border-dashed border-line p-8 text-center">{t("Bu bölümde kayıtlı yer yok. Başka bir bölüm seç.", "No places in this section. Pick another one.")}</p>}
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, MAX).map((p) => (
            <li key={p.id} className="ticket p-4">
              <p className="text-xs font-semibold text-muted">{(own(p).length ? own(p) : [p.category]).map((k) => t(category(k)!.tr, category(k)!.en)).join(" · ")}</p>
              <h2 className="font-display text-xl leading-tight mt-0.5"><Link className="underline decoration-line underline-offset-4 hover:decoration-pine" href={`/places/${p.id}`}>{lang === "en" && p.nameEn ? p.nameEn : p.name}</Link></h2>
              {p.address && <p className="text-sm text-muted mt-1">{p.address}</p>}
              <p className="text-sm mt-2">
                {p.official ? <><span className="tag tag-ok">{t("Resmî saat", "Official hours")}</span> {hoursText(p.openingHours ?? "", lang)}{p.official.boxOffice ? t(` · son giriş ${p.official.boxOffice}`, ` · last entry ${p.official.boxOffice}`) : ""}</>
                  : p.openingHours ? <>{hoursText(p.openingHours, lang)} <span className="tag tag-unk">{t("doğrulanmadı", "unverified")}</span></>
                  : <span className="tag tag-unk">{t("Saat: Bilinmiyor", "Hours: unknown")}</span>}
              </p>
              <p className="mt-3 flex flex-wrap gap-x-4 text-sm font-semibold [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
                <a className="underline" href={directionsUrl(p.lat, p.lng)} target="_blank" rel="noopener noreferrer">{t("Yol tarifi", "Directions")}</a>
                {p.official ? <a className="underline" href={p.official.source} target="_blank" rel="noopener noreferrer">{t("Bakanlık sayfası", "Ministry page")}</a>
                  : p.website && /^https?:\/\//.test(p.website) && <a className="underline" href={p.website} target="_blank" rel="noopener noreferrer">{t("Web sitesi", "Website")}</a>}
              </p>
            </li>
          ))}
        </ul>
      </>)}
    </div>
  );
}
