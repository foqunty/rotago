> **Taslak — yapay zekâ.** Sedat kendi cümleleriyle gözden geçirmeli.

# 09 — Maliyet analizi

Kural: yalnız resmî sayfalarda okunan fiyatlar yazıldı. Her fiyatın yanında URL ve erişim tarihi var (**erişim tarihi: 16.12.2026**). Okunmayan şey "Bilinmiyor". Fiyatlar USD, vergi hariç (Vercel sayfası böyle diyor). Döviz kuru okunmadı; bu yüzden TL'ye çevrilmedi. Fiyatlar değişebilir; karar vermeden önce sayfayı yeniden aç.

Yapay zekâ (LLM/token) maliyeti: **yok**. Plan motoru deterministik, model çağrısı yok (`engine.ts`).

## Kaynaklar

| Kaynak | URL | Okunan |
|---|---|---|
| Vercel fiyatlar | https://vercel.com/pricing | Hobby 0 USD/ay; Pro 20 USD/ay (20 USD kullanım kredisi dahil); Enterprise özel. Pro'da geliştirici koltuğu 20 USD/ay. Hobby'de ek kullanım satın alınamaz |
| Vercel Hobby plan | https://vercel.com/docs/plans/hobby | Dahil kullanım: 100 GB Fast Data Transfer, 1M fonksiyon çağrısı, 4 saat aktif CPU, günde 100 deployment, çalışma günlüğü 1 saat |
| Vercel Hizmet Şartları, Bölüm 4 | https://vercel.com/legal/terms | "personal or non-commercial use" |
| Vercel adil kullanım | https://vercel.com/docs/limits/fair-use-guidelines | Hobby/Pro tipik kullanım kılavuzu; Pro aşımında kullanım başı fiyat (örn. 0,60 USD / 1M çağrı, aktif CPU saat başına 0,128 USD'den başlar) |
| Supabase fiyatlar | https://supabase.com/pricing | Free 0 USD; Pro 25 USD/ay'dan; Team 599 USD/ay'dan |
| Supabase yedekler | https://supabase.com/docs/guides/platform/backups | Pro 7 gün, Team 14 gün, Enterprise 30 gün günlük yedek; PITR ek paket |
| iyzico Sanal POS | https://www.iyzico.com/isim-icin/sanal-pos | "Başarılı işlem başına %4,29 + 0,25 TL", "aylık 20.000 TL üzeri satışlar için"; başlangıç ve aylık sabit ücret yok |

## Vercel Hobby ticari kullanıma izin veriyor mu?

Hizmet Şartları'nın 4. bölümü (16.12.2026'da okundu): Hobby planı yalnız "personal or non-commercial use" için kullanılabilir. RotaGo ödeme alıyor. Bu yüzden:

- **Gerçek (canlı) ödeme alınacaksa Vercel Pro (20 USD/ay) gerekir.** Bu belge hukuki görüş değildir; şartları Sedat okumalı.
- İyzico şu an **sandbox**. Sandbox demosunun "ticari" sayılıp sayılmayacağı hakkında hüküm vermiyoruz: **Bilinmiyor**. Şartların 4. bölümü ayrıca, Hobby projelerinin bildirimsiz kapatılabileceğini söylüyor.
- Hobby planı ayrıca Hobby takımına verilen içeriğin yapay zekâ eğitimi için kullanılabileceğini belirtiyor (şartlar, içerik bölümü). Plan içeriği kullanıcı verisi taşımadığı sürece düşük risk; yine de Sedat okumalı.

## Supabase

