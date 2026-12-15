# 17 — Kişiselleştirme Kalitesi ve Şeffaf Öneri Motoru

**Erişim Tarihi:** 15 Aralık 2026

## 1. Kullanıcılar Neyi "Gerçekten Kişiselleştirilmiş" Sayıyor?

ChatGPT (`P2-B-036`, `P2-B-045`) ve Wonderplan ([MonkeyTravel](https://monkeytravel.app/blog/wonderplan-review-2026)) eleştirileri gösteriyor ki kullanıcılar herkes için aynı 10 turistik mekanın sırasını değiştiren listeleri anında "jenerik" olarak damgalıyor. Gerçek kişiselleştirme şu **5 somut kısıta** saygı duymaktır:
1. **Gerçek bütçe ve statü:** Öğrenciye 2.750 TL yabancı bilet veya 1.500 TL Boğaz restoranı önermemek.
2. **Konaklama semti ve coğrafi kümeleme:** Kadıköy'de kalan birini sabah 08:30'da Bebek'e, öğlen Sultanahmet'e, akşam tekrar Moda'ya koşturmamak.
3. **Gerçekçi tempo, yemek ve dinlenme tamponu:** Çocuklu aileye veya az yürümek isteyen gezgine günde 18 km ve 7 müze yazmamak (`P2-B-045`).
4. **Açık reddetme hafızası:** Kullanıcının "Beğenmedim / İstemiyorum" dediği mekanı veya kategoriyi bir daha öne çıkarmamak.
5. **Kişiselleştirmenin görünür kılınması:** Her durak kartında tek satır şeffaf gerekçe göstermek — örneğin: *"Bu mekânı tarih ilgin, Kadıköy'den tek vapurla ulaşımın ve öğrenci indirimin (1 TL) nedeniyle önerdik."*

## 2. Deterministik Doğrulama vs. Güvenli YZ Kullanım Sınırı

| Katman | Yöntem | Ne İçin Kullanılır? | Neden? |
|---|---|---|---|
| **Deterministik Kural & Puanlama Motoru (Çekirdek)** | TypeScript kural motoru + Supabase/JSON POI verisi | Açılış/kapanış günleri, son giriş saatleri, Öğrenci/TC/Yabancı fiyatları, MüzeKart ROI, Bütçe Kilidi, semt kümeleme, yürüme mesafesi | **Sıfır halüsinasyon garantisi.** Fiyat, saat ve coğrafya asla LLM'e emanet edilmez. |
| **Tercih Ağırlıklı Puanlama** | Çok faktörlü skor (İlgi + Bütçe Uyumu + Semt Yakınlığı + Turistik/Yerel Denge) | 60–80+ doğrulanmış İstanbul POI'sinden kullanıcıya en uygun kombinasyonu seçmek | Hızlı (<500 ms), açıklanabilir ve maliyetsiz. |
| **YZ (LLM) Güvenli Metin Katmanı** | Sınırlı bağlamlı (grounded) LLM | Seçilmiş doğrulanmış duraklar için akıcı gün özeti, tek satırlık "Neden bu mekan?" cümlesi, yerel ipucu tonu | Yalnızca veritabanından gelen gerçekleri insan dilinde anlatır; yeni mekan/fiyat uyduramaz. |
