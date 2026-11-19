# Operasyon detaylarının yüklenmesi ve kaydı

Operasyon detayları sekmesinde operasyon seçildiğinde Mikro'daki kayıtlı detaylar otomatik yüklenir. İlk detay forma doldurulur; birden fazla kayıt varsa kayıtlı detay seçicisinden geçiş yapılır. Kaydı olmayan operasyonda boş form ve açıklama gösterilir. Yeni detay ekleme mevcut kaydı düzenlemekten ayrıdır.

Kaydet ve Mikro'ya aktar işlemi mevcut detayın kimliğini, yerel sürümünü ve Mikro satır özetini kullanır. Değişen alanlar Mikro'da güncellenir ve geri okunarak doğrulanır. Ardından seçili detay tekrar yüklenir. Eş zamanlı değişiklikte eski bilgilerle üzerine yazılmaz. Bağlantı hatasında bekleyen yerel değişiklik korunur ve yeniden aktarılabilir.

Mikro'dan gelen güncel alanların üzerine eski doğrulanmış yerel snapshot yazılmaz. Yalnız henüz aktarılmamış değişiklikler forma yansıtılır. Operasyon geçişlerinde önceki form temizlenir ve eski isteğin yanıtı yeni seçimi değiştiremez.

Hazırlık süresi, işlem süresi ve süre hesabı alanları bu ekrandan kaldırılmıştır. Mikro yeni detaylarda sıfır işlem süresini reddettiğinden, yalnız teknik uyumluluk için işlem süresi 1 sn ile oluşturulur. Bu değer ürün veya iş emri süresi değildir; iş emri süreleri kaydedilmiş ürün reçetesinden alınır. Var olan detayın konum/öncelik güncellemesinde gönderilmeyen native süreler ve süreye esas miktar korunur. İş emri süre kaynağı ürün reçete/rotası olmaya devam eder.

Kontroller:

- API ve web TypeScript derlemeleri.
- `node scripts/test-production-reference-create.mjs`
- `node scripts/test-production-reference-sync.mjs`
- `node scripts/test-operation-location-policy.mjs`
- `node scripts/test-operation-detail-edit.mjs --live`: yalnız SBACNC_TEST üzerinde geçici detay oluşturma/güncelleme/tekrar okuma, eski snapshot ve bekleyen değişiklik davranışı, gönderilmeyen sürelerin korunması ve eski baseline reddi. Geçici Mikro kaydı temizlenir; yerel SQL transaction geri alınır.

GitHub'a gönderim yapılmadı.
