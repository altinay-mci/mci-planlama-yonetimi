# Sistem mimarisi

> 8 Kasım güncellemesi: ProductRouteEditor mevcut ürün reçete penceresinde ProductionService üzerinden çalışır. Rotalar aynı SQL veritabanında sürüm ve kilit kontrolleriyle saklanır; ayrı servis eklenmedi. [Rota kapsamı ve kanıtlar](15-urun-bazli-uretim-rotalari.md).

> Güncel mimari eki: ProductionController/ProductionService mevcut NestJS uygulamasına modül sınırı olarak eklendi; React ürün bazlı reçete penceresi aynı API’yi kullanır. Üretim kartları ve reçeteler TypeORM migration ile SQL’de saklanır. Ayrı servis/kuyruk eklenmedi. Mikro’ya henüz bağlantı yok; önce salt okunur aktarım paketi ön kontrolü hazırlandı. Ayrıntılar ve aşamalı entegrasyon kararı [14 numaralı belgede](14-uretim-kartlari-receteler-ve-mikro.md).

Son güncelleme: 8 Kasım 2026. Durum: Onaylı NestJS/React yerel pilotu ve TypeORM migration uygulandı; MCIEXPRESS çalışıyor. Gerçek SQL ve HTTP kontrolleri geçti. Bireysel hesaplar, LAN/HTTPS, şirket sunucusu ve ERP sonraki aşamalar. Kanıtlar 07 numaralı belgede.

## Yaklaşım ve iletişim

Tek dağıtılabilir NestJS backend ve React frontend önerilir. Modüller tek uygulama içinde ayrılır; mevcut ihtiyaçlar mikroservis, mesaj kuyruğu veya ayrı arama sunucusunu gerektirmiyor.

```mermaid
flowchart LR
  U[Türkçe React arayüzü] -->|HTTPS / JSON REST| A[NestJS API]
  A -->|TypeORM / mssql / TCP| D[(SQL Server Express)]
  A -. Son aşama .-> E[ERP entegrasyon adaptörü]
```

Tarayıcı veritabanına doğrudan bağlanmaz. Kod üretimi, yetki kontrolü ve veri doğrulama backend'de çalışır. Frontend yalnızca ön doğrulama ve kullanıcı deneyimini sağlar.

## Teknoloji kararı taslağı

| Bileşen | Öneri ve gerekçe |
| --- | --- |
| Backend | Kullanıcı tercihiyle Node.js + TypeScript + NestJS; modül, doğrulama ve yetki katmanları için uygun. |
| Frontend | React + TypeScript + Vite; veri giriş ekranları ve geliştirme süreci için uygun. |
| ORM | TypeORM + mssql; resmî sürücü belgesi SQL Server desteğini doğruluyor. NestJS resmî entegrasyonu mevcut. |
| Migration | Sürümlenen TypeORM migration dosyaları; otomatik şema eşitleme kapalı. |
| Paket yönetimi | pnpm workspace, kilitli bağımlılıklar; kurulumda uyumlu kesin sürümler kaydedilecek. |
| Veritabanı | Mevcut uygun motor yoksa SQL Server 2025 Express adayı; kapasite uygunluğu hacim yanıtından sonra kesinleşir. |

TypeORM 1.0 resmî notları NestJS entegrasyonu için `@nestjs/typeorm` 11.0.1+ uyumluluğunu belirtiyor. Nihai NestJS/TypeORM/mssql sürüm grubu, onay sonrası npm peerDependencies ve gerçek SQL Server migration testiyle doğrulanıp kilitlenecek. Paket deposuna ilk salt okunur sorgu sandbox ağ izni nedeniyle tamamlanamadı; kesin sürüm doğrulandı sayılmıyor.

## SQL Server Express değerlendirmesi

Microsoft'un SQL Server 2025 tablosuna göre Express sınırları: veritabanı başına 50 GB ilişkisel veri, instance başına en fazla 1 soket veya 4 çekirdekten küçük olanı, buffer pool için 1.410 MB. SQL Server Agent, TDE, yerleşik yedek şifreleme/sıkıştırma ve Always On availability groups yoktur. Toplam işlem belleği buffer pool sınırıyla aynı kavram değildir.

