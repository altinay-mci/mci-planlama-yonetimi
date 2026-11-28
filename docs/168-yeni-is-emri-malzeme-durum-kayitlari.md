# Yeni iş emrinde malzeme durum başlangıcı

28 Kasım 2026: 167 numaralı incelemede bulunan eksik, yalnız yeni iş emri oluşturma akışında tamamlandı. Mevcut iş emirleri için toplu onarım veya arka planda kayıt ekleme yapılmaz.

## Oluşturma davranışı

`RequestJobSqlService.runConfirm` yeni iş emri ve malzeme planını oluşturduktan sonra `ISEMRI_MALZEME_DURUMLARI` başlangıç kayıtlarını aynı SQL transaction'ına ekler. Operasyon planı, talep eşlemesi ve talep planlanan miktarı da bu transaction'ın içindedir. Hata olursa tamamı geri alınır.

`initial-material-status.ts` mevcut 57 alanın tamamını açık bir başlangıç modeliyle üretir. İş emri, stok türü, stok kodu ve fasoncu benzersiz anahtarına göre gruplar. Aynı stok farklı aşama veya depoda tekrarlandığında planlanan tüketimler toplanır; aynı anahtar hem çıktı hem girdi içeriyorsa iki plan miktarı aynı satırda tutulur. Karşılaştırma Türkçe büyük/küçük harf kurallarıyla yapılır.

- Çıktı miktarı: `ish_planuretim`.
- Tüketim miktarı: `ish_plan_sevkmiktar`.
- Gerçekleşen üretim, sevk, tüketim, iadeler ve maliyetler: sıfır.
- Yeni GUID, SQL sunucu zamanı, kullanıcı ve uygulama kaynak işareti: mevcut yeni-kayıt üreticisi üzerinden.
- Eski iş emrinin maliyet, fiş veya durum kaydı şablon olarak kullanılmaz.

Her INSERT şeması ve tüm alanları geri okunarak doğrulanır. Son kontrolde malzeme planı ile durum satırlarının anahtarları, satır sayısı ve plan miktarları karşılaştırılır. Yeni iş emri koduna ait önceden kalmış durum satırı varsa üzerine yazılmaz; yeni işlem geri alınır.

Mevcut iş emri bulunması halinde eski tekrar-deneme yolu kayıt oluşturmaz; eksik eski durum kayıtlarını da kendiliğinden tamamlamaz. Bu, kullanıcının mevcut kayıtlara dokunmama talebidir.

## Doğrulama

- `node scripts/test-initial-material-status.mjs`: 57 alan, yinelenen stok/aşama/depo gruplaması, farklı fasoncu anahtarları, sıfır gerçekleşme/maliyet, kaynak verinin korunması, geçersiz miktar ve geri okuma uyuşmazlıkları.
- `node scripts/test-initial-material-status-sql.mjs`: mevcut `MikroDesktop_SBACNC_TEST` üzerinde gerçek INSERT ve geri okuma. Kaynak bilgiler gerçek ürün, reçete, görsel rota ve Mikro tanımlarından okunur. Talep satırı bellekte sanallaştırılır; mevcut üretim talebine SQL UPDATE gönderilmez.
- 37 adet `HL-BL-HSS-M10` için 37 planlanan çıktı ve 3,10304274 planlanan tüketim oluştu. İki durum satırı yazıldı ve Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` fonksiyonu transaction içinde iki satır döndürdü.
- Başarılı işlem iki kez denenip geri alındı. Transaction içinde tekrar okuma mevcut iş emri yoluna girdi; ek durum satırı oluşmadı.
- İlk ve ikinci durum INSERT'inden sonra zorlanan hatalarda tüm yeni kayıtlar geri alındı.
- Tüm tablolar oluşturulduktan sonra son durum toplamı kontrolüne verilen bozuk yanıt da tüm işlemi geri aldı.
- Mevcut planlanan bir iş emrinin tekrar-deneme yolu çalıştırıldı; INSERT yapılmadığı doğrulandı. Eski eksik satırlar tamamlanmadı.
- `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI` tablolarının tüm kayıt sayıları ve SHA-256 özetleri her testten önce/sonra aynı kaldı.

Test sonucu özel yerel dosyada: `.local/sql-record-audit/material-status-test-result.json`. Kalıcı deneme iş emri bırakılmadı. Test aracı mevcut test veritabanını doğrulamadan çalışmaz.

API derlemesi, ilk iş emri modeli, iş emri plan değişikliği ve rota destek kontrolleri de geçti. Bağlantı hedefleri değiştirilmedi; GitHub'a gönderilmedi.
