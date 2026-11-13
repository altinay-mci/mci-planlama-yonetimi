# Özel ürün yarı mamul ve Blank seçimi, ürün tarihleri

10 Kasım 2026 — Uygulandı.

## Netleşen özel ürün kuralı

Planlama, özel ürünün reçetesini oluştururken her aşama için bağımsız seçim yapar: **Mikro’dan seç** veya **Ürüne özel oluştur**. Yeni yarı mamul kodu tam özel ürün kodu + `-YM`; yeni Blank kodu tam özel ürün kodu + `-BL` olur. Soğutma ve sol diş ekleri korunur: `1111111111-ICAR-L-YM` ve `1111111111-ICAR-L-BL`. Article veya aile kısa kodu türetilmez.

Özel ürün listesinden **Reçetelerini oluştur** düğmesine basın. İki listede kod/isim araması ve sayfalama vardır. Uygun kart bulunmuyorsa Ürüne özel oluştur seçilir. Seçimleri önizleyip onaylayınca 1 mamul → 1 yarı mamul → 1 Blank bağlantısı kaydedilir. Ardından aynı ERP penceresinde eksik ham madde reçetesi ve rotalar tamamlanır.

Bir yarı mamulün kaynakta tek uygun Blank bağlantısı varsa otomatik seçilir. Bilinen kaynak bağlantısıyla çelişen Blank seçimi reddedilir. Yerelde mevcut yarı mamul reçetesi varsa farklı Blank veya miktarla üzerine yazılmaz. Aynı fiziksel kart başka mamulde de kullanılıyorsa o kart yeniden oluşturulmaz; mevcut reçete/rota korunur. Farklı stok kartlarına otomatik ortak rota şablonu yayılımı yoktur.

## Mikro seçim kataloğu

MikroDesktop_SBACNC test kopyası yalnız SELECT ile okundu. Aktif/iptal olmayan stok cinsi 3 kayıtlarından 3.680 yarı mamul ve 190 Blank yerel seçim kataloğuna alındı. Blank ayrımı kodda `-BL-` / sonda `-BL` veya stok adında Blank ifadesiyle yapıldı; kalan cins 3 kartları yarı mamul listesinde gösterilir. Kaynaktaki asıl reçetelerin 3.160 Blank bağlantısı (1 adet / 1 adet) seçime yardımcı metadata olarak saklandı.

Katalog canlı Mikro sorgusu değildir; okuma tarihi ve kaynak yerel kayıtta saklanır. Liste bir sonraki kontrollü okuma/içe alma ile yenilenir. Bazı eski kaynak kartlarının stok adı veya birimi boştur: ad boşsa açıkça belirtilir; ADET birimi olmayan kayıt seçimde pasiftir. Kaynak değerler uydurulmadı veya düzeltilmedi.

Seçim yalnız ilgili stok kartını ve yerel reçete bağlantısını kurar. Kaynaktaki bütün reçete/rota/sarf verilerini otomatik aktarma yapılmaz. Mevcut yerel kartın verisi korunur, yeni seçilen kartın eksik işlemleri kullanıcı tarafından tamamlanır. Mikro’ya kart, reçete veya rota yazılmaz.

ProductionExternalStock tablosu yeni migration ile eklendi. Mevcut operasyon/iş merkezi referans tablosu değiştirilmedi. Kaynak dışa alma: scripts/export-mikro-special-catalog-readonly.ps1. Yerel katalog içe alma: scripts/import-mikro-special-catalog.mjs --apply. İçe alma öncesi COPY_ONLY/CHECKSUM yedeği alındı; yol .local/mikro-special-catalog-import.json içindedir. Ürün, üretim kartı, reçete, rota ve bağlantı tablolarının içeriklerinin korunduğu transaction içinde doğrulandı.

İlk katalog yazma denemesi operasyon referans tablosundaki tür kısıtına takılıp transaction ile geri alındı. Son uygulama ayrı ProductionExternalStock tablosunu kullanır; tür kısıtı gevşetilmedi.

## Ürün tarihleri

Ürün kütüphanesinin en soluna Oluşturma tarihi ve Güncelleme tarihi eklendi. API’deki mevcut createdAt/updatedAt değerleri tarih+saat olarak Europe/Istanbul saat diliminde gösterilir. Bunlar ürün kaydı tarihleridir; ayrı reçete/rota satırı güncelleme tarihi değildir. Geçmiş kayıtların tarihleri yeniden atanmadı. Yükleme satırı sekiz sütunu kapsar; dar ekranlarda tablo yatay kaydırılır.

## Kontroller

- TypeScript/üretim derlemesi ve 40 arayüz/model testi geçti.
- İzole SQL testleri: yeni/yeni, mevcut/mevcut, yeni yarı mamul/mevcut Blank, mevcut yarı mamul/yeni Blank; tam kod ekleri; aynı fiziksel karta yeniden bağlanma; eski reçete ve rotanın korunması; yanlış Blank, eski önizleme ve yetkisiz rol reddi; tekrar gönderim koruması geçti.
- HTTP: yerel Mikro listeleri, özel ürün önizlemesi, Ar-Ge yazma engeli, ürün tarihleri ve önceki uçlar geçti. Pilot üzerinde özel ürün reçetesi oluşturulmadı.
- Yerel ağ HTTPS/oturum/yetki/CSRF kontrolleri geçti. Mikro verisi değiştirilmedi.
- Tarayıcıda görsel doğrulama yapılmadı. Ctrl+F5 ile yenileyip ekip kontrolü yapılabilir.

## Sonraki entegrasyon kontrolü

Kaynakta Blank ve yarı mamul stok cinsi aynı (3). Mevcut genel aktarım taslağının stok cinsi/birim eşlemeleri gerçek gönderimden önce ayrıca doğrulanmalıdır; bu çalışmada Mikro aktarımı açılmadı.
