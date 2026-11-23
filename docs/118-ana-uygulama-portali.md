# Ana uygulama portalı — yerel entegrasyon

Planlama bağımsız uygulama olarak korunur. `MCI_PORTAL_ENABLED=true` ile ayrı giriş ve kullanıcı yönetimi kapanır; her istek ana uygulamanın imzaladığı kimlik üzerinden doğrulanır. Bağımsız çalıştırmada mevcut giriş sistemi değişmez.

## Rol eşlemesi

| Ana uygulama | Planlama departmanı |
| --- | --- |
| Admin | yonetim |
| Planlama | planlama |
| Operasyon | satis |
| BayiKullanicisi, Plasiyer, Muhasebe, Depo | Erişim yok |

Departman ve çalışma alanı kontrolleri mevcut `auth-policy.ts` ve controller kurallarını kullanır. Eski kullanıcılar, kayıtlar, reçeteler ve iş emirleri dönüştürülmez veya silinmez. Portal görünüm tercihleri ana uygulamanın sabit kullanıcı kimliği ile ayrı saklanır; eski kişisel tercihler otomatik taşınmaz.

## Yerel çalıştırma

- Entegrasyon çalışma klasörü: `C:\projeler\mci-planlama-portal`.
- Ana uygulama geliştirme adresi: `http://127.0.0.1:5190/#planning`.
- Planlama API: `127.0.0.1:3094`; yalnız loopback dinler.
- `.env`: mevcut geliştirme SQL bağlantısı + `API_PORT=3094`, `MCI_PORTAL_ENABLED=true`, `MCI_PORTAL_SECRET` (en az 32 karakter, ana uygulama ile aynı).
- Ana uygulamanın yerel ayarında `Planning:Enabled=true`, `Planning:Upstream=http://127.0.0.1:3094`, `Planning:Origin=http://127.0.0.1:5190`, `Planning:Secret` bulunur.
- Web derlemesi sırasında da `MCI_PORTAL_ENABLED=true` olmalıdır; Vite tabanı `/planning/` olur.
- `pnpm build`, ardından repo kökünde `node apps/api/dist/main.js`.
- Portal anahtarı, `.env` ve `.local` Git'e eklenmez. Sunucuda herkese açık port açılmaz.

Yerel portal artık ana uygulamanın Mikro bağlantısını kullanır. `MCI_MAIN_ORIGIN=http://127.0.0.1:5091` ve ana uygulamada `Planning:FirmId=1` tanımlıdır. Mikro adresi/anahtarı/şifresi planlamaya kopyalanmaz; eski DPAPI ayarları bağımsız çalıştırma için korunur, portal modunda kullanılmaz. Yerel çevrimdışı mod kapatılmıştır.

Planlama sunucusu `/internal/planning-mikro/status` ve `/read` uçlarına zaman/yol/gövdeye bağlı HMAC imzasıyla başvurur. Ana uygulama loopback ve imzayı doğrular; yalnız `SBACNC_TEST` için `SqlVeriOkuV2` çağırır. Yazma yöntemleri, SQL yazma anahtar sözcükleri, yorumlar ve noktalı virgüllü komutlar reddedilir. Ana bağlantı değişirse sürüm doğrulaması eski okuma oturumunu durdurur. Yeni bağlantı sürümü önbellek anahtarına dahildir.

Portal API'sinde GET/HEAD dışındaki işlemler yalnız okuma/hesaplama, bağlantı testi, görünüm tercihi ve bildirim okuma uçlarıyla sınırlıdır. İş emri, stok, reçete ve doğrudan SQL değişiklikleri bu aşamada kapalıdır. Bu sınırlama bağımsız uygulamanın mevcut yetkilerini değiştirmez. Hiçbir Mikro üretim kaydı oluşturulmamış; migration/seed çalıştırılmamıştır. Canlıya geçiş ayrı değerlendirilmelidir.

## Kontroller

`node --test scripts/test-portal-auth.mjs` kimlik imzasını, zaman sınırını, yol/gövde/HTTP yöntemi bağını, sahte rol başlıklarını, satış erişimini ve yerel hesap işlemlerinin engellenmesini doğrular. `pnpm test` mevcut çekirdek hesaplama testlerini çalıştırır. Ana uygulamadaki `PlanningPortalPolicyTests` rol eşlemesini kontrol eder.

Ana proxy her istekte güncel ana kullanıcı oturumunu ve veritabanındaki rolü kontrol eder. İlk girişte şifre değiştirme ve cihaz onayı ana oturumda uygulanır. Yazma isteklerinde aynı kaynak ve CSRF doğrulaması gerekir; portal imzası tarayıcıya verilmez.

## İş emri önizlemesi
Portalda üretim talebi bağlamı ve workflow-preview açıktır. Önizleme yalnız yerel onay kaydı oluşturur; workflow-start/resume/confirm kapalıdır. Hammadde seçenekleri de ana uygulamanın ortak salt okunur bağlantısından alınır. Gerçek aktarım bu aşamada açılmamıştır.

## Yerel SQL pilotu — 20.11.2026
- Eski LAN adresi bu sunucudan erişilemedi. SQL hedefi `MCI_PLANNING_SQL_SERVER` ile açıkça sabitlenir; veritabanı yine yalnız MikroDesktop_SBACNC_TEST olabilir. SQL şifresi CurrentUser DPAPI ile Git dışı settings.json içinde korunur.
- Ana uygulamada Development + Planning:TestTransferEnabled, planlamada MCI_PLANNING_TEST_TRANSFER birlikte kullanılır. Portal yalnız workflow-start/resume işlemlerini açar; genel SQL veya stok/reçete yazımı açılmaz. Talep API ile, mevcut transaction kullanan iş emri/aktifleştirme SQL ile yürür.
- SQL bağlantı/yazma yetkisi talep oluşturulmadan önce kontrol edilir. Ekranda önizleme ile aktarım onayı ayrıdır; alanlar değişirse önizleme temizlenir.
- Gerçek test: 180768023080516 / 55 adet; talep MCI 25, iş emri MCI0000025 0001, durum aktif. 55 adet mamul + 55 adet 7680-23080516 yarı mamul, 2 operasyon (M 2500 sn / Pc 1750 sn), talep-planlanan miktar 55 ve tek eşleme bağımsız SQL okumayla doğrulandı. Stok hareketi ve operasyon gerçekleşmesi 0.
- Aynı workflow-start isteği tamamlanmış mevcut iş emrini döndürdü; tekrar iş emri oluşturmadı. Yerel yönetici ekranında aktif iş emri görüldü.
- Test kayıtları SBACNC_TEST üzerinde bırakıldı. Git push/canlı dağıtım yapılmadı.
