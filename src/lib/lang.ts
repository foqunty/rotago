import type { Category, Interest, Zone } from "./labels";
import { CATEGORY_LABEL, INTEREST_LABEL, ZONE_LABEL } from "./labels";

export type Lang = "tr" | "en";
export const LANG_COOKIE = "rg_lang";
export const isLang = (x: unknown): x is Lang => x === "tr" || x === "en";

/** Strings live next to their use: t("Türkçe", "English"). */
export const pick = (lang: Lang) => (tr: string, en: string) => (lang === "en" ? en : tr);
export const locale = (lang: Lang) => (lang === "en" ? "en-GB" : "tr-TR");

const ZONE_EN: Record<Zone, string> = {
  "tarihi-yarimada": "Historic Peninsula", beyoglu: "Beyoğlu & Galata", besiktas: "Beşiktaş & Ortaköy", "kadikoy-uskudar": "Kadıköy & Üsküdar",
};
const INTEREST_EN: Record<Interest, string> = {
  tarih: "History", kultur: "Culture", sanat: "Art", yemek: "Food", eglence: "Nightlife & fun", doga: "Nature & parks",
  alisveris: "Shopping", fotograf: "Photography", manzara: "Views",
};
const CATEGORY_EN: Record<Category, string> = {
  museum: "Museum", historic: "Historic site", mosque: "Mosque", park: "Park", market: "Bazaar", viewpoint: "Viewpoint",
  street: "Street / neighbourhood", food: "Food", cafe: "Café", entertainment: "Entertainment",
};
export const zoneLabel = (lang: Lang, z: Zone) => (lang === "en" ? ZONE_EN[z] : ZONE_LABEL[z]) ?? z; // a province plan puts a district name here
export const interestLabel = (lang: Lang, i: Interest) => (lang === "en" ? INTEREST_EN[i] : INTEREST_LABEL[i]);
export const categoryLabel = (lang: Lang, c: Category) => (lang === "en" ? CATEGORY_EN[c] : CATEGORY_LABEL[c]);
