import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
import { Track } from "@/components/Track";
export async function generateMetadata() { return { title: pick(await getLang())("Ödeme tamamlanmadı", "Payment not completed") }; }
export default async function Failed(props: PageProps<"/payment/failed">) {
  const { trip, r } = await props.searchParams;
  const review = r === "review";
  const pending = r === "pending";
  const t = pick(await getLang());
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <Track name="payment_failed" />
      <h1 className="font-display text-4xl font-bold text-pine">{review ? t("Ödeme incelemede", "Payment under review") : pending ? t("Ödeme henüz doğrulanamadı", "Payment not confirmed yet") : t("Ödeme tamamlanmadı", "Payment not completed")}</h1>
      <p className="mt-3 text-ink/80">{pending
        ? t("iyzico’dan kesin cevap alamadık. Kartından çekildiyse plan birkaç dakika içinde kendiliğinden açılır; çift ödeme olmaması için şimdi tekrar deneme.", "We didn’t get a final answer from iyzico. If your card was charged, the plan unlocks by itself within minutes; don’t retry now to avoid paying twice.")
        : review
        ? t("iyzico bu ödemeyi güvenlik incelemesine aldı. Sonuç gelene kadar plan kilitli kalır ve tekrar ödeme alınmaz. Tekrar deneme.", "iyzico put this payment under security review. The plan stays locked until there’s a result, and no second payment is taken. Don’t retry.")
        : t("Plan kilidi açılmadı. Ödeme sayfasından vazgeçtiysen ya da kart reddedildiyse tekrar deneyebilirsin. İlk gün ücretsiz olarak açık kalır.", "The plan wasn’t unlocked. If you left the payment page or the card was declined, you can try again. Day one stays free.")}</p>
      <div className="mt-6 flex justify-center gap-3">
        {id && !review && !pending && <Link href={`/trips/${id}#paywall`} className="btn btn-accent">{t("Tekrar dene", "Try again")}</Link>}
        {id && <Link href={`/trips/${id}`} className="btn btn-ghost">{t("Ücretsiz ilk güne dön", "Back to free day one")}</Link>}
        {!id && <Link href="/trips" className="btn btn-primary">{t("Rotalarım", "My trips")}</Link>}
      </div>
    </div>
  );
}
