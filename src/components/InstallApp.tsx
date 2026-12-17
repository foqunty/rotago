"use client";
import { useEffect, useState } from "react";
import { useT } from "@/components/LangProvider";
import { track } from "@/lib/client";

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
let deferred: Prompt | null = null; // Chrome fires the event once per page load, maybe before this component mounts
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e as Prompt; window.dispatchEvent(new Event("rg-installable")); });

/** "Uygulamayı yükle": Android/desktop Chrome get the browser's install dialog, iPhone/iPad Safari a two-step hint; nothing once installed. */
export function InstallApp({ className = "" }: { className?: string }) {
  const t = useT();
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (standalone) return;
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const sync = () => setMode(deferred ? "prompt" : ios ? "ios" : "none");
    sync();
    const done = () => { deferred = null; setMode("none"); track("app_installed"); };
    window.addEventListener("rg-installable", sync);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("rg-installable", sync); window.removeEventListener("appinstalled", done); };
  }, []);
  if (mode === "none") return null;
  if (mode === "prompt") return (
    <button className={`btn btn-ghost ${className}`} onClick={async () => {
      const p = deferred; if (!p) return;
      track("app_install_clicked");
      await p.prompt();
      const { outcome } = await p.userChoice;
      if (outcome === "accepted") { deferred = null; setMode("none"); }
    }}>{t("Uygulamayı yükle", "Install the app")}</button>
  );
  return (
    <div className={className}>
      <button className="btn btn-ghost" aria-expanded={help} onClick={() => { setHelp(!help); if (!help) track("app_install_clicked", { ios: true }); }}>{t("Ana ekrana ekle", "Add to Home Screen")}</button>
      {help && <p className="mt-2 text-sm text-muted">{t("Safari’de alttaki Paylaş düğmesine dokun, sonra “Ana Ekrana Ekle”yi seç. RotaGo bir uygulama gibi açılır; planların internetsiz de görünür.", "In Safari, tap the Share button at the bottom, then “Add to Home Screen”. RotaGo opens like an app, and your plans show without internet.")}</p>}
    </div>
  );
}
