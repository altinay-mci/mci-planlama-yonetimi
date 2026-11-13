# Kararlar ve açık konular

> 8 Kasım — kullanıcı isteğiyle Blank ham madde tüketim girişi gram/adet oldu. 100 girişi 100 gramdır; virgül/nokta ondalıkları desteklenir. Kayıtlı 0,1 kg ekranda 100 gram görünür. API/veritabanı KG birimi korunur: görüntülerken ×1000, kaydederken ÷1000. Mevcut reçetelerde veri dönüşümü veya miktar değişikliği yapılmadı.

> 8 Kasım — 67 kaynak ham madde kartı yerel test uygulamasına alındı; mevcut deneme kartları korundu. Kullanıcı kararıyla genel HSS/PM eşlemesi ve liste filtresi kaldırıldı. Her Blank’ın ham maddesini ve kg/adet miktarını Planlama seçer; kaynak reçete/katsayı aktarılmaz. [Kapsam ve doğrulama](19-yerel-ham-madde-aktarimi.md).

> 8 Kasım — kullanıcı isteğiyle 11 operasyon, 53 iş merkezi ve 17 grup yerel test kataloğuna eklendi. Reçete penceresindeki rota satırları kod yazmak yerine listeden seçilir; merkez/grup türü ve üyelikleri korunur. Yetki Planlama’dadır. Mikro bağlantısı, otomatik eşitleme veya ürün aktarımı yapılmaz. [Kullanım ve doğrulama](18-yerel-operasyon-is-merkezi-tanimlari.md).

> 8 Kasım — kesinleşen kapsam ve yetki: Kullanıcının son kararı: özel ürünlerin yarı mamul kodlandırması sonraki aşamaya ertelendi; bu kural mevcut test kapsamını engelleyen açık soru değildir. Reçete ve rota alanlarında tanımlama, düzenleme ve kaldırma yetkisi tamamen Planlama personeline aittir. Mevcut Planlama yazma / Ar-Ge görüntüleme kontrolleri bu kararla uyumludur. Mikro entegrasyonu ve API işlemleri en son aşamada kalır.

> 8 Kasım — son kullanıcı kararı: Kullanıcı MikroDB_V16_SBACNC veritabanının yedekten yüklenen test kopyası olduğunu doğruladı. Şu anki çalışmalar test amaçlı; entegrasyon ve Mikro API işlemleri en sona bırakılacak. Uygulama içi ürün/reçete/rota denemelerine devam edilir; Mikro’ya gönderim veya otomatik eşitleme başlatılmaz.

> 8 Kasım güncellemesi: Kullanıcının talebiyle operasyon rotaları ürün reçete penceresine eklendi. Yerel süre birimi saniye; Mikro süre birimi ve bağlı rota ID yönü henüz doğrulanmadığı için gönderim taslağında süre alanları doldurulmaz. [Rota kapsamı ve kanıtlar](15-urun-bazli-uretim-rotalari.md).

> Yeni kesin kararlar: Blank’ta Helix HL; Straight/Gun Point/Former/Oil Groove ST. Yalnız DIN376 eki. Ham madde KG, Blank tüketimi elle kg/adet; Blank→yarı mamul→mamul 1→1→1. Kaplamasız mamul yarı mamul tüketir. Açık konular: Mikro sürümü/test firma/eşlemeler, özel mamul yarı mamul algoritması, metrik dışı Blank ölçü gösterimi, yarı mamul soğutma/sol diş eklerinin örnek teyidi. Uygulama ve varsayımlar [14 numaralı belgede](14-uretim-kartlari-receteler-ve-mikro.md).

Son güncelleme: 8 Kasım 2026. Kullanıcının son talimatı aktarımı erteleme kararını değiştirdi; 12.757 PDM ürünü aynen kodlarıyla aktarıldı. Ortak kısa kod ve aile çelişkileri gösteriliyor, otomatik kod düzeltmesi yapılmadı. Son karar ve kanıtlar 09 numaralı belgede.

## Kesinleşen kararlar

