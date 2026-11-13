# Ham madde kartlarının yerel test aktarımı

8 Kasım 2026. Kullanıcı, yedek test veritabanındaki ham maddelerin uygulamaya alınmasını istedi. Genel HSS/PM eşlemesini onaylamadı; **her Blank için ham madde ve kg/adet miktarını Planlama’nın seçmesini** açıkça onayladı.

## Tamamlanan işlem

- Kaynak: yerel `MikroDB_V16_SBACNC` test kopyası, `dbo.STOKLAR`, `sto_cins=11`.
- Kaynak yalnız SELECT ile okundu. Kod, ad, birim ve aktiflik bilgisi alındı; stok bakiyesi, rezerv, maliyet veya başka ticari bilgiler taşınmadı.
- **67 kart** uygulamanın kendi `ProductionCard` tablosuna raw aşamasıyla eklendi. Mevcut **2 deneme ham maddesi** korundu; doğrulama anında toplam **69** ham madde var.
- Kod ve adlar aynen korundu. Kaynak KİLOGRAM birimi yerel KG birimine eşlendi; özgün birim, kaynak kod/adı, stok cinsi, çıkarım zamanı ve kaynak hash’i kart JSON’unda saklandı.
- Genel malzeme sınıfı tahmin edilmedi. Yeni kartların iç material değeri RAW’dır; bu teknik değer HSS veya PM uygunluk iddiası değildir.
- Önce COPY_ONLY/CHECKSUM SQL yedeği alındı. Aktarım tek transaction ve mevcut ürün yazma kilidi altında yapıldı.
- Önce/sonra içerik parmak izleriyle mevcut ürünler, kartlar, reçeteler, rotalar, bağlantılar, aileler, algoritmalar, referans listeleri ve oluşturma istek önbelleğinin değişmediği doğrulandı.
- Ürün, yarı mamul, Blank, reçete, rota veya tüketim katsayısı bu işlemle oluşturulmadı/değiştirilmedi. Kaynak Mikro’ya yazma veya API çağrısı yapılmadı; otomatik eşitleme kurulmadı.

## Reçete ekranında kullanım

Ürünün **Reçetelerini oluştur** penceresinde **Ham madde ara** alanına kod/ad girin. **Tüketilen ham madde** listesinden ilgili çap/kalitedeki kartı seçip kg/adet değerini elle girin. Liste HSS/PM ile filtrelenmez. Yeni elle açılan ham maddeye de Blank’tan otomatik HSS/PM atanmaz.

Sunucuda eski “Blank ve ham madde aynı material etiketini taşımalı” kuralı kaldırıldı. Bunun yerine seçilen kartın raw aşamasında, aktif ve KG birimli olması denetlenir. Planlama yazma yetkisi ve reçete revision kontrolü korunur. Aynı Blank’ın ortak reçetesi diğer mamulleri etkilemeye devam eder.

Örnek: `B-S705-Ø12,5` artık listeden seçilebilir. Görsel örnekteki `0,114383` ile yedek reçetedeki `0,11485` birbirine zorlanmadı; hiçbir kaynak tüketimi otomatik uygulanmadı. Doğru tüketimi Planlama belirler.

## Tekrar çalıştırma ve korumalar

- Kaynak dosyası: `.local/mikro-raw-materials-extract.json` (67 kart, 08.11.2026 18:21:19 +03:00).
- Araç: `node scripts/import-mikro-raw-materials.mjs` önizleme; `--apply` açık yazma parametresidir.
- Yalnız workspace sahipliği doğrulanan MciProductPilot hedeflenir. Mikro bağlantısı bu araç içinde yoktur; önceden salt okunur çıkarılan JSON kullanılır.
- Aynı kaynakla tekrar aktarım kayıt çoğaltmaz. Aynı kod farklı mevcut kartta/mamulde bulunursa mevcut kayıt ezilmeden işlem durur.
- Sonuç/audit: `RAW_MATERIAL_TEST_IMPORTED`; `.local/mikro-raw-import-result.json`. Yerel plan kaynak hash’i: `88bc9835d779d4abe88c74f6b46ac9d12687d4d035a66bc1cb5508a9999ad858`.
- Yedek yolu `.local/mikro-raw-import-backup.json` içinde kayıtlıdır. Yerel kaynak ve yedek konum dosyaları Git dışında tutulur.

## Doğrulama

- API ve React TypeScript/Vite derlemesi başarılı.
- Ayrı MciProductTest: tekrar aktarımda çoğalmama, kod çakışmasında eski kartı koruma, birim doğrulama, reçete oluşmaması, genel ham madde seçimi, eski HSS/PM etiketinin seçim engeli olmaması ve mevcut rol/revision kontrolleri geçti.
- Gerçek yerel HTTP listesinde 67 kaynak kartın her biri tam bir kez bulundu; kod/ad, KG ve özgün birim/kaynak bilgileri eşleşti. İki mevcut deneme kartının bulunduğu doğrulandı.
- HTTP regresyon kontrolleri geçti; kullanıcı ürünlerine test kaydı eklenmedi.
- Görsel tarayıcı doğrulaması yapılmadı. Kullanıcı pencereyi yeniden açarak veya sayfayı yenileyerek listeden seçim yapabilir.

Mikro entegrasyonu ve API işlemlerinin en sona bırakılması kararı değişmedi.

## Gramaj girişi — son kullanıcı kararı

8 Kasım — kullanıcı isteğiyle Blank ham madde tüketim girişi gram/adet oldu. 100 girişi 100 gramdır; virgül/nokta ondalıkları desteklenir. Kayıtlı 0,1 kg ekranda 100 gram görünür. API/veritabanı KG birimi korunur: görüntülerken ×1000, kaydederken ÷1000. Mevcut reçetelerde veri dönüşümü veya miktar değişikliği yapılmadı. Giriş etiketi “1 adet Blank için gramaj (g)”, örnek değer 100’dür. 114,383 veya 114.383 girdisi 114,383 gram; 1000 girdisi 1 kg olarak saklanır. Gramda en fazla 6 ondalık, mevcut kg saklamada 9 ondalık hassasiyet korunur. Boş/sıfır/negatif/geçersiz girişler kaydedilmez. Dönüşüm testleri dahil 12 web testi ve API/web derlemesi geçti. Çalışan Vite modülünde gram etiketi doğrulandı; görsel tarayıcı testi yapılmadı.
