# Yerel pilot uygulama ve doğrulama durumu

> Güncel durum (8 Kasım): PDM aktarımı, çap düzeltmeleri, çoklu seçim/MF çap-hatve tablosu ve yerel üretim kartı/reçete modülü uygulandı. Ayrı SQL test veritabanında ortak Blank/yarı mamul, manuel kg, kaplamasız reçete, revision/rol kontrolleri ve silme/değişiklik bağlantıları doğrulandı. Gerçek Mikro gönderimi yapılmadı; [14 numaralı belge](14-uretim-kartlari-receteler-ve-mikro.md) son kapsamdır. Aşağıdaki ilk pilot notları tarihsel kayıttır; güncel PDM durumu 09, sonraki değişiklikler 10–14 numaralı belgelerdedir.

Güncel durum: Sonraki kullanıcı talimatıyla PDM aktarımı tamamlandı; 12.757 ürün ve canlı PDM kontrol raporu var. Aşağıdaki “boş pilot/ürün sayısı 0” ifadeleri önceki doğrulama oturumunun tarihsel durumudur. En son kanıt ve sayımlar 09 numaralı belgede.

8 Kasım 2026. Kullanıcı yeniden başlatma sonrası kuruluma devam edilmesini sağladı. Yerel pilot, çalışan SQL Server bağlantısıyla doğrulandı. Kullanıcı denemesi sıradaki aşama; PDM ürünleri aktarılmadı, pilot ürün sayısı 0.

Güncel ek sürüm: MCi orijinal logosu/renkleri, moddan bağımsız çoklu seçim, form–kanal matrisi ve kullanıcının 84 ürününü silme talebi tamamlandı. Son doğrulama 13 çekirdek, 3 seçim mantığı, 13 SQL ve 5 HTTP kontrol grubudur; pilot 0 ürünle bırakıldı. Ayrıntılar ve eski test sayımlarının yerini alan kayıt 08 numaralı belgede.

Son kullanım güncellemesi: Kullanıcı başlatmayı yapamadığını belirterek uygulamanın açılmasını istedi. API ve Vite arka planda başlatıldı ve kullanım için açık bırakıldı. Arayüz HTTP 200, Vite proxy üzerinden SQL health=ok doğrulandı. Başlatma günlükleri `.local/app-start.stdout.log` ve `.local/app-start.stderr.log` altında. Aşağıdaki geçici test sunucusunu durdurma kayıtları önceki doğrulama oturumuna aittir.

## Uygulanan pilot kaynakları

- pnpm workspace: `apps/api` NestJS/TypeScript, `apps/web` React/TypeScript/Vite, `packages/core` ortak kodlama kuralları.
- SQL Server TypeORM entity/migration: CodingScheme, ProductFamily, Product, ChangeLog, GenerationBatch. `synchronize=false`, migration ayrı komut. Ürün tohumu yok; migration yalnız 6 kodlama tanımı ekler.
- Özelliklerden standart/özel ürün önizleme ve oluşturma; M/MF, UNC, UNF, BSP, UNJF başlangıç tanımları; M01–M60 ve M2,5 gösterimi. Algoritma taslağı/sürümü, Planlama etkinleştirmesi, bileşen/seçenek/çap/ad şablonu ekranları.
- M hatve 00; MF seçilebilir hatve. Inch dişlerde çapın tanımlı hatve kodu. Article ailesi ortak rastgele 4 rakam; yeni özel ana kod rastgele 10 rakam; iki türde soğutma son ekleri.
- Tür içi kodlama özelliklerinden mükerrerlik; mevcut üründe toplu işlemi bekletme. Transaction/SQL application lock, DB unique kısıtları ve istek anahtarıyla tekrar gönderim koruması gerçek SQL testlerinde geçti.
- Tek ürün listesi, güncel kod/ad/article/sipariş araması, tür/durum/eksik bilgi filtreleri, sayfalama, ürün ayrıntısı ve değişiklik geçmişi.
- Planlama ürün özellik/kod/durum güncellemesi; Ar-Ge 7 teknik ölçü güncellemesi; optimistic revision kontrolü. Eksik ürünün kullanımı mümkün. Eski kod arama aliası yok; aktif/pasif aynı kayıt üzerinde.
- Excel dışa aktarma mevcut filtreye uyan tüm ürünlerin 60 alanını taşır; ekran sayfasına/görünür sütuna bağlı değildir. Uygulanmayan özel article alanları boş kalır.

Yerel pilot rolü istek başlığındaki Planlama/Ar-Ge seçimiyle denenir; bu bir login sistemi değildir. API yalnız loopback'te açılır ve başka adreslerden istekleri reddeder. Bireysel hesaplar ve LAN/HTTPS yayın adımları sonraki aşamadır.

## Ortam ve çözülen SQL engeli

