# API malzeme düzeltmesi ve malzeme durum kayıtları

28 Kasım 2026. Kullanıcının talebiyle `KayitKaydetV2` / tablo 59 malzeme düzeltmesinin `ISEMRI_MALZEME_DURUMLARI` üzerindeki gerçek etkisi test edildi. Hedef API firması `SBACNC_TEST`, SQL veritabanı `MikroDesktop_SBACNC_TEST` olarak doğrulandı. Eski iş emirleri düzenlenmedi.

**Sonuç: test edilen standart, üretim/tüketim başlamamış iş emrinde Mikro API'si bağlı malzeme durumlarını doğru güncelliyor.** Önceki salt okunur incelemede işaretlenen konu, kanıtlanmış bir Mikro kayıt hatası değil, uygulamanın bu türetilmiş tabloyu açıkça geri okuyup doğrulamamasıdır.

## Ayrı deneme kaydı

- Talep: `MCITST 3`.
- İş emri: `MC51B309704B33CFA9AC4288`.
- Mamul: `180748333180105`, plan miktarı 3 adet.
- Başlangıç malzemesi: `7480-33180105`, 3 adet.
- İş emri planlanan (0) durumda. Stok veya operasyon gerçekleşme hareketi oluşturulmadı.

Yeni talep Mikro API'siyle, iş emri uygulamanın normal talep → SQL iş emri akışıyla oluşturuldu. Oluşturma sırasında eski kayıtların 12 tablo üzerinde sayı ve SHA-256 özeti korundu.

## Gerçek API düzeltmeleri

Uygulamanın `WorkOrderEditsService.preview` ve `confirm` yöntemleri kullanıldı. Test onayları operatörlerin bekleyen işlemlerine karışmaması için ayrı özel dosyada tutuldu. API veya SQL bağlantıları taklit edilmedi.

| Deneme | Malzeme kodu | Malzeme planı | Durum planlanan sevk | Mikro raporu ihtiyaç / kalan |
|---|---|---:|---:|---:|
| Artırma: 3 → 4 | 7480-33180105 | 4 | 4 | 4 / 4 |
| Azaltma: 4 → 2 | 7480-33180105 | 2 | 2 | 2 / 2 |
| Kod değiştirme | 7480-33180106 | 2 | 2 | 2 / 2 |
| Başlangıca dönüş | 7480-33180105 | 3 | 3 | 3 / 3 |

Her aşamada `URETIM_MALZEME_PLANLAMA` kodu, miktarı ve sarf miktarı geri okundu. Malzeme durumlarının doğal anahtarları ve plan değerleri güncel malzeme planından bağımsız hesaplanan değerlerle karşılaştırıldı. İki durum satırı kaldı; malzeme değişiminde eski malzeme yerine yeni kod göründü, ilave eski kod satırı kalmadı. Mamulün planlanan üretimi 3 ve gerçekleşeni 0 kaldı. Talep miktarı değişmedi.

Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` fonksiyonu her denemede iki satır döndürdü. Yeni malzeme kodu/miktarı ve karşılanmamış miktarları doğrulandı. Her onay ikinci kez çağrıldı; aynı sonuç döndü, tüm iş emri kayıtları ilk onay sonrasıyla aynı kaldı ve mükerrer durum kaydı oluşmadı.

## Eski kayıtlar ve son durum

Malzeme testi öncesi/sonrası yalnız bu denemeye ait kesin GUID'ler hariç tutularak 12 tablonun bütün kayıt sayıları ve GUID sıralı SHA-256 özetleri karşılaştırıldı. Hepsi aynı kaldı: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`.

Deneme başlangıç malzemesi ve 3 adet miktarıyla planlanan durumda bırakıldı. Otomatik silinmedi. Uygulama iş mantığı değiştirilmedi; GitHub'a gönderilmedi.

Kanıtlar: `.local/sql-record-audit/material-edit-fixture-1795873949322/` ve `.local/api-record-audit/material-edit-1795874026728/`. İkinci klasörde her önizleme, değişiklik sonrası tam kayıtlar, rapor sonuçları, tekrar onay kontrolü ve eski kayıtların içerik özetleri bulunur.

Araçlar: `scripts/create-material-edit-test-job.mjs --apply` her çalıştırmada ayrı test talebi açar; `scripts/test-material-edit-status-api.mjs --apply` yalnız yukarıdaki test kimliğinde düzenleme yapar. Bunlar otomatik test paketi içinde çalıştırılmaz; gerçek Mikro'ya yazan kontrollü deneme araçlarıdır. Bu sonuç fason, birim dönüşümlü veya gerçekleşmiş üretim içeren iş emirlerinin desteklendiği anlamına gelmez.
