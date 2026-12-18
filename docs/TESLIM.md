# NEXA Hafta 7: teslim formu yanıtları (taslak)

> Yapay zekâ ile hazırlandı (18.12.2026). Forma yapıştırmadan önce kendi cümlelerinle düzelt. **[SEDAT]** yazan yerleri yalnız sen doldurabilirsin; uydurulmadı.
> Linkler GitHub'daki `main` dalına gider: https://github.com/foqunty/rotago

**Ad soyad:** Sedat Çoban

## Task 1: Okuma
- Klasör: https://github.com/foqunty/rotago/tree/main/docs/okuma (6 ortak: O1–O6, 4 kişisel: S1–S4; her notta özet, katılmadığım yer, RotaGo'ya uygulanan karar)
- En çok katan: **O4 deceptive.design**. Paywall'da sahte geri sayım, gizli abonelik ve çizili sahte fiyat kullanmama kararını buradan aldım. Fiyat düğmenin yanında, tek seferlik ve "abonelik yok" diye yazıyor.
- **[SEDAT]** Notların sonundaki 5 satırlık kişisel kısım hâlâ boş, kendi okumanla doldur.

## Task 2: Pazar haritası
- Tablo: https://github.com/foqunty/rotago/blob/main/docs/rakip-tablosu.csv · Analiz: https://github.com/foqunty/rotago/blob/main/docs/rakip-analizi.md
- **10 rakip.** Türkiye odaklı 3 tane: Piri, TripShape, GeziBilen. Tutmamış 2 tane: TripHobo (güçlü kanıt), Wonderplan (orta kanıt). Uygulama olmayan alternatifler (Google Sheets + Maps, ChatGPT, Notion, sosyal medya) analizin 4. bölümünde.
- Bulunamayan sayılar "Bilinmiyor" yazıldı. Web trafiği 10 rakibin yalnız 2'sinde dolu.

## Task 3: 5 rakibin funnel'ı
- Döküman: https://github.com/foqunty/rotago/blob/main/docs/funnel/README.md · Karşılaştırma: https://github.com/foqunty/rotago/blob/main/docs/funnel/comparison.md
- İncelenen 5 rakip: Wanderlog, Layla, Roadtrippers, TripHobo, Wonderplan (Mindtrip ek). 35 ekran görüntüsü var. Teknikler deceptive.design'a göre etiketlendi: 6 dürüst, 4 potansiyel yanıltıcı, 1 aldatıcı.
- En işe yarayan "alacağım": **Wonderplan'dan "ilk değeri hesap istemeden vermek"** (Wanderlog'da da kayıt atlanabiliyor). RotaGo'da e-posta ya da hesap adımı yok, ilk gün ücretsiz açılıyor.
- Sınır: Rakiplerin çoğu ödeme ekranından önce hesap duvarında durdu. Kural gereği hesap açılmadı, bu yüzden ödeme ekranları görülmedi.

## Task 4: Neden kazanıyor, neden değil
- Rapor: https://github.com/foqunty/rotago/blob/main/docs/pazar-raporu.md
- Kazananlar: Wanderlog, TripIt, Visit A City. Kaybedenler: TripHobo, Wonderplan. Toplam 409 kullanıcı yorumu: https://github.com/foqunty/rotago/blob/main/docs/research/review-evidence.csv
- En şaşırtan bulgu: Yapay zekâlı planlayıcılarda en sık şikâyet "yanlış saat ve fiyat" (30 yorum). İnsanlar planın güzelliğinden çok doğruluğunu önemsiyor. RotaGo'nun "kaynaklı saat, bilinmiyorsa bilinmiyor" kararı buradan çıktı.

## Task 5: Konumlandırma + 5 görüşme
- Sayfa: https://github.com/foqunty/rotago/blob/main/docs/konumlandirma.md
- Cümle: *Türkiye'de birkaç günlük gezisini kendisi planlayan kişi için, Google Haritalar listesi ve ChatGPT yerine, saat ve ücretleri kaynağından kontrol edilmiş, bütçesine göre kurulmuş gün gün plan sayesinde gitmeden ne göreceğini ve ne harcayacağını bilen app.*
- **[SEDAT]** 5 görüşmeyi yapıp en önemli bulguyu yaz. Görüşmeler yapılmadıysa formda bunu açıkça söyle.
- Not: Sayfadaki fiyat tablosu eski. Güncel fiyatlar: Tam Rota 80/100/140/180 TL, Grup Rotası 140/160/200/240 TL, takvim ücretsiz.

