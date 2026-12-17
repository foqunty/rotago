import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Figtree } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { SiteHeader, BottomNav } from "@/components/Nav";
import { Feedback } from "@/components/Feedback";
import { Offline } from "@/components/Offline";
import { ErrorTrack } from "@/components/ErrorTrack";
import { InstallApp } from "@/components/InstallApp";
import { Welcome } from "@/components/Welcome";
import Link from "next/link";
import { LangProvider } from "@/components/LangProvider";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

const display = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin", "latin-ext"], weight: ["600", "700"] });
const body = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = pick(await getLang());
  return {
    title: { default: t("RotaGo — Türkiye’de rotanı birlikte planla", "RotaGo — Plan your trip in Türkiye"), template: "%s · RotaGo" },
    appleWebApp: { capable: true, title: "RotaGo", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    description: t("Bütçene, zamanına ve ilgi alanlarına göre 81 ilde gezi planı. İstanbul’da saatler ve fiyatlar kaynaklı.", "A trip plan in any of Türkiye’s 81 provinces, for your budget, time and interests. Istanbul plans come with sourced hours and prices."),
  };
}
export const viewport: Viewport = { themeColor: "#1F3D2B", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  const t = pick(lang);
  return (
    <html lang={lang} className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-0">
        <LangProvider lang={lang}>
        <a href="#icerik" className="skip">{t("İçeriğe geç", "Skip to content")}</a>
        <Offline />
        <ErrorTrack />
        <SiteHeader />
        <main id="icerik" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-6xl px-5 py-10 grid gap-8 md:grid-cols-[1fr_minmax(0,420px)]">
            <div className="text-sm text-muted space-y-2">
              <p className="font-display text-lg text-ink">RotaGo</p>
              <p className="max-w-md">{t("Saat ve fiyatları resmî kaynakla doğrulayabildiğimiz yerlerde kaynak linki ve kontrol tarihi var: İstanbul’daki katalog ve 81 ilde Bakanlık sayfasında saati olan müzeler (“Resmî saat”). Doğrulayamadığımız bilgi “bilinmiyor” ya da “tahmin” diye yazılır.", "Where we could check hours and prices against an official source, you see the source link and check date: the İstanbul catalogue and, in all 81 provinces, museums with hours on the Ministry site (“Official hours”). Anything we couldn’t verify says “unknown” or “estimate”.")}</p>
              <p className="flex flex-wrap gap-x-4 pt-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
                <Link className="underline" href="/privacy">{t("KVKK ve gizlilik", "Privacy (KVKK)")}</Link>
                <Link className="underline" href="/privacy#sil">{t("Verimi sil", "Delete my data")}</Link>
                <Link className="underline" href="/credits">{t("Fotoğraf kaynakları", "Photo credits")}</Link>
              </p>
              <InstallApp className="pt-2" />
            </div>
            <Feedback />
          </div>
          <p className="mx-auto max-w-6xl px-5 pb-28 md:pb-8 text-xs text-muted">{t("Harita ve yer verisi", "Map and place data")}: <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>
        </footer>
        <BottomNav />
        <Welcome />
        </LangProvider>
      </body>
    </html>
  );
}
