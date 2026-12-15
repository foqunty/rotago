# 15 — Performans, Güvenilirlik ve Teknik Deneyim Standartları

**Erişim Tarihi:** 15 Aralık 2026 | **Kanıt Tabanı:** 59 performans/çökme/yavaşlık bahsi + 9 çevrimdışı erişim şikâyeti

## 1. Kullanıcı Güvenini En Çok Yıkan 5 Teknik Hata

1. **Veri / Plan Kaybı (`P2-A-043`, `P2-A-049`, `P2-A-084`):** Güncelleme veya sayfa yenileme sonrası saatlerce düzenlenen planın silinmesi/karışması — **geri dönüşü olmayan terk nedeni**.
2. **Gezi Sırasında Çevrimdışı Boş Ekran / Oturum Düşmesi (`P2-A-015`, `P2-B-016`):** Havalimanı veya metroda internet kesilince planın açılmaması.
3. **Yoğun Planlarda Arayüz Donması (`P2-A-011`, `P2-A-042`, `P2-B-091`):** 10–30 günlük planlarda mobil ve webde sekme geçişlerinin saniyelerce beklemesi.
4. **Aşırı Pil Tüketimi (`P2-A-090`, `P2-A-091`, `P2-A-114`):** Sürekli GPS takibinin telefon pilini gün ortasında bitirmesi.
5. **Kırık PDF / Paylaşım / Giriş Akışı (`P2-A-013`, `P2-A-044`, `P2-A-058`):** Ödeme yaptıktan sonra PDF'in inmemesi veya web taslağının mobilde görünmemesi.

## 2. Resmi Core Web Vitals ve Önerilen RotaGo Kabul Kriterleri

Google'ın resmi Core Web Vitals 75. yüzdelik (p75) standartları ([web.dev/articles/vitals](https://web.dev/articles/vitals)) temel alınarak RotaGo için önerilen kabul kriterleri (resmi olmayanlar *analitik ürün hedefi* olarak işaretlenmiştir):

| Alan | Hedef / Eşik | Kaynak Türü | Next.js + Supabase Uygulama Yöntemi |
|---|---|---|---|
| **İlk Sayfa Yükleme (LCP)** | **<= 2,5 sn** (p75 mobil) | Resmi Google Core Web Vitals | Haritayı `next/dynamic(..., { ssr: false })` ile tembel yükle; ilk boyamada liste/kahraman kartı çiz. |
| **Etkileşim Yanıtı (INP)** | **<= 200 ms** (p75 mobil) | Resmi Google Core Web Vitals | Optimistic UI state güncellemeleri; harita filtre ve pin kümelenmesinde debounce. |
| **Görsel Kararlılık (CLS)** | **<= 0,1** | Resmi Google Core Web Vitals | Harita kapsayıcısı ve fotoğraf kartlarında sabit `aspect-ratio` / yükseklik rezervasyonu. |
| **Plan Üretimi (Deterministik + YZ)** | **<= 3 sn** (deterministik çekirdek <500 ms; YZ açıklama akışlı) | Önerilen ürün hedefi | Deterministik JSON motoru anında rotayı kurar; YZ açıklamaları streaming ile kartlara dolabilir. |
| **Mekan Arama Yanıtı** | **<= 150 ms** (yerel/indeksli) | Önerilen ürün hedefi | 60–300 İstanbul POI'si istemci tarafında önbelleklenir -> sıfır ağ gecikmeli anlık arama. |
| **Değişiklik Kaydetme** | **Anlık (0 ms UI)** + arka plan Supabase sync | Önerilen ürün hedefi | Önce `LocalStorage`/`IndexedDB`'ye yaz, ardından Supabase'e asenkron senkronize et; çakışmada kullanıcı verisini koru. |
| **Çevrimdışı Kurtarma** | Aktif gün **%100 çevrimdışı okunabilir** | Önerilen ürün hedefi | Service Worker + IndexedDB önbelleği; Safari `QuotaExceededError` yönetimi ([WebKit Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). |
| **Hata Yönetimi** | Sıfır veri kaybı, Türkçe eylem odaklı mesaj | Önerilen ürün hedefi | Her hata mesajında *"Taslağın cihazında güvende — Tekrar Dene"* butonu. |
