"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { LangToggle, useT } from "./LangProvider";

const items = [
  { href: "/explore", label: ["Keşfet", "Explore"], icon: "M11 4a7 7 0 1 0 4.9 12l4.1 4M11 8v6M8 11h6" },
  { href: "/onboarding", label: ["Planla", "Plan"], icon: "M5 19V5m0 0 6 4 8-4v14l-8 4-6-4" },
  { href: "/trips", label: ["Rotalarım", "My trips"], icon: "M4 6h16M4 12h10M4 18h7" },
  { href: "/saved", label: ["Kaydedilenler", "Saved"], icon: "M6 4h12v16l-6-4-6 4z" },
];

export function SiteHeader() {
  const path = usePathname();
  const t = useT();
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-line">
      <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
        <Link href="/" aria-label={t("RotaGo ana sayfa", "RotaGo home")}><Logo /></Link>
        <div className="flex items-center gap-1 md:hidden"><LangToggle /></div>
        <nav className="hidden md:flex items-center gap-1" aria-label={t("Ana menü", "Main menu")}>
          {items.slice(0, 1).concat(items.slice(2)).map((i) => (
            <Link key={i.href} href={i.href} aria-current={path.startsWith(i.href) ? "page" : undefined}
              className={`px-3 py-2 rounded-lg font-semibold text-sm min-h-11 inline-flex items-center ${path.startsWith(i.href) ? "bg-tint text-pine" : "hover:bg-tint/60"}`}>
              {t(i.label[0], i.label[1])}
            </Link>
          ))}
          <LangToggle className="ml-1" />
          <Link href="/onboarding" className="btn btn-accent ml-2">{t("Rotanı oluştur", "Plan my trip")}</Link>
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  const t = useT();
  return (
    <nav aria-label={t("Alt menü", "Bottom menu")} className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-line pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-4">
        {items.map((i) => {
          const active = path.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link href={i.href} aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 py-2 min-h-14 text-xs ${active ? "text-pine before:absolute before:top-0 before:inset-x-6 before:h-[3px] before:rounded-b before:bg-pine font-bold" : "text-muted font-medium"}`}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={i.icon} /></svg>
                {t(i.label[0], i.label[1])}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
