> **Taslak — yapay zekâ çalışma notu.** Üstteki özet yapay zekâ taslağıdır. Sonundaki kişisel not 18.12'de Sedat'ın isteğiyle bu taslaktan yazıldı; Sedat dokümanı okuduğunu ama ayrıntıları hatırlamadığını söyledi.

# O1 — State of Subscription Apps 2026 (RevenueCat)
Kaynak: https://www.revenuecat.com/state-of-subscription-apps-2026/ · Erişim: 2026-12-15 · Erişim durumu: açıldı (adres https://www.revenuecat.com/state-of-subscription-apps sayfasına yönlendi). Rapor çok uzun; bu not yalnızca şu bölümlere dayanıyor: Founder's letter, Methodology, Key insights, monetization mix, web revenue, Leon Sasson'un uzman yorumu kutusu, "Day 35 download-to-paid freemium vs. hard paywall" bölümü ve Travel kategorisinin geçtiği satırlar. Geri kalan bölümler bu notta yok.

## Ne anlatıyor (çalışma notu)
- RevenueCat, kendi platformunu kullanan uygulamaların 2025 verisinden bir pazar raporu çıkarıyor. Methodology bölümüne göre veri 115.000'den fazla uygulama ve 16 milyar doların üzerinde gelir içeriyor. Yani bu, tüm pazar değil, RevenueCat müşterileri.
- Founder's letter'a göre üç yıl önce ayda yaklaşık 2.000 yeni abonelik uygulaması çıkıyordu, bugün bu sayı 15.000'e yakın. Yazar bunu daha fazla rekabet, daha pahalı kullanıcı edinme ve daha yüksek churn olarak yorumluyor.
- Key insights: hard paywall (en başta ödeme isteyen) uygulamalar freemium'dan 5 kat iyi dönüşüm sağlıyor: %10,7'ye karşı %2,1. Bu oranların 35. gün indirme-ödeme dönüşümü olduğu "Day 35 download-to-paid freemium vs. hard paywall" bölümünde ve raporun sonuç özetinde yazıyor. Aynı bölüm, bir yıl sonra iki modelin retention'ının neredeyse aynı olduğunu söylüyor.
- Key insights: 3 günlük deneme iptallerinin %55'i 0. günde oluyor. Rapor bundan, kullanıcının ilk oturumda kazanıldığı ya da kaybedildiği sonucunu çıkarıyor.
- Web geliri gelir büyüklüğüyle birlikte artıyor. "Apps with web revenue by revenue tier" grafiğinde en üst gelir dilimindeki (Tier 5) uygulamaların %41'i web geliri alıyor, en alttakilerin (Tier 1) ise %1,3'ü.
- Travel kategorisi karışık bir tablo veriyor. "Trial-to-paid by category" bölümünde Travel'ın medyan denemeden ödemeye dönüşümü %43,5 ve en yüksek kategori. "Monthly revenue 1 year after launch by category" bölümünde ise Travel medyanı 35 dolarla en düşük. Bu ikinci rakam kullanıcı başı harcama değil, uygulama başı aylık gelir.
- Rapordaki bir uzman yorumu (Leon Sasson, Rise Science), web akışlarının çözümü değil problemi satması gerektiğini, çünkü web kitlesinin karar sürecinde daha erken bir aşamada olduğunu savunuyor.

## RotaGo ile ilişkisi
- Raporun neredeyse tüm metrikleri abonelik, deneme süresi ve uygulama mağazası üzerine kurulu. RotaGo ise abonelik ve deneme süresi olmayan, tek seferlik ödemeli bir web uygulaması. Bu yüzden rakamlar doğrudan RotaGo'ya taşınamaz.
- En yakın benzerlik hard paywall ile freemium karşılaştırması. RotaGo ikisinin arasında: 1. gün ücretsiz, tam plan ödemeyle açılıyor. Yani kullanıcı ödeme ekranından önce ürünün bir parçasını görüyor.
- "İlk oturumda kazan ya da kaybet" bulgusu, 1. günün planının RotaGo'nun ilk değer anı olduğunu gösteriyor. Ücretsiz gün zayıf kalırsa ödeme ekranına kimse inanmaz.
- Travel'da uygulama başı gelir düşük çıkıyor. Seyahat tek seferlik bir ihtiyaç olduğu için RotaGo'nun abonelik yerine tek seferlik ödeme seçmesi bu tabloyla çelişmiyor. Ancak rapor bunu tek seferlik model için test etmiyor, bu sadece bir yorum.

## Olası ürün kararları
- RotaGo'nun ana metriğini abonelik metrikleriyle değil, "1. günü gören kullanıcıların ne kadarı ödeme yaptı" oranıyla tanımlamak ve A/B testini bu orana bağlamak.
- 1. gün planının ilk oturumda eksiksiz ve güvenilir görünmesine öncelik vermek. Örneğin ücretsiz günde "doğrulandı / tahmin / bilinmiyor" etiketlerinin de görünmesi.
- Sunumda rapordan rakam kullanılacaksa her birinin RevenueCat müşteri verisi olduğunu ve abonelik bağlamından geldiğini açıkça söylemek.

## Tartışma soruları
1. Rapordaki veri RevenueCat kullanan, çoğunlukla mobil abonelik uygulamalarından geliyor. Tek seferlik ödemeli bir web ürünü için bu rakamlardan hangisi gerçekten bir şey söylüyor?
2. Hard paywall daha yüksek dönüşüm veriyorsa, RotaGo neden 1. günü ücretsiz veriyor? Bu tercih hangi varsayıma dayanıyor ve nasıl test edilecek?
3. Travel'da denemeden ödemeye dönüşüm yüksek ama uygulama başı gelir düşük. Bu çelişki RotaGo'nun fiyat seviyesi için ne anlama gelir?

## Kişisel okuma notu
1. Dokümanın ana konusu: Abonelik uygulamalarının 2025 verisi: hangi ödeme modeli ne kadar dönüştürüyor, kullanıcı ne zaman vazgeçiyor.
2. Dokümanın temel çıkarımı: Hard paywall freemium'dan yaklaşık 5 kat iyi dönüştürüyor (%10,7'ye %2,1) ve deneme iptallerinin yarıdan fazlası ilk gün oluyor. Kullanıcı ilk oturumda kazanılıyor ya da kaybediliyor.
3. Katıldığım veya dikkatimi çeken nokta: İlk gün bulgusu. RotaGo'da ücretsiz 1. gün tam bu an, o gün zayıfsa kimse ödeme ekranına inanmaz.
4. Katılmadığım ve gerekçelendirdiğim nokta: Raporu hard paywall lehine okuyup ödemeyi en başa koymadım. Rapor abonelik ve mobil uygulama verisi, RotaGo tek seferlik ödemeli bir web ürünü. Plan alan biri önce kaliteyi görmek ister, o yüzden 1. günü ücretsiz bıraktım.
5. RotaGo'ya uygulayacağım karar: Ana metrik "1. günü görenlerin kaçı ödedi" oranı olsun ve A/B testini buna bağlayayım.
Okuma doğrulaması: Sedat okuduğunu söyledi (18.12); not yapay zekâ taslağından yazıldı.
