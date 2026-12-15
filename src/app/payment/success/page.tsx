import Link from "next/link";
import { store } from "@/lib/store";
import { getOwnerHash, safeEqual } from "@/lib/session";
import { hasFull } from "@/lib/packages";
export const metadata = { title: "Ödeme sonucu" };

// Shows "paid" only if the server has a verified entitlement for this browser's trip.
export default async function Success(props: PageProps<"/payment/success">) {
  const { trip } = await props.searchParams;
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  const owner = await getOwnerHash();
  const t = id ? store.getTrip(id) : null;
  const paid = !!(t && owner && safeEqual(t.ownerHash, owner) && hasFull(t.packageId));
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-bold text-forest">{paid ? "Ödeme alındı" : "Ödeme doğrulanamadı"}</h1>
      <p className="mt-3 text-ink/80">{paid
        ? "Ödemeni iyzico’dan doğruladık; planın bütün günleriyle açıldı. (Test ortamı, gerçek para çekilmedi.)"
        : "Bu tarayıcıda bu plana ait doğrulanmış bir ödeme görünmüyor. Planı oluşturduğun tarayıcıdan aç ya da tekrar dene."}</p>
      {id ? <Link href={`/trips/${id}`} className="btn btn-accent mt-6">{paid ? "Tam planı aç" : "Planıma dön"}</Link> : <Link href="/trips" className="btn btn-primary mt-6">Rotalarım</Link>}
    </div>
  );
}
