> **Taslak — yapay zekâ destekli araştırma.** Teslimden önce Sedat kendi cümleleriyle yeniden yazmalı ve her sayıyı kaynağından kontrol etmeli.

# RotaGo rakip analizi (NEXA Hafta 7, T2)

Erişim tarihi: 15 Aralık 2026. Tablo: `docs/rakip-tablosu.csv` (10 ürün, 26 sütun).

**Okuma notları**
- Mağaza puanları canlı olarak App Store ve Google Play'den çekildi. Global ürünlerde ABD mağazası, Türkiye ürünlerinde TR mağazası kullanıldı. Her hücrede ülke yazıyor.
- "Puan sayısı" yıldız veren herkesi sayar. Google Play'de ayrıca daha küçük bir "yazılı yorum" sayısı var, tabloda ikisi de yazıyor.
- Web trafiği: Similarweb'in ücretsiz sürümü 2 siteden sonra hesap istedi (16.12.2026). Yalnız Wanderlog (4,9M ziyaret/ay) ve TripIt (1,1M) okunabildi. Bunlar Similarweb tahmini, ölçüm değil.
- Google Trends (16.12.2026, son 12 ay): sayılar 0–100 arası göreli puanlardır, yalnız aynı grafikteki ürünler kıyaslanabilir. Tabloda hangi grafikte ölçüldüğü yazıyor.
- Onboarding adım sayısı: Wonderplan, Wanderlog, Layla ve TripHobo için T3 ekran görüntülerinden sayıldı. Yalnız mobil olanlar (Visit A City, Piri Guide, TripShape, GeziBilen) cihazda kurulmadığı için "Bilinmiyor".

## 1. Neden bu 10 ürün?

RotaGo'nun yaptığı iş şu: sorulara cevap veren birine kişisel bir İstanbul gün planı çıkarmak. İlk gün ücretsiz, tam plan tek seferlik ödemeyle. Rakipleri bu işe ne kadar yakın olduklarına göre seçildi:

- **Doğrudan AI planlayıcılar:** Mindtrip, Layla, Wonderplan. Kullanıcıdan bilgi alıp plan üretiyorlar.
- **Plan düzenleyiciler:** Wanderlog, TripIt. Kullanıcı RotaGo yerine planı bunlarda elle kurabilir.
- **Hazır şehir planı:** Visit A City. "İstanbul'da 1. gün ne yapayım" sorusuna RotaGo'ya en yakın küresel cevap bu.
- **Türkiye odaklı:** TripShape, Piri Guide, GeziBilen. Aynı kullanıcıya, aynı dilde, aynı şehirlerde satıyorlar.
- **Zorlanan örnekler:** TripHobo ve Wonderplan. Bu kategoride neyin işe yaramadığını göstermek için seçildiler.