| Kimlik | Karar | Kaynak |
| --- | --- | --- |
| K01 | Ad: Mci Standart Ürün ve Özel Ürün Yönetimi. | Kullanıcı |
| K02 | Node.js/TypeScript/NestJS, React/TypeScript/Vite, SQL Server Express, pnpm, Türkçe arayüz. | Kullanıcı |
| K03 | Standart kodlar mevcut algoritma üzerinden; özel kodlar rastgele üretilecek. | Kullanıcı |
| K04 | Kod çakışması engellenecek; kullanımdan önce tüm mevcut ürünler yüklenecek. | Kullanıcı |
| K05 | Yeni kod, stok kartı adı ve teknik özellikler merkezileşecek; ERP otomatik toplu stok kartı entegrasyonu en son. | Kullanıcı |
| K06 | Kapsam ve mimari onayından önce uygulama kodu, şema ve kurulum yapılmayacak. | Kullanıcının son talimatı; önceki kurulum isteğinin sırasını değiştiriyor. |
| K07 | Mevcut projeler, veritabanları ve ayarlar korunacak; gereksiz ikinci kurulum ve kendiliğinden yeniden başlatma yok. | Kullanıcı |
| K08 | Şirket sunucusunda çalışma, yerel ağ erişimi, en fazla 5 eşzamanlı kişi. | Kullanıcı |
| K09 | İlk yaklaşık 14.000 tahmini sonrasında, kullanıcı dosyada sayılan 12.757 ürünün tam sayı olabileceğini belirtti. Başlangıç kaynağı 12.757 ürün adayı; yıllık artış bilinmiyor. İlk aşamada teknik çizim/fotoğraf/PDF yok. | Kullanıcı ve salt okunur dosya sayımı |
| K10 | Özel kod yalnız rakamlardan oluşan, sıfırla başlamayan rastgele 10 haneli kimlik. | Kullanıcı |
| K11 | Ürün tipine göre özellikler tanımlanabilir; stok kartı adı bu özelliklerden otomatik üretilecek; ayrıntılar Excel üzerinden çıkarılacak. | Kullanıcı |
| K12 | Aynı teknik özelliklerle ikinci ürün açılamaz; eşitlik alanları Excel incelemesinde kesinleştirilecek. | Kullanıcı |
| K13 | Ar-Ge kod/teknik tanımları yönetir. Ar-Ge ve Planlama aynı sekmede kendilerine ayrılmış alanlarda kayıt yapar; alanlar Excel'de belli. | Kullanıcı |
| K14 | Paylaşılan Product Data Management Excel'inde kod oluşturma algoritması yok; kullanıcı algoritmayı ayrıca paylaşacak. Mevcut formüller üretim algoritması olarak kabul edilmeyecek. | Kullanıcının açık doğrulaması |
| K15 | Ayrı ürün kodlama Excel'i daha sonra sağlandı; METRİK/UNC/UNF/BSP/UNJF eşleme tabloları incelendi. K14'teki kaynak ayrımı geçerli; dosya bekleme durumu tamamlandı. | Kullanıcının dosyası ve salt okunur inceleme |
| K16 | M standart metrik için hatve kodu sabit 00; MF ince diş için mevcut 01/02/03 vb. tablo hatve kodları korunacak. | Kullanıcı; M/MF ayrımına ek açık teyit |
| K17 | 181 eski sistemi hiçbir yeni kodlama/sınıflandırma kuralına temel olmayacak. Yeni özel kod kararı rastgele 10 rakam. Eski kayıtları silme veya yeniden kodlama talimatı yok. | Kullanıcı |
| K18 | Hatve tablolarında 1411→1.411 gibi ondalık yorum; ilgili 1587 için 1.587 esas. PDM'deki 1.588 örnekleri kaynak uyumsuzluğu olarak izlenecek. | Kullanıcı |
| K19 | Kullanıcı açıkça doğruladı: UNF 3/4-16 için doğru hatve 1.587; PDM'deki 1.588 hatalı veri. AC11/AC23/AC35/AC47 kayıtları aktarımda kaynak değeri ve düzeltme gerekçesi korunarak 1.587 olarak düzeltilecek. Kaynak Excel'i değiştirme talimatı verilmedi. | Kullanıcının veri hatası teyidi |
| K20 | Planlama yazılım aracılığıyla Üretim Kodu, Kısa Article Kodu, Kısa İsmi, Çap Kodu, Sipariş Kodu ve Türkçe ürün adı alanlarıyla çalışacak. Kısa İsmi yeni atamalarda rastgele 4 haneli kod olacak; benzersizlik kapsamı ve ilk sıfır kuralı açık. | Kullanıcının iki ardışık alan listesi mesajı |
| K21 | Son açıklamayla Planlama alan listesi manuel giriş değil, ürün özellikleri tanımlanınca otomatik doldurulacak çıktılardır. İngilizce ad, katalog serisi ve kullanıcının saydığı sınıflandırma/kod bileşenleri de dahil; tam liste 01 numaralı belgede. | Kullanıcı |
| K22 | Ar-Ge L1, L2, L3, P, DK, D2, SW alanlarını ürün bazında manuel tanımlar. | Kullanıcı |
| K23 | Aynı Kısa Article Kodu aynı ortak Kısa İsmi kodunu kullanır; farklı çap için yeni rastgele kısa kod üretilmez. İlk sıfır ve farklı article grupları arası paylaşım ayrıca açık. | Kullanıcının açık teyidi |
| K24 | Kısa Article Kodu bir ürün ailesidir. Aileye atanan rastgele 4 rakamlı kısa kod sıfırla başlamaz ve başka ailede kullanılamaz. Ailenin tüm çapları bu kodu paylaşır; sipariş kodu ortak kısa kod + çap algoritması çıktısıdır. K20/K23'teki ilk sıfır ve aileler arası benzersizlik açıkları çözüldü. | Kullanıcı |
| K25 | Özel üründe yalnız sıfırla başlamayan rastgele 10 haneli ürün kodu kullanılacak. Kısa Article Kodu ve Kısa İsmi türetilmeyecek; K24'teki aile/kısa kod/sipariş kodu akışı yalnız standart ürünlere ait. Teknik özellikler ve ad üretimi devam eder. | Kullanıcı |
| K26 | Planlama başlatır, Ar-Ge sonradan tamamlar. Eksik ürün girilen bilgileriyle kullanılabilir; eksikler gösterilir. Ar-Ge tamamlama kullanım kapısı değildir. | Kullanıcı |
| K27 | Standart ve özel teknik mükerrerlik için birbirleriyle karşılaştırılmaz; kontrol kendi türü içinde yapılır. | Kullanıcı |
| K28 | Kodlar değişebilir; ürün özellik değişikliğinde mevcut kayıt düzeltilir, zorunlu yeni ürün/revizyon açılmaz. | Kullanıcı |
| K29 | Sıfırla başlayan eski kodlar korunur. Yeni rastgele kod atamalarında sıfırla başlamama kuralı sürer. | Kullanıcı |
| K30 | ICA / ICAR / ICR soğutmada üretim koduna -ICA / -ICAR / -ICR eklenir. Özel üründe de geçerli; K25'in “10 hane” kısmı ana kodu ifade eder, tam kod son ek içerebilir. | Kullanıcı ve ek açık teyit |
| K31 | Yazılımdan mevcut kodlama algoritması değiştirilebilir ve yeni diş/ürün tipi için yeni algoritma tanımlanabilir olmalı. İlk sürüm kapsamı buna göre genişledi; mimari ayrıntılar öneri. | Kullanıcı |
| K32 | Çoklu özellik kombinasyonlarından tüm kodlar ve adlar tek işlemde topluca oluşturulabilir olmalı. Örnek TI-HSS-E, Helix/Straight, M, BF/TiN, Form C, 6HX; M hatve kodu 00. | Kullanıcı |
| K33 | Çap seçimi M01–M60 kutucuk listesiyle yapılır. Mevcut ürün için “Mevcutta bu kayıt var” uyarısı gösterilir; atlama/devam etme davranışı ayrıca açık. | Kullanıcı |
| K34 | DIN normları değişince aile ve kısa kod farklıdır; aileler arasında bağlantı/eşleme kurmaya gerek yok. Aynı toplu işlemde bağımsız DIN aileleri ve çap seçimleri olabilir. | Kullanıcı |
| K35 | Çap/sipariş kodu biçimi: M35→35.000, M60→60.000, M2,5→2.500. Aile kısa koduyla boşluklu birleşir; 0000 temsili örnek, yeni kısa kod ilk sıfır kuralı değişmedi. | Kullanıcı |
| K36 | İki dilde ürün adı yazılış dizilimi PDM ile birebir aynı. | Kullanıcı |
| K37 | Mevcut ürün uyarısından sonra işlem bekletilir; otomatik atlama/devam yok. | Kullanıcı |
| K38 | Bir ailede çoklu kısa kod ve farklı ailelerde aynı kısa kodun tüm örnekleri tespit edilecek. 06 raporuyla tamamlandı; veri değişmedi. | Kullanıcı ve kaynak analizi |
| K39 | Kod güncellendiğinde eski kodla arama yapılmayacak. Aktif Et/Pasif Et düğmeleri olacak; başka ürüne kod devri kararı verilmedi. | Kullanıcı |
| K40 | Kodlama algoritmasını Planlama oluşturur ve aktif eder; yeni algoritma yalnız yeni ürünlere uygulanır, eski ürünlere uygulanmaz. Önceki Ar-Ge algoritma yönetimi önerisinin yerini alır. | Kullanıcı |
| K41 | Excel dışa aktarma bulunacak; kullanıcı ve sunucu konuları en sona bırakılacak. | Kullanıcı |
| K42 | Aynı ürünün ana kaynağı kodlama Excel'indeki özelliklerdir. Bu özellikler aynıyken yalnız L1'in farklı olması ikinci ürüne izin vermez; Ar-Ge ölçüleri kimlik ayırıcı değildir. Standart/özel birbirleriyle karşılaştırılmaz. | Kullanıcının somut örneğe açık yanıtı |
| K43 | Rapordaki çelişkili hiçbir kısa koda müdahale edilmez; kaynak haliyle yazılıma aktarılır. Aktarım sonrası uygulama içi hata raporundan kontrol edilerek tek tek düzeltilir. Önceden doğru kısa kod seçmek veya bu çelişkileri aktarım/kullanım engeli yapmak yok. Yeni atamalarda normal benzersizlik sürer. | Kullanıcı |
| K44 | Standart/özel ürünler tek listede, tür filtresiyle gösterilir. Excel mevcut filtreye uyan ürünlerin tüm bilgilerini içerir; sayfa/görünür sütunla sınırlanmaz. | Kullanıcı |
| K45 | PDM doğrudan içeri aktarılmayacak. Önce boş uygulamada kullanıcı mevcut ürünlerden birkaç kalemi sıfırdan oluşturarak deneyecek. PDM salt okunur karşılaştırma kaynağı; toplu aktarım pilot sonrasına ertelendi, iptal edilmedi veya otomatik başlatılmadı. | Kullanıcının son yönlendirmesi |
| K46 | Kullanıcı “evet başlayabiliriz” diyerek geliştirmenin başlamasını onayladı. Sonraki genel yetkilendirme kapsamında kurulum ve geliştirme işlemleri sürdürülüyor; önceki otomatik yeniden başlatma yasağı korunuyor. | Kullanıcı |
| K47 | Yerel pilot ilk sürümü yalnız 127.0.0.1 üzerinde; rol seçimi deneme amaçlı, kullanıcı kimlik doğrulaması değil. LAN yayınından önce hesap/HTTPS/sunucu aşaması tamamlanacak. | İlk pilot için uygulama kararı; kullanıcının hesap/sunucu konularını sona bırakma isteği |

