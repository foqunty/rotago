> **Taslak — yapay zekâ çalışma notu.** Bu dosya Sedat'ın kişisel okuması değildir. NEXA kuralı: "AI özeti okumak sayılmaz." Aşağıdaki 5 satırlık kişisel not Sedat tarafından doküman okunduktan sonra kendi cümleleriyle doldurulacak.

# Sunum hazırlığı: mentörün sorabileceği sorular
Her doküman için iki olası soru ve kaynağın söylediğine dayanan kısa cevaplar. Cevaplar taslak. Sedat dokümanı okuduktan sonra kendi cümleleriyle düzeltmeli.

## O1: State of Subscription Apps 2026
**S: Bu rapordaki rakamlar RotaGo için geçerli mi?**
C: Doğrudan değil. Methodology bölümüne göre veri, RevenueCat kullanan 115.000'den fazla uygulamadan geliyor ve metrikler abonelik ile deneme üzerine kurulu. RotaGo abonelik ve deneme süresi olmayan, tek seferlik ödemeli bir web uygulaması. Rapor bağlam için kullanılabilir, hedef rakam olarak kullanılamaz.

**S: Hard paywall daha iyi dönüşüm veriyorsa neden 1. gün ücretsiz?**
C: Key insights'a ve "Day 35 download-to-paid" bölümüne göre hard paywall 35. günde %10,7, freemium %2,1 dönüşüm veriyor. Ama aynı bölüm bir yıl sonra retention'ın neredeyse aynı olduğunu söylüyor. RotaGo'nun ücretsiz 1. günü klasik freemium değil, ödemeden önce sonucun bir parçasını gösteren bir önizleme. Bu tercihin işe yarayıp yaramadığı rapordan değil, RotaGo'nun kendi ödeme oranından anlaşılmalı.

## O2: Noom onboarding akışı
**S: Noom'un akışı 113 ekran. RotaGo'nun 18 sorusu yeterli mi?**
C: Yazıya göre Noom'da uzunluk her sorunun sonuca bağlanmasıyla işe yarıyor, uzunluğun kendisi amaç değil. RotaGo için doğru ölçüt soru sayısı değil, her sorunun planı değiştirip değiştirmediği ve hangi soruda kullanıcı kaybedildiği.

**S: Noom'un hangi taktiğini almayacaksın?**
C: Ödeme adımındaki 15 dakikalık geri sayım ve her cevapta aynı olan "kişisel" mesajlar. Yazar da bazı kişiselleştirmelerin gerçek olmadığını kabul ediyor. Bunlar RotaGo'nun dürüst etiket ilkesiyle çelişir ve O4'teki fake urgency tanımına yakındır.

## O3: Konumlandırma (April Dunford)
**S: RotaGo'nun rakibi kim?**
C: Yazar ilk adımın rakip alternatifleri bulmak olduğunu, bunun da "ürün olmasaydı müşteri ne yapardı?" sorusuyla yapıldığını söylüyor. Cevap çoğu zaman mevcut yöntem, yani hiçbir şey yapmamak. RotaGo için bu, kullanıcının bugün kendi başına plan yapma yolu. Bunun ne olduğu kullanıcı görüşmeleriyle doğrulanmalı.

**S: Konumlandırma ile slogan arasındaki fark ne?**
C: Yazara göre konumlandırma mesaj, slogan veya marka hikâyesi değil. Ürünün, belirli bir müşteri grubunun çok önemsediği bir şeyde nasıl lider olduğunu tanımlıyor ve kategori seçimiyle müşterinin varsayımlarını belirliyor. Slogan bu kararın sonradan yazılmış hali.

## O4: Aldatıcı tasarım türleri
**S: Paywall A/B testi aldatıcı tasarıma kayabilir mi?**
C: Kayabilir. Sayfadaki tanımlara göre en yakın riskler hidden costs (toplam tutarın geç gösterilmesi) ve comparison prevention (fiyatın anlaşılmasının zorlaştırılması). Her varyantta toplam tutar ödeme adımından önce aynı açıklıkta görünmeli.

**S: RotaGo hangi kalıpları tasarım düzeyinde önlüyor?**
C: Abonelik olmadığı için hidden subscription ve hard to cancel türleri ortadan kalkıyor. KVKK onay kutusu önceden işaretli gelmezse preselection, "verimi sil" kolay bulunursa obstruction riski azalıyor. Bunların uygulamada gerçekten öyle olduğu ekran üzerinde gösterilmeli.

## O5: Stripe webhook'ları
**S: Neden ödeme dönüş sayfasına güvenmiyorsun da webhook bekliyorsun?**
C: Stripe dokümanına göre doğrulanmamış bir istekle saldırgan sahte sipariş tamamlatabilir veya erişim açtırabilir. Bu yüzden kilit, imzası doğrulanmış ödeme olayına bağlı olmalı ve bunun kodda gerçekten böyle olduğu kontrol edilmeli. Dönüş sayfası yalnızca bilgi göstermeli.

