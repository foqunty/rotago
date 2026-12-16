"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useT } from "@/components/LangProvider";
import { reportError } from "@/components/ErrorTrack";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => { console.error(error); reportError(error.digest ? `boundary ${error.digest}` : error.message, "boundary"); }, [error]);
  return (
    <section className="mx-auto max-w-xl px-5 py-20">
      <h1 className="font-display text-3xl">{t("Bu sayfa açılamadı", "This page couldn’t load")}</h1>
      <p className="mt-3 text-muted">{t("Planın silinmedi. İnternet bağlantını kontrol edip tekrar dene; olmazsa planlarına geri dön.", "Your plan wasn’t deleted. Check your connection and try again; if it still fails, go back to your plans.")}</p>
      {error.digest && <p className="mt-2 text-sm text-muted">{t("Hata kodu", "Error code")}: {error.digest}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <button className="btn btn-primary" onClick={reset}>{t("Tekrar dene", "Try again")}</button>
        <Link className="btn btn-ghost" href="/trips">{t("Rotalarım", "My trips")}</Link>
      </div>
    </section>
  );
}
