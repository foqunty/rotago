# Kullanıcı yorumu analizi (T4)

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

**Veri:** [review-evidence.csv](review-evidence.csv), toplam **409 yorum**.
- 339 tanesi önceki araştırma paketinden geliyor (`ham/verified-user-reviews.csv`, Faz 1: 136, Faz 2: 203).
- 70 tanesi 2026-12-15'te App Store herkese açık yorum API'sinden canlı çekildi ([appstore-yorumlari.csv](appstore-yorumlari.csv)).

## Doğrulanmış bulgular

- **Canlı App Store örneği (70 yorum, ABD mağazası):**
  - TripIt, Roadtrippers ve Tripsy için 10'ar en eleştirel (1★) ve 10'ar en olumlu (5★) yorum alındı. Wanderlog için yalnızca 10 olumlu yorum alınabildi; eleştirel sayfa hız sınırına takıldı.
  - Toplam: 30 adet 1★, 40 adet 5★.
  - Bu örnek "en eleştirel" ve "en olumlu" sıralamalarından seçildi, rastgele değil. Oranları pazarın genel memnuniyeti diye okumamak gerekir.
- **Paketten örnek kontrol:**
  - 12 yorum rastgele seçildi, 7'sinin kaynağı açılmaya çalışıldı.
  - Açılabilen 5 kaynakta (Şikayetvar ×3, App Store ×2) kanıt metni sayfada bulundu.
  - 2 kaynağa erişilemedi: Trustpilot 403 döndü, Reddit otomatik erişimi engelliyor.
  - Kalan 332 paket satırı bu oturumda açılmadı. CSV'de her satırın doğrulama durumu ayrı bir sütunda yazıyor.
- **Yıldızlı yorum sayısı:** 110. Bunların 40'ı paketten (biri "5/5 (Cozuldu)" biçiminde), 70'i canlı API'den. Kalan 299 paket yorumunda puan "Belirtilmemiş" çünkü Reddit ve forum gönderilerinde yıldız yok.

## Kullanıcı geri bildirimleri (tema sayıları)

Negatif ve karışık yorumlarda (n = 273) ana sorun dağılımı:

| Tema | Adet | RotaGo özelliği |
|---|---|---|
| Arayüz karmaşıklığı / yavaşlık / çökme | 53 | Today Mode (tek ekranda bugün) |
| Abonelik / erken ödeme duvarı | 44 | Free Discovery + şeffaf tek seferlik ödeme |
| YZ halüsinasyonu / hatalı saat-fiyat | 30 | Reality Check |
| Plan düzenleme / senkron / veri kaybı | 29 | Smart Replace, Saved Places |
| Fatura / iptal / iade sürtünmesi | 28 | Şeffaf tek seferlik ödeme (abonelik yok) |
| Eksik platform veya yerel özellik | 21 | İstanbul odaklı veri, Smart Transportation |
| Rezervasyon / e-posta içe aktarma hatası | 17 | Kapsam dışı (bilinçli) |
| Harita / navigasyon / GPS | 14 | Smart Transportation |

**Ürüne göre:**
- **Wanderlog** 72, **TripIt** 56, **Tripsy** 41, **Roadtrippers** 36, Mindtrip 21 ve diğerleri.
- **Platform:** Reddit 161, App Store 138 (ABD canlı 70 + paket 57 + TR 11), Trustpilot 31, Google Play 23, diğerleri.

**Canlı 1★ yorumlarda öne çıkanlar (ürün bazında):**
- **Roadtrippers:** 10 yorumun 5'i iptal edememe, hatırlatmasız otomatik yenileme ya da silindikten sonra ücret alınması. Örnekler: AS-14896837034, AS-14891990761, AS-14844570619.
- **TripIt:** 10 yorumun 4'ü otomatik içe aktarmanın bozulması (AS-14872013698, AS-14699530316, AS-14562317021). 2'si yurt dışında hesabın kilitlenip seyahat sırasında verilere erişilememesi (AS-14905025347, AS-14717362588).
- **Tripsy:** e-posta ayrıştırma hataları, deneme süresi olmadan ücret alınması (AS-14212274614) ve ücretsiz sürümde satın alma pop-up'ları (AS-13943692674).

**5★ yorumlarda tekrar eden övgüler:**
- "Her şey tek yerde" (TripIt, Wanderlog).
- Haritada görüp sıralamak (Wanderlog AS-14892494607, AS-14879311857).
- Grup ve aile koordinasyonu.
- Tripsy'de yapay zekâ asistanı bağlantısı (MCP ile Claude/ChatGPT: AS-14759545076, AS-14422766977).

Bu dosyadaki tek doğrudan alıntı, bir TripIt 1★ yorumunun başlığı: "A Travel App that Does NOT Work When You Travel" (Bill14424, AS-14905025347).

## Kendi değerlendirmemiz

- Para ile ilgili şikâyetler büyük ölçüde fiyattan değil **mekanizmadan** kaynaklanıyor: deneme, yenileme ve iptal. Fiyatı pahalı bulan yorumlar da var ("tek gezi için yıllık fazla"), ama en sert dil iptal edememe konusunda.
- Seyahat sırasında güvenilirlik kritik. Plan, tam ihtiyaç anında açılmazsa (kilitlenme, çevrimdışı) kullanıcı uygulamayı tamamen terk ediyor.
- Yapay zekâ hem övgü hem şikâyet konusu. Övgü, kullanıcının kontrolündeki entegrasyona geliyor (Tripsy MCP). Şikâyet, doğrulanmamış çıktıya geliyor (yanlış saat, olmayan yer).

## RotaGo için ürün kararları

1. **Şeffaf tek seferlik ödeme:** abonelik, deneme ve otomatik yenileme olmayacak. Kanıt: 28 iptal/fatura + 44 erken paywall şikâyeti ve Roadtrippers'ın 1★ yorumları.
2. **Free Discovery:** ilk gün hesapsız ve ücretsiz kalacak. Kanıt: "erken ödeme duvarı" teması ve T3'te hesap isteyen 4 rakip.
3. **Reality Check:** saat ve ücret bilgisine "son kontrol" tarihi ve kaynağı eklenecek. Kanıt: 30 YZ/hatalı bilgi şikâyeti.
4. **Today Mode ve çevrimdışı okunabilir plan:** önceliklendirilecek. Kanıt: seyahat sırasında erişim kaybı yorumları.
5. **E-posta/rezervasyon içe aktarma yapılmayacak.** Bu alan TripIt ve Tripsy'nin en çok şikâyet aldığı yer. RotaGo'nun kapsamı dışında.

## Araştırma sınırlamaları

- 332 paket yorumu bu oturumda yeniden açılmadı. Paket bir önceki yapay zekâ çalışmasının çıktısı ve hatalı satır içerebilir.
- Reddit ve Trustpilot otomatik erişime kapalı olduğu için örnek kontrol yalnızca Şikayetvar ve App Store ile yapıldı.
- Canlı örnek sıralamalı (en eleştirel ve en olumlu), temsili değil. Yalnızca ABD mağazası tarandı.
- Wanderlog'un 1★ yorumları hız sınırı nedeniyle alınamadı.
- Tema etiketlerini (canlı yorumlar için) bu oturumda yapay zekâ verdi. Bir insanın kontrol etmesi gerekiyor.
