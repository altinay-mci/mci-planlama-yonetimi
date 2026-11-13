# GitHub ve sunucuya taşıma

13 Kasım 2026

## Kapsam

Özel depo: `altinay-mci/mci-planlama-yonetimi`. Kod, migration ve test betikleri sürümlenir. Veritabanı, kullanıcı parolaları, bağlantı ayarları ve üretilen belgeler ayrı taşınır. Yeni klon mevcut ürün verilerini içermez.

Mevcut çalışma Windows'a bağlıdır: Mikro parolaları DPAPI CurrentUser ile korunur, PDF'ler Windows Arial yazı tiplerini kullanır ve ağ kurulum betikleri PowerShell içindir. Bu rehber Windows sunucusunu esas alır. Linux sunucuya geçiş ayrıca uyarlama gerektirir.

## Sunucuda geliştirme ortamı

Git, proje engines koşulunu sağlayan desteklenen Node.js LTS, `package.json` içindeki pnpm sürümü ve SQL Server kurulu olmalıdır. Sunucuda ayrı geliştirme ve yayın klasörleri/veritabanları kullanın; çalışan yayın klasöründe kod düzenlemeyin.

```powershell
git clone https://github.com/altinay-mci/mci-planlama-yonetimi.git
Set-Location mci-planlama-yonetimi
pnpm install --frozen-lockfile
Copy-Item .env.example .env
```

`.env` içindeki SQL adresi, port, veritabanı ve hesapları sunucuya göre doldurun. Uygulama hesabı ile migration hesabını ayırın. Veritabanını ve bu hesapları SQL yöneticisi hazırlamalıdır. `complete-sql-setup.ps1` bu bilgisayarın geçmiş SQL/disk onarımına özeldir; yeni sunucuda genel kurucu olarak çalıştırmayın.

Mevcut uygulama SQL veritabanının tam yedeğini alın, sunucuda ayrı veritabanına geri yükleyip doğrulayın. Ardından:

```powershell
pnpm build
pnpm db:status
# Yedek ve hedef veritabanı doğrulandıktan sonra eksik migration'lar:
pnpm db:migrate
pnpm test
pnpm dev
```

Geliştirme arayüzü: `http://127.0.0.1:5173/`; sağlık kontrolü: `http://127.0.0.1:3100/api/health`.

`test:db` ve Mikro SQL test betikleri normal kurulum komutları değildir. Bazıları test veritabanına yazma veya temizlik yapar; hedef ve kapsam okunmadan topluca çalıştırılmamalıdır.

## Yerel durum ve Mikro bağlantısı

`.local` içindeki çevrimdışı kuyruklar, hesap görünüm tercihleri, iş akışı ilerlemesi ve kontrol kayıtları Git'te bulunmaz. Taşımadan önce bekleyen çevrimdışı işlemleri ve yarım iş emri akışlarını listeleyin. Eski ve yeni uygulamayı aynı kuyrukla eşzamanlı çalıştırmayın. Gerekli yerel durum güvenli dosya aktarımıyla ayrıca taşınmalıdır; silinip atlanmamalıdır.

Mikro API/SQL parolaları Windows kullanıcı hesabına bağlı şifrelenmiştir. `.local` kopyalamak bu parolaları yeni sunucuda kullanılabilir yapmaz. Uygulamayı çalıştıracak Windows hesabıyla bağlantı ayarlarını yeniden kaydedin; açık parolaları Git'e eklemeyin. Eski `.local/mikro-sql/approvals` dosyalarıyla işlem onaylamayın; hedefte yeni önizleme hazırlayın.

## Ekip erişimi ve yayın hazırlığı

API loopback adresinde kalmalıdır. Vite geliştirme sunucusunu internete açmayın. Mevcut LAN giriş katmanı için:

1. `pnpm build` ile arayüz/API çıktılarını oluşturun.
2. Sunucuda `node scripts/configure-lan.mjs` çalıştırın. Oluşan `.local/lan/config.json` içindeki host/subnet değerlerini sunucu ağına göre düzeltin; betiğin varsayılanı eski bilgisayarın ağıdır.
3. `scripts/configure-lan-certificate.ps1` ile sunucuya ait sertifika üretin veya kurumsal HTTPS sertifikasını uygun biçimde sağlayın. Başka makinenin özel anahtarını repoya eklemeyin.
4. Güvenlik duvarı betiğini hedef ağ ve port açısından inceleyin; yalnız gerekli yerel ağı açın.
5. `scripts/start-lan.ps1` ile başlatın; `scripts/stop-lan.ps1` ile durdurun. Ekip giriş bilgileri yalnız `.local/lan/ekip-giris-bilgileri.txt` dosyasına yazılır ve kişilere ayrı iletilir.

Bu başlatma betiği Windows servisi kurmaz. Otomatik açılış, servis hesabı, TLS yenileme, SQL/yerel durum yedekleri ve geri yükleme denemesi yayın öncesinde hazırlanmalıdır. LAN katmanını genel internet yayını gibi kullanmayın.

Mevcut Mikro entegrasyonunda test firma kontrolleri vardır. Gerçek SBACNC firmasını sırf ayar adını değiştirerek kullanmayın; canlı geçiş ve salt değiştirilmiş alan aktarımı ayrıca doğrulanmalıdır.

## Sonraki güncellemeler

Geliştirme klasöründe ayrı dal kullanın, test edip commit/push yapın. Yayın klasörünü yalnız doğrulanan commit'e güncelleyin. Güncelleme öncesi SQL ve gerekli `.local` durumunu yedekleyin; sonra bağımlılıkları kurup derleyin, gerekiyorsa migration çalıştırın ve servisi yeniden başlatın. Kaynak kodu geri almak SQL migration'ını otomatik geri almaz.

Sunucu işletim sistemi, SQL instance adı, yayın adresi ve servis hesabı henüz bu rehber kapsamında yapılandırılmadı; GitHub hazırlığı bunların tamamlandığı anlamına gelmez.
