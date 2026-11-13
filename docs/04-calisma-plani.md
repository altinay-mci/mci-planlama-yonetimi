# Çalışma planı

> 8 Kasım — 67 kaynak ham madde kartı yerel test uygulamasına alındı; mevcut deneme kartları korundu. Kullanıcı kararıyla genel HSS/PM eşlemesi ve liste filtresi kaldırıldı. Her Blank’ın ham maddesini ve kg/adet miktarını Planlama seçer; kaynak reçete/katsayı aktarılmaz. [Kapsam ve doğrulama](19-yerel-ham-madde-aktarimi.md).

> 8 Kasım — kullanıcı isteğiyle 11 operasyon, 53 iş merkezi ve 17 grup yerel test kataloğuna eklendi. Reçete penceresindeki rota satırları kod yazmak yerine listeden seçilir; merkez/grup türü ve üyelikleri korunur. Yetki Planlama’dadır. Mikro bağlantısı, otomatik eşitleme veya ürün aktarımı yapılmaz. [Kullanım ve doğrulama](18-yerel-operasyon-is-merkezi-tanimlari.md).

> 8 Kasım — kullanıcı isteğiyle Excel’den aktarılan 12.757 PDM ürünü kaldırıldı. İşlem öncesinde COPY_ONLY/CHECKSUM SQL yedeği alındı ve RESTORE VERIFYONLY WITH CHECKSUM doğrulaması geçti. Sonradan oluşturulmuş ürün tespit edilmedi; kalan ürün sayısı 0. PDM ürünlerine ait 1 mamul reçetesi ve 1 bağlantı kaldırıldı; mamul rotası yoktu. Ortak ProductionCard kayıtları, ortak kart reçeteleri/rotaları, algoritmalar, aile kısa kod tahsisleri ve audit geçmişi korundu; önce/sonra içerik parmak izleri eşleşti. Kaynak Excel ve Mikro test veritabanı değiştirilmedi. Silme kaydı PDM_PRODUCTS_DELETED; sonuç/yedek/ürün anlık görüntüsü .local altında kayıtlıdır. Aşağıdaki aktarım sayıları tarihsel kayıttır.

> 8 Kasım — son kullanıcı kararı: Kullanıcının son önceliği: ürün, reçete ve rota ekranlarında yerel kabul/deneme. Mikro entegrasyonu, API bağlantısı ve gönderim işlemleri en sona ertelendi. MikroDB_V16_SBACNC yalnız test kopyası olarak doğrulandı.

> 8 Kasım güncellemesi: Yerel rota tanımlama ve aktarım taslağı tamamlandı. Sıradaki kabul: kullanıcıyla gerçek ürün operasyonlarını deneme; ardından Mikro test firmasında süre birimi/rota bağlantı yönü ve kod eşlemelerini doğrulama. [Rota kapsamı ve kanıtlar](15-urun-bazli-uretim-rotalari.md).

> Güncel sıra: yerel üretim kartı/reçete akışı ve Mikro aktarım ön kontrolü tamamlandı. Sırada kullanıcıyla örnek zincir kabulü; ardından hedef Mikro sürümü/test firma bağlantısı ve stok-birim eşlemeleri, test firma entegrasyonu var. Canlı ERP yazımı yapılmadı. Bağımlılık/çıktı/kabul tablosu [14 numaralı belgede](14-uretim-kartlari-receteler-ve-mikro.md).

Son güncelleme: 8 Kasım 2026. Kullanıcı isteğiyle PDM aktarım aşaması tamamlandı: 12.757 ürün ve canlı kontrol raporu. Sonraki aşama 2 ortak kısa kod grubu ve 10 ailedeki kayıtların kullanıcı tarafından incelenmesi. Kanıtlar 09 numaralı belgede.

## Güncel sıra

Kullanıcının son kararı: sıfırdan oluşturma denemeleri sonrasında PDM aktarımı istendi ve tamamlandı. Önceki 84 deneme ürünü kullanıcı isteğiyle silindi; şimdi 12.757 kaynak ürün var. Kodlar korunarak kontrol raporu açıldı. Sırada 2 ortak kısa kod grubu ve 10 çelişkili aileyi inceleme var; otomatik düzeltme yapılmayacak.

