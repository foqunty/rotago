import Link from "next/link";
import { Track } from "@/components/Track";
export const metadata = { title: "Ödeme alındı" };
export default async function Success(props: PageProps<"/payment/success">) {
  const { trip } = await props.searchParams;
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <Track name="payment_completed" />
      <h1 className="font-display text-4xl font-bold text-forest">Ödeme alındı</h1>
      <p className="mt-3 text-ink/80">Ödemeni iyzico’dan doğruladık; planın bütün günleriyle açıldı. (Test ortamı, gerçek para çekilmedi.)</p>
      {id ? <Link href={`/trips/${id}`} className="btn btn-accent mt-6">Tam planı aç</Link> : <Link href="/trips" className="btn btn-primary mt-6">Rotalarım</Link>}
    </div>
  );
}
