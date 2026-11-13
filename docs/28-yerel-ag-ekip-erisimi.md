# Yerel ağda ekip düzenleme erişimi

Kurulum: 9 Kasım 2026. Durum: etkin yerel ağ test yayını.

## Kullanım

Adres **https://192.168.1.120:8443**. Ekip aynı yerel ağda olmalı; sunucu bilgisayar açık kalmalı. Kullanıcı adı/şifre ile giriş yapılır. Aynı **MciProductPilot** test veritabanı kullanılır; ekip üyelerinin kaydettiği ürün, reçete ve rota değişiklikleri ortak kayıtlara yansır. MikroDesktop_SBACNC'ye yazma veya API entegrasyonu açılmadı.

Ekibe proje klasörünü, .env dosyasını veya .local/lan klasörünü göndermeyin. Yalnız **MCi-Ekip-Kurulum.zip** paketini ve her kişiye ayrı kendi hesap bilgisini iletin. ZIP içinde yalnız açık sertifika, kullanıcı düzeyinde sertifika kurulum CMD'si ve açıklama vardır. Şifre veya özel anahtar içermez.

İlk kullanım: ZIP'i klasöre çıkartın, **sertifikayi-kur.cmd** çalıştırın, sonra bağlantıyı tarayıcıda açın. Kurulum yalnız o Windows kullanıcısının güvenilen sertifika deposuna MCi sunucu sertifikasını ekler. Bu bilgisayarda sertifika yüklenip güvenilen HTTPS bağlantısı doğrulandı. Diğer bilgisayarlara yazılım/SQL kurulmaz; yalnız sertifika ve tarayıcı yeterlidir.

## Hesap ve yetkiler

- yonetici: Planlama ve Ar-Ge çalışma alanları; bilgisayar sahibi için.
- planlama1, planlama2, planlama3: Planlama alanı; ürün, reçete, rota ve algoritma işlemleri mevcut Planlama kurallarıyla.
- arge1, arge2: Ar-Ge alanı; teknik ölçü düzenleme, ürün/reçete/rota görüntüleme.

Özel hesap bilgileri **.local/lan/ekip-giris-bilgileri.txt** dosyasındadır. Hesabı ilgili kişiye tek tek dağıtın; yönetici hesabını ortak kullanmayın. Bu ilk test için departman hesaplarıdır; gerçek kişi adlarıyla kurumsal kullanıcı yönetimi/paneli değildir.

Şifreler sunucu ayarında scrypt hash olarak, güvenli dağıtım dosyasında ise yalnız bilgisayar sahibinin okuyabileceği klasörde açık olarak tutulur. Dizin ACL'si mevcut Windows kullanıcısı, SYSTEM ve Administrators ile sınırlıdır. Bu dosya/ayarlar Git'e dahil değildir. Oturum çerezi Secure, HttpOnly, SameSite=Strict; oturum 8 saat, sunucu yeniden başlayınca giriş yenilenir. Hatalı giriş denemeleri IP başına 10/15 dakika ile sınırlandırılır. CSRF, Origin ve Host kontrolleri vardır. İstemcinin rol başlığı hesabın izin verdiği rollerle karşılaştırılır; Ar-Ge hesabı Planlama rolünü taklit edemez.

## Yayın mimarisi

Node HTTPS sunucusu **192.168.1.120:8443** üzerinde derlenmiş apps/web/dist dosyalarını sunar. API proxy yalnız 127.0.0.1:3100'e gider; SQL veya API portları bu kurulumla ağa açılmadı. Vite geliştirme sunucusu 127.0.0.1:5173'te kalır. API başlangıçta yoksa LAN sunucusu derlenmiş yerel API'yi gizli başlatır; mevcut API işlemini durdurmaz. Sağlık kontrolü farklı yerel uygulamaya proxy yapılmasını engeller.

Güvenlik duvarı **MCi-Product-LAN-Test-8443**: gelen TCP 8443, yerel adres 192.168.1.120, uzak adres yalnız 192.168.1.0/24, program node.exe. Windows ağ profili Public olarak korundu; Any profili kullanılırken IP/port/program kapsamı açıkça sınırlandırıldı. Modem yönlendirmesi, internet yayını, SQL erişim kuralı veya başka uygulama kuralı değiştirilmedi. Yönetici onayıyla kural eklendi; adres filtresi Windows tarafından 192.168.1.0/255.255.255.0 olarak normalize edildiği de doğrulandı.