## Öneriler / varsayımlar — onay değildir

| Kimlik | Öneri / varsayım | Kesinleşme koşulu |
| --- | --- | --- |
| V01 | Mevcut çalışma klasörü proje kökü olacak. | Kullanıcı teyidi. |
| V02 | Tek NestJS uygulaması, modül sınırları ve REST API. | Mimari onayı. |
| V03 | TypeORM + mssql + sürümlü migration; otomatik şema eşitleme kapalı. | Mimari onayı ve kesin paket grubu testi. |
| V04 | SQL Server 2025 Express, uygun mevcut motor bulunamazsa kurulum adayı; 14.000 ürün/5 eşzamanlı kişi için uygun başlangıç önerisi. | Gerçek veriyle yük testi, şirket sunucusu önkoşulları ve onay. |
| V05 | Aynı origin, sunucuda saklanan oturum ve rol bazlı backend yetkisi. | Erişim biçimi, kurumsal kimlik ve rol yanıtları. |
| V06 | İlk küçük akış: eski veri örneği → özel ürün oluşturma → listede görüntüleme. | Kullanıcı kapsam onayı. |
| V07 | Raporlar: ürün listesi, tür sayımı, eksik teknik bilgi ve aktarım hataları. | Kullanıcının rapor öncelikleri. |

## Salt okunur ortam incelemesi

7 Kasım 2026 anlık gözlemidir; kurulum öncesi tekrar kontrol edilecek.

| Başlık | Bulgular | Sonuç / sınırlama |
| --- | --- | --- |
| Windows | CIM: Microsoft Windows 11 Pro, 10.0.26200, x64; kayıt: 25H2, build 26200.9711. | Eski ProductName girdisi Windows 10 Pro döndürüyor; CIM sonucu Windows 11. |
| İşlemci / RAM | Intel Core Ultra 7 255H, 16 çekirdek / 16 mantıksal işlemci; yaklaşık 31,4 GiB görünür RAM. | Express CPU/buffer pool sınırları makinenin toplam kapasitesinden ayrıdır. |
| Disk | C: yaklaşık 798,1 GB boş; D: 0 boş alan bildirildi. | D: kullanım amacı/türü incelenmedi; kurulum hedefi varsayılmadı. |
| Yetki | İnceleme oturumunda yönetici yetkisi yok. | SQL Server/SSMS kurulumu UAC/yönetici kimlik bilgisi gerektirebilir; sandbox izni Windows yöneticiliği sağlamaz. |
| Git | 2.56.0.windows.4. | Mevcut kurulum korunacak. |
| Node.js / npm | 26.13.0 / 11.20.0. | Node resmî sürüm tablosunda 26 LTS; gereksiz yeniden kurulum önerilmiyor. |
| pnpm | 11.25.0; Codex runtime fallback yolundan erişiliyor. | Normal kullanıcı terminalindeki PATH ve Node engine uyumu henüz doğrulanmadı; tekrar kurulum kararı bundan sonra. |
| winget | Kullanıcının WindowsApps yolunda bulundu; 1.30.80-preview. | İlk sandbox PATH sorgusunda görünmüyordu; doğrudan yoldan doğrulandı. |
| SQL Server | Servis/instance kayıtlarında motor bulunmadı. SQL Server 2012 Native Client 11.0.2100.60 var. | Native Client veritabanı motoru değildir; mevcut bileşen kaldırılmayacak. LocalDB aracı/taşınabilir motorlar ayrıca doğrulanmalı; bulunamadı ifadesi mutlak yokluk garantisi değildir. |
| SSMS | Kayıtlı programlar incelemesinde tespit edilmedi. | Kurulum öncesi olağan kurulum yolları da tekrar kontrol edilecek. |
| .NET Framework | 4.8.09221. | Kurulumun kendi önkoşul denetimi ayrıca çalışacak. |
| Portlar | 3000 loopback ve 3001 LAN adresinde Node süreçleri tarafından kullanılıyor; dinleyen 1433 görülmedi. | Süreçlere müdahale edilmedi. 1433'ün boş olması başka portta SQL olmadığını tek başına kanıtlamaz. |
| Proje kökü | Başlangıçta yalnızca .git vardı; henüz commit yok. | Mevcut dosyalar silinmedi; bu çalışma yalnızca docs belgelerini ekledi. |
| Paket kaynağı | İlk npm metadata sorgusu EACCES ile tamamlanamadı. | Kesin sürüm/peer dependency kontrolü eksik; paket kurulumu denenmedi. |

## Onay sonrası kurulum yaklaşımı

Mevcut uygun Node/Git tekrar kullanılacak. pnpm normal terminal erişimi doğrulanacak. SQL Server/SSMS için mevcut instance ve olağan kurulum yolları yeniden taranacak; ihtiyaç varsa Microsoft resmî indirmesi veya kimliği/yayıncısı doğrulanmış winget paketi kullanılacak. SSMS için resmî belgede `Microsoft.SQLServerManagementStudio.22` paketi belirtiliyor; kurulum anında paket kimliği ve sürümü tekrar doğrulanacak.

İndirmede kaynak ve imza doğrulanacak. Lisans kabulü gerekiyorsa metin ve hangi ekranda ne yapılacağı kullanıcıya açıklanacak; henüz kabul yapılmadı. Yönetici istemi gerekiyorsa kullanıcıdan Windows UAC adımı istenecek. Otomatik yeniden başlatma kapatılacak; gerekirse kullanıcıya sonuç ve manuel adım bildirilecek. Kurulum sonunda sürüm, servis, instance, bağlantı, port ve SSMS açılışı doğrulanacak. Başarı bu kontroller olmadan raporlanmayacak.

## Açık konu sırası

Standart/özel kod ayrımı, aile başına ortak benzersiz kısa kod ve departman alan ayrımı kesinleşti. Aşağıdaki liste, kullanıcının uygulamaya geçmeden önce özet/açık konu talebi üzerine güncel karar gündemi olarak düzenlendi; öneriler onay değildir.

| Öncelik | Konu | Kararlaştırılacaklar / tamamlanma koşulu |
| --- | --- | --- |
| A1 | Kayıt sırası ve kullanılabilirlik | Çözüldü; açık konu listesinden çıkarıldı: Planlama başlatır, Ar-Ge sonradan tamamlar; eksik alanlar görünür ve ürün kullanılabilir. |
| A2 | Mükerrer ürün tanımı | İş kuralı çözüldü: aynı türde kodlama özellikleri esas, yalnız Ar-Ge ölçüsü farklı diye ikinci ürün yok. Mevcut eşleşmede toplu iş bekler. Teknik alan eşlemesi kurala göre çıkarılacak. |
| A3 | Güncelleme ve kod ömrü | Eski kod araması yok, Aktif/Pasif düğmeleri var. Fiziksel silme/başka ürüne kod devri ve nominal hatve–Ar-Ge P düzeltmesinin ayrıntısı açık. |
| A4 | Kesin hesaplama/ad şablonları | PDM ad dizilimi ve çap/sipariş gösterimleri net. Üretim kodundaki M2,5/M35–M60 bileşenlerinin son örnekleri, eksik sözlükler, 6HX kod seçimi ve H/İngilizce yardımcı alanlar açık. |
| A5 | Eski verinin geçişi | Kısa kodlar için çözüldü: çelişkili/sıfırlı değerler aynen aktarılır, uygulama hata raporundan sonradan tek tek düzeltilir. Diğer olası mükerrer/yanlış ad konuları ayrı ele alınacak; onaylı 1.588→1.587 dönüşümü izlenecek. |
| A6 | İlk sürüm ekranları ve raporlar | İlk ürün tipleri, arama/filtreler, liste sütunları, dışa aktarma ve rapor öncelikleri; ERP ve dosya eklerinin ilk sürüm dışında kalması kesin. |
| B1 | Kimlik ve hesap yönetimi | Kullanıcının isteğiyle en son ele alınacak: giriş, hesap/rol yöneticisi, düzeltme izinleri. Planlama algoritma oluşturma/etkinleştirme yetkisi net. |
| B2 | Sunucu ve işletim | Kullanıcının isteğiyle en son ele alınacak: OS/SQL envanteri, DNS/TLS, sorumlu, yedek/geri yükleme. |
| B3 | Son onay ve teknik doğrulama | İlk sürüm kapsamı ve mimari açıkça onaylanacak. TypeORM/mssql kesin sürüm grubu ve gerçek SQL migration testi onay sonrası; mevcut proje klasörü varsayımı teyit edilecek. |
| C1 | ERP son aşama | ERP marka/sürüm, bağlantı şekli ve test ortamı son entegrasyon aşamasından önce kesinleşecek; ilk geliştirmeyi sırf bu bilgi eksik diye durdurmak gerekmiyor. |

