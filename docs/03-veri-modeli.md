# Veri modeli taslağı

> 8 Kasım güncellemesi: ProductionRoute tablosu eklendi: tek çıktı (ProductionCard veya Product), sıralı stepsJson, revision ve updatedAt. Ortak kartların rotaları paylaşılır; mamul rotası bağımsızdır. [Rota kapsamı ve kanıtlar](15-urun-bazli-uretim-rotalari.md).

> Güncel veri modeli eki: ProductionCard (ham madde/Blank/yarı mamul), ProductionLink (mamul→Blank+yarı mamul), ProductionRecipe (tek çıktıya tüketim satırı; kg/adet veya 1 adet) tabloları eklendi. Benzersiz kimlik/kod, yabancı anahtar, birim ve pozitif miktar kuralları SQL’de korunur. Migration Production1794000003000 uygulandı. Kart kimlikleri ve ilişkiler [14 numaralı belgede](14-uretim-kartlari-receteler-ve-mikro.md).

Son güncelleme: 8 Kasım 2026. Product.identityKey eklendi; PDM kaynak satırının kanıtı ve kaynak algoritmaları saklanıyor. 12.757 ürün aktarıldı; yeni ürünler bunlarla karşılaştırılıyor. Model ayrıntıları 09 numaralı belgede.

## Aday varlıklar

| Varlık | Amaç / aday bilgiler |
| --- | --- |
| Product | Kararlı iç kimlik, standart/özel türü, otomatik üretilen stok kartı adı, ad kuralı sürümü, ürün ailesi, teknik kimlik özeti, aktiflik, oluşturan/değiştiren, zamanlar, eşzamanlı güncelleme sürümü. |
| ProductCode | Ürün kimliği, kod, kod türü (mevcut/yeni), birincil kod işareti, algoritma sürümü, oluşturulma zamanı. Eski/yeni kod anlamı netleşince kesinleşir. |
| ProductFamily | Yalnız standart ürünlerin iş ailesi. Yeni/doğrulanmış aile eşlemesinde tek article ve benzersiz kısa kod. Tarihsel çelişkili ailelerde doğru kısa kod seçilene kadar canonical eşleme belirsiz olabilir; kaynak ürünlerin kendi kodları korunur. Özel ürün bu aileye bağlanmaz. |
| DataQualityIssue / ImportedCodeMapping | İçe aktarılan aile/kısa kod çelişkisi, ürün/kaynak satırı ve açık/çözüldü durumu. Tarihsel çoklu eşlemeleri kayıpsız tutar; uygulama içinden tek tek düzeltmeyi destekler. |
| ProductType | Alan/ad şablonunu belirleyen ürün tipi veya teknik sınıf. Article ailesiyle aynı kavram değildir; kaynak AG Product Family sınıflandırması ayrıca eşlenecek. |
| TechnicalAttribute | Ürün tipine bağlı teknik özellik tanımı, veri türü, birim, zorunluluk ve izinli değerler. |
| ProductNameRule | Ürün tipine göre stok kartı adında kullanılacak alanlar, sıralama, birimler, ayraçlar ve sürüm. Kesin kapsam Excel'den çıkarılacak. |
| ProductAttributeValue | Ürün ve özellik tanımına bağlı türü doğrulanmış değer. Yalnızca gerçekten değişken aileler varsa; sabit ortak alanlar Product üzerinde tutulur. |
| CodeAlgorithmVersion | Yazılımdan düzenlenebilen/yenisi eklenebilen kodlama algoritmasının sürümü; bileşenler, eşlemeler, koşullar, rastgele alanlar, son ekler ve ad şablonu referansları. Yönetim ekranı ve test/etkinleştirme modeli mimari öneridir. |
| GenerationBatch / GenerationItem | Toplu üretim seçimleri, kural sürümü, aday konfigürasyon, mevcut kayıt uyarısı, oluşturma/hata sonucu ve tekrar işlem anahtarı. |
| ImportBatch / ImportRow | Kaynak özeti, eşleme sürümü, kaynak satırı, doğrulama/aktarım sonucu ve hata bilgisi. |
| User / Role / UserRole | SSO seçimine göre kullanıcı referansı ve yetkiler. |
| Session | Yerel oturum yaklaşımı kabul edilirse hashlenmiş oturum referansı, kullanıcı ve süre/iptal bilgisi. |
| AuditEvent | Kim, ne zaman, hangi ürün üzerinde hangi işlemi yaptı; hassas veri ayıklanmış değişiklik özeti. |
| Alan yetki matrisi | Ar-Ge/Planlama için yazılabilir alan eşlemesi. Başlangıçta sürümlü yapılandırma yeterli olabilir; ayrı tablo zorunlu değil. Excel alanları incelendikten sonra seçilecek. |
| ErpTransferBatch / ErpTransferItem | Son aşamada; ürün, ERP kimliği, gönderim sonucu, idempotency ve hata bilgisi. İlk sürümde tablo açılması gerekmiyor. |

## İlişkiler

- Ürün ailesi 1 → çok ürün; ürün 1 → çok ürün kodu önerisi eski/yeni kod ihtiyacına bağlıdır.
- Ürün tipi 1 → çok teknik özellik tanımı; ürün ve özellik tanımı 1 → çok ilişkisinden ürün özellik değerleri oluşur. Kullanıcının article bazlı ailesi ile bu teknik şablon sınıfı ayrı tutulur.
- Aktarım paketi 1 → çok aktarım satırı; başarılı satır hedef ürüne bağlanır.
- Kullanıcı çok ↔ çok rol; kullanıcı 1 → çok işlem kaydı.
- Ürün 1 → çok işlem kaydı. İlk sürümde ek dosya varlığı/ilişkisi oluşturulmayacak.
- Ürün tipi/aile 1 → çok ad kuralı sürümü; ürün adı kullanılan sürümle izlenebilir olacak. Geçmiş adlar kural değişti diye sessizce yeniden yazılmayacak.
- Sonraki ERP aktarım paketi 1 → çok aktarım öğesi; her öğe ürünle ilişkilidir.

