> **Taslak — yapay zekâ destekli.** Konumlandırma cümlesi, özellik, fiyat ve vazgeçilen fikirler araştırma belgelerinden çıkarıldı. **5 görüşme henüz yapılmadı**; aşağıdaki görüşme bölümü boş şablondur. Görüşmelerden sonra Sedat bu sayfayı kendi cümleleriyle yeniden yazmalı.

# RotaGo: konumlandırma (T5)

## Cümle

**İstanbul'a birkaç günlüğüne gelen ve planı kendisi yapan kişi için, Google Haritalar listesi ile ChatGPT'ye sormanın yerine, saat ve ücretleri resmî kaynaktan kontrol edilmiş, bütçesine göre kurulmuş bir gün gün plan sayesinde gitmeden önce ne göreceğini ve ne harcayacağını bilen app.**

Alternatif seçimi: [rakip-analizi.md](rakip-analizi.md) "asıl rakip Sheets ile Maps'i birlikte kullanan kişi" sonucuna varıyor; yorumlarda öne çıkan iki şikâyet yanlış saat/ücret (30 yorum) ve dağılan plan ([research/user-review-analysis.md](research/user-review-analysis.md)).

## Rakiplerde olmayan özellik

**Durak başına kaynak linki ve kontrol tarihi, doğrulanamayanın "bilinmiyor" diye işaretlenmesi; ücretin öğrenci / T.C. vatandaşı / Müzekart durumuna göre veriden hesaplanması.**

- Kanıt: 30 yorum yapay zekânın yanlış saat ve fiyat verdiğinden şikâyet ediyor ([customer-pain-points.md](research/customer-pain-points.md)).
- Sınır: T3'te incelenen 5 funnel'da bu özellik görülmedi, ama rakiplerin ödeme sonrası planı görülmediği için "hiçbirinde yok" demek için kanıt yetersiz (Bilinmiyor).
- Uygulamada: [trips sayfası](../src/app/trips/%5Bid%5D/page.tsx) her durakta "Saatler: resmî kaynak, kontrol TARİH" satırı ve "Gerçeklik kontrolü" kutusu.

## Fiyat önerisi ve gerekçesi

**İlk gün ücretsiz; tam plan tek seferlik, plandaki dolu gün sayısına göre. Tam Rota: 2 gün 80 TL, 3–5 gün 100 TL, 6–10 gün 140 TL, 11–14 gün 180 TL. Grup Rotası (paylaşım linkiyle gruptaki herkes tam planı görür): 140 / 160 / 200 / 240 TL. Öğrenciye indirim var. Takvime ekleme ücretsiz. Abonelik ve otomatik yenileme yok.** (Fiyatlar 18.12.2026, `src/lib/packages.ts`.)

- Fiyat istenen güne değil, dolu güne bağlı: katalog şu an çoğu planda 5–8 güne yetiyor, boş gün satılmıyor.

| Kıyas | Fiyat | Kaynak |
|---|---|---|
| GeziBilen (hazır rota, tek seferlik) | ₺29,99 / rota | [rakip-analizi.md](rakip-analizi.md) |
| TripShape (Türkiye, abonelik) | ₺79,99–149,99 / hafta, ₺799,99–1.499,99 / yıl | [rakip-analizi.md](rakip-analizi.md) |
| Wanderlog Pro (abonelik) | $39,99 / yıl | [funnel/wanderlog](funnel/wanderlog/analysis.md) |

- Kişisel plan, hazır rotadan (₺29,99) daha fazla iş. 5 günlük plan (100 TL) TripShape'in en ucuz haftalığından (₺79,99) biraz pahalı, en pahalı haftalığından (₺149,99) ucuz; abonelik yok.
- Tek seferlik, çünkü 28 yorum fatura/iptal, Roadtrippers 1★ yorumlarının 5/10'u iptal ve yenileme şikâyeti.
- Fiyat ödeme düğmesinin yanında ve ana sayfada yazıyor. Paywall'da A/B deneyi: iki sürümde de büyük yazan toplam fiyat; B'de altında küçük "gün başına yaklaşık" satırı (README, T10).

## Vazgeçilen 2 fikir

1. **Yapay zekâ sohbet asistanı.** Rakiplerin en çok şikâyet aldığı alan uydurma saat/fiyat (30 yorum). RotaGo'da sayılar yalnız veriden geliyor; sohbet bunu bozardı.
2. **Abonelik ve ücretsiz deneme.** Tek gezi için abonelik, iptal ve hatırlatmasız yenileme şikâyetlerinin (28 yorum) kaynağı.

## 5 görüşme (Sedat yapacak)

Hedef kitle: son 12 ayda İstanbul'a 2–5 günlüğüne gelmiş ya da gelecek, planı kendisi yapan kişi. Her görüşme ~10 dakika. **App'i anlatma, göstermeden sor** (O6, YC "How to talk to users").

### Sorular

1. En son İstanbul'a (ya da başka bir şehre) gittiğinde gezini nasıl planladın? Baştan anlat.
2. Bunu yaparken en çok neye vakit harcadın?
3. En son ne zaman bir yer kapalı çıktı, ücret beklediğinden farklıydı ya da yol uzun sürdü? Ne yaptın?
4. Planı kiminle paylaştın, nasıl?
5. Gezi planlamak için hiç para verdin mi (rehber, tur, app, kitap)? Ne kadar, neden?
6. Bir sonraki gezide neyin farklı olmasını isterdin?

Kaçın: "Böyle bir app kullanır mıydın?", "Kaç para verirdin?" gibi geleceğe dair, cevabı yönlendiren sorular.

### Notlar (boş şablon, her görüşme için bir satır)

| # | Tarih | Kim (yaş aralığı, nereden, rumuz) | Şimdi nasıl çözüyor | Neye para veriyor | En büyük sıkıntı (kendi sözü) | Bize çıkan ders |
|---|---|---|---|---|---|---|
| 1 | | | | | | |
| 2 | | | | | | |
| 3 | | | | | | |
| 4 | | | | | | |
| 5 | | | | | | |

Görüşmeler bittikten sonra: cümle, özellik ve fiyat görüşmelerle çelişiyorsa bu sayfa güncellenmeli.
