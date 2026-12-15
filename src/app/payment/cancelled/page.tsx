import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
export async function generateMetadata() { return { title: pick(await getLang())("Ödeme iptal edildi", "Payment cancelled") }; }
export default async function Cancelled(props: PageProps<"/payment/cancelled">) {
  const { trip } = await props.searchParams;
  const t = pick(await getLang());
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-bold text-pine">{t("Ödemeden vazgeçtin", "You cancelled the payment")}</h1>
      <p className="mt-3 text-ink/80">{t("Hiçbir tutar çekilmedi. İlk gün, Keşfet ve kaydettiklerin ücretsiz olarak açık.", "Nothing was charged. Day one, Explore and your saved places stay free.")}</p>
      <div className="mt-6 flex justify-center gap-3">
        {id && <Link href={`/trips/${id}`} className="btn btn-primary">{t("Planıma dön", "Back to my plan")}</Link>}
        <Link href="/explore" className="btn btn-ghost">{t("Keşfet", "Explore")}</Link>
      </div>
    </div>
  );
}
