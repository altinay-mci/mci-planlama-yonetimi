# Test ortamında kalıcı yeni iş emri ve eski–yeni karşılaştırması

Sonraki miktar değişikliği denemesinde bu iş emri 37 → 50 adet güncellendi. Aşağıdaki değerler ilk oluşturma anına aittir; güncel sonuç ve eski kayıtların korunma kontrolü [170 numaralı rapordadır](170-deneme-is-emri-miktar-degisimi.md).

28 Kasım 2026: Kullanıcının açık talebiyle mevcut test ortamında yeni bir üretim talebi ve planlanan iş emri oluşturuldu. Bu deneme 168 numaralı geri alınan testlerden farklıdır: aşağıdaki yeni kayıtlar Mikro'da inceleme için bırakıldı. Mevcut kayıtları onarma veya güncelleme yapılmadı. GitHub'a gönderilmedi.

## Yeni kayıt

| Bilgi | Değer |
|---|---|
| SQL veritabanı | `MikroDesktop_SBACNC_TEST` |
| API firması | `SBACNC_TEST` |
| Talep | `MCITST 1` |
| Talep GUID | `4022D90B-07E1-453A-B233-516685FD7BA7` |
| İş emri | `MC14976A8AC618835833A4C8` |
| Ürün | `HL-BL-HSS-M10` |
| Miktar | 37 adet |
| Durum | Planlanan (0) |
| Açıklama | Malzeme durum kontrol testi |

Talep, Mikro'nun normal `UretimTalepKaydetV2` API işlemiyle ayrı `MCITST` serisinde ve benzersiz belge referansıyla oluşturuldu. Ardından uygulamanın gerçek `RequestJobSqlService.preview` ve `confirm` akışı kullanıldı. Kaynak veriler veya sorgu sonuçları bu denemede sanallaştırılmadı.

## Oluşan kayıtlar

| Tablo | Yeni satır |
|---|---:|
| `URETIM_TALEPLERI` | 1 |
| `ISEMIRLERI` | 1 |
| `URETIM_MALZEME_PLANLAMA` | 2 |
| `URETIM_ROTA_PLANLARI` | 3 |
| `SIPARIS_ESLEME` | 1 |
| `ISEMRI_MALZEME_DURUMLARI` | 2 |

Operasyonlar: K, HT, CG. Her operasyonun plan miktarı 37, tamamlanan miktarı 0. Talebin planlanan miktarı 37 olarak yeni talep satırında doğrulandı. İş emri aktifleştirilmedi; stok veya operasyon tamamlama fişi oluşturulmadı.

## Yeni malzeme durumları

| Stok kodu | Planlanan üretim | Planlanan tüketim |
|---|---:|---:|
| `HL-BL-HSS-M10` | 37 adet | 0 |
| `B-S705-Ø10,5` | 0 | 3,10304274 kg |

Her durum satırının 57 alanı geri okundu. Gerçekleşen üretim, sevk ve tüketim başlangıç değerleri 0. Doğal anahtarlar ve plan miktarları malzeme planıyla eşleşti. Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` fonksiyonu iki plan satırını döndürdü.

## Aynı ürün için eski–yeni karşılaştırması

| İş emri | Kaynak | Üretim planı | Tüketim planı (kg) | Durum satırı | Mikro raporu satırı |
|---|---|---:|---:|---:|---:|
| `MCI0000023 0001` | Önceki uygulama kaydı | 500 | 41,93301 | 0 | 0 |
| `0000846 0005` | Mikro karşılaştırma kaydı | 5.000 | 419,3301 | 2 | 2 |
| `MC14976A8AC618835833A4C8` | Yeni uygulama kaydı | 37 | 3,10304274 | 2 | 2 |

Üç kayıtta da birim tüketim 0,08386602 kg/adet. Yeni kayıt Mikro'nun malzeme durum ve rapor davranışıyla örtüşüyor. Eski uygulama kaydındaki eksik satırlar talep doğrultusunda tamamlanmadı.

## Mevcut kayıtların korunması ve tekrar kontrolü

Test öncesinde 12 tablonun tüm kayıtları GUID sırasıyla okunup SHA-256 özeti ve kayıt sayısı alındı. Test sonrasında yalnız bu denemeye ait kesin yeni GUID'ler ayrılarak aynı işlem tekrarlandı. Eski kayıtların sayısı ve özeti tüm tablolarda aynı kaldı:

`ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`.

Aynı iş emri onayı ikinci kez çalıştırıldı. Aynı iş emri döndü; yeni kayıtların tamamı ilk okumayla eşit kaldı ve çift durum satırı oluşmadı. Eski kayıt özetleri tekrar doğrulandı.

Özel kanıt dosyaları: `.local/sql-record-audit/committed-1795867764974/`. Klasörde yeni kayıtlar, karşılaştırmalar, kesin oluşturulan GUID'ler ve eski kayıtların önce/sonra özetleri bulunur. Bunlar Git kapsamı dışındadır.

Oluşturma aracı `scripts/create-material-status-test-job.mjs --apply` yalnız mevcut test sunucusu/firma/veritabanını doğrulayarak çalışır. Her çalıştırma yeni bir deneme açar; mevcut denemeyi kontrol etmek için yukarıdaki kimlikler kullanılmalıdır.