Yaklaşık 14.000 ürün, en fazla 5 eşzamanlı kullanıcı ve dosya eki bulunmaması, Express'i bu ihtiyaç için uygun bir başlangıç adayı yapıyor; bu bir performans garantisi değildir. Yıllık artış, gerçek satır boyutları ve sorgular henüz bilinmiyor. Tam kaynak veriye yakın test verisiyle 5 eşzamanlı kullanıcının arama/kaydetme işlemleri ölçülecek. Veri büyümesi, sorgu gecikmesi veya yüksek erişilebilirlik ihtiyacı sınırları aşarsa Standard ya da yönetilen SQL Server seçeneği değerlendirilecek.

İncelenen geliştirme bilgisayarı Windows 11 Pro x64; Windows 10 adını döndüren eski kayıt girdisi yerine CIM sonucu esas alındı. Canlı hedef şirket sunucusudur; bu bilgisayarın envanteri sunucunun uygunluğunu kanıtlamaz. Sunucunun işletim sistemi, mevcut SQL instance'ları, kaynakları, sertifikası, yedek alanı ve erişim yetkileri ayrıca incelenmeden kurulum/yayın kararı kesinleştirilmeyecek.

## Modüller ve önerilen klasör düzeni

Bu ağaç yalnızca tasarım; uygulama klasörleri henüz oluşturulmadı.

```text
apps/api/src/
  auth/             oturum ve kullanıcı doğrulama
  users/            kullanıcı ve rol atamaları
  products/         ürünler, stok kartı adı, teknik özellikler
  coding/           standart algoritma ve özel kod üretimi
  code-schemes/     değiştirilebilir, sürümlü kod/ad kuralları
  generation/       toplu kombinasyon önizleme ve oluşturma
  imports/          Excel eşleme, ön kontrol, aktarım
  audit/            iş değişiklik kayıtları
  reports/          onaylanan raporlar
  integrations/erp/ yalnızca son aşamada
  database/         DataSource ve migration dosyaları
apps/web/src/
  features/         iş modüllerinin ekranları
  components/       ortak arayüz
  api/              tipli API istemcisi
docs/
```

İş kuralları React bileşenlerine veya controller içine gömülmez; servislerde ve test edilebilir kod üretim bileşeninde tutulur. Ortak tip paketi ancak gerçek paylaşım ihtiyacı oluşursa eklenir.

### Excel incelemesinin mimariye etkisi

- Standart kod çözümleme ile standart kod üretimi ayrı işlevler olacak. Kaynaktaki MID/IF eşlemelerinin ters çevrilmesi tek başına üretim algoritması kabul edilmeyecek; aynı özelliğe çıkan farklı kodlar var.
- Kullanıcı doğrulaması: PDM Excel kod oluşturma algoritmasını içermiyor. Ayrı `Ürün Kodlamamız (1).xlsx` sonradan alındı; beş aileye ait kodlama sözlükleri incelendi. Standart üretim bileşeni, aile ve sürüme bağlı onaylı eşlemeleri kullanacak; eksik eşleme varsa tahmini kod üretmek yerine işlemi durduracak.
- Standart ana kod için mevcut 15 haneli bileşim, özel ana kod için rastgele 10 rakam akışı tasarlanıyor. Her iki türde varsa -ICA/-ICAR/-ICR eklenir; tam kodun uzunluğu son eke bağlıdır. Eski 181 kodu veya tarihsel kodlar yeni kuralla kendiliğinden yeniden üretilmeyecek.
- Özel ürün kodlama akışı article ailesi/kısa isim ayırmaz ve bu alanları üretmez. 10 haneli ana kod ve varsa soğutma eki atanır; standart sipariş kodu oluşturma yolu çağrılmaz. Teknik ürün tipi, özellikler, iki dilde ad ve aynı tür içindeki mükerrerlik kontrolü kodlama ailesinden bağımsız devam eder.
- Kullanıcı doğrulaması: 181 eski sistemi yeni kurallara temel olmayacak. M dişte 00, MF dişte tablo hatvesi kullanılacak. Hatve gösterimleri aile/birim bağlamında normalize edilecek; 1411→1.411 ve ilgili 1587→1.587 kuralı doğrulandı. PDM'deki 1.588 uyumsuzlukları otomatik genel yuvarlamayla gizlenmeyecek.
- Aynı özelliklere birden fazla kod açıklaması çıkabildiğinden görünen etiket yerine kararlı referans kimlikleri kullanılacak. Kod sözlüğü değişikliği mevcut ürün kodlarını geriye dönük değiştirmeyecek; sürüm ve işlem kaydıyla izlenecek.
- Özel rastgele kodun hanelerinden teknik özellik çıkarılmayacak. Teknik bilgiler kendi alanlarında tutulacak; Türkçe/İngilizce etiketler aynı özellik kimliğine bağlanacak.
- Kaynak Excel formülleri uygulamada çalıştırılmayacak; doğrulanmış eşlemeler ve kurallar backend'de uygulanacak. Formülün kayıtlı sonucu olmayan alanlar aktarımda ayrı hata/inceleme konusu olacak.
- Ar-Ge/Planlama aynı ürün ekranında alan bazlı izinlerle çalışacak; dosyanın renklerinden yetki üretilmeyecek. Temel otomatik çıktı/manuel ölçü ayrımı kullanıcı tarafından doğrulandı; kayıt sırası, onay ve sonraki düzeltme izinleri açık.
- Ürün adları ve kodlar farklı benzersizlik kurallarıyla ele alınacak. Kaynakta İngilizce adlar tekrar edebiliyor; stok kartı adı benzersiz ürün anahtarı sayılamaz.
- Excel aktarımı teknik özellik eşitliği, kodun tarihsel biçimi ve kaynak adın korunmasını ayrı kontrollerle ele alacak. İlk veri yüklemesi temiz veri varsayımıyla başlamayacak.