| Araç / adım | Doğrulanan durum |
| --- | --- |
| Node.js | Mevcut 26.13.0 kullanılıyor; Codex pnpm wrapper'ı ayrıca 24.22.1 kullanabiliyor. Her ikisi proje engine aralığında. |
| Git | Mevcut 2.56.0 kullanıldı. |
| pnpm | 11.25.0 kullanıcı npm klasörüne kuruldu; kullanıcı PATH'ine eklendi. |
| SSMS | Resmî winget Microsoft.SQLServerManagementStudio.22, sürüm 22.11.3; exe var. Kullanıcı Windows'u yeniden başlattı. UI açılışı henüz test edilmedi. |
| SQL Express | Winget bootstrapper'ı 17.0.1000.7, güncel bootstrapper minimum 17.0.1000.9 olduğundan resmî Microsoft Download Center'dan güncel sürüm alındı. Core medya Microsoft imzasıyla doğrulandı ve indirildi. |
| MCIEXPRESS | SQL Server 2025 Express 17.0.1000.7 (64-bit); kurulum kodu 0, servis Running. Başlangıçtaki sektör hatası giderildi. Eski SQL 2012 Native Client korundu. |
| Disk tanısı | Önce ForPerformance=65536 idi. Microsoft ayarı ve kullanıcının manuel restart'ı sonrası kurulum betiğinin <=4096 kontrolü geçti; SQL Engine çalıştı. |
| Düzeltme | ForcedPhysicalSectorSizeInBytes=`* 4095` yedeklenerek uygulandı. Repair 0x84B40002 ile, hiç başarıyla yapılandırılmamış bileşeni onaramadığını bildirdi. recover-failed-sql-install.ps1 yalnız 10 sistem DB dosyasını doğrulayıp yedekledi; aynı MCIEXPRESS bileşeni kaldırıldı (kod 0) ve yeniden kuruldu (kod 0). Başka instance kaldırılmadı. |
| Bağlantı | SQL yalnız 127.0.0.1/::1:14330; API 127.0.0.1:3100; web 127.0.0.1:5173. Dinleme adresleri Get-NetTCPConnection ile doğrulandı. |
| Sonraki işlem | Kullanıcı baslat.cmd veya pnpm dev ile yerel pilotu açıp mevcut ürünlerden birkaçını özelliklerinden sıfırdan oluşturacak. Yönetici kurulum betiğini tekrar çalıştırmak gerekmez. |

MciProductPilot ve MciProductTest, workspace sahiplik extended property kontrolüyle oluşturuldu; başlangıç migration'ı ikisinde de uygulandı. Uygulama ve migration hesapları ayrı; parolalar Git dışında `.env`'ye, ekrana yazılmadan kaydedildi. Uygulama hesabında yalnız okuma/yazma, migration hesabında yalnız proje DB'lerinde db_owner var. API sağlık kontrolü gerçek SQL Express bağlantısıyla başarılı; pilot boş kaldı. Windows otomatik yeniden başlatılmadı.