Kayıt sırası, türler arası ayrım, kod düzeltmesi ve eski sıfırlı kodlar çözüldü. Sıradaki küçük grup: aile bazlı toplu üretim örneklerinin kod/ad çıktıları, mevcut ürün uyarısında devam politikası ve yeni çap eşlemeleri. Yıllık büyüme bilinmiyor; başlangıç kaynağı 12.757 ürün adayı ve en fazla 5 eşzamanlı kullanıcı.

## Son görüşmeyle değişen tasarım

- Planlama özellikleri seçer; kod/ad/sınıflandırmalar otomatik dolar. Ar-Ge Z–AF ölçülerini ürün bazında manuel girer. Temel alan matrisi net; kayıt sırası ve sonraki düzenleme/onay yetkileri açık.
- Otomatik ürün adı ve teknik mükerrerlik kontrolü, rastgele kod üretiminden ayrı iş kurallarıdır; aynı ürün için farklı rastgele kod üreterek yasak aşılamaz.
- Geliştirme bu bilgisayarda, canlı yayın şirket sunucusunda planlanıyor. Mevcut envanter şirket sunucusu için geçerli değildir.
- İlk sürümde dosya deposu ve Attachment varlığı kaldırıldı; Excel aktarım dosyalarının kontrollü işlenmesi gereği devam ediyor.

## Güncel açık konu grupları — son kararlar sonrası

Çözülenler tekrar soru olmayacak: Planlama→Ar-Ge sırası; eksik ürünün kullanılabilmesi; türler arası teknik mükerrerlik karşılaştırılmaması; mevcut kaydın/kodun düzeltilebilmesi; sıfırlı eski kodların korunması; iki türde soğutma eki; değiştirilebilir/yeni algoritma; M01–M60 kutucuk seçimi; mevcut üründe uyarı; DIN ailelerinin bağımsızlığı.

| Grup | Kalan somut karar |
| --- | --- |
| 1. Eksik kodlama eşlemeleri | Çap/sipariş gösterimi M35→35.000, M60→60.000, M2,5→2.500 net. Üretim kodunun yeni/ondalıklı çap bileşeni için son örnekler ve 6HX/ISO2X gibi kod seçimi belirsizlikleri teknik eşleme aşamasında doğrulanacak. |
| 2. İki dilde adlar | Yazım dizilimi PDM ile birebir aynı; tercih çözüldü. Şablon çıkarılırken bilinen yanlış İngilizce içerikler ayrıca raporlanacak. Kullanıcıya tekrar yeni ad düzeni seçtirilmez. |
| 3. Tür içi teknik kimlik | Çözüldü: kodlama özellikleri esas; yalnız L1 gibi Ar-Ge ölçüsü farklılığı yeni ürün açtırmaz. Aynı tür karşılaştırılır, rastgele kod/ad kimlik değildir. Alan eşlemesi uygulanacak. |
| 4. Toplu mevcut kayıt uyarısı | Çözüldü: uyarıdan sonra işlem bekletilir; otomatik atlama/devam yok. Bekleyen işte çakışmayı çözme/iptal ekranı tasarlanacak. |
| 5. Eski verideki kural çatışmaları | Tespit ve geçiş politikası çözüldü: 06 raporundaki kısa kodlar değiştirilmeden aktarılır, uygulama raporundan sonradan tek tek düzeltilir. Önceden doğru kod seçimi beklenmeyecek. Diğer teknik mükerrer adayları K42'ye göre ayrıca değerlendirilecek. |
| 6. Düzenleme ve kod geçmişi | Eski kodla arama yapılmaması ve Aktif/Pasif düğmeleri net. Fiziksel silme/başka ürüne eski kod devri açık; ince departman yetkileri en son ele alınacak. |
| 7. Algoritma yönetimi yetkileri | Çözüldü: Planlama oluşturur ve aktif eder; yalnız yeni ürünlerde kullanılır. Eski ürünlere yeni algoritma uygulanmaz. Yönetim ekranı desteklenen kural türleriyle tasarlanacak. |
| 8. İlk sürüm ekran/rapor kapsamı | Tek ürün listesi + tür filtresi ve filtreye uyan ürünlerin tüm bilgilerini içeren Excel kesin. Önce boş uygulamada birkaç ürünü sıfırdan oluşturma pilotu; PDM aktarımı sonrasında. Ek filtreler/raporlar daha sonra belirlenebilir. |
| 9. Hesaplar ve işletim | Kullanıcının isteğiyle en sona bırakıldı. Giriş, hesap yöneticisi, şirket sunucusu envanteri ve yedekleme hedefleri o aşamada tamamlanacak. |
| 10. Uygulamaya geçiş | İlk sürüm kapsamı, model ve mimari için son açık onay. Resmî kaynakla ORM seçimi önerildi; kesin sürüm ve gerçek migration testi onay sonrası teknik iş. ERP ayrıntıları son entegrasyon aşamasında tamamlanabilir. |

Sıradaki iş önceliği: kalan üretim kodu eşlemelerini somut örnekle tamamlama; ilk sürüm filtre/liste/rapor kapsamı. Eski kısa kodlar için önceden düzeltme kararı beklenmez; aktarım sonrası manuel rapor akışı kesindir. Teknik kimlik, toplu uyarı, ad dizilimi ve algoritma yetkileri yeniden soru olmayacak. Kullanıcı/sunucu konuları en sonda. Bu liste kod/şema veya kurulum onayı değildir.

## Onay durumu

- Yerel pilot geliştirmesine başlangıç: Onaylandı (K46).
- Kaynak kod ve derleme: Hazır; uygulama kanıtları 07 numaralı belgede.
- SQL: Kullanıcı Windows'u yeniden başlattı. Onarılamayan yarım MCIEXPRESS kurulumu sistem dosyaları yedeklenerek kaldırıldı; aynı instance başarıyla kuruldu. Servis Running; loopback 14330, Pilot/Test DB, ayrı SQL hesapları ve migration hazır. Gerçek SQL/HTTP testleri geçti.
- LAN/canlı yayın ve ERP: Bu pilotta tamamlanmadı; kullanıcı/sunucu çalışması sonrasında yapılacak.
- PDM ürün aktarımı: Yapılmadı; kullanıcı denemesi sonrasına ertelendi.

Kritik yanıtlar alındıktan sonra belgeler güncellenecek ve somut kapsam/mimari özetiyle onay istenecek. Bu taslakların varlığı analiz tamamlandı anlamına gelmez.

## Excel inceleme kaydı

