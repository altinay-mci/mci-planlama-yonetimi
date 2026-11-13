# Operasyon tamamlama fişi SQL düzeltmesi — 12.11.2026

Kullanıcı API reddi sonrası SQL yöntemini seçti. API hatasının kök nedeninin giderildiği iddia edilmez; fiş düzeltme komutu artık ayrı SQL servisine gider. Hammadde düzenleme yöntemi değiştirilmedi.

## Sınırlar ve işlem

- Yalnız Planlama rolü, API ayarında SBACNC_TEST ve SQL hedefi `192.168.1.184 / MikroDesktop_SBACNC_TEST` kabul edilir. Gerçek DB_NAME da doğrulanır.
- Fiş satırı GUID ve iş emriyle eşleştirilir. İş emri/satır/rota kilidi, kapalı iş emri/rota, stok birimi ve rota ürün/operasyon/safha bağlantısı kontrol edilir.
- Rota toplamları mevcut fiş toplamlarına eşit değilse başka hatalar otomatik düzeltilmez; işlem durur.
- SERİALIZABLE transaction, uygulama kilidi ve satır/range kilitleri altında önizleme kaynağı tekrar okunur. Arada kaynak değişmişse onay reddedilir.
- Fişin tamamlanan/bozuk miktarları ve bağlı rota toplamları tek transaction'da güncellenir. Uyumlu 1:1 aktif ikincil birimler beraber güncellenir; kullanılmayan sıfır birimler korunur. Farklı birim oranları otomatik tahmin edilmez.
- Beklenmeyen alan, başka fiş satırı veya iş emri değişimi geri alınır. Üretim/stok giriş bildirimi oluşturulmaz; iş emri/operasyon durum bayrakları otomatik değiştirilmez.
- Önceki değerler ve neden yerel denetim dosyasına, transaction içinde `dbo.MCI_RECEIPT_EDIT_LOG` tablosuna kaydedilir. Tablo yalnız test DB'de ilk işlemde oluşturulur. Onay tokeni tekildir; yanıt kaybolsa bile aynı onay tekrar miktar eklemez.
- Önceki API yöntemiyle oluşturulmuş kullanılmamış fiş onayları yeniden önizleme gerektirir.

## Gerçek test

8840 fişi, GUID `6DF4E998-ED69-4ED0-89ED-9B0279E0286C`, iş emri `0000822 0003` üzerinde önce rollback denemesi yapıldı. Ardından kayıt 1 tamamlanan / 0 bozuk → 2 / 1 olarak yazıldı. Rota toplamı 37 / 1 → 38 / 2 oldu. Geri okuma doğrulandı ve özgün fiş/rota miktarlarına dönüldü. SQL audit tarihleri ve denetim kayıtları doğal olarak test izini korur.

Ekranın kullandığı HTTP edit-preview/edit-confirm uçları üzerinden aynı akış ayrıca doğrulandı. Tekrar confirm çağrısı ikinci yazım yapmadı. Test sonunda tüm sekiz fiş miktar alanı ile rota toplamları özgün değerlerde doğrulandı. Bu testler canlı firma üzerinde yapılmadı.

`test-receipt-sql.mjs`: rol/hedef/alan/safha/birim/toplam kontrolleri; `test-work-order-edits.mjs`: receipt komutunun SQL servisine yönlendirilmesi ve hammadde koruması. Bunlar taklit kaynaklıdır. Gerçek deneme betikleri `.local` içindedir; her çalıştırmada tekrar gerçek yazım yapılmamalıdır.
