"use client";
import { createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import { LANG_COOKIE, pick, type Lang } from "@/lib/lang";

const Ctx = createContext<Lang>("tr");
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
export const useT = () => pick(useContext(Ctx));

export function LangToggle({ className = "" }: { className?: string }) {
  const lang = useLang();
  const router = useRouter();
  const next: Lang = lang === "tr" ? "en" : "tr";
  return (
    <button type="button" className={`min-h-11 min-w-11 px-2 rounded-lg font-bold text-sm cursor-pointer hover:bg-tint ${className}`}
      aria-label={lang === "tr" ? "TR / EN. Dil: Türkçe. Switch to English" : "TR / EN. Language: English. Türkçeye geç"} // starts with the visible text, so voice control "click TR EN" works lang={next}
      onClick={() => { document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`; router.refresh(); }}>
      <span aria-hidden className={lang === "tr" ? "text-pine underline decoration-2 underline-offset-4" : "text-muted font-normal"}>TR</span><span aria-hidden className="text-muted mx-0.5">/</span><span aria-hidden className={lang === "en" ? "text-pine underline decoration-2 underline-offset-4" : "text-muted font-normal"}>EN</span>
    </button>
  );
}
