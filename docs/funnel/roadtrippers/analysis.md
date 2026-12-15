# Roadtrippers — funnel incelemesi

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

- **URL:** https://roadtrippers.com
- **Tarih:** 2026-12-15, masaüstü, hesap açılmadı, ödeme yapılmadı. İstanbul yerine fiyat/deneme akışı incelendi (ürün Kuzey Amerika yol gezilerine odaklı).
- **Sonuç:** Fiyatlar ana sayfada açık. "Try it for free" hesap oluşturma penceresinde durdu.

## Adımlar

| # | Dosya | Ne görüldü |
|---|---|---|
| 1 | 01-landing-autopilot.jpg | "Plan your trip, automagically", Autopilot + başlangıç/varış formu. Çerez bandında "Cookie Preferences" seçeneği var. |
| 2 | 02-plan-tablosu-7-gun-deneme.jpg | "Choose the right plan for you and try it free for 7 days", reklam alanı + "Remove Ads". |
| 3 | 03-ozellik-tablosu-free-3-durak.jpg | Free: 1 kayıtlı gezi, gezi başına 3 durak. Basic 20, Pro 50, Premium 150. |
| 4 | 04-kaydirinca-email-indirim-popup.jpg | Kaydırınca "Happy Holidays, Get 50% Premium!" e-posta isteyen pencere, kod RTSAVE50, pazarlama e-postası onayı metni. |
| 5 | 05-uyelik-fiyatlari.jpg | $0/yr, Basic $35.99/yr ($11.99/mo), Pro $49.99/yr ($16.99/mo), Premium $59.99/yr ($19.99/mo). |
| 6 | 06-deneme-oncesi-hesap-onceden-isaretli-pazarlama-kutusu.jpg | "Create an account". "I want inspiring road trip stories… special offers" kutusu **önceden işaretli**. |

## Değerlendirme

- **Paywall mantığı:** Kota bazlı (durak ve gezi sayısı). Free katmanın 3 durak sınırı plan yapmayı neredeyse anında kesiyor.
- **İkna öğeleri:**
  - Açık fiyat tablosu: Dürüst.
  - Kaydırmada çıkan e-posta karşılığı indirim penceresi: **Dürüst** (pazarlama onayı açıkça yazılı), ama fiyatlara bakarken görevi bölüyor.
  - Önceden işaretli pazarlama e-postası kutusu: **Aldatıcı** (deceptive.design "preselection" kalıbı).
  - "7 gün ücretsiz" + otomatik yenileme: Bu oturumda yenileme koşulları görülmedi. App Store'daki 1★ yorumlarda iptal edememe ve hatırlatmasız yenileme şikâyetleri var (bkz. ../research/appstore-yorumlari.csv: AS-14896837034, AS-14891990761, AS-14725140443). Gözlem + yorum birlikte riskli bir desen gösteriyor.

## RotaGo için

- **Bunu alacağım:** Fiyatı ve süreyi açıkça yazmak ("7 gün ücretsiz" gibi).
- **Bunu yapmayacağım:** Önceden işaretli pazarlama onay kutusu; deneme + otomatik yenileme.

- Deneme + otomatik yenileme yerine tek seferlik ödeme, kullanıcı yorumlarındaki en sert şikâyeti (iptal/yenileme) baştan ortadan kaldırıyor.
- Hiçbir onay kutusu önceden işaretli olmamalı.
