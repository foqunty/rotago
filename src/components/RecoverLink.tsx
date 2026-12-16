"use client";
import { useState } from "react";
import { useT } from "@/components/LangProvider";

/** Payment page: a private link that brings a paid plan back if this browser's data is lost. */
export function RecoverLink({ token, tripId }: { token: string; tripId: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-8 rounded-2xl border border-line p-5 text-left">
      <h2 className="font-semibold">{t("Planını kaybetme", "Don’t lose your plan")}</h2>
      <p className="mt-1 text-sm text-muted">{t("Bu tarayıcının verisi silinirse ya da başka cihazdan açmak istersen bu linkle planına dönersin. Link planının anahtarıdır: kimseyle paylaşma, kendine kaydet.", "If this browser’s data is cleared, or you want it on another device, this link brings your plan back. It is the key to your plan: don’t share it, keep it for yourself.")}</p>
      <button className="btn btn-ghost mt-3" onClick={() => navigator.clipboard?.writeText(`${location.origin}/recover#${token}.${tripId}`).then(() => setCopied(true), () => setCopied(false))}>
        {copied ? t("Kopyalandı", "Copied") : t("Kurtarma linkini kopyala", "Copy recovery link")}
      </button>
    </div>
  );
}