Sertifika .local/lan içinde bir yıllık yerel sunucu sertifikasıdır. Özel PFX dosyası ve parolası ekip paketinde yer almaz. DNS/sertifika güveni tüm şirketçe otomatik dağıtılmadı; her istemcide paketin kurulması gerekir.

## Başlatma, kapatma ve IP

**ag-paylasimini-baslat.cmd** gizli LAN sunucusunu açar. Aynı sunucu açıksa ikinci kopya oluşturmaz. **ag-paylasimini-durdur.cmd** yalnız bu projenin doğrulanmış LAN node işlemini kapatır; geliştirme ve SQL servisleri korunur. Windows kullanıcı girişinde yeniden açılması halen etkindir.

HKCU Run içinde yalnız **MCiProductLanTest** adlı kayıt eklendi. Sunucu Windows kullanıcısı oturum açınca otomatik başlar; bilgisayar kapalı veya uykudaysa ekip erişemez. Kalıcı servis, Windows otomatik kullanıcı girişi veya yeniden başlatma yapılandırılmadı.

IP DHCP ile değişebilir. 192.168.1.120 adresi için modem/DHCP sunucusunda rezervasyon şirket ağ yöneticisince yapılabilir; router'a bu çalışma sırasında erişilmedi. IP değişirse sertifika, host ayarı ve güvenlik duvarı birlikte güncellenmelidir. Başka Wi-Fi istemcilerinde ağ izolasyonu varsa şirket ağ ayarı ayrıca kontrol edilir.

Paylaşımı kalıcı kaldırmak için önce durdurun; yalnız MCiProductLanTest başlangıç değerini kaldırın ve yönetici olarak yalnız MCi-Product-LAN-Test-8443 kuralını silin. Sertifika güvenini kaldırmak isteyen kullanıcı sertifika-info.json içindeki thumbprint ile kendi kullanıcı Root deposundaki aynı sertifikayı kaldırabilir. Diğer kayıt/sertifikalara müdahale edilmemeli.

## Kayıtlar ve doğrulama

.local/lan/access.jsonl: giriş/çıkış olayları ve kullanıcı/rol/yöntem/yol/yanıt koduyla yazma istekleri. Parola, oturum anahtarı, CSRF veya istek gövdesi loglanmaz. Uygulamanın SQL işlem geçmişi de devam eder; bu dosya tek başına transaction seviyesinde kurumsal denetim değildir.

Kontroller: TLS sertifikası ve IP eşleşmesi, sistem güveniyle HTTPS 200, parola girişi/çıkış, yetkisiz API 401, rol taklidi 403, CSRF ve yabancı Origin 403, Host kontrolü, .env/.local dosyalarının sunulmaması, Planlama önizlemesi, Ar-Ge yetki reddi; 23 frontend testi, derleme ve mevcut HTTP kontrolleri geçti. Başlat/durdur/yeniden başlat döngüsü ve HKCU otomatik başlangıç kaydı kontrol edildi. Ürün kaydı eklenmedi/değiştirilmedi; yazma yetkisi sunucu önizleme/rol doğrulamasıyla sınandı. Başka fiziksel bilgisayardan ağ bağlantısı bu oturumda denenemedi; ilk ekip cihazında sertifika kurulup adres açılmalı.

Kaynaklar: [Node HTTPS](https://nodejs.org/api/https.html), [Microsoft yerel ağ adresiyle sınırlı güvenlik duvarı kuralları](https://learn.microsoft.com/en-us/powershell/module/netsecurity/new-netfirewallrule). Araçlar: scripts/lan-server.mjs, start-lan.ps1, stop-lan.ps1, enable-lan-firewall.ps1, test-lan.mjs. Gizli ayarlar dağıtım paketinden ve kaynak kontrolünden ayrıdır.


## Sertifika kurulum düzeltmesi

İlk kurucu yanındaki mci-ekip.cer dosyasına bağımlıydı; dosya bulunamadığında 0x80070002 hatası oluşabiliyordu. MCi-Sertifika-Kur.cmd artık yalnız açık sertifikayı kendi içinde taşır ve sabit thumbprint ile doğrular; dış .cer dosyası veya ZIP açma gerektirmez. Windows’un yerleşik PowerShell ve CurrentUser Root deposu kullanılır; özel anahtar/şifre içermez. Hem tek dosya hem güncellenmiş ZIP hazırlandı. Ayrı, boş bir klasörde yanında .cer olmadan /check ile sertifika çözümleme/depo doğrulaması geçti. Ekipte eski kurucu yerine bu yeni dosya çalıştırılmalı.
