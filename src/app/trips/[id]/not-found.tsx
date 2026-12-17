import Link from "next/link";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";

// A plan opens only in the browser that made it (or from a recovery or group link): say so instead of "this page doesn't exist".
export default async function TripNotFound() {
  const t = pick(await getLang());
  return (
    <div className="mx-auto max-w-xl px-5 pt-16">
      <h1 className="font-display text-4xl font-bold text-pine text-balance">{t("Bu plan bu tarayıcıda açılamıyor", "This plan can’t be opened in this browser")}</h1>
      <p className="mt-3 text-pretty">{t("Planlar, oluşturuldukları tarayıcıya bağlıdır; üyelik olmadığı için başka bir cihazda kendiliğinden açılmaz. Başka bir cihazdaysan planı oluşturduğun tarayıcıdaki “Kurtarma linkini kopyala” ile aldığın linki burada aç. Link yanlış yazılmış ya da plan silinmiş de olabilir.", "Plans are tied to the browser that made them; with no account they don’t open on another device by themselves. On another device, open the link you got from “Copy recovery link” in the browser that made the plan. The link may also be mistyped, or the plan deleted.")}</p>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link className="btn btn-primary" href="/trips">{t("Rotalarım", "My trips")}</Link>
        <Link className="btn btn-ghost" href="/onboarding">{t("Yeni rota planla", "Plan a new trip")}</Link>
      </div>
    </div>
  );
}
