# Uygulama ürün kayıtlarının temizlenmesi

10 Kasım 2026 — Kullanıcının “içerikteki tüm ürünleri şimdi temizle” talebi uygulandı.

Silme öncesi MciProductPilot için COPY_ONLY/CHECKSUM yedeği alındı. VERIFYONLY/CHECKSUM denetimi Windows kimlik doğrulamasıyla geçti. Son yedek ve ayrıntılı kayıt arşivinin yolları [.local/product-clear-result.json](../.local/product-clear-result.json) dosyasındadır. İlk doğrulama denemelerinde uygulamanın SQL hesabında master CREATE DATABASE yetkisi bulunmadığı için silmeye başlanmadı; Windows oturumuyla yalnız doğrulama yapılarak devam edildi. Yetki veya PowerShell ilke ayarları değiştirilmedi.

Tek SQL transaction ve uygulama yazma kilidiyle temizlenen kapsam:

- 28 mamul/ürün kaydı.
- 29 yerel Blank/yarı mamul üretim kartı.
- 27 reçete ve 10 ham madde reçete satırı.
- 16 rota, 4 üretim bağlantısı.
- 3 üretim/işlem önbelleği ve ürünlere ait 1.085 aile kaydı; bu sayının çoğu eski, ürünsüz ailelerdi.
- Saha sarf bilgi kaydı mevcut değildi. Eski ortak şablon tablosu da boştu.

Değişiklik geçmişi silinmedi; silinen ürüne bağlı yabancı anahtarlar kaldırılıp ALL_PRODUCTS_CLEARED denetim kaydı eklendi. Silinen içerik ayrıca JSON arşivine alındı.

Korunan veriler transaction içinde tam içerik özetiyle karşılaştırıldı: 69 ham madde kartı, kodlama algoritmaları, operasyon/iş merkezi tanımları, sarf kataloğu, 3.680 yarı mamul ve 190 Blank içeren Mikro seçim kataloğu, migration kayıtları. Ayarlar ve ekip hesapları değiştirilmedi. MikroDesktop_SBACNC üzerinde hiçbir silme veya yazma yapılmadı.

İşlem sonrası HTTP doğrulaması: ürün toplamı 0, reçete ve üretim bağlantısı 0; 69 ham madde, 11 operasyon, 53 iş merkezi ve Mikro seçim katalogları korunmuş durumda. Bu çalışma üretim veya test verisi eklemez. Açık ekip tarayıcılarında sayfayı yenileyin.

Uygulayan araçlar: scripts/clear-product-workspace.mjs --apply; scripts/verify-product-reset-backup.ps1. Araç yalnız bu çalışma alanı kimliğiyle işaretli MciProductPilot veritabanını kabul eder.