## Task 6: Onboarding akışı
- Canlı: https://rotago-six.vercel.app/onboarding
- **İstanbul'da 11 adım, diğer illerde 10 adım.** İlerleme çubuğu, geri butonu ve son adımda özet var; mobil öncelikli. Plan sonrası "Cevaplarını değiştir" seçeneği de var.
- "Hangi cevap neyi değiştiriyor" tablosu: https://github.com/foqunty/rotago/blob/main/docs/soru-etki-tablosu.md (18 alan, her biri için kod fonksiyonu yazılı)
- E-posta / hesap adımı **yok**. Sebep: T3'te Layla ve Roadtrippers'ın ilk istekte hesap duvarı koyup kullanıcıyı kaybettiğini gördüm. Plan tarayıcıya bağlı; isteyen sonradan Google ile giriş yapıp planlarını başka cihazda açabiliyor.

## Task 7: Kişisel plan üretimi
- Neyle: **Kendi yazdığım deterministik plan motoru** (`src/lib/engine.ts` İstanbul için, `src/lib/province-plan.ts` 81 il için). Saat ve ücretler `src/data/` altındaki dosyalardan geliyor: İstanbul'da resmî kaynak linki ve kontrol tarihi, diğer illerde OpenStreetMap ve Bakanlık verisi. Dil modeli sayı üretmiyor.
- 10 persona çıktısı: https://github.com/foqunty/rotago/blob/main/docs/persona-ciktilari.md (gerçek motordan, 10/10 farklı plan). Test: `src/lib/engine.test.ts` "10 personas give 10 different plans".
- Ödeme öncesi yalnız 1. gün sunucudan çıkıyor. Ödeme sonrası tam plan, PDF (yazdır) ve takvim dosyası açılıyor. 1. günü takvime ekleme ücretsiz.
- **[SEDAT]** 3 planı alanı bilen birine okut ve yorumunu yaz. W5 modelini kullanmadıysan bunu da açıkça yaz.

## Task 8: Paywall + test ödemesi
- Sağlayıcı: **iyzico sandbox.**
- Kilit (3–4 cümle): Plan sunucuda tutuluyor. `/api/trips/:id` ödenmemiş planda yalnız 1. günü döndürüyor, PDF sayfası planı hiç göstermiyor. Kilit yalnız iyzico'dan gelen ödeme sunucuda doğrulanınca açılıyor: callback'te iyzico'ya geri sorup tutarı, paketi ve imzayı kontrol ediyoruz, webhook'ta da V3 imzasını doğruluyoruz. Fiyat istemciden alınmıyor, sunucudaki paketten hesaplanıyor.
- 2 paket: Tam Rota ve Grup Rotası. Başarısız, iptal ve iade ekranları var. Fiyat ve "tek seferlik, otomatik yenileme yok" metni düğmenin yanında.
- Kanıt: https://github.com/foqunty/rotago/blob/main/README.md#trying-to-break-the-lock (9 deneme) ve testler `src/lib/settle.test.ts`, `src/lib/packages.test.ts`. Supabase'de 12 tekil tarayıcıdan `payment_completed` olayı var.
- **[SEDAT]** Test ödemesinin ekran görüntüsü varsa repoya koyup linkle.

## Task 9: Canlı, ölçüm, 10 kullanıcı
- Canlı: https://rotago-six.vercel.app · Funnel ekranı: https://rotago-six.vercel.app/stats (yönetici anahtarıyla açılıyor)
- Supabase olayları, tekil tarayıcı sayısı (18.12 00:45):

| Adım | Tekil tarayıcı |
|---|---|
| Ana sayfa | 644 |
| Onboarding başladı | 57 |
| Plan oluşturuldu | 13 |
| Paywall görüldü | 39 |
| Pakete tıklandı | 22 |
| Ödemeye geçti | 17 |
| Ödeme tamamlandı | 12 |

