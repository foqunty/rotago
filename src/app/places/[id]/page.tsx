import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlace, getPlaces } from "@/lib/data";
import { haversineKm } from "@/lib/engine";
import { CATEGORY_LABEL, DAY_KEYS, INTEREST_LABEL, ZONE_LABEL } from "@/lib/types";
import { SaveButton } from "@/components/SaveButton";
import { DirectionsLinks } from "@/components/DirectionsLinks";
import { Track } from "@/components/Track";

const DAY_TR: Record<string, string> = { mon: "Pazartesi", tue: "Salı", wed: "Çarşamba", thu: "Perşembe", fri: "Cuma", sat: "Cumartesi", sun: "Pazar" };
const ORDER = [...DAY_KEYS.slice(1), DAY_KEYS[0]];

export async function generateMetadata(props: PageProps<"/places/[id]">): Promise<Metadata> {
  const p = getPlace((await props.params).id);
  return { title: p?.name ?? "Yer bulunamadı" };
}

export default async function PlacePage(props: PageProps<"/places/[id]">) {
  const { id } = await props.params;
  const p = getPlace(id);
  if (!p) notFound();
  const nearby = getPlaces().filter((x) => x.id !== p.id).map((x) => ({ x, d: haversineKm(p, x) }))
    .sort((a, b) => a.d - b.d).slice(0, 4);
  const pr = p.price;

  return (
    <article className="mx-auto max-w-4xl px-5 pt-8">
      <Track name="location_viewed" props={{ place: p.id }} />
      <Link href="/explore" className="text-sm font-semibold text-forest underline">Keşfet’e dön</Link>
      <p className="mt-4 text-sm font-semibold text-muted">{CATEGORY_LABEL[p.category]} · {p.district} · {ZONE_LABEL[p.zone]}</p>
      <h1 className="font-display text-4xl md:text-5xl font-bold text-forest mt-1 leading-tight">{p.name}</h1>
      <p className="mt-4 text-lg text-ink/85 max-w-2xl">{p.description}</p>
      <p className="mt-2 text-xs text-muted">Bu açıklama RotaGo tarafından yazıldı.</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <SaveButton id={p.id} />
        <DirectionsLinks lat={p.lat} lng={p.lng} name={p.name} placeId={p.id} />
        {p.website && <a className="btn btn-ghost" href={p.website} target="_blank" rel="noopener noreferrer">Resmî site</a>}
        {p.phone && <a className="btn btn-ghost" href={`tel:${p.phone.replace(/\s/g, "")}`}>Ara</a>}
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-display text-xl font-bold">Açılış saatleri</h2>
          {p.hours ? (
            <>
              <table className="mt-3 w-full text-sm tnum">
                <tbody>
                  {ORDER.map((d) => {
                    const w = p.hours![d];
                    return (
                      <tr key={d} className="border-b border-line last:border-0">
                        <th scope="row" className="text-left font-medium py-1.5">{DAY_TR[d]}</th>
                        <td className="text-right">{w === null ? "Kapalı" : w ? `${w[0]}–${w[1]}` : "Bilinmiyor"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {p.hours.lastEntryMinutesBeforeClose ? <p className="text-sm mt-2">Son giriş kapanıştan {p.hours.lastEntryMinutesBeforeClose} dk önce.</p> : null}
              {p.hours.season && <p className="text-sm mt-1">{p.hours.season}</p>}
              <p className="text-xs text-muted mt-3"><span className="tag tag-ok">doğrulandı</span> <a className="underline" href={p.hours.source} target="_blank" rel="noopener noreferrer">Kaynak</a>, kontrol: {p.hours.checkedAt}</p>
            </>
          ) : <p className="mt-2 text-sm"><span className="tag tag-unk">bilinmiyor</span> Saatleri resmî bir kaynaktan doğrulayamadık. Gitmeden önce kontrol et.</p>}
        </section>

        <section className="rounded-2xl bg-white border border-line p-5">
          <h2 className="font-display text-xl font-bold">Giriş ücreti</h2>
          {!pr ? (
            <p className="mt-2 text-sm"><span className="tag tag-unk">bilinmiyor</span> {p.category === "food" || p.category === "cafe" ? `Fiyat seviyesi: ${p.priceLevel ? "₺".repeat(p.priceLevel) : "bilinmiyor"} (RotaGo tahmini, menü fiyatı değil).` : "Ücreti resmî bir kaynaktan doğrulayamadık."}</p>
          ) : (
            <>
              <dl className="mt-3 text-sm grid grid-cols-[1fr_auto] gap-y-1.5 tnum">
                {pr.free ? <><dt>Giriş</dt><dd className="font-semibold">Ücretsiz</dd></> : <>
                  <dt>Yetişkin (T.C. vatandaşı)</dt><dd className="font-semibold">{pr.adultLocalTRY != null ? `${pr.adultLocalTRY} TL` : "Bilinmiyor"}</dd>
                  <dt>Yetişkin (yabancı ziyaretçi)</dt><dd className="font-semibold">{pr.adultForeignTRY != null ? `${pr.adultForeignTRY} TL` : pr.adultForeignEUR != null ? `${pr.adultForeignEUR} €` : "Bilinmiyor"}</dd>
                  <dt>Öğrenci</dt><dd className="font-semibold">{pr.studentTRY != null ? `${pr.studentTRY} TL` : "Bilinmiyor"}</dd>
                  <dt>Müzekart</dt><dd className="font-semibold">{pr.museumCardValid === true ? "Geçerli" : pr.museumCardValid === false ? "Geçmez" : "Bilinmiyor"}</dd>
                </>}
              </dl>
              {pr.studentCondition && <p className="text-sm mt-2">Öğrenci koşulu: {pr.studentCondition}</p>}
              <p className="text-xs text-muted mt-3"><span className="tag tag-ok">doğrulandı</span> <a className="underline" href={pr.source} target="_blank" rel="noopener noreferrer">Kaynak</a>, kontrol: {pr.checkedAt}</p>
            </>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white border border-line p-5 text-sm space-y-1.5">
        <h2 className="font-display text-xl font-bold mb-2">Bilgiler</h2>
        {p.address && <p><span className="font-semibold">Adres:</span> {p.address}</p>}
        <p><span className="font-semibold">Ortalama ziyaret:</span> {p.visitMinutes} dk <span className="tag tag-est">tahmin</span></p>
        <p><span className="font-semibold">İlgi alanı:</span> {p.interests.map((i) => INTEREST_LABEL[i]).join(", ")}</p>
        <p><span className="font-semibold">Mekân:</span> {p.indoor ? "Kapalı alan" : "Açık alan"}{p.familyFriendly ? ", aile dostu" : ""}</p>
        {p.notes && <p className="text-muted"><span className="font-semibold">Not:</span> {p.notes}</p>}
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-forest">Yakındakiler</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {nearby.map(({ x, d }) => (
            <li key={x.id}><Link href={`/places/${x.id}`} className="flex justify-between items-center rounded-xl bg-white border border-line p-4 hover:border-forest">
              <span><span className="block font-semibold">{x.name}</span><span className="text-xs text-muted">{CATEGORY_LABEL[x.category]}</span></span>
              <span className="text-sm tnum text-muted">{d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`} kuş uçuşu</span>
            </Link></li>
          ))}
        </ul>
      </section>
    </article>
  );
}
