# Talep → Planlanan → Aktif akış kontrolü (12.11.2026)

Yeni ERP talebi veya iş emri oluşturmadan, mevcut kayıtlar ve önizleme uçları kontrol edildi. Üç aşama ve ayrı Planlama onayları korunuyor; doğrudan aktif oluşturma uygulanmadı.

- MCI 1: 25 adet; MCI0000001 0001 aktif. Talep bağlantısı, 2 malzeme planı ve 2 rota satırı mevcut.
- MCI 2: 50 adet; MCI0000002 0001 planlanan. Aktifleştirme önizlemesi başarılı; aktifleştirme onayı verilmedi.
- MCI 3: 10 adet; MCI0000003 0001 aktif. Talep bağlantısı, 2 malzeme ve 2 rota satırı mevcut.
- MCI 4: 500 adet talep, planlanan miktar 0. 180767021040006 ürününün M/Pc rotalarında süre çarpanı ve tekrar sayısı 0; SQL iş emri eşlemesi doğrulanmış 1 değerlerini beklediği için önizleme engelleniyor. Kaynak değerler değiştirilmedi; 0'ın Mikro'daki hesap anlamı doğrulanmadan otomatik dönüştürme yapılmamalı.
- MCI 5: 600 adet talep, planlanan miktar 0. 7680-23080512 yarı mamulünde gereken 600, kullanılabilir 383, eksik 217; stok engeli doğru çalışıyor.

Talep fişi taklit bağlantı testi yeni stok kontrollerini kapsayacak şekilde güncellendi ve geçti: ayrı talep oluşturma, tekil gönderim, açık talep engeli, kaynak değişikliği, belirsiz sonuçta tekrar engeli ve rol kontrolleri. Bu kontrolde üretim/aktifleştirme onayı verilmedi; yalnız yerel önizleme onay kayıtları üretildi. Güncel sürümde üç aşama baştan sona yeni gerçek kayıtlarla yeniden tamamlanmış sayılmıyor.