- En çok bırakılan yer: **Ana sayfa → onboarding başlangıcı.** Dikkat: uygulamayı henüz gerçek bir kullanıcı denemedi, bu sayıların hepsi kendi testlerim, Codex ve agy'ye (yapay zekâ ajanları) yaptırdığım testler ve botlar.
- **[SEDAT]** Kaç gerçek kişi baştan sona geçti ve 3 soruluk anketin sonuçları ne?

## Task 10: Feedback ile optimize + 1 deney
- 3 iyileştirme. Dürüst not: bunlar gerçek kullanıcı verisinden değil, yapay zekâ müşteri simülasyonundan ve kendi testlerimden çıktı.
  1. Plan hazırlanırken bekleme ekranı eklendi ("Genelde 20–40 saniye", aşamalar); önceden 20–40 saniye boyunca ekranda hiçbir şey olmuyordu.
  2. Boş gün satılmıyor: fiyat yalnız dolu günlere göre hesaplanıyor, durak bulunamayan gün uyarıyla gösteriliyor.
  3. 81 ilde plan kalitesi düzeltildi: "Çocuk Parkı", internet kafe, market gibi gezilecek yer olmayan duraklar ayıklandı; öğle yemeği ve boş öğleden sonra hataları giderildi.
- Deney (paywall fiyat sunumu): A sürümü yalnız toplam tutarı, B sürümü toplamın altında "gün başına yaklaşık … TL" satırını da gösteriyor. Ödemeye geçme oranı A'da 7/15, B'de 10/20; ödeme sonrası kilidi açan A'da 3, B'de 10. **Bu kullanıcı davranışı değil:** sayıların hepsi kendi test trafiğimiz, deney gerçek kullanıcıyla tekrarlanmalı.

## Task 11: Birbirinizin kilidini kırın
- Kendi ön testim: README "Trying to break the lock" bölümü (9 deneme, sızıntı yok). Ayrıca güvenlik raporu: https://github.com/foqunty/rotago/blob/main/docs/security-audit-2026-12-17.md
- **[SEDAT]** Kaan'a açtığın issue linkleri, açabildin mi, sana gelen bulguyu nasıl düzelttin?

## Task 12: README, 60 sn demo, hazırlık
- README: https://github.com/foqunty/rotago/blob/main/README.md
- **[SEDAT]** 60 saniyelik demo videosunun linki.
- Pazar demosu planı: 2 dk pazar (asıl rakip Sheets + Maps + ChatGPT, en sık şikâyet yanlış saat ve fiyat), 3 dk canlı demo (İstanbul ya da Mardin, 2–3 gün, tarih + kültür, ilk gün ücretsiz, test kartıyla ödeme, tam plan ve takvim), 1 dk ölçüm (funnel tablosu ve A/B, test trafiği olduğunu söyleyerek).
- Geride kalınan: 5 görüşme, uzman okuması, Kaan testi, video, gerçek kullanıcı anketi, notların kişisel kısmı.

## Task 13: Bu hafta nasıl çalıştın
Commit sayıları git geçmişinden:
- 15.12: 46 commit. Araştırma (T1–T4), ilk uygulama iskeleti.
- 16.12: 195 commit. Onboarding, plan motoru, iyzico, Supabase, canlıya çıkış.
- 17.12: 115 commit. 81 il, güvenlik denetimi, müşteri simülasyonu, arayüz düzeltmeleri.
- 18.12: Plan kalitesi (81 il, tüm günler), ücretsiz takvim, teslim hazırlığı.
- **[SEDAT]** Günlük saatleri ekle.

## Ek olarak ne yaptın
- **[SEDAT]** Kendi cümlelerinle yaz. Öneri: Next.js 16 sunucu tarafı kilit, iyzico imza doğrulama, Supabase, OpenStreetMap verisinden 81 il için plan motoru, birden çok yapay zekâ ajanıyla (Claude, Codex, agy) çalışma ve çapraz inceleme.

## Kendini değerlendir
- **[SEDAT]** Bu kısım tamamen senin.