| Aşama | Kapsam ve bağımlılık | Çıktı | Kabul kriteri | Durum |
| --- | --- | --- | --- | --- |
| 0. Analiz ve onay | Son kurallar, kod/ad örnekleri, ilk kapsam/mimari; kullanıcı ve sunucu konuları son analiz grubunda. | Güncel belgeler ve somut geliştirme kapsamı. | Kullanıcı kapsamı ve mimariyi açıkça onaylar; kritik eşlemeler/istisnalar görünür. | Başlangıç onayı alındı |
| 1. Ortam | Aşama 0 onayı; mevcut araçları tekrar kullan, yalnız eksikleri kur. | Sürüm/servis/bağlantı envanteri. | Resmî kaynak/imza, sürüm ve servis doğrulaması; mevcut projelere müdahale yok, otomatik yeniden başlatma yok. | Kurulum/servis/bağlantı doğrulandı; SSMS UI testi bekliyor |
| 2. Teknik temel | Ortam ve onaylı model. NestJS, React/Vite, pnpm, TypeORM/mssql, ayrı test DB ve migration. | Türkçe uygulama temeli, API/DB ve alan yetkileri. | Derleme, sağlık kontrolleri, boş DB migration; sırlar korunur, yetkisiz güncelleme reddedilir. Ürün verisi boş; PDM seed/import yok. | Yerel pilot SQL/API testleri geçti |
| 3. Kodlama ve ilk küçük akış | İlk ürün tipinin standart/özel kod, özellik, ad ve çap kuralları; Planlama algoritma yönetimi. | Özellik seç → kod/ad önizle → tekli ürün oluştur → listede/ayrıntıda gör → Ar-Ge ölçü tamamla. | Standart kod doğru; özel ana kod 10 rakam ve varsa soğutma eki; mevcut kodla çakışma yok; ölçüler eksikken ürün kullanılabilir ve eksikler görünür. | Geliştirildi; SQL/API kontrolleri geçti, kullanıcı denemesi bekliyor |
| 4. Toplu oluşturma ve liste | Küçük akış, aile/kısa kod eşlemesi, tür içi kimlik. | M01–M60 kutucukları, bağımsız DIN aileleri, çoklu özellik kombinasyonları; tek filtreli liste ve Excel çıktı. | Yalnız seçili çaplar oluşur; türler birbirleriyle karşılaştırılmaz; mevcut üründe uyarı ve bekleme; aynı istek/paralel kayıt ikinci ürün açmaz. | Geliştirildi; SQL/API kontrolleri geçti, kullanıcı denemesi bekliyor |
| 5. Kullanıcı pilotu | Tekli/toplu oluşturma çalışır; PDM'den birkaç referans ürün seçilir, içeri aktarılmaz. | Kullanıcı ürünleri özelliklerinden sıfırdan oluşturup PDM ile karşılaştırır. | Kod/ad dizilimi, çap/sipariş kodu ve aile davranışı kullanıcı tarafından kontrol edilir. Yeni rastgele aile kısa kodunun eski koda eşit çıkması beklenmez. Hatalar mevcut kayıt/kurallarda düzeltilip tekrar denenir. | Deneme yapıldı; kullanıcı PDM aktarımına geçti |
| 6. Pilot sonrası aktarım | Kullanıcı denemesi/değerlendirmesi ve aktarımın yeniden gündeme alınması. | Kaynak eşleme, kontrollü aktarım ve uygulama içi hata raporu. | PDM kendiliğinden yüklenmez. Aktarım yapılınca çelişkili kısa kodlar aynen korunur; rapordan sonradan tek tek düzeltilir. Satır toplamları kaynakla uzlaştırılır. | Tamamlandı: 12.757 ürün, kontrol raporu ve satır doğrulaması |
| 7. İşletime geçiş | Pilot kabulü, kalan veri/ortam kararları, yayın/yedekleme hazırlığı. | Şirket sunucusunda LAN/HTTPS servis, yedek ve işletim kılavuzu. | En fazla 5 eşzamanlı kullanıcıyla test; ayrı DB'ye gerçek restore; servis ve geri dönüş denemesi. | Başlamadı |
| 8. ERP | Kararlı ilk sürüm; ERP arayüzü/test ortamı ve entegrasyon kapsamı. | Toplu otomatik stok kartı oluşturma. | Önizleme, zorunlu alan eşlemesi, tekrar istekte ikinci kart açmama, kısmi hata/yeniden deneme. Önce ERP test ortamı. | Son aşama |

