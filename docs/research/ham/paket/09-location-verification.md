# 09 — Mekan Keşfi, Güven Mimarisi ve Yasal Veri Doğrulama Sistemi

**Erişim Tarihi:** 15 Aralık 2026

## 1. Gezginler Mekanları Nasıl Keşfediyor ve Neden Güvenmiyor?

Kullanıcı yorumları (`P2-B-008`, `P2-B-033`–`B-040`, `P2-B-057`–`B-069`) keşif ile doğrulama arasında derin bir kopukluk olduğunu gösteriyor:
- **İlham kaynakları:** Instagram Reels, TikTok (%3,0–3,5 etkileşimle Gen Z lideri), YouTube ve arkadaş önerileri.
- **Doğrulama kaynakları:** Google Maps canlı saatleri/son yorumları ve resmi müze siteleri (`muze.gov.tr`).
- **Güven kırıcılar:** Wanderlog'un Korfu'da 10 € olan 5 müzeyi "ücretsiz" göstermesi (`P2-B-008`), İstanbul testinde Ayasofya'yı hâlâ "ücretsiz müze" yazması ([AITravel.tools](https://aitravel.tools/best-ai-trip-planner/)) ve ChatGPT'nin kapalı günleri atlaması (`P2-B-038`).

## 2. İdeal RotaGo Mekan Detay Ekranı — Bilgi Hiyerarşisi

| Görünürlük Katmanı | Gösterilecek Bilgiler | Neden Bu Katmanda? |
|---|---|---|
| **Hemen Görünmeli (Kart Üstü)** | Gerçek fotoğraf (Wikimedia/lisanslı), Mekan adı & Semt, **Bugün Açık/Kapalı + Son Giriş Saati**, **Senin Tarifen (Öğrenci / TC / Yabancı TL)**, MüzeKart geçerlilik rozeti, **Doğrulama Tarihi + Kaynak Rozeti**, "Neden Önerdik?" tek satır, **"Yol Tarifi"** & **"Kaydet"** | Kullanıcının 3 saniyede "Buraya şimdi gidebilir miyim ve bana kaça mal olur?" kararını vermesi için. |
| **Tek Dokunuşta Açılmalı (Detay Ekranı)** | Ortalama ziyaret süresi, en sakin saat/kalabalık uyarısı, resmi web/bilet linki (`muze.gov.tr`), toplu taşıma tarifi (Vapur/Marmaray/Tramvay), yürüyüş mesafesi ve **yokuş/erişilebilirlik** bilgisi, yakınındaki ekonomik yemek (Kent Lokantası/esnaf) | Ziyaret kararını kesinleştirmek ve sürpriz kuyruk/yokuş engellemek için. |
| **İsteğe Bağlı Detay (Alt Sekme)** | Kısa tarihçe/bağlam (YZ özet etiketiyle), tuvalet/dinlenme notu, giriş kapısı ipucu (ör. Topkapı Harem ek bileti), **"Hata Bildir"** butonu | Ekranı boğmadan derinlik sağlamak için. |
| **Gereksiz / Gizlenmeli** | Uzun ansiklopedik paragraflar, doğrulanmamış 3. parti tur reklamları, karmaşık ham koordinatlar | Bilişsel yükü ve güven kaybını önlemek için. |

## 3. Şeffaf 5 Katmanlı Veri Doğrulama Rozet Sistemi

RotaGo hiçbir tahmini veya YZ metnini "resmi gerçek" gibi sunmamalıdır:
1. **Resmi Doğrulandı (Yeşil Kalkan):** `muze.gov.tr`, `istanbulkart.istanbul`, `ibb.istanbul` gibi birincil kaynaklardan teyit edilen saat, kapalı gün ve fiyatlar (*"Son doğrulama: 15 Ara 2026 — Kaynak: muze.gov.tr"*).
2. **Topluluk Bildirdi (Mavi Rozet):** Kullanıcıların "Kapalı/Fiyat Değişti" bildirimiyle güncellenip moderasyondan geçen notlar.
3. **Tahmini Bilgi (Gri Etiket):** Ortalama ziyaret süresi, tahmini yemek bütçesi veya kalabalık yoğunluğu.
4. **YZ Açıklaması (İnce Etiket):** Mekan özet metni veya kişiselleştirilmiş öneri gerekçesi (asla fiyat/saat için kullanılmaz!).
5. **Bilinmiyor (Şeffaf Boşluk):** Doğrulanmamış bir ücret veya saat varsa asla uydurulmaz; *"Resmi fiyat teyit edilmedi — Resmi siteye bak"* gösterilir.

## 4. Yasal Olarak Kullanılabilir Açık Veri Kaynakları ve Atıf Kuralları

| Veri Kaynağı | Lisans | Zorunlu Atıf / Yasal Kural | RotaGo Kullanımı |
|---|---|---|---|
| **Overture Maps Places** | CDLA Permissive 2.0 ([Docs](https://docs.overturemaps.org/attribution/)) | Paylaşım zorunluluğu (share-alike) yok; ticari kullanım serbest | Supabase/PostGIS ticari POI omurgası |
| **Foursquare OS Places** | Apache 2.0 ([Hugging Face](https://huggingface.co/datasets/foursquare/fsq-os-places)) | Ticari kullanım serbest (gated HF erişim onayı gerekir) | Zengin İstanbul kategori & POI havuzu |
| **Wikidata** | CC0 Kamu Malı ([Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)) | Atıf zorunluluğu yok | Çok dilli (TR/EN) mekan adları & bağlantılar |
| **Wikimedia Commons** | CC0 / CC-BY / CC-BY-SA ([Reusing](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)) | Her fotoğrafın altında yazar + lisans linki zorunlu | Yasal, yüksek kaliteli İstanbul mekan fotoğrafları |
| **OpenStreetMap** | ODbL 1.0 ([Copyright](https://www.openstreetmap.org/copyright)) | `© OpenStreetMap contributors` + lisans linki; özel kullanıcı verisini mantıksal ayır | Taban harita (PMTiles) ve yürüyüş geometrisi |
| **muze.gov.tr & İBB** | Kamu / Kurumsal Telif | **Scraping yapma!** Temel olgusal saat/ücretleri manuel doğrula ve resmi sayfaya derin bağlantı ver | İstanbul resmi tarife ve kapalı gün kural tablosu |
