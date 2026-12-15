# 04 — Müşteri Acı Noktaları Analizi (Çoklu Etiketli Sıralama)

**Taban:** 339 doğrulanmış yorum | 257 sorun içeren benzersiz yorum | **331 toplam sorun bahsi** | **Veri Dosyası:** `review-problem-categories.csv`

## 1. En Sık Karşılaşılan Müşteri Sorunları Sıralaması

| Sıra | Sorun Kategorisi | Birincil | İkincil | Toplam Bahis | Etkilenen Ürün | Kritik Ciddiyet |
|---|---|---:|---:|---:|---:|---:|
| 1 | Arayüz Karmaşıklığı / Yavaşlık ve Çökme | 47 | 12 | **59** | 16 | 7 |
| 2 | Abonelik / Erken Ödeme Duvarı | 44 | 10 | **54** | 14 | 2 |
| 3 | YZ Halüsinasyonu / Hatalı Saat-Fiyat | 29 | 8 | **37** | 15 | 2 |
| 4 | Eksik Platform veya Yerel Özellik | 26 | 6 | **32** | 17 | 0 |
| 5 | Plan Düzenleme / Senkronizasyon / Veri Kaybı | 25 | 4 | **29** | 12 | 5 |
| 6 | Harita / Navigasyon / GPS Hatası | 15 | 12 | **27** | 13 | 3 |
| 7 | Fatura / İptal / İade Sürtünmesi | 20 | 1 | **21** | 9 | 6 |
| 8 | Rezervasyon / E-posta İçe Aktarma Hatası | 10 | 4 | **14** | 6 | 2 |
| 9 | Sosyal Medya / Bağlantı İçe Aktarma | 9 | 2 | **11** | 11 | 0 |
| 10 | Grup Planlama / Koordinasyon Eksikliği | 7 | 3 | **10** | 10 | 0 |
| 11 | Uygulamalar Arası Geçiş / Parçalanma | 8 | 1 | **9** | 8 | 0 |
| 12 | Çevrimdışı Erişim / Bağlantı Sorunu | 5 | 4 | **9** | 5 | 4 |
| 13 | Arama / Keşif Sürtünmesi | 4 | 4 | **8** | 5 | 0 |
| 14 | Kişiselleştirme / Kontrol Eksikliği | 3 | 1 | **4** | 2 | 0 |

## 2. Faz 1'in Kaçırdığı 5 Kritik Müşteri Sorunu

1. **Seyahat Sırasında Mobil Yavaşlık, Donma ve "Bugün Modu" Yokluğu (#1, 59 bahis):** Planlama aşamasında sevilen uygulamalar (Wanderlog, Mindtrip, Stippl) sokakta güneş altında açıldığında yavaşlıyor, çöküyor veya o anki sıradaki durağı 3–4 tık arkasına saklıyor (`P2-A-050`, `P2-A-088`, `P2-B-091`).
2. **Kırılgan Plan Düzenleme ve Veri Kaybı (#5, 29 bahis):** Rastgele sayfa yenilenmesiyle sıranın bozulması (`P2-A-049`), güncellemede kayıtlı mekanların silinmesi (`P2-A-043`), yanlışlıkla plan silmede "Geri Al" olmaması (`P2-A-066`) ve YZ sohbetindeki değişikliğin plana yazılmaması (`P2-A-057`) kullanıcı güvenini anında bitiriyor.
3. **Harita ve Pil / Çevrimdışı Çıkmazı (#6 ve #12, 36 birleşik bahis):** Arka plan GPS pil tüketimi (`P2-A-090`, `P2-A-091`), Google Maps çevrimdışı modunun yürüyüş/toplu taşıma desteklememesi (`P2-A-113`), haritanın liste kaydırırken zıplaması ve Moovit'in İstanbul dahil hayalet otobüs uyarıları (`P2-A-103`, `P2-A-104`).
4. **Sosyal Medyadan Planlamaya Köprü Yokluğu (#9 ve #11, 20 birleşik bahis):** Gezginler mekanları Instagram Reels ve TikTok'ta buluyor ama planlama günü geldiğinde o klasörler haritasız ve bağlamsız bir mezarlığa dönüşüyor (`P2-B-057`, `P2-B-059`, `P2-B-069`).
5. **Esnek Olmayan Grup Veri Modeli ve Kayıt Sürtünmesi (#10, 10 bahis):** Mevcut uygulamalar tüm grubun aynı gün gelip her aktiviteye birlikte katıldığını varsayıyor; farklı varış günleri, seçmeli aktiviteler ve arkadaşlardan uygulama indirme zorunluluğu insanları WhatsApp + Google Docs'a geri itiyor (`P2-B-075`–`P2-B-090`).

## 3. Pozitif Yorumlar Ne Gösteriyor? (Kullanıcılar Neyi Seviyor ve Ne İçin Ödüyor?)

96 pozitif yorum incelendiğinde kullanıcıları uygulamada tutan ve ödeme yaptıran 4 somut değer ortaya çıkıyor:
- **Zihinsel yükü sıfırlayan tek ekran netliği:** TripIt'in sade özeti (`P2-A-018`–`A-020`), Tripsy'nin biletleri tek Belgeler sekmesinde toplaması (`P2-A-035`) ve Wanderlog'un harita üzerinde geri dönüşü önlemesi (`P2-A-008`).
- **Reklamsız ve dürüst ücretsiz deneyim:** Polarsteps Plus'ı yalnızca ücretsiz sürümü reklamsız tuttuğu için gönüllü destekleyen kullanıcılar (`P2-B-024`).
- **Somut zaman/para kurtaran araçlar:** TripIt Pro'nun uçuş iptalini havayolundan önce bildirmesi (`P2-B-019`) ve Tripsy'nin Smart Routes tampon süreleri (`P2-B-031`).
- **Duygusal ve kalıcı anı değeri:** Polarsteps'in aile paylaşımı ve basılı Travel Book ürünü (`P2-A-024`, `P2-A-025`, `P2-B-099`).