Listeden çıkanlar: Roadtrippers ([Play açıklamasında](https://play.google.com/store/apps/details?id=com.roadtrippers) "yalnızca ABD ve Kanada" yazıyor), Tripsy, Stippl ve Tripomatic. Son üçü İstanbul'da tek şehirlik plan senaryosundan daha uzak göründüğü için kapsam dışı bırakıldı. Bu üç ürün bu oturumda ayrıca incelenmedi.

## 2. Rakipler tek tek

**Wanderlog.** En güçlü yanı ücretsiz katmanının cömertliği. Sınırsız yer, canlı ortak düzenleme ve plan ile haritanın tek ekranda olması para istemiyor ([wanderlog.com/pro](https://wanderlog.com/pro)). İki mağazada 75.000'den fazla puanı var: [iOS ABD](https://apps.apple.com/us/app/wanderlog-travel-planner/id1476732439)'de 4.9 (36.856), [Play ABD](https://play.google.com/store/apps/details?id=com.wanderlog.android)'de 4.7 (38.608). Zayıf yanı arayüzün kalabalık olması. Yorum setindeki P1-R001 kullanıcısı "çok fazla buton, reklam ve öneri" deyip Google Sheets ve Maps'e geri dönmüş. Çevrimdışı erişim de sadece Pro'da var ($39.99/yıl'dan başlıyor). Gezi sırasında internet kesildiğinde bu sorun oluyor.

**TripIt.** En güçlü yanı e-posta ayrıştırma. Onay e-postasını plans@tripit.com'a iletiyorsun, plan kendiliğinden oluşuyor ([tripit.com/web/pro/pricing](https://www.tripit.com/web/pro/pricing)). [iOS ABD](https://apps.apple.com/us/app/tripit-travel-planner/id311035142)'de 314.630 puanı var. Zayıf yanı kendi başına gün planı üretmemesi. Yakındaki yerleri ve ulaşım seçeneklerini gösteriyor ama plan, satın alınmış rezervasyonlardan kuruluyor. P2-A-021 arayüzün "2009'dan kalma" göründüğünü yazıyor. P1-R044 ise Pro aboneliğini bir AI aracıyla değiştirip iptal etmiş. Pro $49/yıl.

**Mindtrip.** En güçlü yanı ücretsiz olması ve tercihleri hatırlaması. App Store'da uygulama içi satın alma yok, ana sayfa "tarzını öğrenen asistan" vaadi üzerine kurulu ([mindtrip.ai](https://mindtrip.ai/)). Zayıf yanı sadece iOS ve web'de olması. Sitede yalnızca App Store linki var, Google Play'de uygulama çıkmadı. Türkiye'de Android payı yüksek olduğu için bu önemli bir eksik. P2-A-050 gezi sırasında mobil uygulamanın "yavaş ve takılan" olduğunu yazıyor. [iOS ABD](https://apps.apple.com/us/app/mindtrip-ai-travel-assistant/id6503107567)'de 4.7, 906 puan.

**Layla.** En güçlü yanı arkasındaki şirket. Expedia Group Layla'yı 31 Temmuz 2026'da satın aldı ([Expedia IR](https://ir.expediagroup.com/news-and-events/news/news-details/2026/Expedia-Group-acquires-Layla-accelerating-its-AI-powered-trip-planning-and-booking-strategy/default.aspx)). Zayıf yanı iş modelinin karışık durması. Şartlarda "Ağustos 2026'dan beri Premium yeni aboneye sunulmuyor" yazıyor ve mevcut abonelikler yenilenmeyecek ([layla.ai/terms](https://layla.ai/terms), madde 16.1 ve 16.3). Buna rağmen ABD App Store sayfası hâlâ $9.99/ay ve $49.99/yıl fiyat gösteriyor. P2-A-057'de kullanıcı, sohbette doğru otelin söylendiğini ama plana işlenmediğini yazıyor. Kısacası Layla tüketici aboneliğini bıraktı ve rezervasyon odaklı bir ürüne dönüştü. Abonelikten ne kadar gelir elde ettiği bilinmiyor.

**Visit A City.** En güçlü yanı hazır şehir planları ve açılış saatleri. RotaGo'nun "1. gün planı" fikrine en yakın küresel ürün. Puanları da yüksek: [iOS ABD](https://apps.apple.com/us/app/visit-a-city/id985996026) 4.8 (14.843), [Play ABD](https://play.google.com/store/apps/details?id=com.visitacity.visitacityapp) 4.8 (20.288). Açılış saatleri ve hazır rota vaadi App Store sürüm notunda yazıyor. Zayıf yanı planın esnek olmaması. P2-A-069 (2019 tarihli forum yazısı) önerilen ziyaret sürelerini fazla uzun bulup Google Maps ve Citymapper'a geçmiş. P2-A-066 ise planını öğrenirken 3 kez yanlışlıkla silmiş. Premium içerik $4.99 ve $49.99, mağazada hangi döneme ait olduğu yazmıyor.

**Piri Guide.** En güçlü yanı yerli marka olması ve lisanslı rehberlerin hikâye anlattığı sesli turlar. [iOS TR](https://apps.apple.com/tr/app/travel-guide-planner-piri/id1095698831)'de 4.6 puanı var (2.575 puan). Zayıf yanları ise belirgin:
- Android'de puan çok düşük: [Play TR](https://play.google.com/store/apps/details?id=com.poilabs.piri)'de 3.4. 2.412 puanın 810'u 1 yıldız.
- Fiyat yapısı karmaşık. TR App Store'da 10 ayrı satın alma var: ₺59,99'luk tekil turdan ₺1.299,99/yıl'lık pakete kadar.
- P1-R123 aboneliği iptal edemediğini yazıyor.
- iOS sürümü 11 Mart 2026'dan beri güncellenmemiş.

**TripShape.** RotaGo'ya en yakın rakip: Türkiye odaklı AI planlayıcı, tercihleri kaydırma (swipe) ile alıyor ([tripshapeapp.com](https://tripshapeapp.com/)). En güçlü yanı geliştirme hızı. 4 Kasım 2026'daki v3.0.1'de adım adım navigasyon, canlı trafik, çevrimdışı rota ve 10 günlük renkli plan geldi. Zayıf yanı fiyatı. Haftalık abonelik ₺79,99 ile ₺149,99 arasında, yıllık ₺799,99 ile ₺1.499,99 arasında. Tek bir gezi için kullanan biri bunu pahalı bulabilir. Puan sayısı da düşük (kullanıcı sayısı bilinmiyor): [iOS TR](https://apps.apple.com/tr/app/tripshape-ai-travel-planning/id6752625096)'de 319 puan, [Play TR](https://play.google.com/store/apps/details?id=com.tripshapeapp.tripshape)'de 665 puan. Şirket Londra adresli bir "TripShape Ltd". Ürün Türkiye odaklı ama şirketin Türk olduğu doğrulanmadı.

**GeziBilen.** En güçlü yanı tek seferlik ödeme seçeneği. Tek rota ₺29,99'a satılıyor ([App Store TR](https://apps.apple.com/tr/app/gezibilen-turkey-travel-guide/id1543646633)). Türkiye'de tek gezi için fiyat örneği olarak işe yarar. Kaç kişinin aldığı ise bilinmiyor. Zayıf yanı kişiselleştirmenin olmaması, ürün hazır rota satıyor. [Play TR](https://play.google.com/store/apps/details?id=com.bilenbilisim.gezbi)'de 591 puanın 208'i 1 yıldız. Android sürümü 21 Ocak 2026'dan beri güncellenmemiş. iOS ise 10 Aralık 2026'da "tamamen yenilendi" (v3.0.0).

**Wonderplan.** En güçlü yanı girişinin kolay olması. Kayıt istemiyor, tek sayfada en az 7 soru soruyor (yer, tarih, gün sayısı, bütçe, kiminle, aktiviteler, yemek tercihi) ([wonderplan.ai/trip-planner](https://wonderplan.ai/trip-planner)). RotaGo'nun soru akışı da benzer bir yerden başlıyor. Zayıf yanı görünür bir gelir modelinin olmaması. SSS'de ücretsiz olduğu, ama "şimdilik" ücretsiz olduğu yazıyor. Mobil uygulama da yok.

**TripHobo.** Görünen güçlü yanı eski içerik arşivi. Şehir ve hazır rota sayfaları hâlâ yayında (arama trafiği doğrulanmadı) ([triphobo.com](https://www.triphobo.com/)). Zayıf yanları:
- Mobil uygulama 28 Ağustos 2016'da Google Play'den kaldırıldı ([AppBrain](https://www.appbrain.com/app/trip-plans-triphobo/com.joguru.triphobo)).
- Site kararsız: son 30 günde %91,7 erişilebilirlik ve 8 kesinti var ([SaaSHub](https://www.saashub.com/triphobo-status)).

## 3. Kazananlar / zorlananlar

**Kazananlar**
- **Wanderlog ve TripIt.** İkisi de geniş bir ücretsiz katman veriyor ve parayı kullanıcıyı rahatlatan özelliklerden alıyor (çevrimdışı erişim, uyarılar). Mağazalarda 4.7 ile 4.9 arası puanları ve on binlerce, TripIt'te yüz binlerce puanı var. İki üründe de ücretsiz kullanıcı cezalandırılmıyor.
- **Visit A City.** 2015'ten beri ayakta. Hazır plan ve saat bilgisi satıyor. Puanları yüksek (iOS ABD 4.8, Play ABD 4.8).
- **Layla.** Bir çıkış örneği. Expedia satın aldı, ama tüketici aboneliği bırakıldı ([layla.ai/terms](https://layla.ai/terms)). RotaGo için olası ders (kanıtlanmış değil): yalnızca AI plan metni için abonelik satmak zor olabilir.

**Zorlananlar**
- **TripHobo (güçlü kanıt).** Üç ayrı kanıt var:
  - Android uygulaması 2016'da mağazadan kaldırıldı. Son güncellemesi 21 Ağustos 2015 ([AppBrain](https://www.appbrain.com/app/trip-plans-triphobo/com.joguru.triphobo)).
  - Son 30 günde %91,7 erişilebilirlik ve 8 kesinti ([SaaSHub](https://www.saashub.com/triphobo-status)).
  - Ana sayfadaki en yeni kullanıcı yorumu 2021 tarihli ([triphobo.com](https://www.triphobo.com/)).
- **Wonderplan (orta kanıt, "durgun").** Site çalışıyor, SaaSHub 30 günde %100 erişilebilirlik gösteriyor ([SaaSHub](https://www.saashub.com/wonderplan-status)). Ama:
  - Ürün için yayımlanmış sürüm notu yok.
  - En yeni blog yazısı 6 Şubat 2026 tarihli, yani 10 aydır içerik eklenmemiş ([wonderplan.ai/blog](https://wonderplan.ai/blog)).
  - Görünür bir gelir modeli yok, SSS "şimdilik ücretsiz" diyor.
  - Mobil uygulama yok.

  Bu bir kapanış kanıtı değil. Daha doğru tarif: görünür güncelleme sinyali az olan ürün.
- **Ek sinyaller (zorlanan sayılmadı):**
  - Piri Guide: iOS 9 aydır güncellenmedi, Play TR puanlarının %34'ü 1 yıldız.
  - GeziBilen: Android 11 aydır güncellenmedi, Play TR puanlarının %35'i 1 yıldız. Buna karşılık iOS sürümü yeni yenilendi.

## 4. Uygulama dışı alternatifler

Gerçek rakip çoğu zaman başka bir uygulama değil, insanların zaten kullandığı ücretsiz araçlar. Aşağıdaki Review_ID'ler `docs/research/ham/verified-user-reviews.csv` dosyasındandır.

- **Google Sheets / Excel.** Kullanıcı tam kontrol istiyor, para ödemiyor, alışkanlığı var.
  - P2-B-046: yıllardır çok sekmeli Sheets kullanıyor, "neden değiştireyim?" diyor.
  - P2-B-047: günü 2 saatlik bloklar halinde Sheets'te planlıyor, telefonda açıp bakıyor.
  - P1-R001: Wanderlog'u bırakıp Sheets + Maps'e geri dönmüş.
  - P1-R030: tersine, Excel'den Wanderlog'a geçmiş, sebebi masrafı arkadaşlarla bölmek.
- **Google Maps.** Çoğu telefonda zaten yüklü geliyor. Yorum setinde en çok anılan alternatif bu.
  - Kaydedilen yerler bir süre sonra karışıyor. P2-B-055 "aranamayan dağınık bir harita", P2-B-067 "neden kaydettiğini unutuyorsun" diyor.
  - P2-B-065: "Notion fazla, yeri hemen Maps'e pinle geç."
  - P2-A-069: Visit A City kullanıcısı haritayı zayıf bulup Maps'e geçmiş.
- **ChatGPT / Gemini.** Kurulum gerektirmiyor, hızlı fikir veriyor. Ama güvenilmiyor:
  - P2-B-033: AI'ı sadece ilham için kullanıyor. Sebebi, bir iş arkadaşının AI'ın verdiği bisiklet rotasını izleyip ormanda kaybolması.
  - P2-B-036: AI planı "internetin ortalaması" gibi geldiği için baştan yapmış.
  - P1-R116: rotayı haftalarca AI olmadan elle doğrulamış.

  Gemini için yorum setinde ayrı bir kanıt bulunamadı.
- **Notion.** Tekrar kullanılabilir şablon ve tam özelleştirme sunuyor. P2-B-051 ücretsiz Notion şablonuyla tüm planı tek yerde tutuyor. Kurulumu ağır, P2-B-065 "fazla" buluyor.
- **Instagram / TikTok.** Keşif burada başlıyor ama kayıtlar planlamaya dönüşmüyor.
  - P2-B-057: plana başladığında kaydedilenler klasörü "işe yaramıyor".
  - P2-B-069: haritası ve kategorisi olmadığı için kaydettiği TikTok'ların yarısını kaybediyor.
  - P2-B-060: bulduğu yerleri elle Google Maps listelerine taşıyor.
- **YouTube, gezi blogları, seyahat acenteleri.** İnsanların bunları neden kullandığına dair yorum setinde ya da bu oturumda doğrulanmış bir kaynak yok. Tahmin: YouTube ve bloglar yeri önceden görmek ve "yerel tavsiye" için, acenteler de tüm sorumluluğu devretmek için kullanılıyor. Bu bir tahmin, kaynağı yok.

RotaGo için çıkan sonuç (yapay zekâ yorumu, yorum setine dayanıyor): asıl rakip, Sheets ile Maps'i birlikte kullanan kişi. Yorumlarda iki şikâyet öne çıkıyor. Biri yanlış saat ve ücret bilgisi (ChatGPT'ye duyulan güvensizlik), diğeri dağılan plan (Maps listelerinin karışması). RotaGo bu kişiyi kazanmak istiyorsa bu iki sorunu çözmesi gerekiyor.

## 5. Doğrulanamayanlar

- Web trafiği (Similarweb): 10 üründen 8'i için alınamadı (ücretsiz arama sınırı).
- Google Trends: "visit a city" genel bir ifade olduğu için Visit A City puanı uygulama dışı aramaları da içeriyor olabilir. Türkiye ürünleri (Piri Guide, GeziBilen, TripShape) ölçülemeyecek kadar düşük.
- Onboarding adım sayısı: 4 mobil uygulama için akış geçilmedi. Wonderplan'da sayılan "en az 7 soru" yalnızca görünen kısım.
- Deneme ve yenileme süreleri:
  - TripIt'te "Start Free Trial" butonu var ama süresi sayfada yazmıyor. Wayback Machine'deki 10 Aralık 2025 kopyasında "30 günlük ücretsiz deneme, sonra yılda $49" yazıyor; bugünkü sayfada süre yazmıyor.
  - Wanderlog'un deneme süresi doğrulanmadı.
- Ülke bilgisi: Wanderlog, TripIt, Mindtrip, Visit A City, Wonderplan ve TripHobo'nun şirket ülkesi doğrulanmadı.
- Visit A City Premium fiyatlarının ($4.99 / $49.99) hangi döneme ait olduğu belli değil.
- TripShape'in Google Play'deki son güncelleme tarihi alınamadı.
- Ücretsiz katman ayrıntıları: Piri, GeziBilen ve TripShape'in ücretsiz katmanda tam olarak neyi açık bıraktığı mağaza sayfalarında yazmıyor.
- Mindtrip'in gelir modeli: "How We Make Money" sayfası okunmadı.
- Review_ID alıntıları proje yorum setinden alındı. Bu oturumda kaynak linkleri tek tek yeniden açılmadı.
- Paketteki şu iddialar doğrulanmadı ve bu dosyada kullanılmadı:
  - "Gezginlerin %69'u ilhamı sosyal medyadan alıyor"
  - Mindtrip "11M+ POI"
  - Wanderlog "agresif pop-up / 100+ ipucu"
  - TripHobo "FY25 gelir -%10, 7 çalışan"
  - Wonderplan "2026 testlerinde Roma/Londra üretimi çöktü"
