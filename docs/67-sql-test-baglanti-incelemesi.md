# SQL test bağlantısı incelemesi

11.11.2026: Kullanıcının verdiği SQL kimliğiyle 192.168.1.184 / MikroDesktop_SBACNC_TEST bağlantısı doğrulandı. Parola Windows CurrentUser DPAPI ile korundu; `.local/mikro-sql/settings.json` Git dışında tutulur.

Doğrulanan yetkiler: veritabanı tanımını görüntüleme, ISEMIRLERI tablosuna ekleme ve URETIM_TALEPLERI tablosunda güncelleme. Henüz diğer tabloların yazma yetkileri veya tam dönüşüm işlemi doğrulanmadı.

İnceleme sadece SELECT ile yapıldı. `scripts/mikro-sql-inspect.mjs` sunucu/veritabanı hedefini sabit olarak kontrol eder ve yalnız SELECT kabul eder. Bu araç üretim yazma servisi değildir.

`fn_UretimTalepdenUretim` bulundu: talep, planlanan ve kalan miktarı listeleyen tablo değerli fonksiyon; iş emri oluşturan prosedür değildir. İlgili isimlerle yapılan nesne taramasında talep dönüşümünü veya aktifleştirmeyi tamamlayan bir prosedür saptanmadı; bu tarama tüm uygulama davranışını açıklamaz.

URETIM_TALEPLERI üzerindeki tetikleyici SIPARISLER_OZET kayıtlarını da etkiliyor. Dolayısıyla doğrudan SQL akışı yalnız temel dört tabloyla sınırlı varsayılmamalı. Fonksiyon ve tetikleyici tanımları yerel inceleme dosyasına alındı.

Sonraki doğrulama: gerçek bir talep→planlanan iş emri geçişinin değişen kayıtlarıyla karşılaştırma; malzeme/rota planları, sipariş eşlemesi, sıra numarası ve aktifleştirme yan etkilerinin belirlenmesi. Bu tamamlanmadan yazılımda SQL üzerinden iş emri oluşturma etkinleştirilmedi.
