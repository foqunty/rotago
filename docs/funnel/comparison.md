# T3 — Funnel karşılaştırması

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

| | Wonderplan | Wanderlog | Layla | Roadtrippers | TripHobo | **RotaGo** |
|---|---|---|---|---|---|---|
| Hesapsız ilk değer | Deniyor, çalışmadı | Evet (atlanabilir kayıt) | Hayır | Görülmedi | Deniyor, çalışmadı | Evet (1. gün ücretsiz) |
| Kayıt duvarı yeri | Görülmedi | Kaydetme / AI'da daha fazla mesaj | İlk istek | Deneme başlatma | Görülmedi | Yok (e-posta yok) |
| Fiyat herkese açık mı | Hayır (görülmedi) | Evet: $39.99/yıl'dan | Hayır (/pricing 404) | Evet: $35.99–59.99/yıl | Hayır | Evet: gün başı TL, tek sefer |
| Model | Bilinmiyor + affiliate | Freemium + yıllık Pro | Rezervasyon (tahmin) | Kota + yıllık/aylık, 7 gün deneme | Rezervasyon/affiliate (tahmin) | Tek seferlik gün kilidi |
| Sınır türü | — | Özellik + AI kotası | — | Durak/gezi kotası | — | Gün kilidi |
| İstanbul desteği | Bulunamadı | Var | İstendi, hesap duvarı | Kapsam dışı | Bulunamadı | Tek odak |

## İkna öğeleri sınıflandırması

| Öğe | Ürün | Sınıf |
|---|---|---|
| "10 free messages left" sayacı | Wanderlog | Dürüst |
| Kilitli PRO rozetleri ücretsiz ekranda | Wanderlog | Dürüst |
| "No card, no subscription" | Layla | Dürüst |
| Açık fiyat tablosu | Roadtrippers | Dürüst |
| Deneme koşulları görünmeden "Start free trial" | Wanderlog, Roadtrippers | Potansiyel olarak yanıltıcı |
| Tarih seçerken rezervasyon sitesine yönlendirme | Wonderplan | Potansiyel olarak yanıltıcı |
| Çizili fiyat + % indirim rozeti | Layla | Potansiyel olarak yanıltıcı |
| Kaydırmada e-posta karşılığı %50 indirim penceresi | Roadtrippers | Potansiyel olarak yanıltıcı |
| Eski tarihli yorumlar + "Excellent 4.3/5" | TripHobo | Potansiyel olarak yanıltıcı |
| "Devam ederek kabul edersiniz" / yalnız "Dismiss" çerez bandı | TripHobo, Mindtrip | Potansiyel olarak yanıltıcı |
| Önceden işaretli pazarlama e-postası kutusu | Roadtrippers | **Aldatıcı** |

## Ortak desenler (gözlem)

1. Beş üründen dördü değeri göstermeden ya da yükseltmeden önce hesap istiyor. Hesapsız çalışan tek akış Wanderlog'du.
2. Ücretli katmanlar yıllık abonelik ve deneme üzerine kurulu. Kısa bir şehir gezisi için yıllık plan uyumsuz.
3. İki üründe (Wonderplan, TripHobo) temel giriş adımı (varış yeri) bu oturumda çalışmadı.

## RotaGo için ürün kararları

- **Hesapsız ilk gün (Free Discovery) korunmalı.** Bu, rakiplerden en net ayrışma.
- **Şeffaf tek seferlik ödeme:** abonelik, deneme ve otomatik yenileme yok. Bu karar App Store yorumlarındaki iptal şikâyetlerine bağlanıyor (../research/).
- **Fiyat paywall'dan önce de görülebilir olmalı.** Roadtrippers ve Wanderlog gibi.
- **Önceden işaretli kutu, sayaçlı sahte aciliyet ve kaydırmada açılan pencere kullanılmamalı.**
- **Hata durumları ne olduğunu ve ne yapılacağını söylemeli.** TripHobo'daki gibi sessiz sıfırlama olmamalı.

## Sınırlamalar

- Tek oturum, tek tarayıcı, masaüstü.
- Otomatik tarayıcı bazı sitelerde farklı davranabilir (Mindtrip'teki Cloudflare doğrulaması gibi).
- Ödeme ekranları ve deneme koşulları görülmedi.
- Layla ve TripHobo'nun gelir modeli tahmindir.