## Bütünlük ve kod üretimi

1. Kod kapsamı netleşecek: yalnızca yeni kodlar mı yoksa eski kodlar dahil ortak kod alanı mı? Öneri: çakışma kontrolüne yüklenen tüm eski ve yeni kodlar katılır; çakışan eski kayıtlar aktarımda raporlanır ve sessizce birleştirilmez.
2. Harf büyüklüğü, boşluk, Türkçe karakter ve ayraç normalizasyonu kaynak örneklerine göre belirlenecek. Gösterim değeri korunacak; benzersizlik onaylı normalize değerle denetlenecek.
3. Benzersizlik yalnızca sorguyla kontrol edilmez; DB unique kısıtı son güvence olur. Paralel kayıtlar gerçek SQL Server üzerinde test edilir.
4. Özel ana kod 10 rakamdır; ilk rakam 1–9, toplam 9 milyar aday. Son kullanıcı kararıyla soğutma eki özelde de eklenir: 1234567890-ICA gibi. Ana kod ve tam kod farklı kavramlar; saklama/benzersizlik kuralları bu ayrımı gözetir. Kod metin kimliğidir; sayısal dönüştürme yapılmaz. Rastgele çakışmada sınırlı yeniden deneme ve DB kısıtı gerekir.
5. Standart algoritma mevcut Excel örnekleriyle sabitlenir. Mevcut kodla aynı sonucun çıkması durumunda yeni ürün mü, mevcut ürüne yönlendirme mi yapılacağı kararlaştırılacak.
6. Aynı türde teknik kimlik, kodlama Excel'i/algoritmasının ürünü tanımlayan özelliklerinden kurulur; standart ve özel birbirleriyle karşılaştırılmaz. Kullanıcı L1 tek başına farklı olsa da ikinci ürün açılamayacağını doğruladı. Ar-Ge ölçüleri, rastgele kodlar ve adlar ayrı ürün yaratma anahtarı değildir. Hash varsa kanonik değerler karşılaştırılır. Güncellemede kendi iç kimliği hariç tutulur; paralel işlemler kuralı korur. Yeni kural sürümü tek başına mükerrerlikten kaçış sağlamaz.
7. Ürün + kod atama + iş denetim kaydı aynı transaction'da tamamlanır. Önizleme kod ayırmaz.
8. Kullanıcı kodların değişebileceğini ve özellik değişince mevcut kaydın düzeltileceğini doğruladı. Kararlı iç ürün kimliği değişmez; eski/yeni kod ve değerler audit ile izlenir. İptal/silme, kodun tekrar kullanımı ve eski kod alias politikası hâlâ açık.
9. Teknik sayılar için uygun decimal hassasiyeti/birimler; metin için Unicode; zamanlar için UTC önerilir. Kesin uzunluklar ve kolonlar örnek veriyle belirlenecek.
10. Birim, ürün ailesi ve özellik ilişkileri foreign key ve servis doğrulamasıyla korunur. Güncelleme çakışmasında kullanıcıya bilgi verilir; son yazan sessizce diğerini ezmez.
11. Teknik özellik ve stok kartı adı kuralları Ar-Ge tarafından yönetilir; her ürün tipi için alanlar ve ad şablonu Excel'den çıkarılır. Veri tipleri/birimler doğrulandıktan sonra ad backend'de üretilir. Kullanıcının üretilmiş adı serbestçe değiştirebilmesi varsayılmaz.
12. Planlama ve Ar-Ge aynı kayıtta farklı alanları günceller. Alan izinleri API'de uygulanır; yetkisiz alanlar, otomatik ad ve kodun istemci tarafından ezilmesi engellenir. Tanım değişikliğinin mevcut ürünlere etkisi önizleme ve kontrollü işlem gerektirir.

## Mevcut ürünlerin aktarımı

Güncel sıra: bu bölüm gelecekteki aktarımı tanımlar. Kullanıcı önce boş uygulamada birkaç mevcut ürünü sıfırdan oluşturup deneyecek; PDM ilk pilota doğrudan aktarılmayacak. Kaynak ürünler seed olarak yüklenmez; aktarım pilot değerlendirmesi sonrasına ertelendi.

Kaynak dosya örneği → kolon eşleme → eksik/bozuk kod ve zorunlu alan kontrolü → dosya içi ve mevcut kayıtlarla mükerrer analizi → önizleme/hata raporu → sorumlu onayı → transaction'lı parçalarla aktarım → satır/kod/adet uzlaştırması. Kaynak dosyalar değiştirilmez.

Yaklaşık 14.000 ürün aktarılacak. Eski kayıtlarda aynı teknik özellikli farklı kodlar varsa bunlar yeni mükerrerlik kuralıyla çatışabilir; sessiz birleştirme veya silme yapılmaz. Eksik teknik özellikleri olan eski ürünler de otomatik olarak aynı ürün sayılmaz. Kaynak veri kalitesi raporu, çözüm sorumlusu ve kullanıcı tarafından kararlaştırılan eşleme tamamlanmadan benzersizlik geçişi ve kullanıma açılış bitmiş sayılmaz.

Aynı dosyanın veya başarısız parçanın tekrar çalıştırılması mükerrer kayıt üretmemeli. Ürünleri ayırt eden kaynak anahtar ve düzeltme politikası örnek veriyle seçilecek; yalnız dosya hash'i yeterli kabul edilmez. Hatalı satırlar sessizce atlanmaz. Genel kullanım kapısı: tüm kaynak ürünlerin aktarılması veya kullanıcı tarafından açıkça çözümlenmiş istisna listesi.

## Migration yaklaşımı

