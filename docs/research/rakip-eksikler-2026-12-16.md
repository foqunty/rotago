Taslak — yapay zekâ

> Kontrol notu (16.12, kodla karşılaştırıldı): 1. madde büyük ölçüde zaten var. `province-plan.ts` (openOn, satır 179) ve `engine.ts` saati bilinen ve o gün kapalı olan yeri plana koymuyor; saati bilinmeyen yer "doğrulanmadı" etiketiyle giriyor. 2. madde (bayram uyarısı) 7e5290d ile sihirbaza eklendi.

# Rakip eksikleri ve demo öncesi eklemeler (16.12.2026)

Tüm kaynaklara 16.12.2026'da erişildi. Sayılar kaynağındandır, çıkarımlar "Tahmin" diye işaretli, bulunamayan "Bilinmiyor". `rakip-analizi.md`, `rakip-tablosu.csv`, `pazar-raporu.md`, `customer-pain-points.md` tekrarlanmadı. Bu oturumda Reddit kaynağı bulunamadı, Google Play yorumları da okunamadı (sayfa yorumları vermedi).

**RotaGo'da zaten olanlar (kodda kontrol edildi):** açılmış planı çevrimdışı okuma, Müzekart tasarruf hesabı (yalnız T.C. vatandaşı), bayram kapanış uyarısı (Diyanet 2027 listesi, yalnız "mutlaka görülecek" duraklar için), camilerde Cuma namazı notu (yalnız etiket), İstanbulkart/vapur/taksi tarifeleri, ICS takvim, yazdır/PDF, Leaflet harita, WhatsApp'ta gün paylaşımı, Ayasofya €25 yabancı ücreti.

## 1. Rakiplerde olup RotaGo'da olmayanlar

