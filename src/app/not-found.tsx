import Link from "next/link";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

export default async function NotFound() {
  const t = pick(await getLang());
  return (
    <div className="mx-auto max-w-xl px-5 pt-16">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Bu sayfa yok", "This page doesn’t exist")}</h1>
      <p className="mt-2 text-muted">{t("Link eski ya da yanlış yazılmış olabilir. Buradan devam edebilirsin:", "The link may be old or mistyped. You can carry on from here:")}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link className="btn btn-primary" href="/onboarding">{t("Rotanı planla", "Plan your trip")}</Link>
        <Link className="btn btn-ghost" href="/local?intent=today">{t("Bugün ne yapsak?", "What shall we do today?")}</Link>
        <Link className="btn btn-ghost" href="/explore">{t("Keşfet", "Explore")}</Link>
      </div>
    </div>
  );
}
