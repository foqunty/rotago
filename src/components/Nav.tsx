"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "./Logo";
import { LangToggle, useT } from "./LangProvider";

const items = [
  { href: "/explore", label: ["Keşfet", "Explore"], icon: "M11 4a7 7 0 1 0 4.9 12l4.1 4M11 8v6M8 11h6" },
  { href: "/local", label: ["Bugün", "Today"], icon: "M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10 1.4 1.4m0-12.8-1.4 1.4m-10 10-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8" },
  { href: "/onboarding", label: ["Planla", "Plan"], icon: "M5 19V5m0 0 6 4 8-4v14l-8 4-6-4" },
  { href: "/trips", label: ["Rotalarım", "My trips"], icon: "M4 6h16M4 12h10M4 18h7" },
  { href: "/saved", label: ["Kayıtlı", "Saved"], icon: "M6 4h12v16l-6-4-6 4z" },
];

// Frosted glass, solid where backdrop-filter is missing so text stays readable.
const GLASS = "glass"; // layered edges after the iOS 26 Liquid Glass kit, see globals.css

export function SiteHeader() {
  const path = usePathname();
  const t = useT();
  return (
    <header className="sticky top-0 md:top-3 z-40 md:px-5">
      <div className={`mx-auto max-w-6xl h-16 px-5 md:pl-6 md:pr-2 flex items-center justify-between md:rounded-full max-md:rounded-none max-md:border-x-0 max-md:border-t-0 ${GLASS}`}>
        <Link href="/" className="inline-flex min-h-11 items-center" aria-label={t("RotaGo ana sayfa", "RotaGo home")}><Logo /></Link>
        <div className="flex items-center gap-1 md:hidden"><LangToggle /></div>
        <nav className="hidden md:flex items-center gap-2" aria-label={t("Ana menü", "Main menu")}>
          <ul className="flex items-center gap-1 rounded-full bg-sage/80 p-1">
            {items.filter((i) => i.href !== "/onboarding").map((i) => { // the CTA button covers planning
              const active = path.startsWith(i.href);
              return (
                <li key={i.href}>
                  <Link href={i.href} aria-current={active ? "page" : undefined}
                    className={`px-4 rounded-full font-semibold text-sm min-h-11 inline-flex items-center transition-colors ${active ? "glass-active text-pine font-bold" : "text-ink hover:bg-white/60"}`}>
                    {t(i.label[0], i.label[1])}
                  </Link>
                </li>
              );
            })}
          </ul>
          <LangToggle />
          {!path.startsWith("/onboarding") && <Link href="/onboarding" className="btn btn-accent rounded-full">{t("Rotanı planla", "Plan your trip")}</Link>} {/* inside the wizard it competed with the submit button */}
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  const t = useT();
  // The tapped tab lights up at once, not when the next page arrives; it is dropped once the path has changed.
  const [tap, setTap] = useState<{ href: string; from: string } | null>(null);
  const here = tap && tap.from === path ? tap.href : path;
  return (
    <nav aria-label={t("Alt menü", "Bottom menu")}
      className="md:hidden fixed inset-x-2 z-40 bottom-[max(0.75rem,env(safe-area-inset-bottom))]">
      <ul className={`grid grid-cols-5 rounded-[28px] p-1 ${GLASS}`}>
        {items.map((i) => {
          const active = here.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={path.startsWith(i.href) ? "page" : undefined} onClick={() => setTap({ href: i.href, from: path })}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-14 rounded-[22px] text-xs tracking-tight leading-tight transition-colors active:scale-95 motion-safe:transition-transform ${active ? "glass-active text-pine font-bold" : "text-ink/75 font-medium active:bg-sage"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={i.icon} /></svg>
                {t(i.label[0], i.label[1])}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
