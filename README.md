# RotaGo

Türkiye’nin 81 ili için 10 ekranlık bir akıştan sonra gezi planı hazırlayan web uygulaması. İstanbul planlarında açılış saatleri ve giriş ücretleri resmî kaynaktan, kaynak linki ve kontrol tarihiyle gösterilir; diğer illerde yerler OpenStreetMap’ten gelir ve doğrulanmamış diye işaretlenir. İlk gün ücretsiz, tam plan tek seferlik test ödemesiyle açılır.

- Canlı link: **https://rotago-six.vercel.app** (Vercel, 16.12.2026; ödeme iyzico sandbox, gerçek para yok)
- 53 saniyelik demo videosu: [`docs/demo/rotago-demo.mp4`](docs/demo/rotago-demo.mp4) (canlı siteden, 390 px telefon genişliğinde, 18.12.2026, sessiz). Ana sayfada il seçimi, 10 adımlık akış (Mardin, 2 gün, tarih ve yemek), ücretsiz 1. gün ve 80 TL'lik paywall. Test ödemesi videoda yok, Pazar demosunda canlı gösterilecek.

<img src="docs/readme/ana-sayfa.jpg" width="240" alt="Ana sayfa: rotanı planla ya da bugün ne yapsak"> <img src="docs/readme/rota.jpg" width="240" alt="İstanbul rotası: 1. gün açık, 2. gün kilitli, haritada sıra"> <img src="docs/readme/bugun.jpg" width="240" alt="Bugün ne yapsak: Ankara için yerel mod">