- **Free (0 USD):** 500 MB veritabanı, 5 GB egress, 1 GB dosya depolama, en fazla 2 aktif proje. **Free projeler 1 hafta etkinlik olmazsa duraklatılır.** Otomatik yedek belgelenmemiş ([06](06-reliability-and-recovery.md)). Demo için kabul edilebilir; canlı ödeme için riskli.
- **Pro (25 USD/ay'dan):** 8 GB disk, 250 GB egress, günlük yedek 7 gün, e-posta desteği. İlk Micro hesaplama örneği için 10 USD/ay kredi dahil (sayfa: "$10/mo in compute credits"). Aşımda GB başına fiyatlar sayfada.
- Supabase Auth kullanılmıyor, bu yüzden "aylık aktif kullanıcı" (MAU) ücreti RotaGo'ya uygulanmaz (kod: Auth yok).

## iyzico

- Sayfada (16.12.2026): başarılı işlem başına **%4,29 + 0,25 TL**, "aylık 20.000 TL üzeri satışlar için"; başlangıç ve aylık sabit ücret yok. Cümle, **kurumsal satıcı için özel teklif** çerçevesinde yazılmış.
- Sayfa "şirketim yok" için bireysel satıcı hesabı seçeneği de sunuyor; **bireysel satıcının oranı okunmadı: Bilinmiyor**. 20.000 TL altı aylık satış için oran: Bilinmiyor.
- Başvuru; web sitesinde gizlilik politikası, mesafeli satış sözleşmesi, teslimat/iade şartları ve iletişim bilgileri ister (sayfa). RotaGo'da gizlilik sayfası var; mesafeli satış sözleşmesi ve iade şartları sayfaları kodda **yok** (dosya listesinde yok). Başvuru öncesi bu eksik.
- Örnek hesap (yalnız yayımlanan oran uygulanırsa; **uygulanacağı bilinmiyor**): 100 TL'lik satışta 100 × 0,0429 + 0,25 = 4,54 TL; 140 TL'de 6,26 TL; 180 TL'de 7,97 TL (yuvarlandı). Fiyatlar [`packages.ts`](../../src/lib/packages.ts)'ten.
- Ödeme günü: haftalık muhasebe, 2 gün blokaj, sonraki Çarşamba (sayfa). Bu bir nakit akışı bilgisidir.

## OpenStreetMap

Veri ücretsiz, ODbL, atıf ("© OpenStreetMap katkıcıları") gerekiyor ve sitede gösteriliyor. Karo sunucusu (`tile.openstreetmap.org`) halka açık bir hizmettir; kullanım politikası bu belgede **okunmadı**. Yüksek trafikte ücretli karo sağlayıcısı gerekebilir: Bilinmiyor. Yeni Overpass sorguları da ücretsiz halka açık sunuculara gidiyor (kod yorumu: "keyless, free, adil kullanım"); trafikte kısıt riski var.

## Diğer kalemler (okunmadı)

Alan adı, e-posta, Web3Forms ücretsiz planı, hata izleme aracı, hukuki danışmanlık, muhasebe: **Bilinmiyor**.

## Senaryolar

Varsayımlar: kullanıcı başına istek sayısı, aktarılan veri, dönüşüm oranı ve veritabanı satır boyutu **ölçülmedi**. Bu yüzden kullanıma bağlı kalemlerin hesabı yapılamadı. Tablo yalnız **sabit tabanı** gösterir (okunan plan ücretleri).

| Senaryo | Varsayım | Vercel | Supabase | Sabit taban (USD/ay, vergi hariç) | Kullanıma bağlı kalem |
|---|---|---|---|---|---|
| Geliştirme | Yerel + hosted Supabase | Yok | Free (0) | 0 | — |
| Demo (onlarca kişi, sandbox) | Deploy edilirse; sandbox ödeme | Hobby (0) — ticari sayılıp sayılmayacağı Bilinmiyor | Free (0). Duraklama riski | 0 | Hobby dahil kullanım içinde kalıp kalmayacağı ölçülmedi |
| 100 MAU, canlı ödeme | Gerçek para | Pro (20) | Free (0) **riskli** ya da Pro (25) | 20 – 45 | Pro: 20 USD kredi içinde kalıp kalmayacağı Bilinmiyor |
| 1.000 MAU | Canlı ödeme | Pro (20) | Pro (25) | 45 | Kredi aşımı: Ölçülmedi |
| 10.000 MAU | Canlı ödeme | Pro (20) | Pro (25); compute büyütme gerekebilir (Small 15, Medium 60 — okunan fiyatlar) | 45 ve üzeri | Ölçülmedi. Veri aktarımında fotoğraflar (28,5 MB) etkili olabilir |
| 100.000 MAU | Canlı ödeme | Pro, kullanım aşımı | Pro + daha büyük compute ve disk | Bilinmiyor | Ölçülmedi. Bu aşamada gerçek yük testi şart |

iyzico komisyonu satış sayısına bağlı olduğundan sabit tabana eklenmedi.

## Ölçüm gerektiren sonraki adım

1. Deploy sonrası bir hafta Vercel Usage panelinden: fonksiyon çağrısı, aktif CPU, Fast Data Transfer.
2. Supabase panelinden: disk, egress, sorgu sayısı.
3. Gezi başına ortalama JSON boyutu (`trips.plan`) — şu an **Ölçülmedi**.
4. Bu üç veriyle MAU başına maliyeti hesapla; o zaman bu tabloyu doldur.
