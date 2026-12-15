# 14 — Ürün Tasarımı, Görsel Deneyim ve Bilgi Mimarisi

**Erişim Tarihi:** 15 Aralık 2026

## 1. Kanıta Dayalı 10 En İyi ve 10 En Kötü UI Deseni

### 10 En İyi UI Deseni
1. **Kalıcı Alt Çekmece (Persistent Bottom Sheet) + Sabit Harita:** Harita bağlamını kaybetmeden detay gösterimi ([Material Design](https://m1.material.io/components/bottom-sheets.html)).
2. **Gün Bazlı Renkli Numaralı Pinler:** Coğrafi kümelenmeyi ve gün sırasını anında görünür kılar (TripShape v3.0.1, Wanderlog).
3. **Tek Odaklı "Bugün" Kartı:** Sokakta yürürken tek başparmakla karar verdirir (Tripsy).
4. **Doğrulama & Tarife Rozeti:** Güven ve maliyeti metin duvarı olmadan iletir.
5. **Tek Tıkla "Neden Bu Mekan?" Mikro-Etiketi:** Kişiselleştirmeyi somutlaştırır.
6. **Yatay Tek Dokunuşlu Gün Sekmeleri (`Gün 1 | Gün 2 | Gün 3`):** Çok günlük dengeyi korur (`P2-A-087` çözümü).
7. **Semantik Karanlık Mod (`#121212` yüzey, >=4,5:1 kontrast):** Saf siyah halasyonunu önler, gece pil/göz konforu sağlar ([InsideEdge](https://insideedge.club/roadmaps/ui-ux-design/phase-2-design-principles/dark-mode-theming)).
8. **Şeffaf Adım Adım Yükleme Ekranı:** Bekleme algısını güvene çevirir.
9. **8 Saniyelik "Geri Al (Undo)" Bildirim Şeridi:** Silme korkusunu ortadan kaldırır (`P2-A-066`).
10. **Bölünmüş Masaüstü (Liste + Harita) / Hibrit Mobil Düzen:** Cihaza göre en verimli yerleşim.

### 10 En Kötü UI Deseni (Kaçınılacaklar)
1. Liste kaydırırken haritanın kullanıcı istemeden zıplaması (`r/JapanTravelTips`).
2. 10 dakikada 100 ipucu pop-up'ı (`P2-A-010`).
3. Tek ekranda plan + otel reklamı + kontrol listesi + Pro tablosu "kokpit" yığılması (`P1-R016`).
4. Kapatılamayan tam ekran reklamlar (`P2-A-098`).
5. Sürükle-bırakta numaranın değişip sıranın değişmemesi (`P2-A-045`).
6. Tek güne kilitlenen görünüm (`P2-A-087`).
7. 2009 tarzı sıkışık kurumsal listeler (`P2-A-021`).
8. Güneş altında kaybolan soluk gri metinler (düşük kontrast).
9. Sahte "3 gün ücretsiz -> sessiz yıllık çekim" ödeme kartları (`P2-B-021`).
10. Jenerik "Something went wrong" hata ekranları (`P2-B-097`).

## 2. RotaGo İçin Mimari Seçim: Hibrit Plan + Harita (Mobil-Öncelikli)

Salt harita-öncelikli tasarım zaman akışını ve bütçeyi gizler; salt sohbet (chat) tasarımı ise mekansal ilişkiyi yok eder. RotaGo **Hibrit Plan + Harita** düzenini kullanmalıdır:
- **Minimum Birincil Alt Navigasyon (4 Sekme — Maksimum Sadelik):**
  1. **Bugün / Planım** (aktif gezi varsa Bugün Modu, yoksa mevcut plan)
  2. **Harita** (gün renkli pinler + alt çekmece)
  3. **Keşfet / Kayıtlılar** (arama + "Neden Kaydettim?" listesi + Hafta Sonu İstanbul)
  4. **Profil / Gezilerim** (geçmiş geziler, tasarruf kumbarası, ayarlar, paketler)

## 3. Temel Ekranlar İçin Geliştiriciye Hazır Bilgi Mimarisi

| Ekran | Birincil Kullanıcı Hedefi | En Kritik Bilgi | Birincil Aksiyon | Gizlenmesi Gerekenler |
|---|---|---|---|---|
| **Açılış (Landing)** | 5 sn'de değer anlayıp başlamak | Canlı İstanbul tasarruf/doğrulama örneği | **Kayıtsız Plan Oluştur** | Uzun SSS ve 6+ özellik kartı yığını |
| **Onboarding (4 Adım)** | 12 soruyu 60 sn'de geçmek | İlerleme çubuğu (1/4..4/4) | **Devam / Planı Oluştur** | Hesap oluşturma formu |
| **Plan (Itinerary)** | Günleri, bütçeyi ve saatleri görmek | Gün sekmeleri + Toplam TL & Tasarruf çubuğu | **Düzenle / Değiştir / Haritada Gör** | Uzun mekan tarihçeleri |
| **Harita (Map)** | Mekanların yakınlığını ve sırasını görmek | Numaralı gün pinleri + yürüyüş süreleri | **Pin Seç -> Yol Tarifi Başlat** | Ayarlar ve abonelik kartları |
| **Mekan Detay** | Gitmeye karar vermek | Açık/Kapalı, Senin Fiyatın, Doğrulama Rozeti | **Yol Tarifi / Plana Ekle / Kaydet** | Yorum yığını, harici reklamlar |
| **Bugün Modu** | Sokakta sıradaki adımı atmak | Sıradaki durak, son giriş sayacı, kalan bütçe | **Yol Tarifi Başlat / Tamamla** | Diğer günlerin düzenleme araçları |
| **Bütçe & Tasarruf** | Limitin içinde kaldığını görmek | Bütçe çubuğu + MüzeKart ROI + gizli maliyetler | **Pahalı Durağı Değiştir** | Döviz karmaşası (TR'de net TL) |
| **Paketler (Premium)** | Kalan günleri şeffafça açmak | "Abonelik yok" + 3 net paket kıyaslaması | **Tek Seferlik Aç (49/79/149 TL)** | Gizli deneme veya küçük puntolu koşul |