## Zorunlu doğrulamalar

- **Aile ve kısa kod:** Standartta article = aile. Yeni aile kısa kodu 1000–9999 arasında rastgele/benzersiz; sonraki çap aynı kodu kullanır. DIN normu farklı aileler bağımsızdır. Özel üründe article/kısa isim/sipariş kodu üretilmez.
- **Çap ve sipariş:** M35→35.000, M60→60.000, M2,5→2.500. Sipariş kodu aile kısa kodu + boşluk + çap çıktısı. M için hatve kodu 00, MF için tablo kodu. Üretim ana kodundaki yeni/ondalıklı çap bileşenlerinin örnekleri kesinleştirilecek.
- **Soğutma:** Standart ve özelde ICA/ICAR/ICR seçimi sırasıyla -ICA/-ICAR/-ICR ekler. Seçim değişince ek değiştirilir; iki kez eklenmez.
- **Mükerrerlik:** Aynı türde kodlama özellikleri esas. Yalnız L1 veya başka Ar-Ge ölçüsü farklı diye yeni ürün açılamaz. Rastgele kod veya kural sürümü farklılığı mükerrerliğe kaçış sağlamaz. Standart↔özel teknik karşılaştırma yok.
- **Tamamlama:** Planlama başlatır, Ar-Ge sonradan tamamlar. Eksik ölçüler görünürdür, sıfıra çevrilmez, ürün kullanımını engellemez. L1/L2/L3/P/DK/D2/SW manuel Ar-Ge alanlarıdır.
- **Düzeltme ve durum:** Kod/özellik mevcut kayıtta düzeltilebilir. Eski kod aramada sonuç vermez; audit geçmişi korunur. Aktif/Pasif düğmeleri çalışır; fiziksel silme/başka ürüne kod devri ayrıca kararlaştırılacak.
- **Algoritma yönetimi:** Planlama algoritma oluşturur ve aktif eder. Yeni algoritma yalnız yeni ürünlere uygulanır; eski ürünler kendiliğinden yeniden kodlanmaz. Yeni diş/ürün tipi algoritması uygulama kaynak kodu değiştirilmeden desteklenen kural ekranından tanımlanabilmeli.
- **Adlar:** Türkçe/İngilizce yazılış dizilimi PDM ile birebir aynı. Bilinen yanlış ürün içerikleri şablon düzeninden ayrı tutulur.
- **Toplu uyarı:** “Mevcutta bu kayıt var” sonrası işlem bekler; otomatik atlama/devam/üzerine yazma yok. Önizleme ile kaydetme arasındaki yarış kontrol edilir; kısmi sonuçlar gizlenmez.
- **Liste/Excel:** Standart/özel tek listede tür filtresiyle; Excel mevcut filtreye uyan bütün ürünlerin tüm ürün bilgilerini içerir. Sayfa sınırı/görünür sütunlar veriyi eksiltmez; özelde uygulanmayan alanlar boş kalır.
- **Aktarım — sonra:** 06 raporundaki 124 satırın çelişkili article/kısa/sipariş kodları değiştirilmeden alınır. Kaynak Excel korunur; uygulama içi rapor tek tek düzeltmeye açılır ve çözüm durumu yenilenir. Yeni tahsis kullanılan tarihsel kodları tekrar dağıtmaz.
- **Bilinen veri düzeltmesi — aktarım aşaması:** Kullanıcının doğruladığı UNF 3/4-16 hatvesi 1.587; kaynak dört 1.588 kaydı için izlenebilir dönüşüm yapılır. İlgisiz kayıtlara genel bul/değiştir uygulanmaz.

## Tamamlanan hazırlık

8 Kasım uygulama ilerlemesi: Node/Git yeniden kullanıldı; pnpm ve SSMS kuruldu. SQL Express disk uyumluluğu düzeltildi, MCIEXPRESS çalışıyor. Pilot/Test DB migration, 11 kural testi, 12 gerçek SQL kontrolü, 4 HTTP kontrol grubu ve Excel testi geçti; prod dependency audit 0 bulgu. Pilot ürün tablosu boş. Kullanıcı denemesi başlamadı; tarayıcı UI testi izin engeli nedeniyle yapılamadı. Aşağıdaki önceki hazırlık maddeleri tarihsel kayıttır.

