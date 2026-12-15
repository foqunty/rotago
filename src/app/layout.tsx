import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Figtree } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { SiteHeader, BottomNav } from "@/components/Nav";
import { Feedback } from "@/components/Feedback";
import Link from "next/link";

const display = Barlow_Condensed({ variable: "--font-barlow", subsets: ["latin", "latin-ext"], weight: ["600", "700"] });
const body = Figtree({ variable: "--font-figtree", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "RotaGo — İstanbul rotanı birlikte planla", template: "%s · RotaGo" },
  description: "Bütçene, zamanına ve ilgi alanlarına göre İstanbul gezi planı. Saatleri ve fiyatları kaynaklı.",
};
export const viewport: Viewport = { themeColor: "#0E2A47", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" className={`${display.variable} ${body.variable} antialiased`}>
      <body className="min-h-dvh flex flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-line mt-16">
          <div className="mx-auto max-w-6xl px-5 py-10 grid gap-8 md:grid-cols-[1fr_minmax(0,420px)]">
            <div className="text-sm text-muted space-y-2">
              <p className="font-display text-lg text-ink">RotaGo</p>
              <p className="max-w-md">Saat ve fiyatlar resmî kaynaklardan, kaynak linki ve kontrol tarihiyle gösterilir. Doğrulanamayan bilgi “bilinmiyor” ya da “tahmin” diye işaretlenir.</p>
              <p className="flex gap-4 pt-2">
                <Link className="underline" href="/privacy">KVKK ve gizlilik</Link>
                <Link className="underline" href="/privacy#sil">Verimi sil</Link>
              </p>
            </div>
            <Feedback />
          </div>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
