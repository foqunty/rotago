import Link from "next/link";
import { getFares, getPlaces } from "@/lib/data";
import { addDays, generatePlan } from "@/lib/engine";
import { PACKAGES } from "@/lib/packages";
import type { Answers } from "@/lib/types";
import { Track } from "@/components/Track";

// The hero timetable is a real engine run for a fixed sample traveller.
function nextSaturday() {
  const d = new Date();
  const iso = d.toISOString().slice(0, 10);
  return addDays(iso, (6 - d.getUTCDay() + 7) % 7 || 7);
}
const sample: Omit<Answers, "startDate"> = {
  days: 1, people: 2, group: "friends", budgetTRY: 3000, stay: "tarihi-yarimada", transport: "public", visitor: "local",
  student: true, museumCard: false, interests: ["tarih", "yemek", "manzara"], foodLevel: 1, vegetarian: false, evening: true,
  walking: "medium", startTime: "09:00", pace: "normal", mustSee: [],
};

// The hero shows "next Saturday": rebuild hourly so the date never goes stale.
export const revalidate = 3600;

export default function Home() {
  const places = getPlaces();
  const date = nextSaturday();
  const plan = generatePlan(places, { ...sample, startDate: date }, getFares());
  const day = plan.days[0];
  const counts = {
    total: places.length,
    hours: places.filter((p) => p.hours).length,
    price: places.filter((p) => p.price).length,
  };

  return (
    <>
      <Track name="landing_viewed" />
      <section className="mx-auto max-w-6xl px-5 pt-10 md:pt-16 grid gap-10 md:grid-cols-[1.05fr_1fr] items-start">
        <div className="md:pt-6">
          <h1 className="font-display text-[2.6rem] leading-[1.02] md:text-7xl font-bold tracking-tight text-forest">
            Yeni bir şehir.<br />Tek bir uygulama.
          </h1>
          <p className="mt-6 text-lg max-w-xl text-ink/85">
            Nerede kalacağını, ne yiyeceğini, nasıl gideceğini ve neler yapacağını birlikte planla. 18 soruya cevap ver, İstanbul rotan saatleri ve bütçesiyle hazır olsun.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/onboarding" className="btn btn-accent text-base px-6">Rotanı oluştur</Link>
            <Link href="/explore" className="btn btn-ghost text-base px-6">İstanbul’u keşfet</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Üyelik yok. İlk gün ücretsiz, tam plan tek seferlik {PACKAGES.tam.priceTRY} TL.</p>
        </div>

        <figure className="rounded-[22px] bg-forest text-paper p-5 md:p-7 shadow-[0_20px_40px_-24px_rgba(23,63,53,.6)]">
          <figcaption className="flex items-baseline justify-between gap-3 border-b border-paper/20 pb-3">
            <span className="font-display text-xl">Bir cumartesi, iki öğrenci</span>
            <span className="text-xs text-paper/70 tnum">{new Date(date + "T12:00:00Z").toLocaleDateString("tr-TR", { day: "numeric", month: "long" })}</span>
          </figcaption>
          <ol className="mt-2">
            {day.items.map((it, i) => (
              <li key={i} className="grid grid-cols-[4.2rem_1fr] gap-3 py-2.5 border-b border-paper/10 last:border-0">
                <span className="font-display text-2xl tnum leading-none pt-0.5">{it.start}</span>
                <span>
                  <span className="block font-semibold leading-tight">{it.name}</span>
                  <span className="block text-xs text-paper/70 mt-0.5">
                    {it.travel.minutes > 0 ? `${it.travel.mode === "walk" ? "Yürüyerek" : it.travel.mode === "public" ? "Toplu taşıma" : "Taksi"} ${it.travel.minutes} dk · ` : ""}
                    {it.cost.total == null ? "Ücret bilinmiyor" : it.cost.total === 0 ? "Ücretsiz" : `${it.cost.total} TL${it.cost.status === "tahmin" ? " (tahmin)" : ""}`}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-paper/70">Bu tablo uygulamanın kendi motoruyla, öğrenci indirimi açık bir örnek için hesaplandı.</p>
        </figure>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-20 grid gap-10 md:grid-cols-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-forest">Kaynağı olan bilgi</h2>
          <p className="mt-2 text-ink/80">Katalogdaki {counts.total} yerin {counts.hours} tanesinin açılış saati, {counts.price} tanesinin giriş ücreti resmî sayfadan kontrol edildi. Her bilginin yanında kaynak linki ve tarih var.</p>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-forest">Cevapların planı değiştirir</h2>
          <p className="mt-2 text-ink/80">Öğrenci misin, Müzekart’ın var mı, ne kadar yürürsün, nerede kalıyorsun: her cevap durakları, saatleri ya da fiyatı değiştirir.</p>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-forest">Önce gör, sonra karar ver</h2>
          <p className="mt-2 text-ink/80">İlk günün tamamı ücretsiz. Beğenirsen kalan günleri tek seferlik ödemeyle açarsın. Abonelik yok, otomatik yenileme yok.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 mt-20">
        <h2 className="font-display text-3xl font-bold text-forest">Fiyatlar</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-white p-6">
            <p className="font-display text-xl font-bold">Ücretsiz</p>
            <p className="font-display text-4xl mt-2 tnum">0 TL</p>
            <ul className="mt-4 space-y-1.5 text-sm text-ink/85 list-disc pl-5">
              <li>Keşfet, mekân detayları, yol tarifi</li><li>Kaydetme ve not</li><li>Planın ilk günü, saatleri ve maliyetiyle</li>
            </ul>
          </div>
          {Object.entries(PACKAGES).map(([id, p]) => (
            <div key={id} className="rounded-2xl border border-line bg-white p-6">
              <p className="font-display text-xl font-bold">{p.name}</p>
              <p className="font-display text-4xl mt-2 tnum">{p.priceTRY} TL</p>
              <p className="text-sm text-muted">Tek seferlik ödeme, abonelik değil</p>
              <ul className="mt-4 space-y-1.5 text-sm text-ink/85 list-disc pl-5">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-5 mt-20">
        <h2 className="font-display text-3xl font-bold text-forest">Sık sorulanlar</h2>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {[
            ["Şu an hangi şehirler var?", "Yalnızca İstanbul. Diğer şehirleri doğrulanmış veri olmadan açmıyoruz."],
            ["Fiyatlar güncel mi?", "Her giriş ücretinin yanında kaynağı ve kontrol tarihi yazar. Yemek tutarları menü fiyatı değil, fiyat seviyesine göre tahmindir ve öyle işaretlenir."],
            ["Ödeme gerçek mi?", "Şu an iyzico test ortamı (sandbox) kullanılıyor; gerçek kart ve gerçek para yok."],
            ["Verimi nasıl silerim?", "KVKK sayfasındaki “Verimi sil” düğmesi bu tarayıcıyla oluşturduğun bütün planları siler."],
          ].map(([q, a]) => (
            <details key={q} className="py-4 group">
              <summary className="cursor-pointer font-semibold list-none flex justify-between">{q}<span aria-hidden className="text-coral-ink group-open:rotate-45 transition-transform">+</span></summary>
              <p className="mt-2 text-ink/80">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
