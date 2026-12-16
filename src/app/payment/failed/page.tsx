import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
import { Track } from "@/components/Track";
export async function generateMetadata() { return { title: pick(await getLang())("Ödeme tamamlanmadı", "Payment not completed") }; }
export default async function Failed(props: PageProps<"/payment/failed">) {
  const { trip, r } = await props.searchParams;
  const duplicate = r === "duplicate"; // the plan is already open; this was a second charge
  const review = r === "review" || duplicate;
  const pending = r === "pending";
  const t = pick(await getLang());
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <Track name="payment_failed" />
      <h1 className="font-display text-4xl font-bold text-pine">{duplicate ? t("Planın zaten açık", "Your plan is already open") : review ? t("Ödeme incelemede", "Payment under review") : pending ? t("Ödeme henüz doğrulanamadı", "Payment not confirmed yet") : t("Ödeme tamamlanmadı", "Payment not completed")}</h1>
      <p className="mt-3 text-ink/80">{duplicate
        ? t("Bu plan başka bir ödemeyle zaten açılmıştı. Bu ikinci ödeme iade için incelemeye alındı; tekrar ödeme yapma.", "This plan was already unlocked by another payment. This second payment is held for a refund review; don’t pay again.")
        : pending
        ? t("iyzico’dan kesin cevap alamadık. Kartından çekildiyse plan birkaç dakika içinde kendiliğinden açılır; çift ödeme olmaması için şimdi tekrar deneme.", "We didn’t get a final answer from iyzico. If your card was charged, the plan unlocks by itself within minutes; don’t retry now to avoid paying twice.")
        : review
        ? t("Bu ödeme incelemeye alındı (iyzico güvenlik kontrolü ya da plan/tutar uyuşmazlığı). Sonuç gelene kadar plan kilitli kalır ve tekrar ödeme alınmaz. Tekrar deneme.", "This payment is under review (an iyzico security check, or a plan/amount mismatch). The plan stays locked until there’s a result, and no second payment is taken. Don’t retry.")
        : t("Plan kilidi açılmadı. Ödeme sayfasından vazgeçtiysen ya da kart reddedildiyse tekrar deneyebilirsin. İlk gün ücretsiz olarak açık kalır.", "The plan wasn’t unlocked. If you left the payment page or the card was declined, you can try again. Day one stays free.")}</p>
      <div className="mt-6 flex justify-center gap-3">
        {id && !review && !pending && <Link href={`/trips/${id}#paywall`} className="btn btn-accent">{t("Tekrar dene", "Try again")}</Link>}
        {id && <Link href={`/trips/${id}`} className="btn btn-ghost">{duplicate ? t("Planına git", "Go to your plan") : t("Ücretsiz ilk güne dön", "Back to free day one")}</Link>}
        {!id && <Link href="/trips" className="btn btn-primary">{t("Rotalarım", "My trips")}</Link>}
      </div>
    </div>
  );
}
