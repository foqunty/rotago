# NEXA Hafta 7: uyum tablosu (T1–T12)

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

Durum etiketleri: COMPLETE / PARTIALLY COMPLETE / HUMAN INPUT REQUIRED / BLOCKED / NOT STARTED. Tarih: 2026-12-16 (21:15 güncel).

| Task | Requirement | Deliverable | Evidence | Status |
|---|---|---|---|---|
| T1 | 6 zorunlu + 4 seçmeli kaynak için çalışma notu | [docs/okuma/](okuma/) O1–O6, S1–S4 | 10 kaynak firecrawl ile açıldı (HTTP 200). Her notta kaynak bölümleri belirtiliyor | COMPLETE (notlar) |
| T1 | Sedat'ın kendi okuması + 5 satırlık kişisel not | Her notun sonundaki şablon | Şablonlar "_bekliyor_". Okuma doğrulaması: 10/10 BEKLİYOR | HUMAN INPUT REQUIRED |
| T1 | Sunum hazırlığı | [okuma/sunum-hazirlik.md](okuma/sunum-hazirlik.md) | 20 soru-cevap | PARTIALLY COMPLETE (Sedat prova etmeli) |
| T2 | 10 rakip, 26 sütun, ≥1 Türkiye odaklı, ≥2 zorlanan | [rakip-tablosu.csv](rakip-tablosu.csv), [rakip-analizi.md](rakip-analizi.md) | 10 ürün, 3 TR odaklı (Piri, TripShape, GeziBilen), 2 zorlanan (TripHobo güçlü, Wonderplan orta kanıt). Mağaza verisi canlı çekildi | PARTIALLY COMPLETE (Google Trends 10/10 dolu; web trafiği 2/10, onboarding adımı 5/10 dolu. Kalanlar nedeniyle "Bilinmiyor") |
| T2 | Uygulama dışı alternatifler | rakip-analizi.md §4 | Sheets, Maps, ChatGPT, Notion, sosyal medya için Review_ID'ler | COMPLETE (YouTube, blog ve acente için kanıt yok, belirtildi) |
| T3 | 5 rakip funnel, gerçek ekran görüntüleri, ürün başına klasör | [funnel/](funnel/README.md) | 5 ürün için 32 görüntü + Mindtrip eki 3 = 35. Hepsi 2026-12-15 oturumunda alındı | PARTIALLY COMPLETE |
| T3 | README + comparison + ikna sınıflandırması | [funnel/README.md](funnel/README.md), [funnel/comparison.md](funnel/comparison.md) | 12 satır: 6 Dürüst, 4 Potansiyel olarak yanıltıcı, 1 Aldatıcı, 1 sınıflanmadı | COMPLETE |
| T3 | Ödeme ekranı ve deneme koşulları | — | Hepsi hesap duvarında durdu. Kural gereği hesap açılmadı | BLOCKED (hesap gerekiyor; Sedat isterse kendi hesabıyla tamamlayabilir) |
| T4 | 2–3 sayfalık pazar raporu, 3 kazanan + 2 zorlanan, 5 eksen | [pazar-raporu.md](pazar-raporu.md) | Wanderlog, TripIt, Visit A City / TripHobo, Wonderplan. ~770 kelime | COMPLETE (taslak) |
| T4 | 100+ gerçek yorum, olumlu ve olumsuz | [research/review-evidence.csv](research/review-evidence.csv) | 409 yorum: 70 canlı App Store (30×1★, 40×5★), 339 paket. 5/5 örnek kontrol bulundu | PARTIALLY COMPLETE (332 paket satırı bu oturumda yeniden açılmadı) |
| T4 | research/ dosyaları ve bölüm ayrımı | [user-review-analysis](research/user-review-analysis.md), [customer-pain-points](research/customer-pain-points.md), [market-trends](research/market-trends.md), [sources](research/sources.md) | Doğrulanmış / Kullanıcı / Değerlendirme / Kararlar / Sınırlamalar bölümleri | COMPLETE |
| T4 | Bulguları RotaGo özelliklerine bağlama | pazar-raporu.md §4, customer-pain-points.md | 10 özelliğin hepsi en az bir bulguya bağlı. Student Mode "Tahmin" | COMPLETE |
| Genel | Sahiplik ve yapay zekâ izi (slop) kriteri | Tüm dokümanlar | Her dosyada "Taslak — yapay zekâ" başlığı var. Metinler Sedat'ın sesiyle yazılmadı | HUMAN INPUT REQUIRED |
| T5 | Konumlandırma cümlesi, özellik, fiyat, vazgeçilen 2 fikir | [konumlandirma.md](konumlandirma.md) | Araştırmaya dayalı taslak | PARTIALLY COMPLETE (taslak) |
| T5 | 5 görüşme (10'ar dk, app anlatılmadan) | konumlandirma.md, soru listesi ve boş not şablonu | Görüşme yapılmadı; içerik uydurulmadı | HUMAN INPUT REQUIRED |
| T6 | 10–20 adım, ilerleme çubuğu, geri, mobil | `src/app/onboarding/Wizard.tsx` | İstanbul 11 adım, diğer iller 10 (tarih ve gün sayısı ayrı ekran; indirimler il dışında şehir ekranında). Önce şehir, ilerleme çubuğu, geri, son adımda cevap özeti, plan sonrası "Cevaplarını değiştir" | COMPLETE |
| T6 | Her soru planı değiştiriyor, tablo | [soru-etki-tablosu.md](soru-etki-tablosu.md) | Ekran ve varsayılan sütunlarıyla yeni akışa göre güncel | COMPLETE |
| T6 | E-posta/hesap adımı yeri için T3 gerekçesi | README "E-posta / hesap adımı yok" | Layla ve Roadtrippers hesap duvarı ekranlarına bağlı | COMPLETE |
| T7 | Sayılar veriden, model uydurmaz | `src/lib/engine.ts`, `src/data/*.json` | Her saat/ücret kaynak + tarih taşıyor (`data.test.ts`) | COMPLETE |
| T7 | W5 modeli ya da W6 ajanlarıyla üretim | — | Plan deterministik motorla; model entegre değil (README "Bilinen sınırlar") | HUMAN INPUT REQUIRED (Sedat: W5 modeli/anahtar hangisi?) |
| T7 | Önizleme (1. gün) + tam plan + PDF/takvim | `view.ts`, `/trips/:id/print`, `/api/trips/:id/calendar` | Sunucu yalnız 1. günü döner; boş günler satılmaz (`view.test.ts`) | COMPLETE |
| T7 | 10 persona, ikisi aynı değil | `engine.test.ts` "10 personas give 10 different plans" | Test geçiyor | COMPLETE |
| T7 | 3 planı alanı bilen birine okutmak | — | | HUMAN INPUT REQUIRED |
| T8 | 2–3 paket, test ödemesi, imzalı webhook, erişim, başarısız/iptal ekranı | `packages.ts`, `/api/payment/*`, `/payment/{success,failed,cancelled}` | 2 paket; callback retrieve + imza + tutar; webhook V3 imzası | COMPLETE (webhook imza özelliğini iyzico'ya açtırmak gerekiyor) |
| T8 | Sunucu kilidi | README T11 ön test | 11 deneme, sızıntı yok | COMPLETE |
| T8 | Resmî örnekle fark README'de | README "iyzico resmî örneğiyle farklar" | | COMPLETE |
| T8 | Fiyat/yenileme düğme yanında; KVKK metni, açık rıza, verimi sil | `trips/[id]/page.tsx`, `/privacy`, Wizard rıza kutusu | Rıza kutusu boş gelir | COMPLETE |
| T9 | Canlı link (Perşembe 17.12), WhatsApp grubu | https://rotago-six.vercel.app | 16.12 akşamı yayında; canlıda plan oluşturma ve ödeme butonundan iyzico sandbox sayfasına geçiş denendi, veri Supabase'de | PARTIALLY COMPLETE (linki WhatsApp grubuna Sedat atacak) |
| T9 | Mesaj kutusu ("Bize yaz", maile gelir) | `src/components/Feedback.tsx`, `src/lib/mail.ts` | Brief Web3Forms diyor; biz Resend kullandık (aynı iş: anonim mesaj maile gelir). Deneme e-postası 16.12'de ulaştı. İletilemezse mesaj yalnız yönetici anahtarıyla açılan /stats'ta kalır | PARTIALLY COMPLETE (formdan uçtan uca gönderim Sedat'ın onayıyla denenecek; Web3Forms yerine Resend sunumda söylenmeli) |
| T9 | Funnel olayları, adım adım grafik, önizleme→ödeme | `track()`, `/stats` | Olaylar var; `/stats` adım sayısını `src/lib/onboarding.ts`'ten okur. Eski 19 adımlı olaylar ilk adımlara karışır | COMPLETE (canlı veri T9'a bağlı) |
| T9 | 10 gerçek kullanıcı (yarısı ekip dışı) | — | Canlı link yok | BLOCKED |
| T10 | En çok bırakılan adım + mesajlar, 3 iyileştirme ayrı commit | — | Gerçek kullanıcı verisi yok. Yapılan iyileştirmeler (boş gün, geri al, paywall metni) yapay zekâ incelemesinden, kullanıcıdan değil | BLOCKED (T9'a bağlı) |
| T10 | Paywall'da 1 deney, sonuç "ipucu" | README "Paywall deneyi" | A/B kurulu; sonuç "doldurulacak" | PARTIALLY COMPLETE |
| T11 | Birbirinin kilidini kırma | README "Kırma testi" | Kendi ön testimiz yazıldı; Kaan'ın testi yok | HUMAN INPUT REQUIRED |
| T12 | README: cümle, canlı link, ekran görüntüsü, mimari, rapor linki | README.md | Canlı link ve ekran görüntüsü eksik | PARTIALLY COMPLETE |
| T12 | 60 sn demo videosu, no-ai-slop taraması, Pazar canlı demo | — | | HUMAN INPUT REQUIRED |

## Sedat'ın yapması gerekenler
0. **Bugün:** Vercel'e deploy onayı + hesap (Supabase, Resend, iyzico sandbox env değişkenleri Vercel'e girilmeli); linki WhatsApp grubuna atmak; 5 görüşme; 3 planı İstanbul'u bilen birine okutmak; Kaan'la kırma testi; W5 modeli kararı; 60 sn video.
1. 10 kaynağı kendisi okuyacak ve her notun sonundaki 5 satırı kendi cümleleriyle dolduracak.
2. Pazar raporunu, rakip analizini ve funnel yorumlarını kendi cümleleriyle yeniden yazacak. Her sayıyı kaynağından kontrol edip sunumda açıklayabilecek hale gelecek.
3. Yapay zekânın verdiği tema etiketlerinden (review-evidence.csv) 20 tanesini elle kontrol edecek.
4. İsterse kendi tarayıcısında Mindtrip'i deneyecek (Cloudflare doğrulaması bu oturumda engel oldu) ve birkaç Reddit/Trustpilot bağlantısını açacak.
5. Ödeme ekranlarını görmek isterse, kendi hesabıyla ödeme yapmadan deneme sayfasına kadar gidecek.
