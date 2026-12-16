import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
import Link from "next/link";
import { store } from "@/lib/store";
import { isSandbox } from "@/lib/iyzico";
import { getOwnerHash, getOwnerToken, safeEqual } from "@/lib/session";
import { RecoverLink } from "@/components/RecoverLink";
import { hasFull } from "@/lib/packages";
import { Track } from "@/components/Track";
export async function generateMetadata() { return { title: pick(await getLang())("Ödeme sonucu", "Payment result") }; }

// Shows "paid" only if the server has a verified entitlement for this browser's trip.
export default async function Success(props: PageProps<"/payment/success">) {
  const { trip } = await props.searchParams;
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  const owner = await getOwnerHash();
  const tr = pick(await getLang());
  const t = id ? await store.getTrip(id) : null;
  const paid = !!(t && owner && safeEqual(t.ownerHash, owner) && hasFull(t.packageId));
  const token = paid ? await getOwnerToken() : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      {paid && <Track name="payment_success_viewed" />}
      <h1 className="font-display text-4xl font-bold text-pine">{paid ? tr("Ödeme alındı", "Payment received") : tr("Ödeme doğrulanamadı", "Payment not verified")}</h1>
      <p className="mt-3 text-ink/80">{paid
        ? tr(`Ödemeni iyzico’dan doğruladık; planın bütün günleriyle açıldı.${isSandbox() ? " (Test ortamı, gerçek para çekilmedi.)" : ""}`, `We verified your payment with iyzico; every day of your plan is unlocked.${isSandbox() ? " (Test environment, no real money charged.)" : ""}`)
        : tr("Bu tarayıcıda bu plana ait doğrulanmış bir ödeme görünmüyor. Planı oluşturduğun tarayıcıdan aç ya da tekrar dene.", "No verified payment for this plan in this browser. Open it from the browser that created it, or try again.")}</p>
      {id ? <Link href={`/trips/${id}`} className="btn btn-accent mt-6">{paid ? tr("Tam planı aç", "Open the full plan") : tr("Planıma dön", "Back to my plan")}</Link> : <Link href="/trips" className="btn btn-primary mt-6">{tr("Rotalarım", "My trips")}</Link>}
      {paid && token && id && <RecoverLink token={token} tripId={id} />}
    </div>
  );
}