_Yerel sunucudan, 390 px telefon genişliğinde, 16.12.2026._
- Pazar raporu: [`docs/pazar-raporu.md`](docs/pazar-raporu.md) _(taslak, yapay zekâ destekli; Sedat'ın yeniden yazması bekliyor)_

## Araştırma (Hafta 7, T1–T4)

Hepsi taslak, yapay zekâ destekli. Uyum durumu: [`docs/nexa-compliance.md`](docs/nexa-compliance.md) · Yol haritası: [`ROADMAP.md`](ROADMAP.md)

- T1 okuma notları: [`docs/okuma/`](docs/okuma/) · sunum hazırlığı: [`docs/okuma/sunum-hazirlik.md`](docs/okuma/sunum-hazirlik.md)
- T2 rakip analizi: [`docs/rakip-analizi.md`](docs/rakip-analizi.md) · tablo: [`docs/rakip-tablosu.csv`](docs/rakip-tablosu.csv)
- T3 funnel incelemeleri: [`docs/funnel/README.md`](docs/funnel/README.md) · karşılaştırma: [`docs/funnel/comparison.md`](docs/funnel/comparison.md)
- T4 yorum analizi: [`docs/research/user-review-analysis.md`](docs/research/user-review-analysis.md) · kanıt: [`docs/research/review-evidence.csv`](docs/research/review-evidence.csv) · [acı noktaları](docs/research/customer-pain-points.md) · [eğilimler](docs/research/market-trends.md) · [kaynaklar](docs/research/sources.md)
- Soru → plan etkisi: [`docs/soru-etki-tablosu.md`](docs/soru-etki-tablosu.md)
- T5 konumlandırma (taslak, görüşmeler bekliyor): [`docs/konumlandirma.md`](docs/konumlandirma.md)

## Çalıştırma

```bash
npm install
cp .env.example .env.local   # iyzico sandbox anahtarlarını ve APP_SECRET'i doldur
npm run dev
npx vitest run
```

## Mimari

```
Tarayıcı ──► Next.js (App Router, Node runtime)
  /onboarding  (istemci, cevaplar localStorage'da, adım URL'de → geri tuşu çalışır)
  POST /api/trips ──► engine.ts (deterministik) ──► store (.data/db.json)
  GET  /api/trips/:id ──► view.ts: ödeme yoksa YALNIZ 1. gün döner
  POST /api/checkout ──► iyzico Checkout Form initialize (fiyat sunucuda)
  iyzico ──► POST /api/payment/callback (token) ──► settle(): iyzico'dan retrieve + imza + tutar + para birimi kontrolü ──► grant (idempotent)
  iyzico ──► POST /api/payment/webhook (X-IYZ-SIGNATURE-V3 doğrulanır) ──► settle()
  /trips/:id/print, /api/trips/:id/calendar ──► sunucuda sahiplik + paket kontrolü
```

- **Plan motoru** (`src/lib/engine.ts`): sayıların hepsi `src/data/places.json` / `fares.json` (kaynak linki + kontrol tarihi) ya da belgelenmiş bir formülden gelir. Model sayı üretmez.
- **Sahiplik:** misafir kimliği httpOnly çerezde rastgele 32 bayt; sunucuda HMAC özeti tutulur. Başkasının rotası “bulunamadı” (404) döner.
- **Kilit:** tam plan ve yazdırma sayfası ödeme doğrulanmadan sunucudan çıkmaz. Takvim dosyası ücretsiz, ama ödenmemiş planda yalnız 1. günü içerir. Tarayıcıda gizleme yok.

## iyzico resmî örneğiyle farklar (T8)

Resmî örnek: [`iyzico/iyzipay-node` samples](https://github.com/iyzico/iyzipay-node/blob/master/samples/IyzipaySamples.js).

| Konu | Resmî örnek | RotaGo |
|---|---|---|
| Fiyat | İstekte sabit örnek değer | Paket fiyatı yalnız sunucuda (`packages.ts`); tarayıcı yalnız paket kimliği yollar |
| Alıcı bilgisi | Gerçek görünümlü kimlik/adres | Sabit sandbox yer tutucuları; kullanıcıdan TC kimlik/adres istenmez (veri minimizasyonu) |
| Yanıt imzası | Örnek `verifySignature` yalnız loglar | İmza tutmazsa ödeme reddedilir (`safeEqual`, sabit zamanlı karşılaştırma) |
| Callback | Örnekte yok | Callback gövdesine güvenilmez; token ile `checkoutForm.retrieve` yapılıp `paymentStatus`, `basketId = conversationId`, tutar ve para birimi kontrol edilir |
| Webhook | Yalnız URL güncelleme örneği | HPP formatı V3 imzası doğrulanır, sonra yine retrieve ile teyit edilir; aynı `paymentId` ikinci kez işlenmez |

## E-posta / hesap adımı yok (T6)

Akışta e-posta ya da hesap adımı yok; plan tarayıcı çerezine bağlı. Ödeme e-postası iyzico'nun formunda alınır.
Gerekçe (T3 funnel sökümünden, taslak): Layla planı göstermeden ilk istekte hesap istiyor ([ekran](docs/funnel/layla/02-ilk-istekte-hesap-duvari.jpg)); Roadtrippers denemeden önce hesap istiyor ve pazarlama e-postası kutusu önceden işaretli ([ekran](docs/funnel/roadtrippers/06-deneme-oncesi-hesap-onceden-isaretli-pazarlama-kutusu.jpg)); Wanderlog kaydı atlatıyor ([ekran](docs/funnel/wanderlog/04-kayit-duvari-atlanabilir.jpg)). Yorumlarda 44 "erken ödeme/hesap duvarı" şikâyeti var ([analiz](docs/research/user-review-analysis.md)). Bu yüzden ilk değer e-posta istemeden veriliyor.

## Paywall deneyi (T10)

- **Değişen tek şey:** fiyat sunumu. İki sürümde de büyük yazan rakam, çekilecek toplam tutardır. A: yalnız toplam. B: toplamın altında küçük "kilitli gün başına yaklaşık … TL" satırı. Tek kilitli günü olan planda iki sürüm aynı görünür; bu planlar `ab: "none"` diye kaydedilir ve deneye sayılmaz. (16.12.2026 öğlene kadar B gün başına fiyatı büyük gösteriyordu; toplamla çeliştiği için değiştirildi, o tarihten önceki B verisi ayrı okunmalı.)
- **Atama:** tarayıcı kimliğinin (`rg_sid`) ilk karakterine göre yarı yarıya, tarayıcı başına sabit (`abVariant`, `src/lib/client.ts`). Her olay `ab` etiketi taşır.
- **Ölçüm:** `/stats` → "Paywall deneyi": paywall gören, ödemeye geçen, ödeme sonrası sayfayı gören tekil tarayıcı.
- **Sonuç (18.12.2026, Supabase olayları, tekil tarayıcı):** paywall gören A 15, B 20; ödemeye geçen A 7, B 10; kilidi açılan A 3, B 10. Uygulamayı henüz gerçek bir kullanıcı denemedi; bu sayıların hepsi benim testlerim, Codex ve agy'ye (yapay zekâ ajanları) yaptırdığım testler ve botlar. B önde görünse de bu kullanıcı davranışı değil, deney gerçek kullanıcıyla tekrarlanmalı.

## Bilinen sınırlar

- Canlıda veri Supabase'de; tek JSON dosyası yalnız yerel geliştirme içindir.
- Webhook imzası için iyzico hesabında “webhook signature” özelliğinin entegrasyon@iyzico.com üzerinden açtırılması gerekiyor; açılmadan webhook gelmez, callback yolu yine çalışır.
- Yol süreleri kuş uçuşu × 1,3 tahminidir; gerçek rota motoru (OpenRouteService vb.) yok.
- Week 5 modeli entegre değil: plan tamamen deterministik motorla üretiliyor (T7 açık madde).

## Kırma testi (T11)

**Kendi ön testimiz (16.12.2026, yerel sunucu, `curl` ile, ödenmemiş 10 günlük rota):**

| Deneme | Sonuç |
|---|---|
| Başkasının rotası, çerezsiz `GET /api/trips/:id` | 404 (yok ile başkasının aynı cevap) |
| Ödenmemiş rota API'si | Yalnız 1. gün; bütçe özeti `null` |
| Ödenmemiş `/trips/:id/print` | Plan yok, "Yazdırma tam planla açılır" |
| Ödenmemiş `/api/trips/:id/calendar` | 200, ama yalnız 1. gün (18.12'den beri takvim ücretsiz; kilitli günler dosyaya girmez, `calendar.test.ts`) |
| İmzasız webhook / sahte `X-IYZ-SIGNATURE-V3` | 401 / 401 |
| Callback'e uydurma token | `/payment/failed`'a yönlendirme, kilit açılmadı |
| Checkout gövdesine `price: 1` | Yok sayıldı, fiyat sunucudaki paketten |
| Checkout'a uydurma paket kimliği | 400 |
| Durak değiştirmeye plan dışı / kilitli günden yer | 400 |

Kabul edilen risk: durak değiştirme 1. günü yeniden kurduğu için, ödememiş biri tekrar tekrar değiştirerek kilitli günlerdeki bir yerin 1. güne geldiğini görebilir. Yerlerin hepsi zaten Keşfet sayfasında açık, satılan şey günlere bölünmüş plan; değişiklik 10 ile sınırlı. Bu yüzden bırakıldı.

**Kaan'ın testi:** _Kaan'ın bulguları buraya, düzeltmeleriyle birlikte._

## Mekân verisi (oteller, yeme-içme, eğlence)

`src/data/venues.json`, Kültür ve Turizm Bakanlığı belgeli tesis listesi (resmî ad, tür, yıldız, ilçe) ile OpenStreetMap'ten (konum, web sitesi, bar/restoran) kurulur: `npm run venues:refresh`. Haftalık yenileme `scripts/weekly-venues.sh`: veriyi yeniler, veri testi geçmezse eski dosyayı geri koyar, değiştiyse yalnız bu dosyayı commit'ler. Claude uygulamasındaki "RotaGo mekân verisi haftalık yenileme" zamanlanmış görevi bunu her pazartesi 04:00 civarı çalıştırır (uygulama açık ve bilgisayar uyanıkken). Otel fiyatı tutulmaz (ücretsiz resmî kaynak yok); alkol yalnız bilinen yerlerde işaretlidir. Deploy sonrası yeni veri için yeniden build gerekir.
