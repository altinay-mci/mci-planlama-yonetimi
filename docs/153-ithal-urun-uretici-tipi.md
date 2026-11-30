# Hazır alınan / ithal üründe üretici tipi

`procurementType=purchased` olan mamullerin Mikro aktarımında `STOKLAR_USER.Uretici_Tipi` otomatik **İthal Ürün** gönderilir. Alan nvarchar, seçenek metnidir; 27 Kasım 2026 tarihinde SBACNC_TEST içinde `mye_UserDataScheme` TableID=13, FieldName=Uretici_Tipi kaydının LookUpString değeri salt okuma ile doğrulandı.

Yeni standart/özel ürünler ve Mikro'dan alınmış mevcut ürünlerin güncelleme önizlemeleri aynı kuralı uygular. Üretici kodu zorunlu değildir, kendiliğinden kod üretilmez; varsa mevcut üretici kodu değiştirilmez. Kendi üretimimiz ürünlerde üretici tipine yeni bir değer atanmaz. Katalog/teknik alanlar için özel ürün kısıtlamaları korunur; yalnız istenen üretici tipi alanı eklenir.

Değer mevcut Mikro aktarımının önizleme/kaydet akışından gider. Var olan tüm Mikro ürünlerine toplu yazma yapılmadı. Gerçek firma hedefinde seçenek tanımı ayrıca doğrulanmalıdır. Test: `node scripts/test-purchased-manufacturer-type.mjs`.
