# Firma ve veritabanını ayarlardan değiştirme

28 Kasım 2026: Firma kodu Mikro API ayarlarında, veritabanı adı Mikro SQL ayarlarında elle yazılır. Canlı firma veya başka bir Mikro firma veritabanı için kod içindeki test hedefi kontrollerinin değiştirilmesi gerekmez. Mevcut kayıtlı `SBACNC_TEST` / `MikroDesktop_SBACNC_TEST` ayarları değiştirilmedi.

Kullanıcının son talebiyle API–SQL eşleştirme kartı, kontrol düğmesi ve zorunlu çapraz bağlantı kontrolü kaldırıldı. Her bağlantı bağımsız kaydedilir ve kendi bağlantı testiyle doğrulanır. API işlemi SQL bağlantısını gerektirmez. SQL kendi ayarlarındaki hedef veritabanına bağlandığını doğrular.

Rol, oturum, CSRF, ayar revizyonu, önizleme, kayıt çakışması ve geri okuma kontrolleri korunur. API isteği kaydedilmiş firma kodu ve kullanıcı bilgileriyle gönderilir. SQL ayarı değişince eski SQL işlem onayları yeniden önizleme gerektirir. Çevrimdışı kuyruk kayıtları bağlantı kapsamı değişince yeniden kullanılmaz.

Aktarım sonuçları ve planlama yanıtları seçili firma kodunu kullanır; ekrandaki sabit test firması etiketleri kaldırıldı. Eski `MikroDB_V16_SBACNC` hedefi kullanım dışı kalır. Tarihsel raporlar ve statik kaynak metadatası geçmişte okunan kaynaklarını korur.

Bu değişiklik bağlantı ayarlarını yönetir; mevcut ürün kataloğunu başka firmaya otomatik taşımaz. Harici bakım/inceleme ve test betiklerinin test ortamı kısıtları bu ekranların çalışma akışından ayrıdır.

Doğrulama: `test-configurable-mikro-target.mjs`, `test-mikro-sql-settings.mjs`, `test-mikro-transfer.mjs`, API/web derlemeleri ve web seçim testleri.