| Özellik | Kim sunuyor (kaynak) | RotaGo |
|---|---|---|
| Çevrimdışı plan + harita | Wanderlog: planlar otomatik çevrimdışı, rota optimizasyonu, durak arası süre/mesafe ([App Store](https://apps.apple.com/us/app/wanderlog-travel-planner/id1476732439)). Bir 2026 incelemesi çevrimdışı ve optimizasyonun Pro'da ($39.99/yıl) olduğunu söylüyor ([Endless Travel Plans](https://www.endlesstravelplans.com/guides/planning-tools/wanderlog-review)) | Metin çevrimdışı var. Harita karoları önbelleğe alınmıyor (`public/sw.js` yorumu: OSM karo politikası). Çevrimdışıyken harita boş kalır (Tahmin) |
| Ortak düzenleme | Wanderlog: e-posta/link ile gerçek zamanlı, düzenle/izle yetkisi | Yok. Yalnız WhatsApp'a gün metni |
| Masraf takibi ve bölüşme | Wanderlog: bütçe, harcama, borç kapatma | Yalnız bütçe özeti |
| Rezervasyon içe aktarma | TripIt (e-posta ileterek), Wanderlog (Gmail, Pro) | Bilinçli olarak yok (ROADMAP) |
| Linkten/reel'den içe aktarma | Wanderlog v2.232: "Import from anywhere" (yapıştırılan link veya paylaşılan reel) | Yok |
| Sohbetle plan düzenleme | Google Ask Maps (Gemini): çok günlü plan, rota, açık/kapalı bilgisi, kayıtlı liste araması, paylaşma, Docs'a aktarma. [Google blog 17.11.2025](https://blog.google/products-and-platforms/products/search/agentic-plans-booking-travel-canvas-ai-mode/) (Canvas: yalnız ABD, masaüstü, Labs). Ask Maps'in 16.11.2026'da 200+ ülkeye açıldığı ikincil kaynaklarda ([PopSci](https://www.popsci.com/diy/how-to-get-the-most-out-of-google-ask-maps-ai-tech-tips/), 9to5Google'dan aktarılmış), Google'ın kendi duyurusu görülmedi | Yok. Üstelik `package.json`'da LLM yok |
| Rezervasyon | Mindtrip: uçuş, otel, restoran ([mindtrip.ai](https://mindtrip.ai/)). Tripadvisor AI: canlı fiyat ve rezervasyon bağlantısı ([Hospitality Net](https://www.hospitalitynet.org/news/4117380/tripadvisor-launches-ai-powered-travel-planning-product), beta, lansmanda yalnız ABD) | Yok |
| Çok şehir | Wanderlog, Mindtrip. Doğrulayan birincil kaynak bulunamadı: Bilinmiyor | Tek şehir/il planı |
| Hava durumu | Hiçbir rakipte kanıt bulunamadı: Bilinmiyor | Yok |
| Türkçe arayüz | Wanderlog'un App Store sayfasında yalnız İngilizce listeli. Diğer global ürünler: Bilinmiyor | Var (RotaGo avantajı) |
| Türkiye'ye özel rakipler | TripShape: kaydırmalı tercih, adım adım navigasyon, çevrimdışı rota, haritalı plan ([tripshapeapp.com](https://tripshapeapp.com/); v3.0.1 notu önceki dosyada). Piri/GeziBilen: 2026'da yeni bir Türk rakip bu oturumda bulunamadı | TripShape'te olan canlı navigasyon RotaGo'da yok |

## 2. Rakip şikâyetleri: tekrar etmememiz gerekenler (2025–2026)

Wanderlog Trustpilot ([sayfa](https://www.trustpilot.com/review/wanderlog.com)). Ocak 2026'daki "dolandırıcılık" tarzı yorumlar güvenilmez, hariç tutuldu:
- 19.07.2026: iletilen rezervasyonlar gezide görünmüyor, çift rezervasyon. 23.03.2026: rezervasyonlar tanınmadı.
- 04.05.2026: "yavaş ve hatalı", itinerary'ye yer ekleme düğmesi yok. 02.11.2025: takılıyor. 21.09.2025: "bağlanamıyor, uygulamayı yeniden başlat".
- 19.01.2026: "yıllık $39,99 ödemeden plan yapılamıyor". 09.08.2026: deneme zorunlu, web uygulamaya itiyor. 10.03.2026: deneme sonrası kart izinsiz eklendi, iptal zor. 25.04.2026 girdisi: tam yıl çekildi, iade reddedildi (yorum metni 14.11.2025 tarihli, tarih uyuşmuyor).
- 2025–26 yorumlarında açık veri kaybı veya çevrimdışı şikâyeti yok. Eski (2023–24) yorumlarda var. Büyük planlarda yavaşlama iddiası bir 2026 incelemesinde ([Endless Travel Plans](https://www.endlesstravelplans.com/guides/planning-tools/wanderlog-review)).

TripIt: e-posta ayrıştırma hataları (uçuş numarası, saat dilimi, AM/PM karışması), uçuş değişikliğinin yansımaması, "Access Denied", habersiz yenileme. Kaynak: [App Store](https://apps.apple.com/TR/app/id311035142) ve [Trustpilot](https://uk.trustpilot.com/review/www.tripit.com) özetleri. Tek bir arama örneği, sistematik değil.

Layla: iptal edememe ve izinsiz çekim (2025), "AI işe yarar rota üretemedi" (2026 başı deneme) ([Trustpilot](https://www.trustpilot.com/review/layla.ai)). Hallüsinasyonu doğrulayan yorum bulunamadı. Mindtrip: 2025–26 şikâyeti bulunamadı: Bilinmiyor.

AI planlarında kapalı gün/saat: MonkeyTravel kendi ürününde 172 plandan 44'ünün (%26) kapalı güne, 218 plandan 61'inin (%28) saat dışına ziyaret koyduğunu yazıyor ([çalışma, 01.12.2026](https://monkeytravel.app/blog/ai-trip-plans-closed-days-study)). Satıcı verisi, bağımsız değil, tek model. Yine de RotaGo'nun "saat dışı yerler henüz elenmiyor" açığıyla aynı yönde.

**Kaçınılacak 5 hata:** (1) rezervasyon/veri içe aktarmanın sessizce başarısız olması, (2) yoğun kullanımda yavaşlama, (3) seyahatte açılmayan plan, (4) zorunlu deneme ve iptal zorluğu, (5) kapalı yer/yanlış saat.

## 3. Türkiye'ye özgü ihtiyaçlar

- **Müzekart:** 300 TL, yalnız T.C./KKTC vatandaşı, 350+ müze, her yere yılda 2 giriş ([Euronews TR, 09.11.2026](https://tr.euronews.com/2026/11/09/muzekart-ile-350den-fazla-muze-ve-oren-yeri-bir-yil-boyunca-300-tl)). T.C. kimlik kartıyla geçiş 2026 sonu için hedefleniyor. İkincil kaynağa göre 01.12.2026 tarifesinde "İndirimli/Akademi" 150 TL, 18 yaş altı ve 65+ mobilde ücretsiz ([Alo Maliye](https://www.alomaliye.com/2026/11/11/muzekart-ucretleri-degisiyor/)). Resmî kaynakta doğrulanmalı. `fares.json`'da `studentPriceTRY` null.
- **Bayram:** 2026 Ramazan Bayramı 1. gün saray/müze saatleri kaynaklarda çelişiyor (Topkapı: biri 10:00–17:00 açık, biri kapalı; resmî program bulunamadı) ([Habertürk](https://www.haberturk.com/bayramda-muzeler-acik-mi-kapali-mi-2026-ramazan-bayraminda-muzeler-saraylar-ucretsiz-mi-rmz06-3868750)). 2027: Ramazan Bayramı 9–11 Mart (arife 8 Mart), Kurban 16–19 Mayıs (arife 15 Mayıs), Diyanet'e dayanan haberlere göre ([Dünya](https://www.dunya.com/gundem/2027-ramazan-bayrami-ve-kurban-bayrami-ne-zaman-haberi-848210)). Bayramda 1. gün için "doğrula" uyarısı gerekli (Tahmin).
- **Camiler:** Ayasofya'da namaz sırasında ziyaret duruyor, Cuma öğlen turist girişi kapalı (yaklaşık 12:00–14:30). Saatler kaynaklara göre değişiyor, resmî kaynak bulunamadı ([Türkgün](https://www.turkgun.com/kultur-sanat/ayasofya-camii-ziyareti-saatleri-giris-kurallari-ve-ucreti/253486)). Kesin vakit için Diyanet API kimlik bilgisi istiyor, koşulları belirsiz; Aladhan'ın Diyanet yöntemiyle 40+ dakika sapma bildirimi var ([forum](https://community.islamic.network/d/151-diffrent-prayer-times-in-diyanet-method), tek anekdot). Kesin vakit: veri yok.
- **Vapur:** Şehir Hatları için güncel GTFS bulunamadı (Transitland'de yalnız eski İzdeniz feed'i). Resmî sefer saati için Şehir Hatları'na yönlendirme tek gerçekçi yol. Google'da dolmuş kapsamı kısmi, yaygın hata ölçümü yok: Bilinmiyor.
- **obilet/şehirler arası otobüs:** Herkese açık API veya ortaklık programı bulunamadı: Bilinmiyor. Başvuru gerekir, 1–2 güne sığmaz.
- **Hava:** Open-Meteo ücretsiz sürüm yalnız ticari olmayan kullanım için; abonelikli/reklamlı uygulamalar ticari sayılıyor ([koşullar](https://open-meteo.com/en/terms)). RotaGo ücretli, bu yüzden ücretsiz kullanılamaz.

## 4. Demo öncesi en değerli 10 ekleme (1–2 gün)

Sıra: henüz yok ve "yapılmayacaklar"da değil, eldeki veriyle 1–2 günde, kanıt gücü.

| # | Ekleme | Kanıt | Yeni veri? |
|---|---|---|---|
| 1 | Saat dışı/kapalı gün durakları plandan ele (doğrulanmamışsa etiketle) | ROADMAP açığı, MonkeyTravel (satıcı), 30 hatalı-bilgi yorumu | Hayır (OSM saatleri kısmi) |
| 2 | Sihirbazda tarih bayrama denk gelirse üst bant (arife, bayram, "1. gün doğrula") | Habertürk çelişkisi, Diyanet 2027 listesi | Hayır |
| 3 | Camilerde Cuma 12:00–14:30 aralığına durak koyma (kural, API yok) | Türkgün (resmî değil, yaklaşık) | Hayır, aralık Tahmin |
| 4 | Duraklar arası "yol tarifi" bağlantısı (Google Maps/Moovit) ve süreye "tahmini" etiketi | ROADMAP (kuş uçuşu × 1,3), Ask Maps canlı rota | Hayır |
| 5 | Müzekart tarife güncellemesi (İndirimli 150 TL, kimlik kartı notu) | Euronews, Alo Maliye | Evet: resmî doğrulama |
| 6 | Vapur için Şehir Hatları resmî sefer bağlantısı ve "saatler değişir" notu | GTFS bulunamadı | Hayır |
| 7 | Her durakta "yanlış bilgi bildir" (var olan `/api/feedback`'e bağla) | Reality Check mantığı, Google "veri listeye bağlı" | Hayır |
| 8 | Yağmur B planı: kapalı mekân (`indoor`) alternatifini göster, hava için MGM bağlantısı | Hava kanıtı zayıf, Tahmin | API yok, lisans yok |
| 9 | Hafif harcama kaydı (durak başına gerçekleşen TL, cihazda) | P1-R030 (masraf bölmek için Wanderlog'a geçmiş) | Hayır |
| 10 | Çevrimdışıyken harita yerine durak listesi + koordinat/adres | sw.js: karolar önbelleklenmiyor, Wanderlog çevrimdışı Pro'da | Hayır |

**Sıralanmadı:** e-posta içe aktarma (bilinçli yok), sohbetle düzenleme (LLM bağımlılığı yok, "AI saati/fiyatı güvenilmez" bulgusuyla çelişir), rezervasyon/obilet (veri/başvuru yok), ortak düzenleme (1–2 günü aşar), link/reel içe aktarma (LLM veya kazıma gerekir), kesin namaz vakti (veri yok).
