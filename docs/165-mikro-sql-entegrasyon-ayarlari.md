# Mikro SQL entegrasyon ayarları

Entegrasyon ayarları menüsünde Mikro API ayarları ve Mikro SQL ayarları sekmeleri bulunur. Sekmeler arasında geçiş kaydedilmemiş form alanlarını korur.

SQL ekranı sunucu/IP, port, adlandırılmış instance, veritabanı, SQL kullanıcı adı ve şifresi ile Encrypt / Trust Server Certificate seçeneklerini yönetir. Firma ve veritabanı elle yazılabilir; mevcut test ayarları korunmuştur. Eski kullanım dışı kaynak kabul edilmez. Instance belirtildiğinde port yerine SQL Browser çözümlemesi kullanılır.

Şifre Windows DPAPI ile şifreli saklanır ve durum yanıtlarında gönderilmez. Boş bırakılması mevcut şifreli değeri korur. Eski `.local/mikro-sql/settings.json` biçimi de okunur; eksik port 1433, TLS seçenekleri önceki davranışla aynı kabul edilir. SQL ayarlarını değiştirmek API ayarlarını değiştirmez.

`GET/POST /api/mikro-sql-settings` ve `POST /api/mikro-sql-settings/test` mevcut oturum, CSRF ve Planlama rolü kontrollerini kullanır. Yönetici hesabının Planlama rolü de erişebilir. Test sadece `SELECT DB_NAME() AS name` sorgusuyla hedefi doğrular; havuzu kapatır, ham SQL hatalarını veya şifreyi yanıta koymaz.

İş emri ve üretim fişi SQL servisleri aynı bağlantı okuyucusunu kullanır. Ayarlar değiştiğinde önceki SQL önizleme/onayları geçersiz olur; yeniden önizleme gerekir. Kaynak tutarlılık kontrolleri korunur. API ve SQL bağlantıları bağımsızdır; çapraz eşleşme zorunluluğu yoktur.

Doğrulama: API/web derlemesi, `test-mikro-sql-settings.mjs`, web seçim testleri ve örnek verili tarayıcı kontrolü. Gerçek bağlantı bilgileri değiştirilmeden test edilmiştir.

Eski SQL şifre kayıtlarındaki PowerShell satır sonları bağlantı sırasında temizlenir; şifre boş bırakılarak ayarlar yeniden kaydedildiğinde bu uyumluluk korunur. Yeni girilen şifreler `exact-v1` biçimiyle işaretlenir ve karakterleri aynen korunur. Testte eski CRLF kaydı, şifreyi koruma ve yeni şifre sonundaki karakterlerin korunması doğrulanır.
