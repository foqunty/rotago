import { isSandbox } from "@/lib/iyzico";
import { DeleteData } from "@/components/DeleteData";
import { getLang } from "@/lib/lang-server";
import { pick } from "@/lib/lang";
export async function generateMetadata() { return { title: pick(await getLang())("KVKK aydınlatma metni ve gizlilik", "Privacy notice (KVKK)") }; }

const google = process.env.NEXT_PUBLIC_GOOGLE_LOGIN === "1";

export default async function Privacy() {
  const lang = await getLang();
  return (
    <article lang="tr" className="mx-auto max-w-3xl px-5 pt-8 space-y-5 text-ink/90 leading-relaxed">
      {lang === "en" && (
        <div lang="en" className="rounded-2xl bg-tint p-4 text-sm">
          <p className="font-semibold">This privacy notice is required by Turkish law (KVKK) and is written in Turkish.</p>
          <p className="mt-1">In short: we store your trip answers only with your consent, identify your browser with a random cookie (no name, email or phone), make plans unreachable after 90 days and delete them at the next save, and pass payments to iyzico{isSandbox() ? " (test mode)" : ""}. “Delete my data” (Verimi sil) below deletes your plans and usage events right away; payment records stay, without a link to you, and so does a refund request (order and payment number, package, amount, date; no contact details needed, the refund goes back to the same card). Messages from “Write to us” are stored too and can’t be linked to your browser, so that button can’t delete them; they are also e-mailed to the team through Resend, with your reply address only if you add one. Don’t put other personal details in them.</p>
        </div>
      )}
      <h1 className="font-display text-4xl font-bold text-pine">KVKK aydınlatma metni</h1>
      <p className="text-sm text-muted">Bu metin bir öğrenci projesi (NEXA Fellowship) için hazırlanmıştır ve hukuki inceleme görmemiştir.</p>
      <h2 className="font-display text-2xl font-bold pt-6">Veri sorumlusu</h2>
      <p>RotaGo öğrenci proje ekibi (NEXA Fellowship, Ekip 1). Başvurularını sitenin altındaki mesaj kutusundan iletebilirsin; yanıt verebilmemiz için iletişim bilgisi yazman gerekirse bunu kendi tercihinle yaparsın.</p>
      <h2 className="font-display text-2xl font-bold pt-6">Hangi verileri işliyoruz?</h2>
      <ul className="list-disc pl-6 space-y-1">
        <li><b>Plan cevapların:</b> tarih, gün ve kişi sayısı, bütçe, kalacağın bölge, ulaşım tercihi, öğrenci/Müzekart durumu, ilgi alanları ve yemek tercihleri.</li>
        <li><b>Tarayıcı kimliği:</b> rastgele bir anahtar, yalnızca senin tarayıcında httpOnly çerez olarak durur; sunucuda bunun tek yönlü özeti tutulur. Adını, e-postanı, telefonunu istemiyoruz{google ? " (Google ile giriş yapmayı seçmezsen)" : ""}.</li>
        {google && <li><b>Google hesabı (isteğe bağlı):</b> “Google ile devam et”i seçersen Google’ın bize ilettiği e-posta adresin ve hesap numaran Supabase’in kimlik hizmetinde saklanır; planların bu hesaba bağlanır. Her giriş, çıkış ve hesap silme için bir kayıt tutarız: zaman, olay, tarayıcı bilgisi ve IP adresinin tek yönlü özeti (IP’nin kendisi saklanmaz). Bu kayıtlar güvenlik ve kötüye kullanımı tespit için 2 yıl saklanır, sonra silinir. “Verimi sil” Google hesap kaydını da siler; silme olayının kaydı 2 yıl kalır.</li>}
        <li><b>Ödeme kaydı:</b> sipariş numarası, paket, tutar ve iyzico ödeme numarası. Kart bilgilerin iyzico’nun sayfasına girilir; bize ulaşmaz.</li>
        <li><b>Kullanım olayları:</b> hangi adımların tamamlandığı (ör. “onboarding adımı 5”), tarayıcında üretilen rastgele bir numarayla. Bu numara seni tanımlamaz ama olayları birbirine bağlar; yani anonim değil, takma adlıdır. Konum, isim ya da cevaplarının içeriğini kaydetmeyiz.</li>
        <li><b>Cevap taslağı:</b> soruları doldururken cevapların yalnızca kendi tarayıcında saklanır; rıza kutusunu işaretleyip “Rotanı planla”a basmadan sunucuya gönderilmez.</li>
        <li><b>Mesajlar:</b> “Bize yaz” kutusuna yazdığın metin; ekibin e-posta kutusuna da iletilir (Resend). Cevap için e-posta eklersen o adres bu e-postada yer alır; veritabanına yalnızca e-posta iletilemezse, sana dönebilmek için mesajla birlikte kaydedilir. Metne başka kişisel bilgi yazmamanı rica ederiz.</li>
      </ul>
      <h2 className="font-display text-2xl font-bold pt-6">Neden işliyoruz? (Amaç ve hukuki sebep)</h2>
      <p>Plan cevaplarını sana özel rota oluşturmak için, açık rızana dayanarak işliyoruz (KVKK m.5/1). Ödeme kaydını satın aldığın paketi açmak için, sözleşmenin ifası sebebiyle işliyoruz (m.5/2-c). Kullanım olaylarını uygulamanın hangi adımda zorlandığını görmek için meşru menfaat sebebiyle (m.5/2-f), takma adlı olarak tutuyoruz. Rızanı verdiğin tarih ve metnin sürümü planınla birlikte kaydedilir.</p>
      <h2 className="font-display text-2xl font-bold pt-6">Kimlerle paylaşıyoruz?</h2>
      <p>Planlar, ödeme kayıtları, kullanım olayları ve mesajlar Supabase (veritabanı hizmeti) üzerinde saklanır. Ödeme için iyzico{isSandbox() ? " (test ortamı)" : ""}. Harita görüntüleri OpenStreetMap sunucularından yüklenir; bu sırada tarayıcın IP adresini onlara iletir. “Bugün ne yapsak?” sayfasında “Yakınımdakiler”i seçersen yaklaşık konumun (1 km’ye yuvarlanmış) ve seçtiğin kategoriler, yer aramak için sunucumuz üzerinden OpenStreetMap’in herkese açık Overpass sunucularına (overpass-api.de ve yedekleri) gönderilir. Aynı aramayı tekrar sormamak için bu sorgu sunucu belleğinde en fazla 10 dakika tutulur; veritabanına yazılmaz, sana bağlanmaz. “Bize yaz” mesajları Resend (e-posta hizmeti) üzerinden ekibin e-posta kutusuna iletilir; Resend gönderim kaydını kendi süresince tutar. Başka kimseyle paylaşmayız, satmayız.</p>
      <h2 className="font-display text-2xl font-bold pt-6">Ne kadar saklıyoruz?</h2>
      <p>Planlar 90 gün sonra kimse tarafından açılamaz olur ve sistemdeki bir sonraki plan kaydında kalıcı olarak silinir (tarayıcı çerezi de son plan ya da ödemenden 90 gün sonra biter). “Verimi sil” planlarını ve bu tarayıcının kullanım olaylarını hemen siler. Ödeme kayıtlarından yalnızca paket, tutar, tarih ve iyzico ödeme numarası kalır; plana ve sana bağlantısı kaldırılır. O anda sonuçlanmamış bir ödeme varsa, sonucu kaydedebilmek için iyzico’nun ödeme belirteci de ödeme sonuçlanana kadar saklanır. Mesajlar tarayıcına bağlanmadığı için “Verimi sil” onları silemez; içlerine gerekenden fazla kişisel bilgi yazma. “İade iste” ile gönderdiğin istek de ödeme kaydının yanında (sipariş ve iyzico ödeme numarası, paket, tutar, tarih) saklanır ve “Verimi sil” onu silmez; iade aynı karta yapılacağı için iletişim bilgisi istemeyiz.</p>
      <h2 className="font-display text-2xl font-bold pt-6">Hakların</h2>
      <p>KVKK m.11 uyarınca verilerinin işlenip işlenmediğini öğrenme, düzeltilmesini ve silinmesini isteme hakkın var. Silme işlemini aşağıdaki düğmeyle hemen kendin yapabilirsin; diğer talepler için “Bize yaz” kutusunu kullanabilirsin (cevap için e-postanı ekle).</p>
      <section id="sil" className="rounded-2xl bg-white border border-line p-5 scroll-mt-24">
        <h2 className="font-display text-2xl font-bold pt-6">Verimi sil</h2>
        <p className="mt-1">Bu tarayıcıyla oluşturduğun bütün planları ve kullanım olaylarını sunucudan, kaydettiklerini ve cevap taslağını tarayıcıdan siler. Geri alınamaz.</p>
        <DeleteData />
      </section>
    </article>
  );
}
