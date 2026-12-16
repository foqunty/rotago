# RotaGo yol haritası

> **Taslak — yapay zekâ.** Bu dosya yapay zekâ ile hazırlandı; Sedat kendi cümleleriyle yeniden yazmalı ve sunumda açıklayabilmeli.

Araştırma kararlarına dayanır: [docs/pazar-raporu.md](docs/pazar-raporu.md) §4.

## Demo öncesi (20.12)
- [ ] Sedat: T1–T4 dokümanlarını kendi sesiyle yeniden yazmak, kişisel okuma notları ([docs/nexa-compliance.md](docs/nexa-compliance.md))
- [ ] Canlı link (deploy, onay bekliyor)
- [ ] T10 paywall deneyi sonucunu README'ye yazmak
- [ ] Fiyatı paywall'dan önce de görünür yapmak (kanıt: T3, Wanderlog/Roadtrippers açık fiyat; yorumlarda erken paywall şikâyeti)

## Sonraki adımlar (araştırmadan çıkan)
- [x] **Reality Check:** gezi planında her doğrulanmış durakta saat kaynağı ve kontrol tarihi (54b4f29). Yer sayfalarında zaten vardı. Kanıt: 30 YZ/hatalı bilgi şikâyeti
- [~] **Today Mode:** gezi günü bugünü kendiliğinden açıyor, "Sıradaki" durağı işaretliyor (54b4f29). Çevrimdışı okuma eklendi: açılan plan internetsiz de görünüyor (ed4fae0, Playwright ile denendi). Kanıt: seyahatte erişim kaybı yorumları
- [x] **Smart Replace / Saved Places:** tek dokunuşla durak değiştirme (29 düzenleme/veri kaybı şikâyeti)
- [ ] **Smart Transportation:** gerçek rota motoru. Şu an kuş uçuşu × 1,3 tahmini kullanılıyor
- [ ] **Student Mode:** öğrenci fiyatı. Önce T5 görüşmeleriyle ihtiyacı doğrulamak gerekiyor

## Strateji revizyonu: yerel mod ve Türkiye geneli (16.12)
- [x] **Bugün ne yapsak? (/local):** 5 soru: nerede, kiminle, ne, bütçe, süre. Ücretsiz, hesap yok, otel sorusu yok. Süre 30 dakika ile hafta sonu arası seçiliyor
- [x] **Kategori listesi:** 35 kategori, 5 grup (yemek, eğlence, doğa, kültür, konaklama). Seçilmeyen kategori plana girmez; müze yalnızca seçilirse çıkar (`src/lib/taxonomy.ts`)
- [x] **81 il:** veri OpenStreetMap'ten il sınırına göre çekiliyor (ISO kodu TR-01…TR-81). Kodda şehir listesi ya da koordinat yok
- [x] **İl verisi (81 il, 16.12):** Overpass sunucuları 16.12'de saatlerce çöktü (504, bağlantı reddi, 180 sn zaman aşımı). Veri bunun yerine Geofabrik'in Türkiye OSM dosyasından (`turkey-latest.osm.pbf`, 657 MB, 16.12 tarihli) osmium ile çıkarıldı: `npm run places:pbf -- turkey.osm.pbf`. 81 dosya, toplam 5,2 MB, il başına 15 (Iğdır, Bingöl) ile 948 (İstanbul) arası yer, kategori başına en çok 40. `places:refresh` (Overpass) yedek olarak duruyor
- [x] **Doğrulanan 10 il (16.12, Playwright, yerel sunucu):** İstanbul, Gaziantep, Ankara, İzmir, Antalya, Trabzon, Diyarbakır, Eskişehir, Kayseri, Mardin. Her birinde "Planımı çıkar" ve "Bana sürpriz yap" gerçek plan verdi (2–4 durak, ~50 ms). Mardin "Kültür > Müze, Tarihi" ve Trabzon "Doğa" ayrıca denendi; 375 px mobilde taşma yok
- [ ] **Kalan 71 il:** dosyaları var ve API'den döndüğü görüldü, ama tarayıcıda tek tek denenmedi
- [ ] **Veri kalitesi:** OSM etiket hataları olduğu gibi geliyor (ör. Kayseri'de "park" etiketli bir veteriner kliniği). Az veri olan illerde (Iğdır, Bingöl: 15 yer) bazı kategoriler boş kalabilir
- [ ] **Veri kaynağı olmayanlar:** konser, festival, stand-up, atölye, VR. Ücretsiz ve güvenilir bir kaynak bulunamadı; uygulamada da öyle yazıyor
- [ ] **Ana sayfa niyet butonları:** Figma oturumu yapıyor; `/local?intent=…` adreslerine bağlanacak
- [ ] **Açılış saati:** OSM'de varsa gösteriliyor, "doğrulanmadı" etiketiyle. Saat dışı yerler henüz elenmiyor

## Bilinçli olarak yapılmayacaklar
- Abonelik, deneme ve otomatik yenileme (kanıt: iptal ve yenileme şikâyetleri)
- E-posta ile rezervasyon içe aktarma (rakiplerin en çok şikâyet aldığı alan)
- Önceden işaretli kutu, sahte geri sayım, kaydırınca açılan indirim penceresi
