# RotaGo Pazar Raporu — NEXA Hafta 7 (T4)

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

**Kapsam:** Gezi planlama uygulamaları. 3 kazanan (Wanderlog, TripIt, Visit A City) ve 2 zorlanan (TripHobo, Wonderplan) ürün 5 eksende inceleniyor.

**Veri:**
- 10 rakip ([rakip-tablosu.csv](rakip-tablosu.csv))
- 409 kullanıcı yorumu ([research/review-evidence.csv](research/review-evidence.csv))
- 5 funnel incelemesi, 32 ekran görüntüsü ([funnel/](funnel/README.md))

## 1. Doğrulanmış bulgular

| | Dağıtım | Değer önerisi | Funnel / fiyat | Elde tutma | Başarı / başarısızlık nedeni |
|---|---|---|---|---|---|
| **Wanderlog** (kazanan) | iOS 4.9 (36.856 puan, ABD), Play 4.7, 1M+ indirme. Web + mobil | Plan + harita tek ekranda, ortak düzenleme | Hesapsız editör, atlanabilir kayıt. Pro $39.99/yıl'dan. AI'da 10 ücretsiz mesaj (T3) | Ortak gezi, kayıtlı planlar, Gmail tarama (Pro) | Ücretsiz katman cömert, ücretli olan "konfor" özellikleri |
| **TripIt** (kazanan) | iOS 4.8 (314.630 puan), Play 4.7, 5M+ indirme | Rezervasyon e-postalarından otomatik plan | Ücretsiz çekirdek. Pro $49/yıl (uyarılar, takip) | Her seyahatte tekrar kullanım, iş seyahati | Otomatik içe aktarma alışkanlık yaratıyor. Ama canlı 1★ yorumlar içe aktarma ve kilitlenme sorunlarını gösteriyor |
| **Visit A City** (kazanan) | iOS 4.8, Play 4.8, 1M+ indirme. 2015'ten beri | Hazır şehir planları ve saatler | Premium içerik IAP ($4.99 / $49.99, dönemi bilinmiyor) + tur satışı | Şehir başına içerik | Odaklı, hazır içerik. Kurulum gerektirmiyor |
| **TripHobo** (zorlanan) | Android uygulaması 2016'da kaldırıldı. Yalnız web | "World's Smartest Vacation Planner" | Ücretsiz plan, tur satışına yönlendirme. T3'te İstanbul araması sonuç vermedi | Görülmedi | Mobilden çekilme, 30 günde %91,7 erişilebilirlik (SaaSHub, üçüncü taraf izleme; T2'de görüldü), 2021 sonrası güncel sosyal kanıt yok |
| **Wonderplan** (zorlanan) | Yalnız web, mobil uygulama yok | Ücretsiz AI plan | Gelir modeli görünmüyor ("şimdilik ücretsiz"). T3'te AI üretimi hata verdi, tarih seçici rezervasyon sitesine yönlendirdi | Görülmedi | Görünür gelir modeli ve güncelleme sinyali yok (son blog 06.02.2026). Kapanış değil, durgunluk |

**Reklam ve fiyat geçmişi (16.12.2026).** Meta Ad Library'de (tüm ülkeler) anahtar kelimeyle arandı:
- **Wanderlog** yaklaşık 280 aktif reklamla açık ara önde. Reklamlar Mayıs ve Temmuz 2026'da başlamış, İspanyolca ve Arapça; App Store'daki 4,9 puanı öne çıkarıyor. Dağıtımı organik değil, ücretli sosyal reklamla da büyütüyor.
- **TripHobo** 2 aktif reklam. **GeziBilen** şu an reklam vermiyor, ama geçmişte 5 kadar reklamı var ("GeziBilen Sanal Rehber" sayfası).
- **TripShape** ve **Piri Guide**: reklam bulunamadı. **TripIt, Mindtrip, Layla, Visit A City, Wonderplan**: aramada çıkan reklamlar başka şirketlere ait; bu ürünlerin kendi reklamı görülmedi. Arama anahtar kelimeyle yapıldığı için sayılar yaklaşık.
- Wayback Machine: TripIt'in fiyatı bir yılda değişmemiş (Aralık 2025'te de $49/yıl, 30 gün deneme). Wanderlog ve GeziBilen'in eski sayfaları fiyatı JavaScript ile yüklediği için arşivden okunamadı.

RotaGo için anlamı: Türkiye'deki rakipler reklamla büyümüyor ve arama hacimleri ölçülemeyecek kadar düşük. İlk kullanıcılar reklamla değil, doğrudan paylaşımla (WhatsApp grubu, öğrenci toplulukları) gelecek.