- Kaynak: `C:\Users\CETINBEY\Documents\ChatGPT\MCi Tap Navigator\Product Data Management.xlsx`.
- Proje kökündeki `Product Data Management - Kısayol.lnk` dosyasının hedefi takip edildi; kısayol çalıştırılmadı. Kaynak çalışma kitabı açılıp kaydedilmedi, makro çalıştırılmadı ve değişiklik yapılmadı.
- Boyut: 5.137.634 bayt. SHA-256, inceleme başında ve sonunda aynı: `39c9c8423e49bae0fc5bd6fb999aad4112e7d0d70a4c4819a136f57e05d73b6a`.
- Yöntem: XLSX paketinin sayfa XML'leri, ortak metinleri, formül metinleri, kayıtlı sonuçları ve biçim bilgileri okundu. Excel hesaplama motoruyla yeniden hesaplama yapılmadı; kayıtlı sonuçların güncelliği garanti edilmiyor. Paket içinde VBA projesi, externalLink veya bağlantı/queryTable parçası görülmedi.
- Ortak A1:AO1 düzeni, 6 sayfa, 12.757 ürün adayı; birebir kod tekrarına rastlanmadı. Aday sayımı/alan listesi 01 ve 03 numaralı belgelerde.

### Veri kalite ve kural açıkları

| Bulgu | Kaynak / somut kanıt | Gereken karar |
| --- | --- | --- |
| Kaynak kapsamı | 12.757 ürün adayı; kullanıcı bu sayının tam sayı olabileceğini belirtti. | İncelenen kaynak başlangıç envanteri. 14.000'e tamamlamak için hayalî kayıt veya eksik dosya varsayılmayacak; ek kaynak çıkarsa ayrıca uzlaştırılacak. |
| Ürün olmayan açıklamalar | M MF Mak. Klv!A10650:B10652: ICA, ICAR, ICR ve İngilizce açıklamaları. | Açıklama/referans olarak ele al; ürün sayma. |
| Tarihsel kod istisnaları | 12.706 kod 15 karakter; 49 kod 17 karakter ve virgüllü M2,5 türü; 2 kod 19 karakter ve -ICA ekli. Örnek A5774, A10634:A10635. | Standart kodları 15 rakama zorlamama; tarihsel biçimleri koruma önerisi. |
| Adlar sabit metin | Tüm ürün adaylarında F ve AH formül sayısı sıfır. | Ad şablonunun kurallarını/istisnalarını ayrıca onayla. |
| İngilizce ad uyumsuzluğu | BSP!AH2, G1/8 yerine 10-32 UNF içeriyor; BSP!AH2:AH25 aynı metni taşıyor. UNC!AH2 de UNF örneğini içeriyor. | AH'yi hatasız ana kaynak kabul etme; çeviri/ad düzeltmesini Ar-Ge ile onayla. |
| Ovalama ad çelişkisi | Ovalama Kılavuz!F1965/Y1965 M05 iken AH1965 M10 içeriyor. | Doğru adın teknik bilgilerle uzlaştırılması. |
| Eksik kayıt | Ovalama Kılavuz!A1966:AO1966: kod/article/çap/diş gösterimi var, ad ve teknik alanların çoğu yok. | Tamamlanacak kayıt; sessiz atlama veya boşların sıfıra çevrilmesi yok. |
| Eksik ölçüler | M MF Mak. Klv!Z10638:AF10639 boş. | Ar-Ge ölçüleri tamamlayacak veya belgeli istisna verecek. |
| Teknik mükerrer adayları | Seçili 18 alanın normalize metin eşitliğinde 27 çift; örnek satırlar 4689/4744. Kesin iş anahtarı henüz değil. | Alias/birleştirme/ayrıştırma politikasını Ar-Ge ile belirle; otomatik silme yok. |
| Departman sahipliği eksik | Ortak metinlerde Planlama/Ar-Ge/departman etiketi bulunmadı; hücre renklerinde sahiplik açıklaması yok. | Sütun bazlı alan matrisini kullanıcıdan al. |
| Ayrı algoritma kaynağı alındı | PDM'de algoritma yok; sonradan gelen Ürün Kodlamamız (1).xlsx beş aile için kod sözlüklerini sağlıyor. | Bileşim taslağı ve istisnalar 03 numaralı belgeye işlendi. Açık teyitler çözülmeden tam algoritma onaylandı sayılmayacak. |
| Kayıtlı formül sonuçları | Açık Excel hata hücresi bulunmadı; buna rağmen metrik sayfadaki 156 formül hücresinin kayıtlı sonucu boş. | Yeniden hesaplama yapılmadığından hatasızlık iddiası yok; aktarımda eksik cache ve boş sonuç ayrı incelenecek. |

Bu bulgular kaynak dosyayı düzeltme veya kayıt silme yetkisi oluşturmaz. Yalnız planlama belgeleri güncellendi; kurulum, uygulama kodu ve fiziksel şema hâlâ oluşturulmadı.

## Ayrı kodlama dosyası inceleme kaydı

- Kaynak: proje kökündeki `Ürün Kodlamamız (1).xlsx`; 31.319 bayt.
- SHA-256 başta/sonda aynı: `618a775b5f96369ec41adfd2676823d15380901596c07fd0218fa61dddda41d6`.
- 5 sayfa: METRİK, UNC, UNF, BSP, UNJF; 10 bağımsız kod bileşeni tablosu; hesaplama formülü yok.
- İnceleme salt okunur XML/metin ve PDM karşılaştırmasıyla yapıldı; kaynaklar değiştirilmedi, Excel hesaplama motoru çalıştırılmadı.
- Standart kod yapısı PDM ile desteklenen 15 haneli bileşim olarak belgelendi. Bu işlem uygulama kodu yazımı veya şema oluşturma değildir.
- Önemli ayrım: tablo satırındaki çap ile aynı satırdaki hatve her zaman bir ürün çifti değildir; bağımsız sözlüklerin satır konumu ilişki sayılmayacak.
- Açık maddeler: METRİK!Q4:R4 içindeki 00 açıklaması; UNC/UNF/BSP Q sütunlarının ondalık biçimi; UNF!Q9 ile PDM UNF!AC11 farkı; M2,5/-ICA; boş etiketli kodlar; metrik Mayura kapsamı; eski 181 tanımı.
- Kullanıcı üç teyit sorusunu yanıtladı; ek M/MF ayrımını da doğruladı. K16–K18 kayıtları son durumu içeriyor. Kurulum ve geliştirme için kapsam/mimari onayı hâlâ alınmadı.
- 1.588'in yeri sorulunca PDM UNF!AC11, AC23, AC35 ve AC47 doğrudan kaynak XML'den tekrar doğrulandı; hepsinde ham değer 1.5880000000000001. İlgili ürünler 3/4-16 ölçüsünde; kullanıcıya hücre ve ilk ürün kodu bildirildi. Dosyalar değiştirilmedi.

## Departman/formül görüşmesi sonrası durum

Planlama için listelenen alanlar serbest elle giriş alanları olarak yorumlanmayacak; özellik seçiminden türetilen otomatik çıktılar. Ar-Ge'nin manuel ürün ölçüleri ayrı. PDM formülleri kullanıcı isteği üzerine tekrar okundu; SHA-256 öncekiyle aynı. Ayrıntılı formül örnekleri ve sayımlar 03 numaralı belgede.

Yeni kaynak uzlaştırma bulgusu: 10 article grubunda birden fazla kısa isim kodu var; ayrıca 6060/6061 kısa kodları ikişer article ile kullanılıyor. Son K24 kararıyla iki durum da yeni kuralla çelişiyor. Sıfırla başlayan eski kısa kodlar da yeni atama biçimine uymuyor. Eski kodları düzeltme, birleştirme veya sipariş kodlarını yeniden üretme yapılmadı; kullanıcıyla eski/yeni kod eşlemesi kararlaştırılacak.

## Mikro test kopyası — yeni inceleme bulguları

