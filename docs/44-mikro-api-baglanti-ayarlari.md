# Mikro API bağlantı ayarları ve test ekranı

10 Kasım 2026

## Kullanım

Planlama çalışma alanında sol menü: **Mikro API ayarları**. Bağlantı adresi, firma kodu, kullanıcı kodu, çalışma yılı, firma numarası ve şube numarası düzenlenebilir. Şifre ve API anahtarı değiştirilecekse yeniden girilir; boş alan mevcut gizli bilgiyi korur. Değişiklikten sonra önce Ayarları kaydet, ardından Bağlantıyı test et kullanılır.

Başlangıç bağlantısı: http://192.168.1.184:8094; firma SBACNC_TEST; kullanıcı srv; yıl 2026; firma/şube numarası 0/0. Şifre ve anahtar bu belgeye yazılmaz.

## Kapsam ve saklama

- GET /api/mikro-settings, POST /api/mikro-settings ve POST /api/mikro-settings/test yalnız Planlama rolüne açıktır. LAN oturumu, rol ve CSRF kontrolleri mevcut ağ geçidinden uygulanır.
- Gizli bilgiler .local/mikro-api/settings.json içinde Windows DPAPI CurrentUser ile şifrelenir. Windows hesabı veya sunucu değişirse yeniden girilmelidir. Bu klasör Git dışında ve web kökünün dışındadır. Sunucu gizli değerleri tarayıcıya döndürmez.
- Şifre her test isteğinde İstanbul gününün yyyy-MM-dd + boşluk + şifre birleşiminin MD5 özetiyle hazırlanır. Ham şifre Mikro'ya gönderilmez.
- Test, HealthCheck ve SqlVeriOkuV2 üzerinden yalnız sabit SELECT 1 AS mci_connection_test isteğini kullanır. Serbest SQL girişi veya veri aktarımı eklenmedi. V2 çağrısı gerekli kimlik bilgilerini kendi gövdesinde taşır.
- HTTP 200 tek başına başarı sayılmaz: Mikro sonuç zarfı ve sabit test sorgusunun 1 değeri doğrulanır. Yanıt gövdesi ve gizli bilgiler test sonucuna veya uygulama günlüğüne kaydedilmez.
- Son test zamanı, HTTP durumları ve süreler ekranın altında gösterilir. Değişen ayar yeni test gerektirir. Sürüm kontrolü eski ayarla üzerine kaydetmeyi engeller.
- Sunucu adresi yalnız yerel IPv4 ağları/loopback ve HTTP(S) kök adresi olabilir. Yönlendirmeler izlenmez. İstek süreleri sınırlıdır.
- Stok, ürün tanıtım kartı, reçete, rota veya toplu veri gönderme bu aşamada etkin değildir. Bağlantı başarısı, bu yazma uçlarının alan/lisans/yetki uyumluluğunun doğrulandığı anlamına gelmez.

## Doğrulama

Tam derleme geçti. scripts/test-mikro-settings.mjs ile adres sınırları, günlük MD5, Mikro hata zarfı, sabit sorgu sonucu, gerçek DPAPI şifreleme/çözme, şifreyi boş girişte koruma, yetki ve sürüm kontrolü, gizli bilgilerin yanıtlara sızmaması doğrulandı. Testler geçici ayrı ayar dosyası kullandı.

Gerçek uygulama HTTP uçları üzerinden servis 200 ve firma/kullanıcı doğrulaması 200 alındı. Ar-Ge 403 alıyor. Genel HTTP ve HTTPS/LAN güvenlik testleri geçti. Pilot ürünleri, Mikro stokları, reçete ve rotaları değiştirilmedi. Tarayıcıda görsel doğrulama yapılmadı.

## Resmî kaynaklar

- https://apidocs.mikro.com.tr/install
- https://apidocs.mikro.com.tr/apis/login-logoff
- https://apidocs.mikro.com.tr/guides
- https://apidocs.mikro.com.tr/MikroAPI.postman_collection_V17.json