## API tasarımı önerisi

- `/api/v1/products`: sayfalı/filtreli liste ve ürün oluşturma; `/products/:id`: ayrıntı ve kontrollü güncelleme.
- `/api/v1/codes/preview`: doğrulama ve önizleme; kodu rezerve etmez. Kesin kod ürün kaydı transaction'ında atanır.
- `/api/v1/imports`: dosya ön kontrolü, hata raporu ve onaylanan aktarımı tamamlama; kesin alt yollar aktarım akışında belirlenecek.
- `/api/v1/auth` ve `/api/v1/reports`: kimlik doğrulama seçimi ve rapor kapsamına göre kesinleşecek.
- Tutarlı hata gövdesi: makine kodu, Türkçe mesaj, alan hataları, istek kimliği. Geçersiz veri 400, yetkisiz oturum 401, yetersiz yetki 403, çakışma 409.
- Liste boyutu sınırı, izinli filtre/sıralama alanları; istemcinin gönderdiği sahiplik/yetki bilgisine güvenilmez.
- Tekrarlanan kaydetme/aktarım istekleri mükerrer ürün oluşturmamalı; idempotency anahtarı ve veritabanı kısıtları birlikte tasarlanacak.
- Güncellemede departmanın yazabileceği alanlar backend'de izin listesiyle sınırlandırılacak; istemciden gelen fazladan yetkisiz alanlar reddedilecek. Kullanıcının başka departmanın alanlarını gövdede göndererek değiştirmesi engellenecek.
- Planlamanın kod/ad oluşturma işlemleri ayrı yetkiyle çalışacak; türetilmiş kod ve adların istemciden serbest metinle değiştirilmesine bu alan sahipliği nedeniyle izin verilmeyecek. Kısa İsmi için 1000–9999 aralığında 4 rakamlı rastgele atama backend'de yapılacak; aileler arasında benzersizlik veritabanı kısıtıyla korunacak.

## Kimlik doğrulama ve yetkilendirme

Kesin iş rolleri Ar-Ge ve Planlama. Planlama ürün özelliklerini seçer, kaydı başlatır, kodlama algoritmasını oluşturur ve aktif eder; kod/ad/sınıflandırmalar otomatik üretilir. Ar-Ge ürünün Z–AF ölçülerini manuel doldurur ve teknik tanımlarla çalışır. Eksik ürün kullanılabilir, eksikler görünür. Alan bazlı izinler aynı ürün sekmesinde uygulanır; API alan izinlerini aşan veri kabul edilmez. Kod düzeltilebilirliği kullanıcı tarafından onaylandı; bunu kimin yapacağına ilişkin ince yetkiler ve hesap yönetimi son grupta netleşecek. Eşzamanlı kayıtta sürüm kontrolü kullanılır.

Standart yeni ürünlerde her Kısa Article Kodu bir ürün ailesidir ve ortak 4 rakamlı kısa kod kullanır; başka aile aynı kodu alamaz. Paralel yeni atamalar transaction/kısıtlarla korunur; kapasite dolarsa açık hata verilir. Kullanıcı tarihsel aile/kısa kod çelişkilerinin aynen aktarılmasını istediğinden yeni kurallar tüm kaynak satırlarını reddeden koşulsuz kısıtlarla uygulanmayacak. Kaynak ürün üzerindeki eski kod korunur, aileye ait doğrulanmış yeni eşlemeden ayrı izlenir. Özel ürünün article ailesi bağı olmaz.