8 Kasım: [17 numaralı rapor](17-mikro-uretim-veri-analizi.md) tamamlandı. Sonraki yerel testlerde netleştirilecek konular: kaynak rota süre birimi; tekil iş merkezi/grup seçimi ve boş merkez davranışı; aynı mamulün iki farklı yarı mamul tükettiği 180777032160005 kaydı. Kaynaktaki eski kısa yarı mamul kodları yeni onaylı algoritmaya otomatik taşınmayacak. 35.102 reçete başlık kodunun stok kartıyla eşleşmemesi raporlandı; tarihsel kayıtların silinmesi/düzeltilmesi istenmedi ve yapılmadı. Özel ürün yarı mamul kodlaması ertelenmiş, reçete/rota yetkisi Planlama olarak kesin kalır. API/entegrasyon en sonda.


## 8 Kasım 2026 — güncel üretim kararları

Güncel karar: mamul rotası aynı yarı mamulde ortaktır; önceki bağımsız rota yorumu geçersizdir. Yarı mamul eşlemesi Blank + kılavuz tipi + M/MF + soğutmadır. Mevcut eski rotalar otomatik birleştirilmez. Alternatif ham maddeler aynı anda tüketilmiş sayılmaz. Açık: gerçek Mikro alternatif bileşen alanları, rota süre birimi/eşlemeleri, gerçek kullanıcı ve sunucu kurulumu.

Ayrıntılar: [Ortak üretim şablonları](20-ortak-uretim-sablonlari.md), [Çoklu ham madde reçeteleri](21-coklu-ham-madde-receteleri.md). Bu bölüm önceki çelişen üretim açıklamalarının yerine geçer.


## Ortak şablonların kaldırılması — son karar

8 Kasım 2026 — Kullanıcı isteğiyle ortak reçete/rota şablonları kaldırıldı. Önceki şablon eşleştirme kuralları ve otomatik yayılım artık geçerli değildir. Yeni yaklaşım henüz belirlenmedi. Ürünler, kartlar, reçete miktarları ve mevcut rota içerikleri korunmuştur. Rotalar kendi stok kartı/mamul kaydında tutulur; farklı kartlara otomatik yayılmaz. Aynı stok kartının farklı mamullerden görüntülenmesi tek kaydı gösterir. Gramaj ve çoklu ham madde tüketimi bu geri alma işleminde değiştirilmedi. Mikro gönderimi kapalıdır.


## Güncel Mikro kaynağı

8 Kasım 2026: Güncel Mikro referans kaynağı yerel varsayılan SQL Server instance üzerindeki MikroDesktop_SBACNC veritabanıdır. MikroDB_V16_SBACNC önceki kaynak olup yeni incelemelerde kullanılmayacak. Referans yalnız SELECT ile okunur; Mikro API gönderimi ve Mikro veritabanına yazma bu aşamada yapılmaz. Uygulamanın MciProductPilot veritabanı değişmez. Mevcut yerel operasyon/ham madde listeleri eski kaynaktan alınmış snapshotlardır; kendiliğinden güncellenmedi. Yeni kaynaktan aktarım ayrıca karşılaştırılarak planlanacak. Eski .local/mikro-*.json analiz dosyaları güncel kaynak verisi olarak kabul edilmemeli. Salt okunur inceleme/dışa aktarma betiklerinin varsayılanı yeni kaynağa çevrildi; yeni çıktılar veritabanı adıyla ayrı dosyaya yazılır. Eski ham madde aktarım betiği eski kaynağa kilitlidir ve yeni kaynakla aktarım için henüz uyarlanmadı.


## Güncel reçete/rota yeniden planlaması — 8 Kasım 2026

Kesin yanıtlar: alternatif katsayısı alternatifin kendi gramajı; mevcut Mikro süre/ayarları esas alınacak. Açık: süre kaynağı=0 ile gerçek Mikro hesaplama davranışı/birimi, iki safhalı özel örnek, boş stok birimleri. Bağımsız kopyalama onay bekleyen öneridir; canlı ortaklık önerilmez.

[İnceleme](23-guncel-recete-rota-incelemesi.md) · [Yeni plan taslağı](24-recete-rota-yeniden-planlama.md). Bu aşama analizdir; uygulama ve Mikro verileri değiştirilmedi.


## M08 tek ürün doğrulaması — 8 Kasım 2026

180747032080008 → 7470-32080008 → HL-BL-HSS-M08 zinciri taze SELECT ile kontrol edildi. Ana hammadde 51,68 g, alternatif 52,73009 g. 49 mevcut iş emri plan satırının 43’ü güncel rota değerleriyle hazırlık dahil hesapla eşleşiyor. 50 adetlik mamulde markalama 2300 sn, paketleme 1700 sn; başlangıç/bitiş aralıkları saniye birimini doğruluyor. Mikro SQL tahmin fonksiyonu hazırlığı dışarıda bırakan farklı bir hesap kullanıyor. Kaynak=0 ayarı korunacak; etkin planlama davranışı tek bir fonksiyonla genellenmeyecek. CG sıfır süresi ve altı eski plan farkı açık kontrol konusudur. Uygulama/şema/Mikro verisi değiştirilmedi. [Ayrıntılı kanıt](25-m08-mamul-recete-rota-sure-kontrolu.md).


## Süre ekranı davranışı

CG boş/sıfır/yok olduğunda Blank taşlama eksik sayılır. Eksik toplam tam plan süresi olarak etiketlenmez. Hazırlık bir kez, işlem adetle hesaplanır. Süre alanları mevcut yerel değerlerdir; Mikro referansları otomatik uygulanmaz. [Ekran açıklaması](26-recete-rota-sure-ekrani.md).


## M08 gerçek kaynak verisiyle deneme

Tek mamul aktarımı yapıldı. Kaynakta boş merkezler ve sıfır CG süresi korunur; yalnız doğrulanmış kaynak satırları boş merkezle düzenlenebilir. Ham kaynak metadata arşivlenir; Mikro’ya gönderim yoktur. [Kayıt](27-m08-mikro-test-aktarimi.md).


## 9 Kasım 2026 — ekip için LAN testi açıldı

HTTPS giriş korumasıyla 192.168.1.120:8443 yayını, 3 Planlama + 2 Ar-Ge + sahip için iki rollü yönetici hesabı kuruldu. İzinli rol sunucuda doğrulanır. API/SQL açılmadı; ortak MciProductPilot üzerinde düzenleme yapılır. Windows güvenlik duvarı tek yerel alt ağ/port/program ile sınırlı; kullanıcı girişinde otomatik başlangıç var. Açık: ilk diğer cihazda bağlantı denemesi, DHCP rezervasyonu ve gerçek kişi bazlı kurumsal hesap yönetimi. [Ayrıntı](28-yerel-ag-ekip-erisimi.md).


## Ürün tanıtım kartının ayrı kapsamı — 9 Kasım 2026

Kullanıcının paylaştığı Ürün tanıtım kartı, stok kartıyla aynı kayıt değildir. Resmî Mikro URUNLER tablosu uru_stok_kod ile STOKLAR kartına bağlanır. Önceki stok/reçete/rota aktarım kapsamına bu ayrı ürün tanıtım kaydı da dahil edilmelidir; API desteği ve zorunlu alanları henüz doğrulanmadı. Akış önerisi stok kartı + ürün tanıtım kartı + reçete + rota olarak güncellendi. Son M08 yerel aktarımında URUNLER alanları aktarılmamıştı; 180747032080008, 7470-32080008 ve HL-BL-HSS-M08 için bu kayıtlar şimdi yalnız SELECT ile okunup .local/MikroDesktop_SBACNC-M08-product-definitions.json dosyasına alındı. Yerel şema/kod veya Mikro verisi değiştirilmedi. Üretim şekli, fason şekli, fire, parti, ortak çarpan, depo, varsayılan merkez, maliyet ve reçete varsayımları ayrıca modellenip kaynakla karşılaştırılmalıdır. Ekrandaki boş/yeni kart varsayımları tüm ürünlere otomatik uygulanmaz. Kaynak: https://apidocs.mikro.com.tr/tablo-alan-adlari/urunler .


