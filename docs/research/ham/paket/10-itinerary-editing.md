# 10 — Plan Düzenleme ve Esneklik Araştırması

**Erişim Tarihi:** 15 Aralık 2026 | **Kanıt Tabanı:** 43 plan düzenleme yorumu ve 29 düzenleme/senkronizasyon/veri kaybı şikâyeti

## 1. Rakiplerde En Çok Öfke Yaratan Düzenleme Hataları

- **Tüm planın bozulması veya sıranın karışması:** Mindtrip'te rastgele sayfa yenilenmesiyle saatlerce düzenlenen sıranın bozulması (`P2-A-049`); ChatGPT'de tek değişiklik isteyince tüm listeyi baştan yazması.
- **Sohbet ile yapısal planın kopması:** Layla'da YZ'nin sohbette doğru oteli onaylayıp plana işlememesi (`P2-A-057`).
- **Sürükle-bırak ve çoklu gün hataları:** Stippl'da sürükle-bırakta numaranın değişip sıranın değişmemesi (`P2-A-045`); Tripomatic'in görünümü tek güne kilitlemesi (`P2-A-087`); Visit A City'de günler arası taşımanın zorluğu (`P2-A-065`).
- **Geri Al (Undo) yokluğu ve kaza ile silme:** Visit A City kullanıcısının öğrenirken 3 kez planını silmesi (`P2-A-066`); Stippl güncellemesinde kayıtlı mekanların kaybolması (`P2-A-043`).

## 2. Ücretsiz vs. Ücretli Düzenleme Sınırı

| Düzenleme Özelliği | Kullanıcı Beklentisi | RotaGo Katmanı | Gerekçe |
|---|---|---|---|
| Sıra değiştir (Sürükle-bırak + ↑/↓), Kaldır, Yarına Taşı, Geri Al (Undo) | Temel hak | **Kalıcı Ücretsiz** | Temel düzenlemeyi kilitlemek güveni yok eder. |
| Aktivite Kilitleme (Lock), Arama ile Mekan Ekleme, Otomatik Süre/Maliyet Güncelleme | Temel hak | **Kalıcı Ücretsiz** | Planın kullanıcıya ait olduğunu hissettirir. |
| Rotayı Bozmadan Tek Aktivite Değiştir (Aynı semt/bütçe akıllı havuz) | Yüksek değer | **1. Gün Ücretsiz; Çok Günlü Pakette** | İlk günde "vay be" etkisi yaratıp dönüşümü tetikler. |
| Kalan Günü Yeniden Hesapla (2 saat gecikme / Yağmur B Planı) | İleri kolaylık | **Gezi Kilidi Paketi** | Gerçek zamanlı stres çözücü premium değer. |
| Alternatif Versiyon Kaydet / Geziyi Kopyala | İleri kolaylık | **Gezi Kilidi / Sık Gezgin** | Çoklu senaryo kıyaslama değeri. |

## 3. 10 Gerçek Senaryoda Minimum Sürtünmeli Etkileşim Tasarımı

1. **Bir müzeyi değiştirme:** Kartta **"Değiştir"** -> Aynı semt ve bütçeden 3 doğrulanmış alternatif (saat/kapalı gün kontrollü) -> 1 tıkla değişir, yürüyüş süresi ve TL toplamı anında güncellenir.
2. **Restoran ekleme:** İki durak arasındaki **"+ Mola / Yemek Ekle"** -> Yürüyüş eksenindeki Kent Lokantası / esnaf / bütçeye uygun 3 seçenek -> 1 tıkla eklenir.
3. **Pahalı bir mekanı çıkarma:** Kartta **"Kaldır"** -> 8 saniyelik **"Geri Al"** toast'u çıkar -> Bütçe çubuğundaki tasarruf yeşil renkle anında güncellenir ve yerine ücretsiz/1 TL alternatif önerilir.
4. **Aktiviteyi yarına taşıma:** Kart menüsünden **"Gün 2'ye Taşı"** -> Eğer Gün 2 o mekanın kapalı günüyse (ör. Salı Topkapı) **anında kırmızı uyarı** çıkar ve alternatif gün önerir!
5. **Güne 2 saat geç başlama:** Üst çubukta **"Geç Başladım (+2 sa)"** -> Kilitli durakları korur, düşük öncelikli 1 durağı "Sonraya Kalsın" listesine alır ve kapanış saatlerini aşmayacak şekilde kalan günü yeniden dizer.
6. **Oteli / başlangıç semtini değiştirme:** Başlangıç semti (ör. Kadıköy -> Beşiktaş) güncellenince ilk/son durak ulaşım süresi ve vapur/tramvay maliyeti otomatik yenilenir.
7. **Beklenmedik yağmurda gezi:** **"Yağmur B Planı"** anahtarı -> Açık hava duraklarını (Gülhane, Moda sahil) aynı semtteki kapalı mekanlarla (Yerebatan Sarnıcı, Kapalıçarşı, İstanbul Modern, Pera Müzesi) 1 tıkla değiştirir.
8. **Kalan bütçeyi düşürme:** Bütçe çubuğunu aşağı çekince en yüksek maliyetli ücretli duraklar işaretlenir ve tek tıkla ücretsiz/1 TL alternatifleriyle yer değiştirir.
9. **Spontane keşfedilen bir yeri ekleme:** Bugün Modu'nda **"+ Şu An Buradayım / Ekle"** -> Kısa adla ekler, kalan günün kapanış saatlerine çarpıp çarpmadığını uyarır.
10. **Rotayı bozmadan bir aktiviteyi atlama:** Bugün Modu'nda **"Atla"** -> Durak "Geçen Geziden Kalanlar" listesine düşer, bir sonraki durağın yol tarifi kartı anında öne gelir.