**S: Aynı ödeme olayı iki kez gelirse ne olur?**
C: Doküman, olayların birden fazla gelebileceğini, sıralarının garanti olmadığını ve işlenen olay kimliklerinin kaydedilmesini söylüyor. RotaGo'da ödeme veya olay kimliği tekil saklanırsa ikinci olay atlanır. Bu davranışın iyzico'da nasıl olduğu iyzico'nun kendi dokümanından kontrol edilmeli, çünkü bu not Stripe'a ait.

## O6: Kullanıcılarla konuşmak (YC)
**S: Kullanıcı görüşmesinde hangi soruları sormadın?**
C: Konuşmacının listesine göre "ürünümüzü kullanır mısın", "hangi özellikleri istersin", evet/hayır soruları ve aynı anda iki soru sorulmamalı. Bunlar yerine "bu işi bugün nasıl yapıyorsun, en zor kısmı ne" gibi sorular öneriliyor.

**S: Problemin para ödenecek kadar değerli olduğunu nereden biliyorsun?**
C: Konuşmacı üç işaret veriyor: insanlar bugün başka çözümlere para ödüyor mu, mevcut basit çözümlerden memnunlar mı, bu kitleye satmak kolay mı? RotaGo için bu sorular tek seferlik ödeme ve fiyat seviyesinin dayanağını sınar.

## S1: FunnelFox web2app kalıpları
**S: Bu yazıdaki uygulamalardan RotaGo'ya ne aldın?**
C: Yazıdaki ortak kalıp, ödeme ekranının kullanıcı sonucu gördükten sonra "hazır bir sonuca erişim" olarak sunulması. RotaGo'da bu zaten 1. günün ücretsiz gösterilmesiyle var. Sayaç, gizli indirim ve kullanıcıyı özel hissettiren doğrulanmamış oran mesajları alınmamalı. Yazı sayaçların gerçek bir süreye dayanıp dayanmadığını söylemiyor. Dayanmıyorsa O4'teki fake urgency tanımına girer.

**S: Bu kaynağa ne kadar güvenilir?**
C: Yazı bir funnel aracı şirketinin blogunda ve kendi demosuna çağrıyla bitiyor. İncelenen beş uygulamanın akışları anlatılıyor ama dönüşüm verisi verilmiyor. Bu yüzden öneriler test edilmemiş gözlem olarak ele alınmalı.

## S2: Web-to-app funnel quiz değildir
**S: RotaGo'nun soru akışı gereksiz sürtünme mi?**
C: Yazara göre quiz, kişiselleştirme gerektiğinde anlamlı, ürün basitse sürtünme. RotaGo'nun planı bu cevaplardan oluştuğu için quiz ürünün parçası. Yine de planı değiştirmeyen her soru yazarın tarif ettiği sürtünmedir ve çıkarılmalı.

**S: Quiz dışında hangi giriş yollarını düşündün?**
C: Yazı açılış sayfasından doğrudan ödemeye, e-posta dizisi, QR kodu ve blog yazısı gibi alternatifler sayıyor. RotaGo'da 1. gün ücretsiz olduğu için en uygulanabilir olanı daha kısa bir soru akışı varyantı. Bu, paywall testinden ayrı test edilmeli.

## S3: Rekabetçi kullanılabilirlik değerlendirmesi
**S: Rakiplerle nasıl karşılaştırma yapacaksın?**
C: Makale 2-4 rakip, her katılımcı için en fazla 2-3 ürün, değişen sıra ve tüm ürünlerde yapılabilen ortak görevler öneriyor. RotaGo için ortak görev "İstanbul için birkaç günlük plan çıkar" olabilir.

**S: Karşılaştırmanın amacı RotaGo'nun daha iyi olduğunu göstermek mi?**
C: Makaleye göre hayır. Amaç kazanan ilan etmek değil, kendi tasarımını geliştirmek. Kendinden daha iyi ürünleri de incelemek ve rakibi kopyalamak yerine geçmeyi hedeflemek öneriliyor.

## S4: OWASP yetkilendirme
**S: Hesap yokken bir planın kime ait olduğunu nasıl kontrol ediyorsun?**
C: Sahiplik misafir httpOnly cookie ile kuruluyor. Sayfa her istekte, o belirli nesne için ve sunucu tarafında erişim kontrolü yapılmasını istiyor. Yani plan okuma, kilitli günler ve "verimi sil" isteklerinin her birinde sunucu cookie sahipliğini kontrol etmeli.

**S: Plan kimliği URL'de görünüyorsa bu bir sorun mu?**
C: Sayfaya göre değiştirilebilir veya tahmin edilebilir kimlikler CWE-639 (IDOR) riski taşır ve kimliği rastgele yapmak tek başına yeterli değildir. Çözüm her istekte sahiplik kontrolü. Bu, başka bir cookie ile plan kimliği denenerek test edilmeli.

Kişisel okuma notları: 10/10 dolu (18.12, yapay zekâ taslağından, Sedat okuduğunu söyledi)