## Operasyon sarf malzemeleri — 9 Kasım 2026

Kullanıcı rota operasyonlarına sarf malzeme seçmek istiyor. İstenen kaynak: stok cinsi Tüketim Malzemesi (sto_cins=7), kategori adı Sarf Malzeme, ana muhasebe hesabı 157.01; önce 157.01.004 alt hesabı da belirtilmişti. Salt okunur incelemede tüm cins-7 kartlar 903; 157.01 ana hesap/altları 860 kart: .001 yağ 2, .002 taş 352, .003 ambalaj 45, .004 diğer sarf 461. Ana hesabın adı ÜRETİM SARF MALZEME GİDERLERİ. STOK_KATEGORILERI açıklamaları bu kopyada boş; Sarf Malzeme kategori adı doğrulanamadı, kategori kodu/örnek kart veya uygulamada mantıksal etiket olduğu teyit edilmeli. .local/MikroDesktop_SBACNC-consumables-15701.json bir referans çıkarımıdır; henüz uygulamaya kart/operasyon tüketimi aktarılmadı. Kaynak birimler korunacak; adet/parti/süre bazlı tüketim ve ürün rotası adımına bağlama ayrıntıları henüz kesinleştirilmedi. Mikro’ya yazma/API yok.


## Son sarf ve ürün tanıtım kararları — 9 Kasım 2026

Sarf Malzeme uygulama grubudur; 157.01 altındaki cins-7 toplam 860 kart kataloğa alındı. Operasyonda malzeme/miktar ve üretim kapasitesi seçilir. 2500/1000 örneği 2,5 tüketim + 3 ihtiyaç + 0,5 kalan olarak görünür. Son yanıt önceki devir fikrini kaldırır: saha ekranı bilgi amaçlı, ilk iş emrine bağlıdır; stok bakiyesi, fiili düşüm ve başka iş emrine devir yoktur. Kullanılabildiği ürünler güncel rota seçimlerinden çıkarılır. Ürün tanıtım kartında kod/ad verilerden; tip 0, fason 0; üretim şekli Blank 1, yarı mamul 2, mamul 0. Yarı mamulün toplu stoğa üretime geçişi ileridedir. Yerel taslak gösterimi eklendi; Mikro gönderimi yok. [Sarf/saha](29-operasyon-sarf-ve-saha-bilgileri.md) · [Ürün tanıtım](30-urun-tanitim-karti-varsayilanlari.md).
# Son uygulama: görsel reçete ve rota — 9 Kasım 2026

Ürünün mevcut penceresine Hammadde → Blank → Yarı mamul → Mamul şeması eklendi. Operasyon kartı ilgili düzenleyiciyi açar; farklı stok kartları arasında otomatik ortaklaştırma yapılmaz. Şema kaydedilmiş verileri gösterir, taslak düzenlemeler sırasında aşama geçişi engellenir. Hazırlık ve işlem süreleri ayrıdır; eksik CG ve iş merkezi uyarıları korunur. Kullanım, testler ve tarayıcı görünüm kontrolü açık konusu [31 numaralı belgede](31-gorsel-recete-rota-semasi.md).


## Son karar — kart ayarları düzenlenebilir, 9 Kasım 2026

Ürün tipi, üretim şekli ve fason şekli tüm üç üretim aşamasında Planlama tarafından değiştirilebilir. Önceden belirlenen değerler yalnız yeni kart varsayılanlarıdır. Kod/isim ürün kaydından gelir. Yerel kalıcı kayıt, revizyon ve yetki kontrolü uygulanır; Mikro gönderimi ayrı entegrasyon aşamasındadır. Süre girişinde dakika/saniye karşılıklı hesaplanır, kayıt tam saniyedir. [Uygulama](32-urun-karti-duzenleme-ve-sure-birimleri.md).

## Son ekran kararı — 9 Kasım 2026

Reçete/rota için kompakt ERP düzeni uygulandı. Beş ayrı bölüm, operasyon tablosu + tek satır düzenleyicisi ve sabit durum/kayıt alanları kullanılır. Açıklama ve ayrıntılı hesaplar isteğe bağlı açılır. Görsel şema kaldırılmadı; kendi bölümündedir. Taslak varken bölüm değiştirme/kapatma engellenir. [Ayrıntılar](33-kompakt-erp-recete-rota-ekrani.md).

## Son görünüm ve filtre kararı — 10 Kasım 2026

Başlangıç görünümü Grafit ve Büyük yazıdır. Gece, MCI Turuncu ve Açık seçenekleri kullanıcı tarayıcısında saklanır. Ürün özet kartları genel ürün kümelerine filtre uygular; kart seçimi arama/durum/sayfayı sıfırlar. Eksik bilgi filtresi etiketle görünür, Excel aynı filtreyi kullanır. [Detaylar ve test sınırları](34-koyu-temalar-ve-ozet-filtreleri.md).

## Son Excel kapsamı — 10 Kasım 2026

Mevcut PDM/ürünler Mikro’dan alınacak. Yazılımda yeni oluşturulan ürünler toplu Excel’e aktarılır. Excel geri yükleme, mevcut ürünlerin yalnız boş yedi teknik ölçüsünü Ar-Ge yetkisiyle tamamlar; dolu ölçü ve diğer ürün verileri korunur. Excel’den yeni ürün açma uygulanmadı. Gerçek Mikro toplu ürün aktarımı bu çalışmada çalıştırılmadı. [Detaylar](35-excel-teknik-yukleme-ve-toplu-cikti.md).

## Müşteri adıyla arama — 10 Kasım 2026

Ürün listesi araması müşteri adını da kapsar. Özel tür seçildiğinde arama ipucu “Müşteri adı veya ürün kodu…” olur; genel aramada kod, ürün ve müşteri bilgisi belirtilir. Mevcut sunucu sorgusunun customerName eşlemesi kullanıldı; yeni alan/şema gerekmedi. Kayıtlı müşterili özel üründe tam ad, kısmi ad ve küçük harfli ad HTTP ile doğrulandı. Web derlemesi geçti, veri değiştirilmedi.

## Son özel ürün kararı — 10 Kasım 2026

Özel ürünlerde Planlama, yarı mamul ve Blank için Mikro test kaynağından oluşturulan yerel katalogdan seçim yapabilir. Uygun kart yoksa tam ürün kodu (soğutma/sol diş dahil) + -YM / -BL kullanılır. Her aşama bağımsız seçilir. Bilinen yarı mamul/Blank bağı ve mevcut yerel reçete korunur. Bu karar eski “özel yarı mamul kodlaması ertelendi” durumunun yerini alır. Oluşturma/güncelleme tarihleri ürün listesinde soldadır. Kaynakta Blank ve yarı mamulün cinsi 3 olduğundan gerçek API aktarımı öncesinde eski stok cinsi taslağı yeniden doğrulanacaktır. [Kapsam ve doğrulama](36-ozel-urun-yari-mamul-blank-ve-tarihler.md).

## Tüm ürünlerin temizlenmesi — 10 Kasım 2026

Kullanıcı talebiyle 28 ürün ve bağlı yerel üretim verileri doğrulanmış yedekten sonra temizlendi. Ürün toplamı 0. Ham madde/sarf/operasyon/Mikro seçim katalogları, algoritmalar ve ayarlar korundu. [Silme kapsamı ve geri dönüş kayıtları](37-urun-kayitlarini-temizleme.md).

## Son Blank kuralı — 10 Kasım 2026