Planlama kaydı başlatır; Ar-Ge sonradan tamamlar. Tamamlanma durumu ile kullanılabilirlik ayrı kavramlardır: eksik ölçü ürün kullanımını engellemez; eksik alanlar ekran/raporda gösterilir. Eksik değerler sıfırla doldurulmaz. Tür içi mükerrerlik kontrolü yalnız dolu alanları eşit sayarak farklı eksik ürünleri kesin mükerrer ilan etmemeli; kesin kimlik alanları kararlaştırılacak.

Kayıt ve kod değiştirilebilir; özellik düzeltmesi mevcut kararlı ürün kimliğinde yapılır. Kod/özellik/ad/soğutma güncellemesi yetkili bir işlemde çakışma kontrolüyle tutarlı kaydedilir ve değişiklik geçmişi tutulur. Ar-Ge P ile seçilmiş nominal hatvenin uyuşmazlığı görünür doğrulanır; düzeltme, otomatik yeni ürün açılması anlamına gelmez. Aile değiştirildiğinde diğer aile ürünlerinin kodları kendiliğinden değiştirilmez. Eski kodun alias/arama politikası hâlâ açık.

### Değiştirilebilir algoritmalar ve toplu üretim önerisi

İlk sürümde tanım yönetimi, mevcut algoritmanın düzenlenmesini ve yeni diş/ürün tipine algoritma eklemeyi destekleyecek. Kullanıcı kararıyla algoritmayı Planlama oluşturur ve aktif eder. Yönetim ekranı önerisi: bileşen sırası/genişliği, seçenek→kod eşlemesi, sabit/rastgele bölüm, koşul, soğutma eki ve PDM dizilimindeki Türkçe/İngilizce ad şablonu. Keyfî JavaScript/SQL çalıştırılmayacak; gerekli bir kural ifade edilemiyorsa eksik yetenek bildirilecek.

Algoritma taslağı → örnek testleri → önizleme → Planlama tarafından etkinleştirme yaklaşımı önerilir. Kullanıcı yeni sürümün yalnız yeni oluşturulacak ürünlerde kullanılacağını doğruladı; eski ürünlere algoritma uygulanmaz ve toplu yeniden kodlama yapılmaz. Ürün kendi oluşturulma sürümünü korur. Mevcut üründe yetkili düzeltme kararı ayrı geçerlidir; algoritma aktif etme bu düzeltmeyi kendiliğinden başlatmaz.

Toplu üretim önce adayları hesaplar; M01–M60 işaretli çaplar ve seçilen kanal/kaplama kombinasyonları kullanılır. DIN aileleri bağımsızdır. Mevcut eşleşmede “Mevcutta bu kayıt var” gösterilir ve iş bekletilir; kendiliğinden atlama/devam veya üzerine yazma yok. Ön kontrolde çakışma varsa yeni kayıtlar yazılmadan kullanıcıya gösterilmesi önerilir. Kaydetme anındaki yarış da yeniden kontrol edilir; hatanın önceki parçalara etkisi işlem boyutuyla birlikte tasarlanacak ve kısmi başarı gizlenmeyecek. Aynı isteğin tekrarı ikinci ürün oluşturmamalı. Ayrı kuyruk servisi zorunlu varsayılmaz.

Son mükerrerlik kararı: aynı tür + kodlama algoritmasındaki ürünü tanımlayan özellikler teknik kimliği oluşturur. L1/L2/L3/P/DK/D2/SW ölçüleri ve rastgele atanan kod/adlar bu kimliğe yeni ürün ayırıcı olarak eklenmez. Kodlamada seçilen nominal hatve/çap ise kaynak kuralın parçasıdır; Ar-Ge'nin sonradan girdiği P alanıyla karıştırılmaz. Yeni algoritma sürümü aynı özellikte ikinci ürünü açmak için tek başına farklılık sayılmaz.

