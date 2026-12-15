# Wonderplan — funnel incelemesi

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

- **URL:** https://wonderplan.ai → /trip-planner
- **Tarih:** 2026-12-15, masaüstü tarayıcı (uygulama içi tarayıcı), hesap açılmadı, ödeme yapılmadı.
- **Sonuç:** Akış plan üretilmeden tıkandı. Paywall ekranına ulaşılamadı.

## Adımlar (ekran görüntüleri bu klasörde)

| # | Dosya | Ne görüldü |
|---|---|---|
| 1 | 01-landing.jpg | Tek CTA: "Get started—it's free". Üstte Sign In. |
| 2 | 02-tercih-formu.jpg | Tek sayfa form: serbest metin + "Generate with AI" ya da elle: varış yeri, tarih, gün, bütçe (USD bantları), kiminle, ilgi alanları, yemek tercihi. |
| 3 | 03-varis-yeri-no-options.jpg | Varış yeri kutusu "Istanbul" için "No options" gösterdi. |
| 4 | 04-ai-uretim-hatasi.jpg | Serbest metinle AI üretimi: "Something went wrong. Please try again or fill in the form manually." |
| 5 | 05-tarih-tiklaninca-trip-com-yonlendirmesi.jpg | Tarih seçicide bir güne tıklayınca sekme tr.trip.com'a (affiliate parametreli URL) yönlendi. Pencere açma engellendi, sayfa yine de değişti. |
| 6 | 06-varis-yeri-zorunlu-uyarisi.jpg | Submit: "Please select an item in the list." Form geri dönünce varış yeri sıfırlanmıştı. |
| 7 | 07-paris-de-no-options.jpg | "Paris" için de "No options": sorun İstanbul'a özel değil. |

## Değerlendirme

- **Onboarding:** Kısa ve hesap istemiyor (iyi). Ama iki giriş yolu da (AI ve elle) bu oturumda çalışmadı.
- **Paywall / fiyat:** Görülmedi. Bilinmiyor.
- **İkna öğeleri:**
  - "it's free" iddiası: Dürüst (girişte ücret yok).
  - Tarih tıklamasında üçüncü taraf rezervasyon sitesine yönlendirme: **Potansiyel olarak yanıltıcı**. Kullanıcı tarih seçiyor, karşısına satış sayfası çıkıyor.
- **Sınırlama:** Otomatik tamamlama sorunu bu tarayıcı ortamından kaynaklanıyor olabilir. Aynı oturumda Wanderlog'un otomatik tamamlaması çalıştı, bu yüzden sorunun genel ağdan kaynaklanması zayıf bir ihtimal; yine de kesin değil.

## RotaGo için

- **Bunu alacağım:** İlk değeri hesap istemeden vermek.
- **Bunu yapmayacağım:** Ücretsiz plan akışına affiliate/rezervasyon yönlendirmesi koymak.

- İlk değeri hesap istemeden vermek doğru. Wonderplan bunu deniyor, ama giriş bozulunca hiçbir şey kalmıyor. RotaGo'da varış yeri zaten İstanbul'a sabit. Bu, bozulabilecek bir adımı ortadan kaldırıyor.
- Ücretsiz plan akışının içine affiliate yönlendirmesi koymamak (bkz. comparison.md).
