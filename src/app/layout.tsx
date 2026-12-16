import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Figtree } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { SiteHeader, BottomNav } from "@/components/Nav";
import { Feedback } from "@/components/Feedback";
import { Offline } from "@/components/Offline";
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
        <Offline />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-6xl px-5 py-10 grid gap-8 md:grid-cols-[1fr_minmax(0,420px)]">
            <div className="text-sm text-muted space-y-2">
              <p className="font-display text-lg text-ink">RotaGo</p>
              <p className="max-w-md">{t("İstanbul’da resmî kaynaktan doğrulanabilen saat ve fiyatlar kaynak linki ve kontrol tarihiyle gösterilir. Diğer illerde Bakanlık sayfasında saati olan müzeler “Resmî saat” diye işaretlenir, gerisinin saat ve ücretleri doğrulanmamıştır. Doğrulanamayan bilgi “bilinmiyor” ya da “tahmin” diye işaretlenir.", "In İstanbul, hours and prices we could check against an official source are shown with the source link and check date. In other provinces, museums with hours on the Ministry site are marked “Official hours”, the rest’s hours and prices are not verified. Anything we couldn’t verify is marked “unknown” or “estimate”.")}</p>
              <p className="flex flex-wrap gap-x-4 pt-2 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center">
                <Link className="underline" href="/privacy">{t("KVKK ve gizlilik", "Privacy (KVKK)")}</Link>
                <Link className="underline" href="/privacy#sil">{t("Verimi sil", "Delete my data")}</Link>
                <Link className="underline" href="/credits">{t("Fotoğraf kaynakları", "Photo credits")}</Link>
              </p>
            </div>
            <Feedback />
          </div>
          <p className="mx-auto max-w-6xl px-5 pb-28 md:pb-8 text-xs text-muted">{t("Harita ve yer verisi", "Map and place data")}: <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a></p>
        </footer>
        <BottomNav />
        </LangProvider>
      </body>
    </html>
  );
}
