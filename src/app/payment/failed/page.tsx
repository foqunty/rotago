import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
import { Track } from "@/components/Track";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { hasFull } from "@/lib/packages";
import { isSandbox } from "@/lib/iyzico";
export async function generateMetadata() { return { title: pick(await getLang())("Ödeme tamamlanmadı", "Payment not completed") }; }
export default async function Failed(props: PageProps<"/payment/failed">) {
  const { trip, r } = await props.searchParams;
  const duplicate = r === "duplicate"; // the plan is already open; this was a second charge
  const review = r === "review" || duplicate;
  const pending = r === "pending";
  const t = pick(await getLang());
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  // The +20 TL calendar upgrade failed: the plan itself is already open, so "free day one" and #paywall would be wrong.
  const owner = id ? await getOwnerHash() : null, saved = id ? await store.getTrip(id) : null;
  const upgrade = !!(saved && owner && safeEqual(saved.ownerHash, owner) && hasFull(saved.packageId));
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <Track name="payment_failed" />
      <h1 className="font-display text-4xl font-bold text-pine">{duplicate ? t("Planın zaten açık", "Your plan is already open") : review ? t("Ödeme incelemede", "Payment under review") : pending ? t("Ödeme henüz doğrulanamadı", "Payment not confirmed yet") : t("Ödeme tamamlanmadı", "Payment not completed")}</h1>
      <p className="mt-3 text-ink/80">{duplicate
        ? t("Bu plan başka bir ödemeyle zaten açılmıştı. Bu ikinci ödeme iade için incelemeye alındı; tekrar ödeme yapma.", "This plan was already unlocked by another payment. This second payment is held for a refund review; don’t pay again.")
        : pending
        ? t("iyzico’dan kesin cevap alamadık. Planını açtığında ödeme iyzico’ya yeniden sorulur; kartından çekildiyse ödediğin paket kendiliğinden açılır. Çift ödeme olmaması için şimdi tekrar deneme.", "We didn’t get a final answer from iyzico. When you open your plan, we ask iyzico again; if your card was charged, what you paid for unlocks by itself. Don’t retry now, to avoid paying twice.")
        : review
        ? t(`Bu ödeme incelemeye alındı (iyzico güvenlik kontrolü ya da plan/tutar uyuşmazlığı). Sonuç gelene kadar ${upgrade ? "takvim paketi eklenmez; planın açık kalır" : "plan kilitli kalır"} ve tekrar ödeme alınmaz. Tekrar deneme.`, `This payment is under review (an iyzico security check, or a plan/amount mismatch). ${upgrade ? "The calendar package isn’t added until there’s a result (your plan stays open)" : "The plan stays locked until there’s a result"}, and no second payment is taken. Don’t retry.`)
        : upgrade ? t("Takvim paketi açılmadı; planın açık kalır. Ödeme sayfasından vazgeçtiysen ya da kart reddedildiyse plan sayfasından tekrar deneyebilirsin.", "The calendar package wasn’t added; your plan stays open. If you left the payment page or the card was declined, you can try again from the plan page.")
        : t("Plan kilidi açılmadı. Ödeme sayfasından vazgeçtiysen ya da kart reddedildiyse tekrar deneyebilirsin. İlk gün ücretsiz olarak açık kalır.", "The plan wasn’t unlocked. If you left the payment page or the card was declined, you can try again. Day one stays free.")}</p>
      {/* A payment held for review can't use the plan page's "İade iste" button, so the message box is its refund route. */}
      {review && <p className="mt-3 text-ink/80">{isSandbox()
        ? t("Bu bir test ödemesi: gerçek para çekilmedi, iade gerekmez.", "This is a test payment: no real money was taken, so no refund is needed.")
        : t("İade için sayfanın altındaki “Bize yaz” kutusuna ödeme tarihini, tutarını ve cevap için e-postanı yaz.", "For a refund, use “Write to us” at the bottom of the page with the payment date, amount and your e-mail.")}</p>}
      <div className="mt-6 flex justify-center gap-3">
        {id && !review && !pending && !upgrade && <Link href={`/trips/${id}#paywall`} className="btn btn-accent">{t("Tekrar dene", "Try again")}</Link>}
        {id && <Link href={`/trips/${id}`} className="btn btn-ghost">{duplicate || upgrade ? t("Planına git", "Go to your plan") : t("Ücretsiz ilk güne dön", "Back to free day one")}</Link>}
        {!id && <Link href="/trips" className="btn btn-primary">{t("Rotalarım", "My trips")}</Link>}
      </div>
    </div>
  );
}
