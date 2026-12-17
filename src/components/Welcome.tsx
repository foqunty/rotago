"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/components/LangProvider";
import { GoogleLogin } from "@/components/GoogleLogin";
import { ACCOUNT_KEY, googleLoginOn } from "@/lib/supabase-browser";
import { track } from "@/lib/client";

const SEEN = "rg_welcome";

/** "Neyi ne için kullanırsın": three steps that play in turn (stops on reduced motion, any step can be picked). */
function HowItWorks() {
  const t = useT();
  const steps = [
    { icon: "M4 6h16M4 12h10M4 18h7", title: t("Birkaç soru", "A few questions"), text: t("İl, tarih, bütçe ve ilgi alanların. 1 dakika.", "Province, dates, budget and interests. 1 minute.") },
    { icon: "M12 21s7-6.5 7-11.5A7 7 0 0 0 5 9.5C5 14.5 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", title: t("Rotan hazır", "Your trip is ready"), text: t("Gün gün duraklar, saatler, yol ve tahmini bütçe. 1. gün ücretsiz.", "Stops day by day, times, travel and an estimated budget. Day 1 is free.") },
    { icon: "M5 13l4 4L19 7", title: t("Gezerken yanında", "With you on the road"), text: t("Beğenmediğin durağı değiştir, geç kalınca planı kaydır, internetsiz aç.", "Swap a stop you don’t like, shift the plan when you’re late, open it offline.") },
  ];
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    if (!auto || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % steps.length), 2600);
    return () => clearInterval(id);
  }, [auto, steps.length]);
  return (
    <div className="mt-4 rounded-2xl bg-tint p-4" aria-roledescription={t("nasıl çalışır", "how it works")}>
      <div className="relative h-24 overflow-hidden">
        {steps.map((st, k) => (
          <div key={k} aria-hidden={k !== i} className={`absolute inset-0 flex items-start gap-3 transition-all duration-500 motion-reduce:transition-none ${k === i ? "opacity-100 translate-x-0" : k < i ? "opacity-0 -translate-x-8" : "opacity-0 translate-x-8"}`}>
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-pine text-white"><svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={st.icon} /></svg></span>
            <div><p className="font-semibold"><span className="text-muted tnum">{k + 1}/3 · </span>{st.title}</p><p className="text-sm text-muted">{st.text}</p></div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1" role="group" aria-label={t("Adımlar", "Steps")}>
        {steps.map((st, k) => <button key={k} aria-label={st.title} aria-pressed={k === i} onClick={() => { setAuto(false); setI(k); }} className="grid size-11 place-items-center"><span className={`block h-1.5 rounded-full transition-all duration-500 ${k === i ? "w-6 bg-pine" : "w-1.5 bg-line"}`} /></button>)}
      </div>
    </div>
  );
}
const QUIET = /^\/(auth|privacy|recover|payment|stats)/; // never over sign-in, legal, recovery or payment pages

/** First visit: a card at the bottom (the app stays visible and usable behind it): sign up, or look around as a guest. */
export function Welcome() {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!googleLoginOn || QUIET.test(path) || localStorage.getItem(SEEN) || localStorage.getItem(ACCOUNT_KEY)) return;
    setOpen(true);
  }, [path]);
  if (!open) return null;
  const guest = () => { localStorage.setItem(SEEN, "guest"); setOpen(false); track("welcome_guest"); };
  return (
    <section role="dialog" aria-modal="false" aria-labelledby="welcome-h" className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-lg rounded-t-3xl border border-line bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl md:bottom-6 md:rounded-3xl">
      <h2 id="welcome-h" className="font-display text-2xl font-bold text-pine">{t("RotaGo’ya hoş geldin", "Welcome to RotaGo")}</h2>
      <p className="mt-1 text-sm text-muted">{t("Etrafa misafir olarak bakabilirsin: Keşfet, yer sayfaları ve “Bugün ne yapsak?” açık. Kendi rotanı oluşturmak ve planlarını her cihazda görmek için hesap aç.", "Look around as a guest: Explore, place pages and “What to do today?” are open. To create your own trip and see your plans on any device, sign up.")}</p>
      <HowItWorks />
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start" onClick={(e) => { if ((e.target as HTMLElement).closest("button.btn-ghost")) localStorage.setItem(SEEN, "account"); }}>
        <GoogleLogin />
        <button className="btn min-h-11 underline text-moss" onClick={guest}>{t("Misafir olarak devam et", "Continue as guest")}</button>
      </div>
    </section>
  );
}
