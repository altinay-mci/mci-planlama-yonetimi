# İhtiyaçlar ve kapsam

> 8 Kasım — kullanıcı isteğiyle Blank ham madde tüketim girişi gram/adet oldu. 100 girişi 100 gramdır; virgül/nokta ondalıkları desteklenir. Kayıtlı 0,1 kg ekranda 100 gram görünür. API/veritabanı KG birimi korunur: görüntülerken ×1000, kaydederken ÷1000. Mevcut reçetelerde veri dönüşümü veya miktar değişikliği yapılmadı.

> 8 Kasım — 67 kaynak ham madde kartı yerel test uygulamasına alındı; mevcut deneme kartları korundu. Kullanıcı kararıyla genel HSS/PM eşlemesi ve liste filtresi kaldırıldı. Her Blank’ın ham maddesini ve kg/adet miktarını Planlama seçer; kaynak reçete/katsayı aktarılmaz. [Kapsam ve doğrulama](19-yerel-ham-madde-aktarimi.md).

> 8 Kasım — kullanıcı isteğiyle 11 operasyon, 53 iş merkezi ve 17 grup yerel test kataloğuna eklendi. Reçete penceresindeki rota satırları kod yazmak yerine listeden seçilir; merkez/grup türü ve üyelikleri korunur. Yetki Planlama’dadır. Mikro bağlantısı, otomatik eşitleme veya ürün aktarımı yapılmaz. [Kullanım ve doğrulama](18-yerel-operasyon-is-merkezi-tanimlari.md).

> 8 Kasım — kullanıcı isteğiyle Excel’den aktarılan 12.757 PDM ürünü kaldırıldı. İşlem öncesinde COPY_ONLY/CHECKSUM SQL yedeği alındı ve RESTORE VERIFYONLY WITH CHECKSUM doğrulaması geçti. Sonradan oluşturulmuş ürün tespit edilmedi; kalan ürün sayısı 0. PDM ürünlerine ait 1 mamul reçetesi ve 1 bağlantı kaldırıldı; mamul rotası yoktu. Ortak ProductionCard kayıtları, ortak kart reçeteleri/rotaları, algoritmalar, aile kısa kod tahsisleri ve audit geçmişi korundu; önce/sonra içerik parmak izleri eşleşti. Kaynak Excel ve Mikro test veritabanı değiştirilmedi. Silme kaydı PDM_PRODUCTS_DELETED; sonuç/yedek/ürün anlık görüntüsü .local altında kayıtlıdır. Aşağıdaki aktarım sayıları tarihsel kayıttır.

> 8 Kasım — kesinleşen kapsam ve yetki: Kullanıcının son kararı: özel ürünlerin yarı mamul kodlandırması sonraki aşamaya ertelendi; bu kural mevcut test kapsamını engelleyen açık soru değildir. Reçete ve rota alanlarında tanımlama, düzenleme ve kaldırma yetkisi tamamen Planlama personeline aittir. Mevcut Planlama yazma / Ar-Ge görüntüleme kontrolleri bu kararla uyumludur. Mikro entegrasyonu ve API işlemleri en son aşamada kalır.

> 8 Kasım güncellemesi: Ürün bazlı reçete penceresine Blank/yarı mamul/mamul üretim rotaları eklendi. Operasyon sırası, kodu, iş merkezi ve saniye cinsinden süreler kullanıcı tarafından girilir. [Rota kapsamı ve kanıtlar](15-urun-bazli-uretim-rotalari.md).

> Güncel ek kapsam: ham madde → Blank → yarı mamul → mamul kartları ve yerel reçeteleri uygulandı. Kg/adet elle girilir; sonraki iki geçiş 1→1 adettir. Kaplamasız mamul de yarı mamul tüketir. Mikro gerçek gönderimi bekliyor. Ayrıntılı kurallar, kullanım ve açık konular: [14-uretim-kartlari-receteler-ve-mikro.md](14-uretim-kartlari-receteler-ve-mikro.md).

Son güncelleme: 8 Kasım 2026. Kullanıcı PDM aktarımını onayladı; 12.757 ürün yüklendi. Kodlar korunarak PDM kontrol raporu eklendi; 124 ürün inceleme bekliyor. Güncel kapsam ve kanıt 09 numaralı belgede.

