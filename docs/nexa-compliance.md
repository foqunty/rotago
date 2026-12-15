# NEXA Hafta 7: araştırma görevleri uyum tablosu

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

Durum etiketleri: COMPLETE / PARTIALLY COMPLETE / HUMAN INPUT REQUIRED / BLOCKED / NOT STARTED. Tarih: 2026-12-15.

| Task | Requirement | Deliverable | Evidence | Status |
|---|---|---|---|---|
| T1 | 6 zorunlu + 4 seçmeli kaynak için çalışma notu | [docs/okuma/](okuma/) O1–O6, S1–S4 | 10 kaynak firecrawl ile açıldı (HTTP 200). Her notta kaynak bölümleri belirtiliyor | COMPLETE (notlar) |
| T1 | Sedat'ın kendi okuması + 5 satırlık kişisel not | Her notun sonundaki şablon | Şablonlar "_bekliyor_". Okuma doğrulaması: 10/10 BEKLİYOR | HUMAN INPUT REQUIRED |
| T1 | Sunum hazırlığı | [okuma/sunum-hazirlik.md](okuma/sunum-hazirlik.md) | 20 soru-cevap | PARTIALLY COMPLETE (Sedat prova etmeli) |
| T2 | 10 rakip, 26 sütun, ≥1 Türkiye odaklı, ≥2 zorlanan | [rakip-tablosu.csv](rakip-tablosu.csv), [rakip-analizi.md](rakip-analizi.md) | 10 ürün, 3 TR odaklı (Piri, TripShape, GeziBilen), 2 zorlanan (TripHobo güçlü, Wonderplan orta kanıt). Mağaza verisi canlı çekildi | PARTIALLY COMPLETE (web trafiği, Google Trends, 9/10 onboarding adımı "Bilinmiyor") |
| T2 | Uygulama dışı alternatifler | rakip-analizi.md §4 | Sheets, Maps, ChatGPT, Notion, sosyal medya için Review_ID'ler | COMPLETE (YouTube, blog ve acente için kanıt yok, belirtildi) |
| T3 | 5 rakip funnel, gerçek ekran görüntüleri, ürün başına klasör | [funnel/](funnel/README.md) | 5 ürün için 32 görüntü + Mindtrip eki 3 = 35. Hepsi 2026-12-15 oturumunda alındı | PARTIALLY COMPLETE |
| T3 | README + comparison + ikna sınıflandırması | [funnel/README.md](funnel/README.md), [funnel/comparison.md](funnel/comparison.md) | 12 satır: 6 Dürüst, 4 Potansiyel olarak yanıltıcı, 1 Aldatıcı, 1 sınıflanmadı | COMPLETE |
| T3 | Ödeme ekranı ve deneme koşulları | — | Hepsi hesap duvarında durdu. Kural gereği hesap açılmadı | BLOCKED (hesap gerekiyor; Sedat isterse kendi hesabıyla tamamlayabilir) |
| T4 | 2–3 sayfalık pazar raporu, 3 kazanan + 2 zorlanan, 5 eksen | [pazar-raporu.md](pazar-raporu.md) | Wanderlog, TripIt, Visit A City / TripHobo, Wonderplan. ~770 kelime | COMPLETE (taslak) |
| T4 | 100+ gerçek yorum, olumlu ve olumsuz | [research/review-evidence.csv](research/review-evidence.csv) | 409 yorum: 70 canlı App Store (30×1★, 40×5★), 339 paket. 5/5 örnek kontrol bulundu | PARTIALLY COMPLETE (332 paket satırı bu oturumda yeniden açılmadı) |
| T4 | research/ dosyaları ve bölüm ayrımı | [user-review-analysis](research/user-review-analysis.md), [customer-pain-points](research/customer-pain-points.md), [market-trends](research/market-trends.md), [sources](research/sources.md) | Doğrulanmış / Kullanıcı / Değerlendirme / Kararlar / Sınırlamalar bölümleri | COMPLETE |
| T4 | Bulguları RotaGo özelliklerine bağlama | pazar-raporu.md §4, customer-pain-points.md | 10 özelliğin hepsi en az bir bulguya bağlı. Student Mode "Tahmin" | COMPLETE |
| Genel | Sahiplik ve yapay zekâ izi (slop) kriteri | Tüm dokümanlar | Her dosyada "Taslak — yapay zekâ" başlığı var. Metinler Sedat'ın sesiyle yazılmadı | HUMAN INPUT REQUIRED |
| T5 | Konumlandırma ve görüşmeler | — | Bu iş kapsamında istenmedi | NOT STARTED |

## Sedat'ın yapması gerekenler
1. 10 kaynağı kendisi okuyacak ve her notun sonundaki 5 satırı kendi cümleleriyle dolduracak.
2. Pazar raporunu, rakip analizini ve funnel yorumlarını kendi cümleleriyle yeniden yazacak. Her sayıyı kaynağından kontrol edip sunumda açıklayabilecek hale gelecek.
3. Yapay zekânın verdiği tema etiketlerinden (review-evidence.csv) 20 tanesini elle kontrol edecek.
4. İsterse kendi tarayıcısında Mindtrip'i deneyecek (Cloudflare doğrulaması bu oturumda engel oldu) ve birkaç Reddit/Trustpilot bağlantısını açacak.
5. Ödeme ekranlarını görmek isterse, kendi hesabıyla ödeme yapmadan deneme sayfasına kadar gidecek.
