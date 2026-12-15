import Link from "next/link";
import { Track } from "@/components/Track";
export const metadata = { title: "Ödeme tamamlanmadı" };
export default async function Failed(props: PageProps<"/payment/failed">) {
  const { trip, r } = await props.searchParams;
  const review = r === "review";
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <Track name="payment_failed" />
      <h1 className="font-display text-4xl font-bold text-forest">{review ? "Ödeme incelemede" : "Ödeme tamamlanmadı"}</h1>
      <p className="mt-3 text-ink/80">{review
        ? "iyzico bu ödemeyi güvenlik incelemesine aldı. Sonuç gelene kadar plan kilitli kalır ve tekrar ödeme alınmaz. Tekrar deneme."
        : "Plan kilidi açılmadı. Ödeme sayfasından vazgeçtiysen ya da kart reddedildiyse tekrar deneyebilirsin. İlk gün ücretsiz olarak açık kalır."}</p>
      <div className="mt-6 flex justify-center gap-3">
        {id && !review && <Link href={`/trips/${id}#paywall`} className="btn btn-accent">Tekrar dene</Link>}
        {id && <Link href={`/trips/${id}`} className="btn btn-ghost">Ücretsiz ilk güne dön</Link>}
        {!id && <Link href="/trips" className="btn btn-primary">Rotalarım</Link>}
      </div>
    </div>
  );
}