- Geliştirme bilgisayarı salt okunur incelendi; mevcut Node/Git/pnpm ve SQL/SSMS bulguları 05 numaralı belgede. Şirket sunucusu henüz incelenmedi.
- PDM ve ayrı kodlama Excel'i salt okunur incelendi; kaynaklar değiştirilmedi. 12.757 ürün adayı sayıldı.
- 10 çoklu kısa kodlu aile ve 2 paylaşılan kısa kod için tüm 124 etkilenen satır 06 numaralı raporda; düzeltme yapılmadı.
- ORM ve SQL Server Express resmî belgeleri incelendi; kesin sürüm grubu ve gerçek migration testi onay sonrası yapılacak.
- Yalnız planlama/inceleme belgeleri oluşturuldu. Kod, entity, fiziksel şema, veritabanı ve kurulum yok.

Her aşama sonunda bu plan ve karar kaydı güncellenecek. ERP ve çizim/fotoğraf/PDF ilk pilot kapsamına dahil değil. Kullanıcı/sunucu konuları iş kuralları sonrasında ele alınacak. Pilot tamamlanması kapsam/mimari onayı yerine geçmez; geliştirmeye başlamadan önce bu onay alınacak.

## Yerel rota seçimleri — kullanıcı kabulü

8 Kasım 2026: 11 operasyon, 53 iş merkezi ve 17 grup içeren yerel test listeleri için kullanıcı testlerini yapıp olumlu geri bildirdi. Bu aşama tamamlandı. Sonraki planlanan deneme, aynı aileden kaplamasız/TiN mamulleri ile ortak yarı mamul/Blank ve kg/adet reçete zincirinin uçtan uca doğrulanmasıdır. Mikro API/entegrasyon en son aşamada kalır.


## 8 Kasım 2026 — güncel üretim kararları

Tamamlandı: ortak rota kaynak önizlemesi/uygula, bağlı kartlara yayılım, çoklu Blank tüketimi ve alternatif grupları. Ayrı SQL test DB, frontend yardımcı testleri, HTTP doğrulamaları ve derleme geçti. Kullanıcı denemesi sonraki adımdır; Mikro eşleme/API ve gerçek kullanıcı/sunucu kurulumu ileri aşamadır.

Ayrıntılar: [Ortak üretim şablonları](20-ortak-uretim-sablonlari.md), [Çoklu ham madde reçeteleri](21-coklu-ham-madde-receteleri.md). Bu bölüm önceki çelişen üretim açıklamalarının yerine geçer.


## Ortak şablonların kaldırılması — son karar

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.


## Güncel reçete/rota yeniden planlaması — 8 Kasım 2026

SELECT incelemesi tamamlandı. Yeni sıralı plan: süre semantiği örnek doğrulama, katalog farkları, güvenli model geçişi, tek zincir uçtan uca, bağımsız kopyalama, hata raporları, en son API. Kabul kriterleri docs/24 içindedir.

[İnceleme](23-guncel-recete-rota-incelemesi.md) · [Yeni plan taslağı](24-recete-rota-yeniden-planlama.md). Bu aşama analizdir; uygulama ve Mikro verileri değiştirilmedi.


## Süre ekranı uygulaması — 8 Kasım 2026

Hazırlık/işlem ayrı kutular, miktara göre seçili aşama plan hesabı ve eksik Blank taşlama uyarısı tamamlandı. Kaynak/uygulama verisi değiştirilmedi; Mikro içeri aktarma kapsam dışıdır. [Kullanım ve doğrulama](26-recete-rota-sure-ekrani.md).


## M08 zincirinde yerel test — tamamlandı

180747032080008 mamulü, kaynak reçeteleri ve 11 rota operasyonuyla yerel pilota alındı. Ana/alternatif gramajı, 4000 sn mamul örneği ve CG eksik uyarısı HTTP ile doğrulandı. Yedek ve kapsam dışı veri koruması kontrol edildi. [Aktarım ve deneme adımları](27-m08-mikro-test-aktarimi.md).


## Operasyon sarfları ve saha bilgisi — tamamlandı

860 kartlık katalog, rota adımında sarf/kapasite seçimi ve iş emri referansıyla bağımsız bilgi ekranı eklendi. Planlama yazar, Ar-Ge görüntüler. Stok/devir yok. Ürün tanıtım varsayılanları taslakta gösterilir. Gerçek Mikro iş emri/kart/reçete/rota/sarf aktarımı sonraki entegrasyon aşamasıdır. Doğrulama ve kullanım: [29](29-operasyon-sarf-ve-saha-bilgileri.md), [30](30-urun-tanitim-karti-varsayilanlari.md).

