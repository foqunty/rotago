# Kaynaklar (T4)

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

Erişim tarihi: 2026-12-15 (aksi yazmadıkça).

## Bu oturumda açılan birincil kaynaklar
- **App Store yorum API'si (ABD):**
  - TripIt 311035142, Roadtrippers 944060491, Tripsy 1429967544, Wanderlog 1476732439.
  - Adres biçimi: `https://apps.apple.com/api/apps/v1/catalog/us/apps/<id>/reviews?sort=critical|favorable`
  - Kayıtlar: [appstore-yorumlari.csv](appstore-yorumlari.csv)
- **Örnek kontrolde açılan yorum sayfaları:**
  - https://www.sikayetvar.com/en/turnacom-us (P1-R133)
  - https://www.sikayetvar.com/en/enuyguncom-us (P1-R127, P1-R128)
  - https://apps.apple.com/ca/app/985996026?see-all=reviews&platform=iphone (P2-A-066)
  - https://apps.apple.com/au/app/1567437057?see-all=reviews&platform=watch (P2-A-109)
- **Erişilemeyen sayfalar:**
  - https://www.trustpilot.com/review/visitacity.com (403)
  - reddit.com (otomatik erişim engelli)
- **Funnel sayfaları (T3):** wonderplan.ai, wanderlog.com (/plan/create, /pro), layla.ai, roadtrippers.com, triphobo.com, mindtrip.ai. Ekran görüntüleri: [../funnel/](../funnel/README.md)
- **Rakip verisi (T2):** mağaza sayfaları, fiyat sayfaları, AppBrain, SaaSHub, Expedia IR. Hepsinin bağlantısı [../rakip-tablosu.csv](../rakip-tablosu.csv) dosyasının Kaynaklar sütununda.
- **Okuma kaynakları (T1):** [../okuma/](../okuma/)

## İkincil kaynak (önceki araştırma paketi)
- `ham/verified-user-reviews.csv`: 339 yorum, her satırda doğrudan bağlantı.
- `ham/paket/25-source-index.md` ve `ham/paket/source-index.csv`: paketin kendi kaynak listesi.
- `ham/*.pdf`: önceki rapor PDF'leri.
- **Uyarı:** Bu paket bir önceki yapay zekâ çalışmasının çıktısı. Bu oturumda yalnızca örnek kontrol yapıldı (bkz. [user-review-analysis.md](user-review-analysis.md)).