Arama yalnız güncel kodları kullanır; önceki kodlar audit geçmişinde tutulabilir ama arama aliası olmaz. Aktif/Pasif durum ve teknik tamamlanma birbirinden ayrı tutulur. Pasiften aktife dönüş aynı ürün kaydını etkinleştirir; fiziksel silme ve kodun başka ürüne devri ayrıca karar gerektirir. Excel dışa aktarma ilk sürüm kapsamındadır; kullanıcı/SSO ve sunucu yapılandırması son analiz grubuna bırakılmıştır.

### Liste, çıktı ve ilk deneme

Standart/özel ürünler tek listede, ürün türü filtresiyle gösterilir. Excel çıktısı aynı filtreleri backend'de kullanır ve eşleşen bütün ürünlerin tüm ürün alanlarını alır; ekran sayfalaması/gizli sütunlar çıktıyı eksiltmez. Özelde uygulanmayan article/kısa isim alanları boş kalır. Tüm ürün bilgileri ifadesi parola, oturum, sistem sırlarını veya ayrıca istenmeyen audit geçmişini kapsamaz.

İlk pilot boş ürün verisiyle çalışır; PDM otomatik seed veya toplu import olarak yüklenmez. Kullanıcı mevcut birkaç ürünün özelliklerini sıfırdan girer, kod/adları referans PDM ile karşılaştırır. Kodlama sözlüklerini yapılandırmak ürün kayıtlarını içeri aktarmakla aynı işlem değildir. Eski aile/kod istisnaları ilk denemeye taşınmaz. Toplu aktarım ve onun hata raporu akışı deneme değerlendirmesinden sonraki aşamadır.

### Tarihsel aile/kısa kod çelişkileri için geçiş

Tüm kaynak ürünler kendi kısa kod ve sipariş koduyla korunur; 06 raporundaki çelişkiler kayıtları birleştirme/yeniden kodlama veya aktarımı durdurma nedeni yapılmaz. Uygulama içi hata raporu kaynak satırı, aile, mevcut kodlar ve çözüm durumuyla ilgili ürüne açılır. Kullanıcı kayıtları tek tek düzeltir; değişiklik sonucu bağlı sipariş kodları için etki gösterilir, kaydetme sonrası hata durumu yeniden hesaplanır. Otomatik çoğunluk seçimi veya ailede toplu zorla eşitleme yok.

Yeni kod tahsisi bütün içe aktarılmış mevcut değerleri dolu kabul eder; eski çatışma yeni çatışma üretme izni değildir. Çelişkili eski aileye yeni çap eklenirken hangi aile kısa kodunun kullanılacağı belli değilse kod tahmin edilmez; mevcut kayıt kullanımını engellemeden yalnız bu yeni oluşturma işlemi uyarıyla bekletilir. Canonical yeni eşleme ile tarihsel satır değerlerinin ayrımı ve yarış kontrolü veri modeliyle korunacak.

İlk öneri aynı origin üzerinden güvenli, HttpOnly cookie ile sunucu taraflı oturum; oturumlar veritabanında ve süreli tutulur. Yazma isteklerinde CSRF koruması, oturum yenileme/iptal, giriş denemesi sınırı uygulanır. Parolalı giriş seçilirse güncel güvenli parola hash kütüphanesi kullanılır. Kurumsal AD/Entra/SSO varsa yerel parola yerine o entegrasyon değerlendirilecek. İnternet erişimi gereksinimi bu kararı etkiler.

## İşletim, dosyalar ve yayınlama

- Geliştirmede yalnızca loopback arayüzü; 3000 ve 3001 başka Node süreçlerinde dolu. API için 3100 ve Vite için 5173, ancak yeniden boşluk kontrolünden sonra önerilir.
- Canlı hedef şirket sunucusu ve yerel ağdır; internet yayını kapsamda değildir. Öneri: React statik derlemesi ve NestJS aynı origin altında HTTPS reverse proxy üzerinden; backend sunucu işletim sistemine uygun servis olarak. İç DNS adı ve şirketçe güvenilen TLS sertifikası sunucu incelemesinde belirlenecek. Vite geliştirme sunucusu canlı yayın aracı değildir.
- SQL Server yalnızca backend'e gerekli kapsamda erişilebilir olacak. Mevcut instance ayarları ve firewall değiştirilmeden yeni ihtiyaçlar incelenecek. Uygulama hesabı sysadmin olmayacak; migration için ayrı yetki kullanılacak.
- Sırlar ortam/servis yapılandırmasında; depoya parola yazılmaz. Geliştirme, test ve canlı veritabanları ayrılır.
- İlk sürümde teknik çizim/fotoğraf/PDF yükleme ve kalıcı ek dosya deposu yok. Excel aktarımı için dosya boyutu/türü/satır sınırları ve geçici dosyaların temizlenmesi ayrıca uygulanır; kaynak Excel dosyaları değiştirilmeyecek.
- Yapılandırılmış uygulama günlükleri, istek kimliği, dönen dosyalar; parola, oturum bilgisi ve hassas veri loglanmaz. İş denetim kayıtları ürün işlemiyle tutarlı kaydedilir.
- SQL Agent bulunmadığı için Windows Görev Zamanlayıcı ile kontrol edilen yedekleme önerilir. Günlük tam yedek, ayrı disk/cihazda şifreli kopya başlangıç önerisidir; RPO/RTO ve saklama süresi kullanıcıyla belirlenecek. Daha düşük RPO gerekirse recovery modeli ve log yedeği planı değişir.
- Canlıya geçmeden ayrı veritabanına gerçek geri yükleme testi, ürün sayısı ve kod kontrolü yapılır. Yedek dosyasının varlığı tek başına kabul değildir. Hata bildirimi ve sorumlu kişi tanımlanır.

