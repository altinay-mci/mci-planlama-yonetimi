# Üretim tanımlarını silme

Altı tanım sekmesinin kayıt listesine Sil eklendi: operasyon, operasyon detayı, iş merkezi, iş merkezi grubu, makine ve makine grubu.

Planlama yetkisi gerekir. Silme kontrolünde yerel rota/şablon, detay ve grup bağlantıları; Mikro ürün/iş emri rotaları, operasyon hareketleri ve kart bağlantıları kontrol edilir. Kullanım varsa bağlantı nedeni gösterilir ve işlem engellenir. Operasyon detayları için aynı operasyonu kullanan rotalar da koruyucu olarak engellenir.

Onay beş dakika geçerlidir, tek kullanımlıktır ve kayıt değişirse yeniden kontrol gerekir. Mikro aktarım servisi sadece SBACNC_TEST hedefini ve beklenen veritabanını doğruladıktan sonra çalışır. KayitKaydetV2 KayitTipi=2 ile tek GUID silinir. Sonuç okunarak doğrulanmadan yerel kayıt kaldırılmaz. İptal edilmiş veya uzak tarafta bulunmayan kaydın yerel karşılığı temizlenebilir. Kullanım kontrolü yapılamayan bağlantı kesintisinde işlem durur.

Silinen kartın önceki içeriği ChangeEntity işlem günlüğüne alınır. Operasyon detayında kardeş detaylar korunur.

Doğrulama: API ve web TypeScript; altı tür için tamamen sahte Mikro/DB ile silme, bağımlılık, zaman aşımı, değişen kayıt, yetki ve tekrar onay testleri; arayüz sunucu tarafı render testi. Gerçek kullanıcı kaydı silinmedi. GitHub gönderimi yapılmadı.
