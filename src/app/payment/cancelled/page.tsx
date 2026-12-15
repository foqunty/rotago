import Link from "next/link";
export const metadata = { title: "Ödeme iptal edildi" };
export default async function Cancelled(props: PageProps<"/payment/cancelled">) {
  const { trip } = await props.searchParams;
  const id = typeof trip === "string" && /^[0-9a-f-]{36}$/.test(trip) ? trip : null;
  return (
    <div className="mx-auto max-w-xl px-5 pt-16 text-center">
      <h1 className="font-display text-4xl font-bold text-forest">Ödemeden vazgeçtin</h1>
      <p className="mt-3 text-ink/80">Hiçbir tutar çekilmedi. İlk gün, Keşfet ve kaydettiklerin ücretsiz olarak açık.</p>
      <div className="mt-6 flex justify-center gap-3">
        {id && <Link href={`/trips/${id}`} className="btn btn-primary">Planıma dön</Link>}
        <Link href="/explore" className="btn btn-ghost">Keşfet</Link>
      </div>
    </div>
  );
}
