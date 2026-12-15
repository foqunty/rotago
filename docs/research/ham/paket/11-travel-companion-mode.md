# 11 — Gerçek Dünya Seyahat Arkadaşı ("Bugün Modu") Araştırması

**Erişim Tarihi:** 15 Aralık 2026 | **Kanıt Tabanı:** 60 "Seyahat Sırası" kullanıcı yorumu

## 1. Rakipler Gezi Sırasında Nasıl Performans Gösteriyor?

- **Tripsy:** iOS widget'ları, belgeler sekmesi (`P2-A-035`) ve temiz zaman çizelgesiyle en güçlü iOS seyahat arkadaşı; ancak Android yok ve yerel şehir içi keşif zayıf.
- **TripIt:** E-posta ayrıştırma ve uçuş/kapı uyarılarında lider, fakat sunucu kesintisi ve Android çevrimdışı boş ekran şikâyetleri var (`P2-A-015`, `P2-B-016`).
- **Polarsteps:** Arka planda <%4 pil tüketimiyle otomatik gezi kaydında benzersiz ([polarsteps.com/travel-tracker](https://www.polarsteps.com/travel-tracker)), fakat saatlik şehir içi rehber değil.
- **Wanderlog & Mindtrip:** Planlama aşamasında seviliyorlar; ancak gezi sırasında **mobil yavaşlık, çevrimdışı Pro kilidi ve özel "Bugün" ekranı yokluğu** nedeniyle terk ediliyorlar (`P2-A-050`, `P2-B-013`, `P2-B-091`).

## 2. Gezginleri Gezi Ortasında Google Maps'e Kaçıran 5 Neden

1. **Sıradaki durağa ulaşmak için 4+ dokunuş gerekmesi** (`P2-A-050`, `P2-A-088`).
2. **Canlı toplu taşıma ve yürüyüş yönlendirmesinin Google Maps'te çok daha doğru olması** (`P2-A-115`).
3. **Çevrimdışı modun ücretli olması** (Wanderlog Pro, Stippl Pro, TripShape+) ve metro/roaming anında ekranın boş kalması (`P2-B-013`, `P2-A-015`).
4. **Sürekli GPS kullanan uygulamalarda pilin öğleden sonra bitmesi** (`P2-A-090`, `P2-A-091`, `P1-R125`).
5. **Yorgunken harcama/not girme sürtünmesinin aşırı yüksek olması** (`r/PinoyProgrammer`).

## 3. İdeal RotaGo "Bugün Modu" Ekran Tasarımı (Tek Elli, Dış Mekan Odaklı)

Kullanıcı aktif gezi tarihindeyken RotaGo açıldığında varsayılan ekran **Bugün Modu** olmalıdır:
- **Üst Şerit (Düşük Bilişsel Yük):** `Gün 2 • Kadıköy & Tarihi Yarımada` | Kalan Günlük Bütçe (`420 TL kaldı`) | Hızlı `Yağmur / Geç Kaldım` kurtarıcı ikonu.
- **Merkez Odak Kartı (Tek Büyük Kart — "Şimdi / Sıradaki"):**
  - Mekan adı + Semt + Doğrulama rozeti
  - **Son Giriş Sayacı:** *"Kapanışa 2 sa 15 dk kaldı (Son giriş 16:30)"*
  - **Tarife Hatırlatıcısı:** *"MüzeKart geçerli — 0 TL"* veya *"İBB 1 TL kampanyası"*
  - **Dev Birincil Aksiyon (Başparmak Alanı, >=48px):** **"Yol Tarifi Başlat"** (Google Maps / Apple Maps / Citymapper deep-link)
  - **İki İkincil Aksiyon:** `✓ Tamamladım` | `→ Atla` (atlanan durak "Kalanlar" listesine gider)
- **Alt Önizleme:** Yalnızca sıradaki 1 sonraki durak + *"Yakında uygun fiyatlı yemek / dinlenme"* tek dokunuş bağlantısı.

## 4. Gizlilik, Pil ve Mobil Tarayıcı Kısıtları

- **Sürekli Arka Plan Takibi Önerilmez:** Mobil web tarayıcıları ekran kilitlenince arka plan GPS'i keser ve `watchPosition()` pili hızla tüketir. RotaGo yalnızca kullanıcı **"Konumum"** veya **"Yakınımdakiler"** düğmesine bastığında tek seferlik `getCurrentPosition()` çağırır.
- **Çevrimdışı Dayanıklılık (WebKit / Safari Kısıtı):** Safari/iOS depolama politikası gereği önbellek uzun süre kullanılmazsa temizlenebilir ([WebKit Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)). Bu nedenle aktif günün tüm metin, saat, adres ve bütçe verisi hafif JSON (~50 KB) olarak `IndexedDB`/`LocalStorage` + Service Worker içine yazılır ve kullanıcıya *"Çevrimdışı erişime hazır ✓"* rozeti gösterilir; ayrıca her zaman temiz PDF yedeği sunulur.
