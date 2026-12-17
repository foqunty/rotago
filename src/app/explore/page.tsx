import type { Metadata } from "next";
import { searchProvinces } from "@/lib/province-search";
import { getPlaces } from "@/lib/data";
import { ExploreClient } from "./ExploreClient";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import { ZONES, type Zone } from "@/lib/types";
import { photo } from "@/lib/photos";
import { priceVerified } from "@/lib/engine";
import Link from "next/link";
import { Transport } from "./Transport";
import { Venues } from "./Venues";
import { ProvinceExplore } from "./ProvinceExplore";
import { PROVINCES, isProvince } from "@/lib/provinces";
import { cookies } from "next/headers";

const TABS = [["yerler", "Gezilecek yerler", "Places"], ["yeme", "Yeme-içme & eğlence", "Food & nightlife"], ["konaklama", "Konaklama", "Stay"], ["ulasim", "Ulaşım", "Getting around"]] as const;

export async function generateMetadata(): Promise<Metadata> { return { title: pick(await getLang())("Keşfet", "Explore") }; }

export default async function Explore(props: PageProps<"/explore">) {
  const lang = await getLang();
  const t = pick(lang);
  const sp = await props.searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const tab = TABS.find(([k]) => k === sp.tab)?.[0] ?? "yerler";
  const zone = ZONES.find((z) => z === sp.zone) as Zone | undefined;
  const places = getPlaces().map((p) => ({
    id: p.id, name: p.name, category: p.category, zone: p.zone, district: p.district, interests: p.interests,
    free: p.price?.free === true, freeVerified: !!p.price?.free && priceVerified(p.price), hours: p.hours, studentPrice: p.price?.studentTRY != null, priceLevel: p.priceLevel ?? null,
    familyFriendly: p.familyFriendly, indoor: p.indoor, description: p.description,
    photo: photo(p.id)?.src ?? null,
  }));
  const raw = (await cookies()).get("rg_city")?.value ?? "";
  let last = ""; try { last = decodeURIComponent(raw); } catch { /* a hand-edited cookie: ignore it */ }
  const il = isProvince(sp.il) ? sp.il : !sp.tab && !sp.zone && !q && isProvince(last) ? last : "İstanbul"; // the city chosen last in the wizard or Bugün
  const picker = (
    <form action="/explore" className="mt-3 flex flex-wrap items-end gap-2">
      <label className="text-sm font-semibold">{t("İl", "Province")}
        <select name="il" defaultValue={il} className="block mt-1 h-11 rounded-[10px] border-2 border-field bg-white px-3 text-base">
          {[...PROVINCES].sort((a, b) => a.localeCompare(b, "tr")).map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      <button className="btn btn-ghost !min-h-11">{t("Göster", "Show")}</button>
    </form>
  );
  if (il !== "İstanbul") return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t(`Keşfet: ${il}`, `Explore: ${il}`)}</h1>
      {picker}
      <ProvinceExplore lang={lang} city={il} group={typeof sp.g === "string" ? sp.g : undefined} cat={typeof sp.cat === "string" ? sp.cat : undefined} q={q} />
    </div>
  );
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Keşfet: İstanbul", "Explore: İstanbul")}</h1>
      {picker}
      <nav aria-label={t("Bölümler", "Sections")} className="mt-4 flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {TABS.map(([k, tr, en]) => <Link key={k} href={k === "yerler" ? "/explore?il=İstanbul" : `/explore?tab=${k}`} aria-current={tab === k ? "page" : undefined} className="chip shrink-0">{t(tr, en)}</Link>)}
      </nav>
      {tab === "ulasim" ? <Transport lang={lang} /> : tab === "yeme" || tab === "konaklama" ? <Venues lang={lang} kind={tab === "yeme" ? "food" : "stay"} sp={sp} /> : <ExploreClient key={`${q}|${zone ?? ""}`} places={places} initialQ={q} initialZone={zone} elsewhere={q ? searchProvinces(q) : []} />}
    </div>
  );
}