## Doğrulanan ihtiyaçlar

- Uygulama: Mci Standart Ürün ve Özel Ürün Yönetimi.
- Çalışma klasörü: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Standart Ürün ve Özel Ürün Yönetimi`. Mevcut çalışma klasörünün kullanılması öneridir; ayrıca teyit edilecek.
- Tüm ürünlerin yeni kodları, stok kartı isimleri ve teknik özellikleri tek merkezde toplanacak.
- Standart ürünlerde mevcut kod algoritması korunacak. Bugünkü süreç Excel üzerinde yürütülüyor.
- Özel ürün ana kodu yalnız rakamlardan oluşan, sıfırla başlamayan rastgele 10 hane olacak. Sonraki kullanıcı kararıyla ICA/ICAR/ICR soğutmada ana kodun sonuna ilgili soğutma eki eklenir; tam kod bu durumda yalnız 10 rakam değildir.
- Özel ürünler için Kısa Article Kodu ve Kısa İsmi üretilmeyecek; aile kısa kodu + çap biçiminde ayrı sipariş kodu türetilmeyecek. Kod, 10 haneli ana kod ve varsa soğutma son ekinden oluşacak. Teknik özellikler ve otomatik ürün adları gereksinimi devam eder.
- Eski 181 Özel kılavuz tanımı yeni sistemin kod üretimi veya sınıflandırma kuralı olarak esas alınmayacak.
- M standart metrik dişte hatve kodu sabit 00; MF ince dişte tablodaki gerçek hatve eşlemeleri korunacak. Kullanıcı bu ayrımı açıkça doğruladı.
- Hatve tablosunda 1411 gibi yazımlar 1.411 olarak yorumlanacak; 1587 için esas değer 1.587. Kaynak PDM'deki 1.588 örnekleri veri uyumsuzluğu olarak korunup aktarımda raporlanacak.
- Ürün tipine göre tanımlanabilen teknik özelliklerden stok kartı adı yazılım tarafından oluşturulacak; kurallar mevcut Excel üzerinden çıkarılacak.
- Aynı tür içinde ürünü ayırt eden ana kaynak kodlama Excel'indeki özelliklerdir. Bu kodlama özellikleri aynıysa Ar-Ge ölçüleri (örneğin L1) farklı olsa da ikinci ürün açılamaz; mevcut kayıt düzeltilir. Standart ve özel ürünler birbirleriyle karşılaştırılmaz. Özelin rastgele kodu teknik kimlik sayılmaz.
- İlk tahmin yaklaşık 14.000 üründü; dosyada 12.757 ürün adayı sayıldı. Kullanıcı tam sayının 12.757 olabileceğini belirtti; mevcut kaynak başlangıç envanteri kabul ediliyor. Yıllık artış henüz bilinmiyor.
- İlk aşamada teknik çizim, fotoğraf ve PDF ekleri olmayacak.
- Uygulama şirket sunucusunda çalışacak; ekip yerel ağdan erişecek. En fazla 5 eşzamanlı kullanıcı olacak.
- Son kullanıcı kararıyla kodlama algoritmasını Planlama oluşturur ve etkinleştirir; Ar-Ge ürün teknik ölçülerini/teknik alan tanımlarını yönetir. İki departman aynı sekmede kendi alanlarında çalışır.
- Planlama ürün özelliklerini tanımlar/seçer; yazılım belirtilen kod/ad/sınıflandırma alanlarını otomatik doldurur. Bu alan listesi serbest elle düzenleme yetkisi değildir. Liste aşağıdaki departman matrisi bölümünde.
- Standart ürünlerde her Kısa Article Kodu bir ürün ailesidir. Aileye sıfırla başlamayan rastgele 4 rakamlı Kısa İsmi kodu atanır; başka aile aynı kısa kodu kullanamaz. Ailenin tüm çapları bu kodu paylaşır; her üründe yeniden üretilmez. Bu aile/kısa kod yapısı özel ürünlere uygulanmaz.
- Ailenin farklı çapları için sipariş kodu, ortak aile kısa kodu ile çap algoritmasının ürettiği çap kodunun birleşiminden oluşur. Mevcut Excel'deki boşluklu gösterim başlangıç taslağıdır; aile kısa kodu çap değişiminde sabit kalır.
- Ar-Ge ürün bazında L1, L2, L3, Diş Adımı P, Ön Delik Çapı DK, Şaft Çapı D2 ve Kare Genişliği SW alanlarını manuel tanımlayacak.
- Planlama kaydı başlatır, Ar-Ge en son teknik bilgileri tamamlar. Ürün tüm alanları dolmadan girilmiş bilgileriyle kullanılabilir; eksik alanlar görünür gösterilir. Ar-Ge tamamlama, kullanıma açılış için önkoşul değildir.
- Kodlar değişebilir; kayıt sonrası özellik değişikliği yeni ürün zorunluluğu doğurmaz, mevcut kayıtta düzeltme yapılır. Kesin düzenleme yetkileri ve eski kodun aramada nasıl tutulacağı ayrıca netleştirilecek.
- Sıfırla başlayan eski kodlar korunur; sıfırla başlamama kuralı yeni rastgele atamalara uygulanır. Eski kayıtlar bu biçim kuralına uydurulmak için yeniden kodlanmaz.
- Soğutma ICA→-ICA (INTERNAL COOLANT AXIAL), ICAR→-ICAR (INTERNAL COOLANT AXIAL RADIAL), ICR→-ICR (INTERNAL COOLANT RADIAL). Standart ve özel üretim kodlarının ikisine de uygulanır.
- Kodlama algoritmaları yazılım üzerinden değiştirilebilir ve yeni diş/ürün tipleri için yenileri eklenebilir olacak. Bu yetenek ilk sürüm kapsamında; ekran ve kural motorunun ayrıntıları mimari öneridir.
- Tek işlemde çoklu özellik/çap kombinasyonlarından kodlar ve iki dilde adlar topluca üretilebilecek. Çaplar M01–M60 listesindeki kutular işaretlenerek seçilecek.
- DIN normu farklı ürünlerin aileleri ve kısa kodları farklıdır; aileler arasında bağlantı/eşleme kurulmayacak. Toplu işlemde ayrı DIN ailelerinin çap seçimleri bağımsız tutulacak.
- Toplu işlemde mevcut ürün bulunursa “Mevcutta bu kayıt var” uyarısı gösterilir ve işlem bekletilir. Uyarılı satır kendiliğinden atlanmaz; kalan satırlarla otomatik devam edilmez veya mevcut kayıt güncellenmez.
- Yeni/değiştirilmiş algoritma yalnız bundan sonra oluşturulacak ürünlerde kullanılır; eski ürünlere uygulanmaz. Algoritmayı Planlama oluşturur ve aktif eder.
- Türkçe ve İngilizce adların yazılış dizilimi PDM Excel'iyle birebir aynı olacak; farklı bir adlandırma düzeni tasarlanmayacak.
- Sipariş kodunda çap gösterimi M35 için 35.000, M60 için 60.000; M2,5 için 2.500 olacak. Aile kısa kodu + boşluk + bu çap kodu kullanılır. Kullanıcının 0000 35.000 örneğindeki 0000 temsili; yeni aile kısa kodunun sıfırla başlamama kuralı değişmedi.
- Eski kod, kod güncellendikten sonra aramada kullanılmayacak. Aktif Et/Pasif Et düğmeleri olacak; pasif ürünü yeniden etkinleştirme ile başka ürüne eski kod atama ayrı konudur, ikincisi henüz yetkilendirilmedi.
- Excel dışa aktarma ilk sürümde bulunacak. Kullanıcı ve şirket sunucusu ayrıntıları analiz gündeminin sonuna bırakılacak.
- Standart ve özel ürünler tek ürün listesinde gösterilecek; ürün türü filtresi bulunacak. Excel çıktısı mevcut filtreye uyan ürünlerin tüm bilgilerini kapsayacak; mevcut sayfa veya görünür sütunlarla sınırlanmayacak.
- Mevcut PDM doğrudan içeri aktarılmayacak. Önce uygulamada sıfırdan ürün oluşturma denenir; kullanıcı mevcut ürünlerden birkaç kalemi özelliklerini girerek oluşturur ve sonuçları PDM ile karşılaştırır. PDM bu aşamada salt okunur referanstır. Toplu aktarım pilot sonrasına ertelendi; otomatik başlatılmaz.
- Eski aile/kısa kod çelişkilerine aktarım öncesinde veya aktarım sırasında müdahale edilmeyecek. Kaynak kısa kodlar aynen içeri alınacak; uygulama içi hata raporundan kontrol edilip sonradan tek tek düzeltilecek. Bu çelişkiler tek başına aktarımı/kullanıma geçişi engellemez; yeni kayıtların aile/kısa kod benzersizlik kuralları geçerlidir.
- Mevcut ürün kodlarıyla çakışma engellenecek.
- İlk talepteki tüm eski ürünleri aktarma hedefi genel kullanıma geçiş aşamasına aittir; son kullanıcı kararıyla önce boş uygulamada birkaç ürünün sıfırdan oluşturulduğu pilot yapılacak. Pilot öncesi PDM aktarımı yok; toplu aktarım pilot sonrasında yeniden ele alınacak.
- ERP entegrasyonu en son yapılacak. Hedef, uygulamanın toplu verileriyle ERP'de otomatik stok kartları açılması.
- Backend Node.js + TypeScript + NestJS; frontend React + TypeScript + Vite; veritabanı SQL Server Express; paket yöneticisi pnpm; arayüz Türkçe.
- Mimari ve ilk sürüm kapsamı onayından önce kod, şema ve kurulum yapılmayacak.

## Önerilen ilk sürüm — onay bekliyor

1. Önce boş uygulamada sıfırdan tekli/toplu ürün oluşturma ve mevcut birkaç PDM ürünüyle kullanıcı denemesi. Excel eşleme/aktarım işi pilot sonrasına ertelendi.
2. Ürün arama, listeleme ve ayrıntı: kod, stok kartı adı, standart/özel türü, teknik özellikler.
3. Doğrulanmış mevcut algoritmayla standart ürün kodu üretimi.
4. Sıfırla başlamayan 10 rakamlı rastgele özel ürün kodu üretimi; atomik kod benzersizliği ve teknik özellik mükerrerliği kontrolü.
5. Ürün tipine göre teknik alan tanımları ve otomatik stok kartı adı; aynı sekmede Ar-Ge/Planlama alan yetkileri ve değişikliklerin izlenmesi.
6. İlk rapor önerileri: ürün listesi, tür bazında sayım, eksik teknik bilgi, aktarım hataları. Rapor ihtiyacı kullanıcıyla kesinleştirilecek.

İlk küçük uçtan uca akış: boş uygulama → Planlama birkaç mevcut ürünün özelliklerini sıfırdan tanımlar → kodlar ve iki dilde adlar oluşur → listede/ayrıntıda görünür → kullanıcı PDM'deki örneklerle karşılaştırır → Ar-Ge isterse ölçüleri tamamlar. Pilot öncesinde PDM doğrudan aktarılmaz. Standart üretim kodu/ad dizilimi ve çap/sipariş biçimi karşılaştırılır; yeni rastgele 4 haneli aile kodunun eski kısa koda eşit çıkması beklenmez. Toplu aktarım deneme sonuçlarından sonra ele alınacak.

## Sonraki aşamalar — öneri

- ERP bağlantısı ve ERP'de toplu otomatik stok kartı açma.
- Teknik çizim, fotoğraf ve PDF saklama ilk sürüm dışında.
- Kullanıcı doğrulamazsa ilk sürüme eklenmeyecekler: çok aşamalı onay, BOM/reçete, üretim planlama, stok miktarı/depo hareketleri, fiyatlandırma, barkod/etiket, e-posta bildirimi, gelişmiş iş zekâsı.
- ERP aktarımına temel olacak kararlı ürün kimliği ve veri kalite kuralları ilk sürümde ele alınacak; gerçek ERP çağrısı yapılmayacak.

## Açık ihtiyaçlar

| Konu | Durum / gerekli bilgi |
| --- | --- |
| Kullanıcılar ve roller | Planlama başlatır; Ar-Ge teknik ölçüleri sonradan tamamlar. Eksik ürün kullanılabilir ve eksikleri gösterilir. Sonraki düzenleme, hesap yönetimi ve varsa ayrıca istenecek onay yetkileri açık. |
| Kullanıcı sayısı ve erişim | Yerel ağ, şirket sunucusu, en fazla 5 eşzamanlı kişi. Toplam hesap sayısı bilinmiyor. |
| Hacim | İncelenen kaynakta 12.757 ürün adayı; yıllık artış bilinmiyor; ilk sürümde dosya eki yok. |
| Standart algoritma | M→00, MF→tablo hatvesi, 181'in dışlanması, hatve ondalık yorumu ve ICA/ICAR/ICR ekleri net. M2,5, M35–M60 ve eksik/çok anlamlı sözlük seçenekleri açık. |
| Özel kod biçimi | Ana kod 10 rakam, ilk rakam 1–9; varsa -ICA/-ICAR/-ICR son eki tam koda eklenir. Article/kısa isim üretilmez. |
| Mükerrer ürün | Aynı türde kodlama özellikleri esas; Ar-Ge ölçüleri yeni ürün ayırmaz. Standart↔özel kontrolü yok. Kuralların alan bazlı teknik eşlemesi kaynak sözlükten yapılacak. |
| Teknik özellikler | PDM'de 41 sütun ve altı sayfa var. Otomatik çıktı ve Ar-Ge manuel ölçü alanları kullanıcı tarafından ayrıldı; zorunluluklar, kesin ad şablonu ve mükerrerlik anahtarı onay bekliyor. |
| Eski/yeni kod | Sıfırlı veya çelişkili eski kısa kodlar aktarımda korunur. Uygulama içi rapordan sonradan tek tek düzeltme yapılır; hangi kodun doğru olduğu şimdiden seçilmez. Değişen eski kodla arama yapılmaz. |
| Raporlar | Tek ürün listesi + tür filtresi kesin; Excel mevcut filtreye uyan ürünlerin bütün bilgilerini içerir. Ek filtre/rapor öncelikleri açık. |
| ERP | Marka/sürüm, API veya dosya arayüzü, zorunlu alanlar, entegrasyon sorumlusu bilinmiyor. |
| İşletim | Yedekleme sorumlusu, kabul edilebilir veri kaybı ve geri dönüş süresi bilinmiyor. |

## İlk sürüm kabul taslağı

- Onaylı örneklerde standart kodlar mevcut Excel ile birebir eşleşir.
- Özel kodlar onaylı biçimdedir; paralel taleplerde aynı kod iki ürüne atanamaz.
- Farklı rastgele kod üretilse bile aynı teknik özelliklerle ikinci ürün kaydı, paralel talepler dahil engellenir; kullanıcı mevcut ürüne yönlendirilir.
- Onaylı Excel örneklerinde stok kartı adı birebir üretilir; Ar-Ge/Planlama yalnız kendi yetkili alanlarını günceller.
- Mevcut ürün aktarımının toplamları kaynakla uzlaştırılır; reddedilen/tekrarlı kayıtlar görünürdür. İçe aktarılan tarihsel aile/kısa kod çelişkileri değiştirilmeden raporlanır ve aktarım sonrası düzeltilebilir; yeni atamalara bu istisna uygulanmaz. Eksik Ar-Ge ölçüleri görünür tutularak kullanım mümkün kalır.
- Türkçe arayüzde yetkili kullanıcı ürün oluşturur ve bulur; yetkisiz işlem backend tarafından reddedilir.
- Mevcut ürünler/veritabanları korunur; testler ayrı veritabanında yapılır.
- Test yedeği ayrı bir veritabanına başarıyla geri yüklenir.

Bu metin kullanıcı ihtiyaçlarının yerine geçmez; öneriler onaylanmış gereksinim değildir.

## Toplu oluşturma için doğrulanan örnek

Seçimler: TI-HSS-E; Helix ve Straight; M; BF ve TiN; Form C; 6HX. Çaplar M01–M60 kutucuklarından kullanıcı tarafından seçilir. DIN371 ve DIN376 farklı aile gruplarıdır; örnekte ilk grupta M03–M10, ikinci grupta M12–M24 içinden istenen çaplar işaretlenebilir. Aralık yazımı bütün çapların kendiliğinden seçildiği anlamına gelmez.

Her aile grubunda 2 kanal × 2 kaplama × işaretli çap kombinasyonları için kod/ad önizlemesi hazırlanır. M için hatve kodu otomatik 00'dır. Kanal, kaplama veya DIN değişimi article bileşenlerini değiştirdiğinden aynı kısa kod zorla paylaşılmaz; her benzersiz article ailesi kendi kısa kodunu kullanır. DIN aileleri arasında ilişki veya global çaptan DIN türetme bağı kurulmaz. Oluşturma öncesi mevcut ürün uyarıları ve eksik kodlama kuralları görünür olur. Ar-Ge ölçüleri boşken ürün kaydedilebilir/kullanılabilir; eksikler görünür kalır.

M01–M60 seçim listesi onaylıdır; mevcut kodlama Excel'inde metrik çap sözlüğü M34'e kadar olduğundan M35–M60 eşlemelerinin kural yönetiminde tanımlanması/teyidi gerekir. İki haneli 35–60 eşlemesi henüz kullanıcı tarafından açıkça onaylanmış sayılmadı.

## Product Data Management incelemesi — 7 Kasım 2026

Klasöre eklenen dosya bir Windows kısayolu. Kaynak çalışma kitabı `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx` yolundan salt okunur incelendi. Kaynak değiştirilmedi.

| Sayfa | Ürün adayı satır |
| --- | ---: |
| M MF Mak. Klv | 10.638 |
| Ovalama Kılavuz | 1.965 |
| UNF | 48 |
| BSP | 24 |
| UNC | 62 |
| UNJF | 20 |
| Toplam | 12.757 |

Sayım yöntemi: başlık hariç A sütunu dolu satırlar; `M MF Mak. Klv!A10650:B10652` içindeki ICA/ICAR/ICR soğutma açıklamaları ürün sayılmadı. Bu sayı doğrulanmış/temiz ürün sayısı değildir; eksik kayıtlar içerir. Kullanıcı tam sayının 12.757 olabileceğini belirtti; önceki yaklaşık 14.000 tahmininden fark tek başına eksik kaynak kanıtı sayılmayacak.

Kesinleşen kaynak yapısı: üretim/article/sipariş kodları, Türkçe ve İngilizce adlar, katalog ve sınıflandırma bilgileri, kaplama, delik ve kılavuz tipi, yön/soğutma, form/blank/tolerans/diş türü ve teknik ölçüler. Dosya yalnız kılavuz ailelerini örnekliyor; diğer ürün tiplerinin kapsamı ayrıca sorulacak.

Yeni açık konular:

- Dosyada Planlama/Ar-Ge departman etiketleri veya bunları açıklayan bir alan yetki listesi bulunamadı. Renkler departman izni olarak varsayılmadı.
- F (YENİ AD) ve AH (Product Name) sütunlarında formül yok; mevcut adlar örnek veridir, eksiksiz ad üretim kuralı değildir. Türkçe/İngilizce ad gereksinimi sonradan kesinleşti; kesin şablonlar ve istisnalar açık.
- 12.757 aday kod arasında kırpılmış metin karşılaştırmasında birebir tekrar yok. Teknik özelliklerle ön karşılaştırma ise 27 olası mükerrer çift gösteriyor; bunlar kullanıcı kararı olmadan birleştirilmeyecek.
- Virgüllü ve `-ICA` son ekli mevcut kodlar var. Yalnız 15 rakam kısıtı eski/standart kodlara uygulanamaz; yalnız yeni özel kodlar için onaylanan 10 rakam kuralı kesin.
- Veri kalite bulguları ve hücre adresleri 03 ve 05 numaralı belgelerde kayıtlı. Kullanıma geçişten önce bu bulgular çözülecek; kaynak dosyada düzeltme yapılmadı.

## Ayrı kodlama kaynağının alınması

Kullanıcının daha sonra eklediği `Ürün Kodlamamız (1).xlsx` incelendi. PDM yalnız mevcut ürün kaynağı olmaya devam ediyor; kodlama sözlüklerinin ayrı kaynağı bu yeni dosya. METRİK, UNC, UNF, BSP ve UNJF sayfalarında ana grup, seri, kanal, diş, kaplama, form, blank, tolerans, hatve ve çap kodları tanımlı.

Standart kod için mevcut ürünlerle desteklenen bileşim taslağı: 3 haneli ana grup + altı adet 1 haneli bileşen + 2 haneli tolerans + 2 haneli hatve + 2 haneli çap = 15 hane. Yeni özel ürünlerde önceki 10 rakam kararı geçerli; kodlama dosyasındaki 181 tanımının yeni özel ürünlere uygulanacağı varsayılmadı.

Dosyanın gelmesi, algoritmanın tüm istisnalarının veya mimarinin onaylandığı anlamına gelmiyor. Sonraki kullanıcı yanıtlarıyla M için 00, MF için tablo hatvesi, ondalık yorum ve 181'in dışlanması kesinleşti. Mevcut virgüllü/soğutma ekli kodlar ve tabloda karşılığı eksik seçenekler hâlâ açık.

## Doğrulanan departman ayrımı

Planlama ürün özelliklerini tanımladığında otomatik doldurulacak alanlar:

Aşağıdaki article/kısa isim/çap kodu/sipariş kodu akışı standart ürünler içindir. Özel ürün ekranında bu türetilmiş kod alanları oluşturulmaz; yalnız 10 haneli özel ürün kodu ve ilgili ürün bilgileri bulunur. Fiziksel çap ve diğer teknik özellikler özel üründe de tutulabilir; bunlar article/çap kodu üretimi anlamına gelmez.

- Üretim Kodu, Kısa Article Kodu, Kısa İsmi, Çap Kodu, Sipariş Kodu.
- Türkçe ürün adı, İngilizce ürün adı, Katalog Serisi.
- Ana Grup Adı, Kaplama, Delik Tipi, Kılavuz Tipi, Ürün Grubu, Kesme Yönü, Soğutma.
- Ürün Ana Grup Kodu, Katalog Tipi Kodlama, Kanal Kodu, Diş Kodu, Kaplama Kodu, Form, Blank Tipi, Tolerans, Diş Tipi, D1 (Çap Ölçüsü).

Ar-Ge'nin ürün bazında manuel dolduracağı alanlar: Tam Uzunluk L1, Diş Boyu L2, Kullanılabilir Uzunluk L3, Diş Adımı P, Ön Delik Çapı DK, Şaft Çapı D2, Kare Genişliği SW.

PDM H sütunundaki Ana Grup Kodu (01.01 gibi) son listede açıkça belirtilmedi; türetilmesi mevcut formüllerde görülüyor, nihai ekran kapsamı teyit edilecek. İngilizce ürün adı açıkça kapsama alındı; diğer İngilizce yardımcı etiketlerin ekran/ERP kapsamı ayrı değerlendirilecek.


## 8 Kasım 2026 — güncel üretim kararları

Yarı mamul ortaklığı Blank + kılavuz tipi + diş sistemi + soğutmaya göre belirlenir. Tolerans/form/yön ve MF hatve farkı süreleri ayırmaz. Aynı yarı mamulden mamullerin rotaları paylaşılır. Blank reçetesinde birlikte tüketim ve alternatif ham madde grupları birlikte desteklenir. Tüm yazma yetkisi Planlama’dadır.

Ayrıntılar: [Ortak üretim şablonları](20-ortak-uretim-sablonlari.md), [Çoklu ham madde reçeteleri](21-coklu-ham-madde-receteleri.md). Bu bölüm önceki çelişen üretim açıklamalarının yerine geçer.


## Ortak şablonların kaldırılması — son karar

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.


## Güncel reçete/rota yeniden planlaması — 8 Kasım 2026

Güncel Mikro reçeteleri ve mevcut süre/ayarları esas alınacak. Alternatif ham maddenin katsayısı kendi tüketim miktarıdır. Çoklu zorunlu bileşen ve bileşene bağlı alternatifler ayrı tutulacak. Bağımsız kopyalama önerisi taslaktır; otomatik ortaklık yok.

[İnceleme](23-guncel-recete-rota-incelemesi.md) · [Yeni plan taslağı](24-recete-rota-yeniden-planlama.md). Bu aşama analizdir; uygulama ve Mikro verileri değiştirilmedi.