Yeni normal Blank kodları DIN371/374/376/5156 için -D371/-D374/-D376/-D5156 ile biter. MF, UNC, UNF ve UNJF ölçü önüne bitişik yazılır; BSP’de G kullanılır. Özel ürüne özel tam kod + -BL istisnası korunur. Eski Mikro kodlarına toplu son ek ataması yapılmaz: önce norm ve tüketen yarı mamul bazında eşleme, ayrılma/birleştirme ve uzunluk kontrolleri gerekir. Yeni kural v3 aktif; eski kartlar ve reçeteler korunmuş durumda. [Geçiş raporu ve açık konular](38-blank-din-ve-dis-tipi-yeni-kural.md).

## Son sarf kararı — 10 Kasım 2026

“Sarfla üretilebilen adet” tamamen iptal edildi. İş emrine göre ihtiyaç, tam adet ve kalan hesaplanmaz. Sahadaki Sarf Malzemeler ekranı ve saha bilgi kaydı oluşturma kaldırıldı; API uçları kapalı. Rotalarda yalnız malzeme, miktar ve stok birimi saklanır. Eski saha/kapsam verileri topluca silinmez. Bu karar önceki kapasite/saha takip gereksinimlerinin yerini alır. [Uygulama ve kontroller](39-sarf-kapasitesi-ve-saha-ekraninin-kaldirilmasi.md).

## Son alan sorumlulukları — 10 Kasım 2026

alan_listesi.xlsx içindeki 30 Planlama / 9 Ar-Ge alanı ve ek standart stok alanları esas alınır. Müşteri Grup Kodu, stok Birim adı 1, Ana grup kodu/adı ve Web sayfasına gönderilecek Planlama tarafından yönetilir. Gerçek D1 ve Üretici Kodu Ar-Ge tarafından girilir. Nominal çap/diş kodlama seçimi Planlama’da kalır; gerçek D1 nominal kodu değiştirmez. D1 dahil sekiz ölçü eksiklik hesabına katılır. Üretici kodu isteğe bağlı metindir. [Ayrıntılar](40-alan-sahipligi-stok-karti-ve-d1.md).

Ağ geçidi ve izinler doğrulandı; 192.168.1.206 üzerinden başarılı uzak oturum/API işlemleri gözlendi. Başka istemcide hata varsa hata metniyle ayrıca incelenir. [Tanı](41-yerel-ag-erisim-kontrolu.md).

## 10 Kasım — otomatik stok grupları
Müşteri grup kodu aile kısa kodudur; elle girilmez. HC/SP ana grup eşlemesi otomatikleştirildi. TI serileri için ana grup eşlemesi kullanıcı yanıtını bekliyor. Ayrıntılar: [43-otomatik-stok-grup-kodlari.md](43-otomatik-stok-grup-kodlari.md).

## Mikro API test bağlantısı
SBACNC_TEST için 192.168.1.184:8094 servisine salt okunur V2 test isteği başarılı. Gizli bilgiler DPAPI ile saklanır. Yazma/aktarım alan eşlemeleri ve uç yetkileri sonraki aşamada doğrulanacaktır. [Bağlantı ekranı](44-mikro-api-baglanti-ayarlari.md).

## Özel ürün kullanıcı alanları ve ilk aktarım sonucu
Özel ürünlerde kullanıcı tanımlı alanlar doldurulmayacak. Denemede eklenen 24 alan API ile temizlenip doğrulandı. 9752283039 stok/ürün kartı, reçete ve rota aktarımı SBACNC_TEST üzerinde başarılı. Genel otomatik aktarım, çoklu alternatif ve operasyon sarf eşlemeleri sonraki aşamadadır. [Rapor](45-ilk-mikro-test-aktarimi.md).

## Deneme verileri temizlendi
9752283039 ve -YM/-BL kartları tüm bağlı test verileriyle Mikro SBACNC_TEST firmasından silindi. Yazılımdaki 3 örnek ürün ve 8 türetilmiş kart temizlendi; ürün listesi boş. Tanımlar, 69 ham madde, sarf/katalog ve bağlantı ayarları korunur. [Temizlik raporu](46-deneme-urunlerinin-temizlenmesi.md).

## Güncel veri kaynağı — SBACNC_TEST
Kaynak artık 192.168.1.184:8094 üzerindeki MikroDesktop_SBACNC_TEST; Excel ve eski yerel Mikro kopyası kullanılmaz. 181 ile başlayan eski kodlar özel ürün sayılır, değişmez. PDM raporunda 20 çoklu-kısa-kod ailesi ve 2 ortak kısa kod, 291 tekil etkilenen ürün var. Eşleşmeyen reçeteler, kaynakta stoksuz rotalar ve efektif süre sorunları kontrol listesinde; otomatik düzeltilmedi. [Güncel geçiş raporu](47-mikro-kaynagina-gecis-ve-kontrol.md).

## Yeni ürün aktarım kararı — 10 Kasım 2026

Kullanıcı otomatik aktarım yerine ürün ekranındaki tek **Mikro’ya aktar** düğmesini seçti. Tam paket yalnız SBACNC_TEST’e gönderilir; önizlemede eksikler ve farklı mevcut kayıtlar işlemi durdurur. Yeni ürünler için çoklu seçim de bulunur. Ayrı aktarım kontrolü ekranı ve eski reçete kontrol sekmesi kaldırıldı; kaynak kontrol verileri ve PDM kod raporu silinmedi. Alternatif hammadde ve operasyon sarf eşlemeleri açık kalır; sessiz eksik aktarım yapılmaz. [Ayrıntılar](48-mikroya-yeni-urun-aktarimi.md).

## Güncel genişletme — kaynak ürün güncellemesi ve manuel adlar

Önceki yalnız yeni ürünü gönderme kısıtı kullanıcı isteğiyle kaldırıldı. Mevcut Mikro ürünleri seçilerek güncellenebilir. Farklı kayıt güncelleme olarak önizlenir; kaydın önizlemeden sonra değişmesi işlemi durdurur. Liste solunda tekli ve toplu seçim, üründe Planlama için manuel TR/EN adları vardır. [Güncel kullanım ve korumalar](49-urun-secimi-guncelleme-ve-manuel-adlar.md).

## MTC sektör doğrulaması — gerçek güncelleme başarılı

Test firmasındaki boş sektör tablosu mevcut MTC kodlu stokların güncellenmesini engelliyordu. Aynı kod/adla eksik MTC tanımı tamamlandı; kullanıcının 180747132080005 için istediği ad ve L1 güncellemesi API ile uygulanıp geri okundu. Diğer alanlar korundu. Önizlemeye sektör kontrolü, hatalara maskelenmiş gerçek Mikro nedeni ve başarısız satır durumu eklendi. [Düzeltme ve doğrulama kaydı](50-mtc-sektor-hatasi-ve-guncelleme-dogrulamasi.md).

## Son ekran kararı — ürün ağacı, aktarım sekmesi, D1

Liste ve ürün detayındaki Mikro düğmeleri/seçim kutuları kaldırıldı. Aktarım reçete/rota penceresindeki Görsel akış yanına taşındı. Görsel akış Mikro referansına uygun mamul köklü açılır hiyerarşik tablo oldu. Gerçek D1 giriş/eksik kontrolü/teknik Excel kapsamından çıkarıldı; nominal çap ve eski veriler korunur. [Uygulanan düzen](51-urun-agaci-aktarim-sekmesi-ve-d1-kaldirma.md).

## Seçilen görünüm — ERP ürün ağacı

Üç görsel alternatiften ERP ürün ağacı seçildi. Kullanıcının ek isteğiyle iş merkezi/grup ve makine/makineler ayrı sütunlarda kod/adlarıyla gösterilir. Grup üyeleri ile doğrudan seçilmiş makine ayırt edilir. [Yerleşim ve doğrulama](52-erp-agaci-is-merkezi-makine-sutunlari.md).