- Model onayından sonra başlangıç migration'ı oluşturulacak; şu anda yalnızca taslak var.
- `synchronize` kapalı; şema değişiklikleri kod incelemesinden geçen sürümlü migration ile uygulanır.
- Boş test veritabanında migration ve önceki sürümden yükseltme testi yapılır. SQL Server davranışı SQLite taklidiyle doğrulanmış sayılmaz.
- Yeni alanlarda önce uyumlu ekleme, veri doldurma, sonra zorunluluk/kısıt uygulanması tercih edilir.
- Uygulama hesabı ve migration hesabı ayrılır; canlı değişiklikten önce yedek ve geri dönüş planı gerekir.
- Veri kaybına yol açabilecek down migration otomatik geri dönüş değildir; gerekirse uygulama geri alma ve doğrulanmış yedekten dönme kullanılır.

## Excel alan sözlüğü ve model karşılıkları

Kaynak: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx`, altı sayfanın A1:AO1 başlıkları aynı. Aşağıdaki eşlemeler taslaktır; departman ataması yapılmadı.

| Kaynak sütunlar | Kaynak alanlar | Önerilen anlam |
| --- | --- | --- |
| A | Üretim Kodu | Mevcut kod; metin olarak, tarihsel biçimi korunarak. |
| B–E | Kısa Article Kod, Kısa İsmi, Çap Kodu, Sipariş Kodu | Standartta B aile anahtarı; C yeni aileye tekil atanan 1000–9999 arası kısa kod. D çap algoritması çıktısı; E aile kısa kodu + çap kodu. `0980` gibi eski değerler kullanıcı kararıyla aynen korunur; yeni atamalara biçim örneği sayılmaz. |
| F | YENİ AD | Kaynak Türkçe stok kartı adı. Otomatik ad şablonu onaylanınca kaynak ve üretilen ad ayrı karşılaştırılacak. |
| G–I | Katalog Serisi, Ana Grup Kodu, Ana Grup Adı | Katalog/sınıflandırma referansları; malzeme/seri ilişkisi teyit edilecek. |
| J–O | Kaplama, Delik Tipi, Kılavuz Tipi, Ürün Grubu, Kesme Yönü, Soğutma | Kontrollü teknik/sınıflandırma alanları; Türkçe etiketler. |
| P–T | Ürün Ana Grup Kodu, Katalog Tipi Kodlama, Kanal Kodu, Diş Kodu, Kaplama Kodu | Standart kod bileşenleri; görülen formüller bunları mevcut koddan okuyor. |
| U–X | Form, Blank Tipi, Tolerans, Diş Tipi | Referans değerler; aileye göre seçenek ve kod eşlemeleri. |
| Y | D1 (Çap Ölçüsü) | Gerçekte `M12`, `M08x1.00`, `G1/8`, `10-32` gibi diş/ölçü gösterimi de var; doğrudan decimal alan yapılmayacak. |
| Z–AB | Tam Uzunluk L1, Diş Boyu L2, Kullanılabilir Uzunluk L3 | Birimi ve hassasiyeti teyit edilecek sayısal teknik ölçüler. |
| AC–AF | Diş Adımı P, Ön Delik Çapı DK, Şaft Çapı D2, Kare Genişliği SW | Birimi/hassasiyeti teyit edilecek sayısal ölçüler. Kaynaktaki kayan nokta izleri decimal dönüşümünde kontrollü yuvarlama gerektirir. |
| AG | Product Family | Aile/geometri için kaynak İngilizce sınıflandırma; sheet adıyla birebir aynı kavram değil. |
| AH | Product Name | Kaynak İngilizce ürün adı; gereksinimi ve hatalı örneklerin düzeltme politikası açık. |
| AI–AO | Coating, Hole Type, Tap Type, Product Group, Cutting Direction, Cooling, Tool Type | Türkçe alanlarla çoğunlukla eşleşen İngilizce etiketler ve geometri; bağımsız tekrar veri yerine ortak kimlik/çeviri eşlemesi önerilir. |

### Kaynakta görülen standart kod çözümleme

Kullanıcı doğruladı: PDM çalışma kitabında kod oluşturma algoritması yok. Aşağıdaki tablo yalnızca mevcut kodların çözümlemesidir. Daha sonra alınan ayrı kodlama kaynağının bulguları bu belgenin sonundaki bölümde; iki kaynak birbirinin yerine geçmez.

`M MF Mak. Klv!A2` örneği: `180667021040012` → `180 | 6 | 6 | 7 | 0 | 2 | 1 | 04 | 0012`.

| Konum (1 tabanlı) | Kaynaktaki çıkarım / kanıt |
| --- | --- |
| 1–3 | Örnekte ürün ana grup kodu 180; P sütunuyla eşleşiyor. Üretim kuralı formülü yok. |
| 4 | Katalog tipi; Q2=MID(A2,4,1). G2: 4→TI-HSS-E, 5→TI-HSS-E-PM, 6→HC HSS-E-PM, 7→SP-HSS-E. |
| 5 | Kanal/geometri; R2. AO2: 4→Helix, 5→Straight, 6→Straight Gun Point, 7→Former Fluteless, 8→Former with Oil Groove. Delik/kılavuz tipi de bu haneden türetiliyor. |
| 6 | Diş türü; S2. X2: 4→BSP, 5→UNC, 6→UNF, 7→M, 8→MF. UNJF sayfasının X formülü ayrıca 3→UNJF içeriyor. |
| 7 | Kaplama; T2/J2/AI2: 0→Kaplamasız/Bright Finish, 1→TiN, 2→AlCrN, 3→TiCN, 4→AlTiCrN, 5→Alcronos, 6→TiALN, 7→Mayura. |
| 8 | Form; U2: 2→B, 3→C, 5→E. |
| 9 | Blank/DIN; V2: 1→DIN 376, 2→DIN 371, 3→DIN 374, 4→DIN 5156. |
| 10–11 | Tolerans kodu. Eşleme aileye göre değişiyor; tek genel sözlükle çözülemez. |
| 12 ve sonrası | İlk PDM incelemesinde tam üretim kuralı yoktu. Sonraki kodlama kaynağı 12–13 hatve ve 14–15 çap eşlemelerini sağladı; aşağıdaki ayrı bölümde işlendi. Virgüllü ve -ICA son ekli tarihsel istisnalar sürüyor. |

Tolerans örneği: metrik W2'de `08→ISO2/6HX`; W1236'da ek olarak `15→ISO2/6HX` var. Ovalama W2'de 14/15/16 eşlemeleri; UNF/UNC/UNJF'de 23/24/25; BSP'de 26/62/63 kullanılıyor. Bu nedenle açıklamadan tek bir kodu tersine seçmek belirsizdir.

### Ad üretimi — PDM dizilimi esas

Kaynak adlar kabaca `Kılavuz tipi + malzeme / delik tipi / diş gösterimi / tolerans / kesme yönü / DIN / varsa kaplama / varsa soğutma / form` sırasını izliyor. Örnek F2: `Makine Kılavuzu HSS-E-PM / Açık Delik / M12 / 4HX / Sağ Diş / DIN 376 /  Form B`.

Kullanıcı son kararı: Türkçe/İngilizce adların yazılış dizilimi PDM ile birebir aynı kullanılacak; yeni bir normalleştirilmiş yazım tarzı tasarlanmayacak. F/AH formülsüz olduğundan dizilim, aile örneklerinden şablona çevrilecek. Kaynaktaki bilinen yanlış İngilizce ürün içerikleri doğru alan eşlemeleriyle ayrıştırılacak; yanlış UNF bilgisini BSP ürününe kopyalama dizilim koruma anlamına gelmez. Belirsiz aile örnekleri kullanıcıya sunulacak.

### Teknik mükerrerlik ön taraması

Aday eşitlik alanları: G, J, K, L, N, O, U, V, W, X, Y, Z, AA, AB, AC, AD, AE, AF. Baş/son boşluklar ve büyük/küçük harf farkı giderilerek metin karşılaştırması yapıldı; birim/sayısal eşdeğerlik normalizasyonu yapılmadı. Bu alan seti nihai iş anahtarı değildir.

27 ayrı grupta ikişer satır aynı aday değerleri taşıyor. Örnek: `M MF Mak. Klv!A4689:AF4689` ile `A4744:AF4744`; kodlar `180758133080104` ve `180758133150104`. Farklı tolerans kodlarının aynı teknik açıklamaya çıkması olası sebeplerden biri. Bunlar kesin mükerrer ürün ilan edilmedi; Ar-Ge incelemesi ve eski kod alias politikası gerekiyor. Kodların farklı olması teknik mükerrerlik kontrolünü kaldırmaz.

## Ayrı ürün kodlama Excel'inin analizi

Kaynak: proje kökündeki `Ürün Kodlamamız (1).xlsx`. Sayfalar: METRİK, UNC, UNF, BSP, UNJF. Her sayfanın A3:T3 satırı aynı 10 bileşeni tanımlıyor; A:B ana grup, C:D katalog serisi, E:F kanal, G:H diş, I:J kaplama, K:L form, M:N blank, O:P tolerans, Q:R hatve, S:T çap. Sayfalarda hesaplama formülü yok; kaynak bir eşleme sözlüğü. Yan yana duran sözlük satırları tek bir ürün konfigürasyonu değildir; her bileşen kendi alanından seçilir.

### Standart kodun bileşimi — mevcut ürünlerle desteklenen taslak

| Sıra / konum | Bileşen | Genişlik | Örnek |
| --- | --- | ---: | --- |
| 1–3 | Ana grup | 3 | 180 |
| 4 | Katalog serisi | 1 | 6 |
| 5 | Kanal | 1 | 6 |
| 6 | Diş sistemi | 1 | 7 |
| 7 | Kaplama | 1 | 0 |
| 8 | Form | 1 | 2 |
| 9 | Blank tipi | 1 | 1 |
| 10–11 | Tolerans | 2 | 04 |
| 12–13 | Hatve | 2 | 00 |
| 14–15 | Çap / ölçü kodu | 2 | 12 |

Örnek bileşim: `180 | 6 | 6 | 7 | 0 | 2 | 1 | 04 | 00 | 12` → mevcut PDM kodu `180667021040012`. Bu bir mevcut veri karşılaştırmasıdır; uygulamada henüz üretim yapılmadı. Kaynakta birleştirme formülü/konum diyagramı olmadığından konumlar PDM çözümleme formülleri ve kayıtlarla birlikte çıkarıldı.

### Kodlama sözlüklerinin kapsamı

- Ana grup: Kılavuz 180, Özel kılavuz 181 (tüm sayfalar A4:B5). Yeni özel ürün için kullanıcı kararı 10 rakam rastgele kod; 181'in yeni akışta kullanılacağı varsayılmıyor.
- Seri: metrik TI HSS-E 4, TI HSS-E-PM 5, HC-HSS-E-PM 6, SP-HSS-E 7; diğer sayfalarda yalnız 6 ve 7 listeleniyor. Metindeki tire/boşluk farkları referans kimliklerinin yerine kullanılmayacak.
- Kanal: Helix 4, Straight 5, Straight Gun Point 6, Former Fluteless 7, Former with Oil Groove 8.
- Diş sistemi: UNJF 3, BSP 4, UNC 5, UNF 6, M 7, MF 8; UNJF sayfasında ayrıca UN 9. UNC sayfasında UN etiketi var ama H9 kodu boş. Boş eşleme doldurulmuş sayılmayacak.
- Kaplama: 0–6 metrikte; diğer sayfalarda Mayura 7 de var. PDM'de metrik ürünlerde Mayura görüldüğünden metrik kodlama sayfasının kapsamı tek başına tüm seçenekleri kapsamıyor.
- Form A–F: sırasıyla 1–6; blank DIN376/371/374/5156: 1/2/3/4.
- Toleranslar aileye bağlı: metrik 01–22 aralığında listeler (13 yok); UNC/UNF/UNJF 23/24/25; BSP 26/62/63. Etiketlerin PDM'deki ISO gösterimleriyle eşlenmesi Ar-Ge teyidi gerektiriyor.
- Metrik hatve kodları 00–19; çap M01–M34 için 01–34. M2,5 tabloda yok. `00→0,00 mm` yazımı fiziksel sıfır hatve olarak alınmayacak; anlamı kullanıcıya soruldu.
- UNC hatve 40–52; çap/diş ölçüsü 01–15. S19'daki `7/8-18` için T19 kodu boş.
- UNF hatve 53–60; çap/diş ölçüsü 01–12. BSP hatve 61–64; çap/diş ölçüsü 01–06.
- UNJF Q:R tablosu fiziksel mm hatvesi yerine `6-40`, `8-36` gibi diş gösterimlerini kodluyor; S:T'de fiziksel çaplar var. Q14:Q16 ve S14:S18 etiketleri boşken yanlarında kodlar bulunuyor. Ailelerin Q:R/S:T anlamı tek sayısal modele zorlanmayacak.

### İki kaynak arasında doğrulama

12.757 ürün adayında 12–13. konumdaki hatve kodlarının tümü ilgili aile tablosundaki kod kümesinde bulundu. Bu kontrol yalnız kodun sözlükte bulunmasıdır; etiketin/ölçünün doğruluğunu veya tam üretim algoritmasını kanıtlamaz.

14. konumdan sonraki çap/son ek karşılaştırmasında 51 mevcut kod tabloya doğrudan eşlenemiyor: 49 adet `02,5`, bir `06-ICA`, bir `08-ICA`. Diğer 12.706 kodun son iki haneli çap kodu ilgili sözlükte mevcut. Kod metinleri değiştirilmedi.

Örnekler:

| PDM kanıtı | Bileşim | Kodlama kaynağıyla eşleşen bölüm |
| --- | --- | --- |
| M MF Mak. Klv!A2 | 180 / 6 / 6 / 7 / 0 / 2 / 1 / 04 / 00 / 12 | METRİK: M12→12; 00 anlamı teyit bekliyor. |
| Ovalama Kılavuz!A2 | 180 / 6 / 8 / 7 / 0 / 3 / 1 / 16 / 00 / 08 | METRİK: ISO3X/6GX→16, M08→08. |
| UNF!A2 | 180 / 7 / 4 / 6 / 0 / 3 / 3 / 23 / 53 / 01 | UNF: 0.794→53, 10-32→01. |
| BSP!A2 | 180 / 7 / 4 / 4 / 0 / 3 / 4 / 26 / 61 / 01 | BSP: B→26, 0.907→61, G1/8→01. |
| UNC!A2 | 180 / 7 / 4 / 5 / 0 / 3 / 1 / 23 / 46 / 09 | UNC: 1814 metni→46, 7/16-14→09; ondalık anlamı teyit bekliyor. |
| UNJF!A2 | 180 / 6 / 6 / 3 / 3 / 2 / 2 / 25 / 40 / 01 | UNJF: 6-40→40, 3.505→01. |

### Kullanıcı teyidi gerekenler

1. Çözüldü: kullanıcı M standart metrik dişte 00'ın sabit olduğunu doğruladı; fiziksel hatve sıfır değildir. Ek soruda MF ince dişte 01/02/03 vb. tablo kodlarının korunacağını da açıkça onayladı. Gerçek teknik hatve ile kod bileşeni ayrı tutulacak.
2. Çözüldü: kullanıcı 1411'in 1.411 olarak ve ilgili 1587'nin 1.587 olarak yorumlanacağını belirtti. Kaynak PDM UNF!AC11/AC23/AC35/AC47 hücreleri 1.5880000000000001 değerini saklıyor; bu kayıtlar 3/4-16 ölçüsünde. Yeni uygulamada ilgili esas değer 1.587; kaynak dosyada düzeltme yapılmadı. Aktarım dönüşümü onaylı eşlemeyle ve kaynak değeri korunarak izlenecek; tüm sayılara genel bir aşağı yuvarlama/1000'e bölme uygulanmayacak.
3. M2,5, -ICA, eksik etiketli kodlar, metrik Mayura ve tablo dışı yeni seçeneklerin geçerli eşlemeleri Ar-Ge tarafından belirlenecek.
4. Çözüldü: kullanıcı 181'in eski sistem olduğunu ve hiçbir yeni kurala temel alınmamasını istedi. Yeni özel ürünler sıfırla başlamayan rastgele 10 rakam kullanacak. Kaynakta 181 görülürse önek tek başına yeni sınıflandırma kanıtı değildir; eski kodu silme/değiştirme talimatı verilmedi.

### 1.588 değerinin doğrulanan kaynağı

PDM UNF sayfasında aynı çapın dört varyantı:

| Hücre | Üretim kodu (A) | Diş gösterimi (Y) | AC'de kayıtlı ham değer |
| --- | --- | --- | --- |
| AC11 | 180746033235810 | 3/4-16 | 1.5880000000000001 |
| AC23 | 180746133235810 | 3/4-16 | 1.5880000000000001 |
| AC35 | 180766023235810 | 3/4-16 | 1.5880000000000001 |
| AC47 | 180766123235810 | 3/4-16 | 1.5880000000000001 |

Bu değerler kullanıcı sorusu üzerine kaynak XML'den tekrar okundu; formül değil sayısal sabitler. 1.587 değeri kullanıcı tarafından yeni sistem için esas olarak belirtildi. Fiziksel ölçüyü dış bir standartla değiştirme veya kaynağı kendiliğinden düzeltme yapılmadı.

Kullanıcının sonraki kesin teyidi: 1.588 kaynak veri hatasıdır, doğru değer 1.587. Bu dört kayıt için aktarım önizlemesinde eski değer, yeni değer, ürün kodu ve düzeltme gerekçesi gösterilecek; aktarımda 1.587 kullanılacak. Aynı sayısal değeri taşıyan ilgisiz ürünlere genel bul/değiştir uygulanmayacak. Kaynak Excel değiştirilmedi.

Model önerisi: CodingSchemeVersion altında aile/bileşen/seçenek kimliği ve sıfırları korunmuş metin kodu eşlemeleri. Planlama oluşturur/etkinleştirir; yeni etkin sürüm yalnız yeni ürünlerde kullanılır. Kaynak/sürüm ve değişiklik kaydı tutulabilir. Bu bölüm kavramsal taslak; fiziksel tablo/entity/migration oluşturulmadı.

## Departman alan matrisi — kullanıcı tarafından netleştirilen ayrım

| PDM alanı | Departmanın iş akışı | Otomasyon / açık kural |
| --- | --- | --- |
| A Üretim Kodu | Planlama, yazılım aracılığıyla | Standartta onaylanan algoritma; özelde 10 rakam rastgele. Serbest elle değiştirme yetkisi verilmedi. |
| B Kısa Article Kod | Otomatik, yalnız standart ürün | Standartta PDM'de MID(A,4,8) örnekleri var. Özel üründe oluşturulmayacak; rastgele koddan türetilmeyecek. |
| C Kısa İsmi | Otomatik, ürün ailesi bazında | İlk atama 1000–9999 aralığında rastgele; aynı Kısa Article Kodu tüm çaplarda aynı kodu kullanır. Başka aileye aynı kısa kod atanamaz. |
| D Çap Kodu | Planlama, yazılım aracılığıyla | Teknik ölçü/hatveyle ilişkisi ve üretim/giriş yöntemi kesinleşecek. |
| E Sipariş Kodu | Planlama, yazılım aracılığıyla | Mevcut C + boşluk + D formülleri kaynak örneği; yeni kural teyit bekliyor. |
| F Türkçe ürün adı / AH İngilizce ürün adı | Otomatik | Planlamanın seçtiği özelliklerden, onaylı aile/ad şablonlarıyla iki dilde üretilir. |
| G Katalog Serisi; I–Y ad/sınıflandırma/kod bileşenleri | Otomatik | Kullanıcının verdiği alan listesinde; seçimlerle hesaplanır. H Ana Grup Kodu ayrıca açık. |
| Z L1, AA L2, AB L3, AC P, AD DK, AE D2, AF SW | Ar-Ge manuel | Ürün bazında girilecek; veri türü/birim/hassasiyet, zorunluluk ve kodlama girdileriyle tutarlılık doğrulanacak. |
| Teknik alan/kod tanımları | Ar-Ge yönetimi | Tanım yönetimi yetkisi doğrulandı; onay/değişiklik akışı bekleniyor. |

Kullanıcı Kısa Article Kodu = ürün ailesi tanımını, aynı ailenin çaplarında ortak kısa kodu, sıfırla başlamama ve aileler arası benzersizlik kurallarını doğruladı. 4 rakamlı alan 9.000 aileyi destekler; ürün sayısına göre tüketilmez. Eski kısa kodlar kendiliğinden yeniden rastgele atanmayacak; çelişen kayıtlar için eski/yeni eşleme kararı alınacak.

Model önerisi: ArticleGroup, kullanıcı terimiyle ProductFamily olarak tekilleştirildi. Standart Product → ProductFamily çoktan-bire ilişki kurar. Özelde bu bağ/article/kısa isim yok; 10 rakamlı ana kod ve varsa soğutma eki kullanılır. Yeni ailelerde article/kısa kod tekilliği korunur. Sıfırlı eski kodlar ve çelişkili tarihsel article/kısa kod eşlemeleri aynen aktarılır; kaynak ürün kodları ailede tek bir canonical değer seçilerek ezilmez. Kaynak AG teknik sınıflandırması iş ailesinin anahtarı değildir.

### Son kullanıcı kararlarıyla model ekleri

- Product için teknik tamamlanma/eksik alanlar türetilebilir; eksik olması kullanılabilirliği kapatmaz. Planlama başlatır, Ar-Ge tamamlar. Başlatan/tamamlayan/zaman ve eksik alanlar izlenir. Eksik Ar-Ge P değerini otomatik 0 yapmak yok.
- Kodlama ana kod + soğutma seçeneği → tam kod olarak ayrılır. ICA→-ICA, ICAR→-ICAR, ICR→-ICR; iki ürün türünde de geçerli. Zaten son ekli metne tekrar ekleme yapılmaz; soğutma değişince eski eki değiştiren tek türetme uygulanır. Diğer soğutma seçenekleri için yeni ek varsayılmayacak.
- Başında sıfır olan eski kısa kodlar kaynak metniyle korunur. Yeni rastgele kısa kod 1000–9999, yeni özel ana kod 10 rakam/ilk rakam 1–9. DB biçim kısıtları eski kayıtları reddedecek şekilde koşulsuz uygulanmayacak; kaynak/legacy ayrımı tasarlanacak.
- DIN normu farklıysa article ailesi ve kısa kod farklıdır; iki DIN ailesi arasında bağ kuran ara tablo veya zorunlu çap→DIN küresel ilişkisi yok.
- M01–M60 seçim kataloğu oluşturulacak; kod eşlemeleri kaynakta M34'e kadar. M35–M60 ve ondalıklı çapların eşlemesi henüz tahmin edilmeyecek. İşaretlenmeyen çap üretilmez.
- Toplu işlem adayları seri × kanal × kaplama × seçili çap gibi açık seçimlerin kombinasyonudur; farklı DIN aile grupları bağımsız listelerle tanımlanır. Özelliklerin tamamı kartezyen çarpıma körlemesine sokulmaz; kural uyumluluğu doğrulanır.
- Mevcut ürün bulununca “Mevcutta bu kayıt var” uyarısı gösterilir. Kullanıcı mevcut kaydı otomatik değiştirme yetkisi vermedi; sadece kalanların oluşturulması/işin durması seçimi açık.

Son kullanıcı kararı yukarıdaki uyarı açık konusunu çözdü: uyarı sonrası toplu işlem bekletilecek; otomatik atlama/devam yok.

### Çap/sipariş kodu ve yaşam döngüsü ekleri

- Standart sipariş kodu = aile kısa kodu + boşluk + çap algoritması çıktısı. M35→35.000, M60→60.000, M2,5→2.500 kullanıcı tarafından açıklandı. Bunlar D/Çap Kodu ve E/Sipariş Kodu gösterimleridir; A üretim kodunun çap bileşeniyle tek alan olarak birleştirilmeyecek. M2,5'in yeni üretim ana kodundaki tam gösterimi ayrıca doğrulanmalı.
- 0000 35.000 örneğindeki 0000 temsili aile kısa kodudur; yeni atamalar hâlâ 1000–9999 aralığında, eski sıfırlı kodlar korunur.
- Kod güncellendiğinde eski kod, ürün aramasına eşleşme sağlamaz. Audit eski değeri koruyabilir; aktif arama anahtarı yalnız güncel koddur.
- Aktif Et/Pasif Et düğmeleri ürünün durumunu değiştirir; pasif ürün yeniden aktif edilebilir. Kullanıcının buton isteği başka bir ürüne aynı eski kodu dağıtma yetkisi olarak yorumlanmadı; fiziksel silme/başka ürüne devir hâlâ açık.
- Eski aile/kod uyumsuzluklarının tam tespiti 06 numaralı belgede: 10 aile/104 satırda çoklu kısa kod; 2 kısa kod/4 aile/20 satırda paylaşılan kısa kod. Doğru kod seçimi veya düzeltme yapılmadı.

### Aktarım sonrası manuel kısa kod düzeltmesi — kullanıcı kararı

Bu akış ertelenmiş toplu aktarım aşamasına aittir. İlk sıfırdan oluşturma pilotunda eski PDM çelişkileri uygulamaya yüklenmez.

Liste/çıktı kararı: standart/özel Product kayıtları tek filtrelenebilir listede; Excel mevcut filtreye uyan bütün ürünlerin tüm bilgilerini kapsar. Uygulanamayan özel ürün article alanları boş kalır; görünür sütun ve ekran sayfalaması çıktıyı sınırlamaz.

06 raporundaki hiçbir kısa kod aktarım öncesinde/sırasında değiştirilmez. Kaynak satır değerleri Product üzerinde veya kayıpsız ImportedCodeMapping ilişkisinde saklanır; aile canonical değeri belirsizken kaynak kodlar boşaltılmaz. Aynı article'ın farklı kısa kodları ve farklı ailelerin ortak kısa kodları aktarımda kabul edilip DataQualityIssue ile işaretlenir.

Yeni/doğrulanmış eşlemeler için unique denetimi tarihsel çelişkili kayıtları yasaklayan genel kısıttan ayrılmalı. Yeni tahsis hem eski hem yeni kullanılan değerleri kontrol eder; tarihsellik bayrağı normal API kullanıcısının benzersizlik denetimini atlama yöntemi olamaz. Çelişkili ailede yeni atama belirsizse yalnız oluşturma bekletilir, mevcut ürünler kullanılabilir kalır.

Uygulama hata raporundan ilgili ürüne geçilir; kullanıcı her düzeltmeyi seçerek yapar. Ürün/kod/sipariş kodu değişiklikleri transaction içinde doğrulanıp kaydedilir; önceki ve sonraki değerler audit'e yazılır; aile ve paylaşılan kısa kod hata durumu yeniden hesaplanır. Kodlar elle veya çoğunluk sayımından otomatik seçilmez. Uygulamada belirli alanları kimin düzelteceği yetki çalışmasında netleşecek.

Özel ürün için standart kısa kod + çap sipariş kodu oluşturulmaz; uygulanamaz alanlar boş/null tutulur, 0 veya yapay article değeriyle doldurulmaz. Ürün tipi ve teknik özellik ilişkileri devam eder. Özel ürüne standart aile alanları gönderilirse backend reddeder; standart üründe gerekli aile eşlemesi doğrulanır. Bu ayrım kavramsal tasarım kararıdır; fiziksel şema oluşturulmadı.

## PDM formüllerinin departman akışına göre ikinci incelemesi

Kaynak tekrar salt okunur okundu; SHA-256 değişmedi. Paylaşılan Excel formülleri çözümlenerek kayıtlı sonuçlar ve aynı satır içi referanslar kontrol edildi. Excel hesaplama motoru çalıştırılmadı.

| Alan | Görülen formül / kanıt | Uygulama açısından anlam |
| --- | --- | --- |
| B Kısa Article Kod | M MF Mak. Klv!B5742: MID(A5742,4,8); UNJF!B2 de aynı yapı. Toplam 187 satırda formül. | Standart kodun 4–11. hanelerinin bileşimi. Rastgele özel kodun hanelerinden article çıkarılacağı varsayılmaz. |
| C Kısa İsmi | M MF Mak. Klv!C1053: MID(E1053,1,4). Toplam 269 satırda formül. | Mevcut sipariş kodundan geri okuma; rastgele kod üretim formülü değil. Yeni 4 haneli atama kullanıcı gereksinimiyle article düzeyinde yapılır. |
| D Çap Kodu | M MF Mak. Klv!D1053: MID(E1053,6,6). Toplam 269 satırda formül. | Metinsel çap kodu gösterimi; tüm fiziksel çap/hatve üretim kurallarını tek başına sağlamaz. |
| E Sipariş Kodu | M MF Mak. Klv!E4744 ve UNJF!E2: CONCATENATE(C," ",D), kendi satır referanslarıyla. Toplam 351 satırda formül. | Kısa İsmi + boşluk + Çap Kodu ilişkisi için doğrudan kanıt. |
| G–L, Q–X | A'dan MID ile kod bileşenleri; IF eşlemeleriyle seri, grup, kaplama, tip, form, blank, tolerans, diş açıklaması. | Aileye bağlı onaylı sözlükler gerekir; rastgele özel kod çözülerek teknik alan üretilemez. |
| Y D1 gösterimi | M/MF'de D çap kodu→diş gösterimi listesi; UNF/BSP/UNC'de A'nın 14–15. haneleri; UNJF'de sabit değer. | Tek bir genel sayısal çap alanı değil; ürün ailesine bağlı ölçü/gösterim ilişkisi. |
| AG, AI–AK, AO | Koddan aile/geometri ve İngilizce etiketler. | Ürün tanımlarının ortak kimlikleri üzerinden Türkçe/İngilizce etiket üretimi önerilir. |
| A, F, AH | Üretim kodu ve iki dilde ad için formül yok. | Yeni yazılım bunları kullanıcı gereksinimine göre üretir; PDM'de var olmayan formül varmış gibi taşınmayacak. |
| Z–AF | Dolu kayıtlar sayısal/sabit girdiler, formül yok. | Ar-Ge'nin manuel ölçü girişi kararıyla uyumlu kaynak yapısı. |

Kontrol sınırı: incelenen doğrudan MID formüllerinin dolu kayıtlı sonuçları kaynak metin dilimiyle eşleşti; aynı satır referans grafiğinde döngü görülmedi. Bu kontrol tam Excel yeniden hesaplama veya tüm IF/IFS sonuçlarının doğruluğu garantisi değildir. Bazı satırlarda C/D, E'den okunurken başka satırlarda E, C/D'den oluşturuluyor; uygulamada tek yönlü sahiplik kurulacak: article kısa kodu + çap kodu → sipariş kodu.

### Article–kısa kod kaynak uzlaştırması

PDM'de A'sı 180 ile başlayan ve B/C değerleri dolu satırlarda, baş/son boşluklar kırpılarak 1.065 farklı Kısa Article Kodu ve 1.073 farklı Kısa İsmi değeri görüldü. Bunlar doğrulanmış temiz grup sayısı değildir.

- 10 article grubunda birden fazla Kısa İsmi var. Örnek: 66732108 → 1841 ve 9262; 76702118 → 3931 ve 8460; 65735208 → 5531 ve 5562; 65835308 → 7381 ve 7382.
- Ters yönde iki kısa kod birden fazla article ile kullanılıyor: 6060 → 66332225 / 66332325; 6061 → 64333225 / 64333325. Son kullanıcı kararıyla bu durum da yeni kurala aykırıdır: her article ailesinin kısa kodu diğer ailelerden farklı olmak zorunda.
- Yeni article→kısa kod kuralı ilk gruptaki 10 uyumsuzluk çözülmeden eski verilere zorlanmayacak. Mevcut sipariş kodlarını etkileyebileceğinden kodlar kendiliğinden birleştirilmeyecek/değiştirilmeyecek; Ar-Ge/Planlama ile eşleme kararı alınacak.

## Yerel operasyon/merkez referans kataloğu

ProductionReference tablosu (ProductionReferences1794000005000 migration) eklendi. Tür+kod benzersizdir; ad, aktiflik ve grup üyelikleri/kaynak bilgisi saklanır. Rota JSON satırında workCenterType center/group ayrımı bulunur; eski satırlarda eksik tür okurken center olarak değerlendirilir. Liste üyeliği sunucuda doğrulanır. Ayrıntılar [18 numaralı belgede](18-yerel-operasyon-is-merkezi-tanimlari.md).

## Blank tüketim gramajı gösterimi

Blank tüketimi artık ekranda gram/adet girilir. ProductionRecipe.quantity ve raw KG birimi değişmedi; istemci kaydetmede gramı 1000’e bölerek mevcut kg alanına yollar, açarken kayıtlı kg değerini 1000 ile çarpar. Bu değişiklik için veri migration’ı yapılmadı. Eski kilogram reçeteleri korunur.


## 8 Kasım 2026 — güncel üretim kararları

1794000006000 migration: ProductionTemplate ve ProductionRoute.templateId. 1794000007000: ProductionRecipeLine (recipeId, componentId, quantity, alternativeGroup, preferred, position). Grup 0 zorunlu; pozitif gruplarda bir varsayılan. Eski Blank başlıkları tek satır olarak miktar korunarak taşınır.

Ayrıntılar: [Ortak üretim şablonları](20-ortak-uretim-sablonlari.md), [Çoklu ham madde reçeteleri](21-coklu-ham-madde-receteleri.md). Bu bölüm önceki çelişen üretim açıklamalarının yerine geçer.


## Ortak şablonların kaldırılması — son karar

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.


## Güncel reçete/rota yeniden planlaması — 8 Kasım 2026

Mantıksal model ve mevcut veriyi koruyan migration gereksinimleri docs/24 içinde taslaktır. Kaynak alternatif yuvaları ve safhalar modele dahil edilecek. Gerçek migration onay sonrasına bırakıldı.

[İnceleme](23-guncel-recete-rota-incelemesi.md) · [Yeni plan taslağı](24-recete-rota-yeniden-planlama.md). Bu aşama analizdir; uygulama ve Mikro verileri değiştirilmedi.
