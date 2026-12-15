# Oturum devir notu (15.12.2026)

Yeni bir Claude oturumu bu dosyayı okuyarak kaldığı yerden devam eder.

## Proje
RotaGo: NEXA Fellowship Week 7 ödevi. İstanbul için 18 soruluk akıştan kişisel gezi planı; 1. gün ücretsiz, tam plan iyzico sandbox ödemesiyle açılır. Ödev PDF'i: `~/Downloads/NEXA_Week_7_Tasks.pdf`.
Tarihler: Perşembe 17.12 link WhatsApp grubuna, **Cuma 18.12 18.00 teslim**, **Pazar 20.12 18.00 canlı demo**.

## Yığın
Next.js 16 (App Router) + React 19 + Tailwind 4 + TypeScript + zod + iyzipay + leaflet + vitest + Supabase (@supabase/supabase-js).
- Çalıştır: `npm run dev` · Test: `npx vitest run` · Gerçek DB testi: `npm run test:db` · Build: `npm run build`
- Veri: `.env.local` içinde Supabase anahtarları varsa Supabase, yoksa (yalnız geliştirmede) `.data/db.json`.
- Supabase projesi: ref `ddmfzdxxmmnfnsbxjxxr` (Londra). Şema: `supabase/migrations/20261215000000_init.sql` (uygulandı; 5 tablo, RLS açık, politika yok, yalnız sunucu `SUPABASE_SECRET_KEY` ile erişir; `grant_order`, `delete_owner` fonksiyonları).
- Yerel veri Supabase'e bir kez aktarıldı (`npm run db:import`), tekrar çalıştırma: olayları çift ekler.

## Bu oturumda yapılanlar (git log'da)
Doğa paleti, TR/EN dil seçeneği, motor metinlerinin İngilizcesi, Supabase deposu, T10 paywall A/B deneyi (A toplam fiyat, B kilitli gün başına fiyat; `/stats`'ta tablo), mobilde yüzen cam dock, masaüstünde yüzen hap başlık, unslop incelemesi (`.unslop-anything/visits/`).

## Sıradaki işler
1. Figma eklentisi kuruldu (hesapta açık). Yeni oturumda `/mcp` ile Figma'ya giriş yap; ücretsiz UI kitlerinden mobil ve masaüstü tasarımı uygula (marka renkleri ve kalkış tahtası / vapur bileti imzası korunmalı).
2. Unslop incelemesinin 5 belirgin bulgusu (17/24): form kutusu kenar kontrastı, durak seçimi klavyeyle, tekrar eden "bilinmiyor" etiketleri, İngilizce modda Türkçe kalan sayfalar (Keşfet, mekan, Kaydedilenler, KVKK), ana sayfa başlığı.
3. Vercel'e deploy (kullanıcı onayı ve hesabı gerekir), sonra iyzico panelinde webhook URL'si (onay gerekir) ve kullanıcının entegrasyon@iyzico.com'a V3 imza e-postası.
4. Kullanıcının kendi yazması gerekenler (uydurulmaz): docs/okuma/, rakip tablosu, funnel sökümü, pazar raporu, konumlandırma + 5 görüşme, README'deki T6 gerekçesi ve T10 sonucu, 10 gerçek kullanıcı, Kaan'la kırma testi, demo videosu.

## Kurallar
- Gizli anahtarları sohbete, repoya, Codex'e verme; `.env.local` değerlerini yazdırma (yalnız anahtar adları).
- Gerçek kart / para yok; yalnız iyzico sandbox test kartı.
- Bilinmeyen değer "bilinmiyor", tahmin "tahmin"; veri uydurma.
- Commit: `git -c user.name=RotaGo -c user.email=dev@rotago.local commit`, imza satırı yok.
- Kullanıcıyla Türkçe konuş.