## Görsel reçete ve rota — uygulandı, 9 Kasım 2026

Dört sütunlu akış, tıklanabilir operasyonlar, ayrı hazırlık/işlem süreleri, alternatif ham maddeler ve sarf gösterimi eklendi. 34 test, derleme, kayıtlı M08 ve yerel ağ kontrolleri geçti. Ekipten tarayıcı görünümü değerlendirmesi bekleniyor. [Kullanım ve sınırlar](31-gorsel-recete-rota-semasi.md).

## Ürün tanıtım kartı ve süre girişi — 9 Kasım 2026

Blank, yarı mamul ve mamulün ürün tipi / üretim şekli / fason şekli Planlama tarafından ayrı kaydedilebilir. Önceki değerler başlangıç seçeneğidir, sabit alan değildir. Hazırlık ve işlem sürelerine karşılıklı hesaplanan dakika/saniye girişleri eklendi. İzole SQL, 37 arayüz/model testi, derleme ve ağ kontrolleri geçti. [Kullanım ve sınırlar](32-urun-karti-duzenleme-ve-sure-birimleri.md).

## Kompakt ERP çalışma alanı — 9 Kasım 2026

Uzun reçete/rota sayfası beş bölüme ayrıldı. Operasyon tablosu ve seçili satır düzenleyicisi yan yana; kaydet düğmeleri görünür alandadır. Hammadde satırları sıkıştırıldı, şema ve ürün kartları ayrı bölümlerdedir. Veri/yetki davranışı korunur. Derleme, 37 mevcut test, HTTP ve ağ kontrolleri geçti. [Kullanım ve sınırlar](33-kompakt-erp-recete-rota-ekrani.md).

## Koyu görünüm ve özet filtreleri — 10 Kasım 2026

Üç koyu tema (Grafit, Gece, MCI Turuncu), Açık alternatifi ve kalıcı Normal/Büyük yazı seçimi eklendi. Özet kartları tek tıklamayla filtreler. 40 test, derleme, gerçek API filtreleri ve HTTPS kontrolleri geçti; tarayıcı görsel değerlendirmesi açık. [Kullanım](34-koyu-temalar-ve-ozet-filtreleri.md).

## Excel teknik tamamlama ve yeni ürün çıktısı — 10 Kasım 2026

Ar-Ge için şablon, dosya önizlemesi, hata listesi ve yalnız boş teknik alanları tamamlayan atomik uygulama eklendi. Yeni oluşturulan ürünlerin o işleme özel toplu Excel çıktısı bulunur. Mevcut ürün kaynağı kullanıcı açıklamasıyla Mikro olarak korunur; bu çalışmada toplu kaynak aktarımı yapılmadı. Gerçek SQL/HTTP, 40 arayüz/model testi ve HTTPS kontrolleri geçti. [Kullanım ve kapsam](35-excel-teknik-yukleme-ve-toplu-cikti.md).

## Özel ürün üretim kartları ve tarihler — 10 Kasım 2026

Planlama için Mikro yerel kataloğundan yarı mamul/Blank seçimi veya tam özel kod + -YM / -BL oluşturma eklendi. Kaynakta 3.680 yarı mamul ve 190 Blank listelendi. Mevcut reçete/rota korunur, bilinen Blank uyuşmazlığı reddedilir. En solda oluşturma/güncelleme tarihi gösterilir. Migration, izole SQL, HTTP, 40 arayüz/model testi ve ağ kontrolleri geçti. [Kullanım ve açık eşlemeler](36-ozel-urun-yari-mamul-blank-ve-tarihler.md).

## Blank DIN ve diş tipi biçimi — 10 Kasım 2026

Normal Blank’lerde dört DIN normunun tamamı -Dxxx biçimine geçti; MF/UNC/UNF/UNJF önekleri ve G gösterimi desteklenir. Kural v3 aktif. Özel ürüne özel …-BL kodları aynı kaldı. Eski kartlar otomatik değiştirilmedi; 190 kartlık salt okunur geçiş raporu hazır (91 tek hedef, 99 inceleme). Gerçek Mikro kod/reçete dönüşümü entegrasyon aşamasında uygulanacak. [Kural, kullanım ve kontroller](38-blank-din-ve-dis-tipi-yeni-kural.md).