Kaynaklar: [Microsoft NVMe / SQL Server sektör uyumsuzluğu](https://learn.microsoft.com/en-us/troubleshoot/sql/database-engine/database-file-operations/troubleshoot-os-4kb-disk-sector-size), [Microsoft komut satırından hedef instance kurma/kaldırma](https://learn.microsoft.com/en-us/sql/database-engine/install-windows/install-sql-server-from-the-command-prompt?view=sql-server-ver17).

## Tamamlanan doğrulamalar

| Kontrol | Kanıt / sonuç |
| --- | --- |
| `pnpm build` | Core, API ve web üretim derlemesi geçti. |
| `pnpm typecheck` | Core/API/web geçti. |
| `pnpm test` | 11 test: PDM M ve ovalama kod/ad eşleşmeleri, UNF örneği, M/MF hatve, M2,5 ve M35/M60 sipariş gösterimi, özel/standart ayrımı ve soğutma, sürümle mükerrerlikten kaçmama, toplu kombinasyon ve bağımsız DIN aileleri, iki kez seçim, Ar-Ge ölçülerinin kimlik olmaması, bozuk kuralları reddetme. |
| API modül yükleme | Gerçek controller/DataSource modülleri Node'da SQL bağlantısı açmadan yüklendi. |
| `pnpm test:db` | 12 gerçek SQL kontrolü: migration, paralel aynı ürünün yalnız bir kez kaydı, mevcut üründe tüm batch'in durması, aile ortak kısa kodu, DIN aile ayrımı, özel kod/soğutma, Ar-Ge alan yetkisi/revision, eski kod araması, pasif/aktif, UUID harf biçimi, idempotency, algoritma sürümünün eski ürünü değiştirmemesi ve mükerrerliği aşamaması. Testler ayrı MciProductTest içinde çalıştı; fixture'lar temizlendi. |
| SQL'de bulunan hata | SQL Server uniqueidentifier değerlerini büyük harfle döndürdüğü için yeni algoritma sürümü eşlemesi bozuluyordu. API kimlikleri normalize edildi, karşılaştırmalar harf biçiminden bağımsız yapıldı. Aynı ürünü özellikleriyle kaydetme/listeme ve büyük harfli istek kimliği regresyon kontrolü geçti. |
| `pnpm test:http` | 4 grup: gerçek SQL health, Planlama önizleme, Ar-Ge rol reddi/hatalı DTO/UUID/sayfalama reddi, filtreli liste ve geri okunabilen gerçek XLSX yanıtı. Pilot DB'ye ürün eklenmedi. API/Web pnpm dev ile birlikte başarıyla başlatıldı. |
| `pnpm test:export` | Gerçek API Excel koduyla 2 yalnız-test kaydı, 60 sütunlu XLSX yazılıp geri okundu. Sayfa limiti aşımı, başında sıfırlı eski kod, Türkçe/İngilizce ad, teknik ölçü ve özelde null alanlar doğrulandı. DB'ye ürün yazılmadı. |
| Dependency audit | ExcelJS'in uuid 8.3.2 orta düzey bulgusu, dar `exceljs>uuid=11.1.1` override ile giderildi; kullanılan v4/CJS uyumu ve Excel testi geçti. Son `pnpm audit --prod --json`: tüm önem seviyelerinde 0 bulgu. |
| Betik sözdizimi | PowerShell betikleri AST ile, Node yardımcıları `node --check` ile kontrol edildi. |
| Önizleme sunucusu | Vite 127.0.0.1:5173 üzerinde Ready; ana sayfa HTTP 200 ve root öğesi doğrulandı. Vite proxy üzerinden /api/health gerçek SQL 17.0.1000.7 ve productCount=0 döndürdü. Kontrol sonunda geçici API/web süreçleri durduruldu; SQL servisi çalışır durumda bırakıldı. Başlatmak için baslat.cmd veya pnpm dev. |

## Tamamlanmamış doğrulamalar ve kapsam

- Tarayıcı açma işlemi önce reddedildi, kullanıcının genel yetkilendirmesi sonrasındaki doğrudan ikinci denemede de kayıtlı izin/politika engeli döndü. Alternatif browser/ham CDP vb. yol denenmedi. Görsel ve tarayıcı etkileşim testleri **yapılmadı**.
- Kullanıcının ilk sıfırdan ürün denemesi başlamadı. PDM ürünleri içeri aktarılmadı. Kaynak dosyalar değiştirilmedi.
- Eski kayıt aktarımı, uygulama içi eski kısa kod hata raporu ve tek tek düzeltme akışı daha sonraki aşamadır; şu an 06 numaralı Markdown tespit raporu var.
- LAN kullanıcı kimlik doğrulaması, HTTPS, şirket sunucusuna kurulum, gerçek yedek/restore ve ERP henüz yapılmadı.
- M35–M60 üretim çap kodu 35–60; M2,5 üretim çap parçası kaynak biçimi `02,5` başlangıç varsayımı olarak yapılandırılabilir. Sipariş çap biçimleri kullanıcı tarafından açıkça verilen 35.000/60.000/2.500'dür. Bu üretim istisnaları kullanıcı pilotunda doğrulanmalı.

Yerel pilotun SQL/API akışı doğrulandı. Görsel tarayıcı testi ve kullanıcının ürün kabul denemesi yapılmadığı için bu aşamalar tamamlandı sayılmaz. Sonraki iş boş uygulamada kullanıcının birkaç ürün oluşturup kod/ad/ölçü akışını denemesidir.

## Mamul rota bildirimi

8 Kasım — kullanıcı mamul rotalarının ortak göründüğünü bildirdi. Salt okunur kontrolde BF 180667021080008 için 1 operasyon/revision 1, TiN 180667121080008 için boş rota/revision 0 ve farklı mamul hedef UUID’leri görüldü. Bu bulgu fiziksel mamul kaydının paylaşıldığını doğrulamadı. Ekranda seçili aşama ve kayıt hedefi belirginleştirildi: “Mamul rotasını düzenliyorsunuz”, mamule özel kapsam açıklaması ve “Mamul rotasını kaydet” düğmesi. Geç gelen önceki ürün/aşama yanıtları istek sürümüyle yok sayılır; eşleşmeyen ürün/aşama verisi gösterilmez/kaydedilmez. Kullanıcı rotaları taşınmadı veya değiştirilmedi. Rota bağlamı seçim testi ve BF/TiN bağımsız kayıt SQL regresyonu eklendi. Görsel tarayıcı doğrulaması yapılmadı.