## Resmî kaynaklar

Uygulamada sabitlenen sürümler: NestJS 12.4.0, @nestjs/typeorm 12.0.3, TypeORM 1.1.2, mssql 12.7.14, React 19.3.1, Vite 8.3.6, TypeScript 6.0.3, pnpm 11.25.0. NestJS 12 ESM paketleriyle API NodeNext/ESM olarak derlenir. npm peerDependencies ve modül yükleme kontrolü yapıldı; gerçek migration uyumluluğu henüz SQL üzerinde doğrulanmadı. ExcelJS 4.4.0 içindeki uuid, uyumlu 11.1.1 sürümüne dar kapsamlı override ile sabitlendi; gerçek Excel dışa aktarma testi ve prod bağımlılık denetimi geçti.

7 Kasım 2026 tarihinde incelendi:

- [TypeORM SQL Server sürücüsü](https://typeorm.io/docs/drivers/microsoft-sqlserver/)
- [TypeORM migration yaklaşımı](https://typeorm.io/docs/migrations/why/)
- [TypeORM 1.0 ve NestJS uyumluluğu](https://typeorm.io/blog/typeorm-1-0/)
- [NestJS TypeORM entegrasyonu](https://docs.nestjs.com/data/typeorm)
- [SQL Server 2025 sürüm özellikleri ve sınırları](https://learn.microsoft.com/en-us/sql/sql-server/editions-and-components-of-sql-server-2025?view=sql-server-ver17)
- [SQL Server 2025 donanım ve işletim sistemi gereksinimleri](https://learn.microsoft.com/en-us/sql/sql-server/install/hardware-and-software-requirements-for-installing-sql-server-2025?view=sql-server-ver17)
- [Node.js desteklenen sürümler](https://nodejs.org/en/about/previous-releases)
- [Vite başlangıç ve Node gereksinimleri](https://vite.dev/guide/)
- [SSMS kurulum seçenekleri](https://learn.microsoft.com/ssms/install/command-line-parameters)


## 8 Kasım 2026 — güncel üretim kararları

ProductionTemplate ortak tanımı, ProductionRoute.templateId bağlı stok projeksiyonlarını tutar. Güncellemeler transaction içinde yayılır. ProductionRecipeLine çoklu tüketim/alternatif gruplarını KG olarak saklar; arayüz gramdır. Mikro gönderimi kapalıdır.

Ayrıntılar: [Ortak üretim şablonları](20-ortak-uretim-sablonlari.md), [Çoklu ham madde reçeteleri](21-coklu-ham-madde-receteleri.md). Bu bölüm önceki çelişen üretim açıklamalarının yerine geçer.


## Ortak şablonların kaldırılması — son karar

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.


## Güncel reçete/rota yeniden planlaması — 8 Kasım 2026

Kaynak snapshot/eşleme ile yerel düzenlenebilir reçete/rota ayrımı; reçete başlık-satır-alternatif ve rota başlık-adım modeli önerildi. Süre kaynağı enum ve operasyon detayı kayıpsız saklanacak. Yeni şema/kod yazılmadı.

[İnceleme](23-guncel-recete-rota-incelemesi.md) · [Yeni plan taslağı](24-recete-rota-yeniden-planlama.md). Bu aşama analizdir; uygulama ve Mikro verileri değiştirilmedi.