## Sarf kapasitesi ve saha izleme — kaldırıldı, 10 Kasım 2026

Kullanıcı isteğiyle sarfla üretilebilen adet, ihtiyaç/kalan hesabı, Sahadaki Sarf Malzemeler ekranı ve saha kayıt uçları kaldırıldı. Operasyonda sarf seçimi, miktar ve birim devam eder. Eski veriler korunur, okuma görünümünde kapasite kullanılmaz. Derleme, 39 arayüz/model testi, SQL/HTTP ve ağ kontrolleri geçti. [Son kapsam](39-sarf-kapasitesi-ve-saha-ekraninin-kaldirilmasi.md).

## Stok alanları ve gerçek D1 — 10 Kasım 2026

Excel sahiplik listesi uygulandı: stok birimi/ana grup/web bayrağı ve müşteri grup kodu Planlama’da; ayrı gerçek D1 ve üretici kodu Ar-Ge’de. Nominal çap kodlama girdisi olarak Planlama’da kalır. Excel başlıkları ve teknik yükleme gerçek/nominal ayrımına göre düzenlendi. SQL, çekirdek, arayüz, Excel, HTTP ve ağ kontrolleri geçti. [Kullanım](40-alan-sahipligi-stok-karti-ve-d1.md).

Yerel ağ incelemesinde 192.168.1.206 adresinden başarılı uzak erişim görüldü. [Erişim kontrol kaydı](41-yerel-ag-erisim-kontrolu.md).

## Mikro API bağlantı ekranı — tamamlandı
Planlama için bağlantı kaydı ve salt okunur test ekranı eklendi. SBACNC_TEST bağlantısı doğrulandı. Stok/reçete/rota gönderimi sonraki entegrasyon aşamasındadır. Ayrıntılar: [44-mikro-api-baglanti-ayarlari.md](44-mikro-api-baglanti-ayarlari.md).

## İlk tam Mikro test aktarımı — tamamlandı
9752283039 için 3 stok kartı, 3 ürün tanıtım kartı, 3 reçete satırı ve 3 rota operasyonu SBACNC_TEST firmasına API ile aktarıldı ve geri okunarak doğrulandı. Kullanıcı kararıyla özel ürün kullanıcı alanları boş bırakıldı. [Deneme raporu](45-ilk-mikro-test-aktarimi.md).

## Mikro test kaynağına geçiş — ilk aktarım ve doğrulama tamamlandı
12.842 standart + 115 eski özel mamul, 3.870 ara stok kartı, 71 ham madde ve 860 sarf güncel SBACNC_TEST kaynağından alındı. PDM kontrol raporu etkin; kaynak tutarsızlıkları ayrı Mikro aktarım kontrolü ekranında. Kod ve kaynak değerler korunur. [Ayrıntılar ve açık kontroller](47-mikro-kaynagina-gecis-ve-kontrol.md).

## Yeni ürünün düğmeyle Mikro’ya tam aktarımı — tamamlandı

Ürün ayrıntısına **Mikro’ya aktar**, listeye toplu seçim düğmesi eklendi. Stok, ürün tanıtım, reçete ve rota için hedef önizlemesi, test firma kilidi, arka plan işi, geri okuma ve tekrar kayıt engeli uygulandı. Kullanıcı kararıyla ayrı aktarım kontrol ekranları kaldırıldı; PDM raporu kaldı. Alternatif hammadde/sarf eşlemeleri henüz desteklenmediği için bu durumlarda tam aktarım durdurulur. [Kullanım ve kontroller](48-mikroya-yeni-urun-aktarimi.md).

## Kaynak ürünleri güncelleme ve manuel adlar — tamamlandı

Liste soluna tekli aktarım/güncelleme ve sayfalar arasında korunan toplu seçim eklendi. Kaynak ürün kısıtı kaldırıldı; mevcut kayıtlar GUID ile güncellenir, önce/sonra alanlar gösterilir. Planlama Türkçe/İngilizce adları elle değiştirebilir; sonraki teknik kayıtlar bu adları korur. İzole SQL, sahte API, derleme, arayüz modelleri ve LAN kontrolleri geçti. [Kapsam ve güncel kararlar](49-urun-secimi-guncelleme-ve-manuel-adlar.md).
