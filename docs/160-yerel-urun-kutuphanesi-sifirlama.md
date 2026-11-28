# Yerel ürün kütüphanesi sıfırlama

27.11.2026 tarihinde kullanıcı tüm yerel mamul, yarı mamul ve Blank kayıtlarını kaldırıp güncel Mikro verilerini yeniden eşlemek istedi.

İşlem öncesi `.local/server-transfer/20261127-213412/MCi-Sunucu-Tasima.zip` oluşturuldu. SHA256: `e1db1fb2926f8ab210668cf3029e2908467f03a0f81e7927632ec588d5ac0bf7`. SQL COPY_ONLY/CHECKSUM yedeği, gerçek geçici veritabanına geri yükleme, CHECKDB, 16 tablo satır sayıları ve ZIP dosya hashleri doğrulandı. Paket gizli ayarlar da içerir ve erişimi kısıtlı yerel klasörde tutulur; GitHub'a yüklenmez.

`reset-local-product-library.ps1` yalnız doğrulanmış MciProductPilot yedeğiyle çalışır. Bu checkout'ın API/LAN süreçlerini durdurur; yerel SQL üzerinde kayıt kilidi ve transaction kullanır. 13.034 mamul, 3.695 yarı mamul, 205 Blank, 12.389 üretim bağlantısı, 15.725 reçete, 224 reçete satırı, 16.375 rota, 34 eski oluşturma paketi ve 1.131 ürün ailesi kaldırıldı. 3.870 eski dış stok katalog kaydı temizlendi. İşlem geçmişinin productId bağlantıları ayrılarak geçmiş korundu; temizleme sayıları ChangeLog'a kaydedildi.

73 hammadde, 167 üretim referansı, kodlama algoritmaları, sarf tanımları ve kullanıcılar korundu. `.local/planning`, `planning-actions` ve `offline` klasörleri `.local/catalog-reset/` altına taşındı; eski anlık görüntüler, onaylar ve taslaklar yeniden kullanılmıyor. Mikro stok kartları, siparişleri, talepleri, iş emirleri ve hareketleri silinmedi. Mikro'ya yeniden eşleme kullanıcı tarafından başlatılacak; temizleme sonrasında gerçek mamul/yarı mamul/Blank kaydı oluşturulmadı.