Ayrıca: Layla'yı Expedia satın aldı ve Layla tüketici aboneliğini bıraktı. Ayrıntılar ve bağlantılar [rakip-analizi.md](rakip-analizi.md) içinde.

## 2. Kullanıcı geri bildirimleri

Negatif ve karışık 273 yorumdaki ilk 5 tema:
- arayüz karmaşıklığı / yavaşlık (53)
- erken ödeme duvarı (44)
- YZ'nin verdiği hatalı saat ve fiyat (30)
- düzenleme ve veri kaybı (29)
- fatura / iptal sürtünmesi (28)

70 canlı App Store yorumunda:
- **Roadtrippers:** 1★ yorumların 5/10'u iptal edememe ve hatırlatmasız yenileme.
- **TripIt:** 1★'lerde içe aktarmanın bozulması ve yurt dışında hesap kilidi.
- **5★ yorumlar:** "her şey tek yerde", haritada sıralama ve grup koordinasyonu öne çıkıyor.

Ayrıntı: [research/user-review-analysis.md](research/user-review-analysis.md), [research/customer-pain-points.md](research/customer-pain-points.md).

## 3. Kendi değerlendirmemiz

- Kazananlar, kullanıcıyı ödemeye zorlamadan önce değer veriyor (cömert ücretsiz katman). Para kazandıkları yer kolaylık ve güvence özellikleri.
- Zorlananlarda ortak nokta ürün çekirdeğinin (plan üretme / arama) güvenilmez olması ve gelir modelinin görünmemesi.
- Kategorinin en sert şikâyeti fiyat seviyesi değil ödeme **mekanizması** (deneme, yenileme, iptal). RotaGo'nun tek seferlik modeli bu boşluğa denk geliyor.
- Global ürünlerin İstanbul'da yerel bilgide zayıf olduğu bir **varsayım**: yalnızca T3'teki iki başarısız aramaya dayanıyor, yorumlarda İstanbul'a özgü kanıt yok.

## 4. RotaGo için ürün kararları

| Bulgu | Karar | Özellik |
|---|---|---|
| Erken paywall (44) ve T3'te 3/5 rakipte hesap duvarı | İlk gün hesapsız ve ücretsiz | Free Discovery |
| İptal ve yenileme şikâyetleri (28), Roadtrippers 1★ | Abonelik, deneme ve otomatik yenileme yok. Gün başı TL fiyat paywall'dan önce de görünür | Şeffaf tek seferlik ödeme, Budget Lock |
| YZ hatalı saat ve fiyat (30) | Saat ve ücretlere kaynak + son kontrol tarihi | Reality Check |
| Karmaşık arayüz (53), seyahatte erişim kaybı | "Bugün" tek ekran, hesapsız erişim | Today Mode |
| Düzenleme ve veri kaybı (29) | Tek dokunuşla durak değiştirme, kaydedilen yerler | Smart Replace, Saved Places |
| T3'te 2 üründe İstanbul araması sonuç vermedi (kanıt zayıf, yorumlarda İstanbul'a özgü şikâyet yok) | İstanbul'a özel ulaşım ve konaklama bölgesi önerisi | Smart Transportation, Smart Stay |
| Kısa gezi için yıllık fiyat uyumsuz | Öğrenci fiyatı / indirimi | Student Mode (**Tahmin**: T5 görüşmeleriyle doğrulanmalı) |
| T3'te önceden işaretli kutu ve indirim pencereleri | Önceden işaretli kutu, sahte geri sayım ve kaydırma pop-up'ı kullanılmayacak | Tüm funnel |

## 5. Araştırma sınırlamaları

- 409 yorumun 332'si önceki yapay zekâ paketinden geliyor ve bu oturumda yeniden açılmadı. Örnek kontrol: açılabilen 5/5 kaynakta kanıt bulundu, Reddit ve Trustpilot'a erişilemedi.
- Canlı App Store örneği sıralamalı (en eleştirel ve en olumlu) ve yalnız ABD mağazasından. Temsili değil.
- Web trafiği yalnız 2 ürün için alındı (Similarweb ücretsiz sınırı). Google Trends puanları göreli. İndirme gelir tahmini alınamadı.
- Funnel'larda ödeme ekranı görülmedi, deneme koşulları doğrulanmadı.
- Hedef kitle (öğrenci, ilk kez İstanbul'a gelen) varsayımları kullanıcı görüşmesiyle doğrulanmadı.
