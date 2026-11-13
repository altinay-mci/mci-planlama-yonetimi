# Reçete ve rota yapısının yeniden planlanması

8 Kasım 2026. Durum: **incelemeye dayalı taslak; yeni uygulama kodu veya şema oluşturulmadı**. Bu belge kaldırılan ortak şablon tasarımının yerine önerilen yaklaşımdır. Bulgular: [güncel veri incelemesi](23-guncel-recete-rota-incelemesi.md).

## Amaç ve temel kararlar

Ürünler listesinden seçilen mamulün gerçek ham madde → Blank → yarı mamul → mamul zinciri görülsün; her stok kartının reçetesi ve rotası kaynak anlamı korunarak yönetilsin. Yalnız Planlama düzenlesin. Özel ürün yarı mamul kodlaması, üretim emri/kapasite planlama/stok düşümü ve gerçek Mikro gönderimi bu aşamada yapılmasın.

Yeni ortak şablon veya sürekli senkronize grup kurulması önerilmiyor. Aynı stok kartına farklı mamullerden ulaşılması tek fiziksel kartı gösterir; farklı stok kartları ise bağımsız tanımlardır. Aynı kodun reçetesini her mamule ayrı çoğaltmak stok bazlı tekilliği bozacağı için yapılmamalı. Bir Blank kartının değişimi onu kullanan bütün zincirlerin aynı Blank bilgisini görmesine neden olur; ekranda kart kodu ve bunu kullanan mamuller açıkça gösterilmeli.

Mevcut Mikro süreleri ve süre kaynağı ayarları esas alınır. Eski stok bağlantıları mevcut reçeteden okunur. Yeni kod algoritması mevcut reçeteleri yeniden bağlamaz. Benzer kod, aynı tolerans ailesi veya benzer operasyon sırası otomatik ortaklık oluşturmaz.

## Kullanıcı akışı

1. Ürünler satırının sağındaki **Reçetelerini oluştur / Reçete ve rota** düğmesi korunur.
2. Üstte zincir ve gerçek kart kodları gösterilir. Blank, Yarı mamul, Mamul aşamalarından biri seçilir. Ham madde kartları seçim/inceleme içindir; kendiliğinden üretim aşaması eklenmez.
3. Seçili kartta **Reçete**, **Rota**, **Mikro kaynak / farklar** bölümleri bulunur. Seçili kart ile mamul bağlamı karıştırılmamalı.
4. Kaynak verisi, yerel taslak ve doğrulanmış değer ayrı görünür. Kullanıcı kaydetmedikçe kaynak referansı yerel reçetenin üzerine yazmaz.
5. Kaydetme sürüm kontrollüdür; başka kullanıcının değişikliği varsa ekran güncellenir, eski taslak sessizce üzerine yazmaz.

### Reçete ekranı

Her çıktı için ana miktar ve birim; altında birlikte tüketilen bileşen satırları. Her satırda stok kartı, miktar, birim, safha, fire ve açıklama tutulur. Varsayılan yeni geçiş miktarı 1 adet olabilir; okunan kaynak değer zorlanmaz.

Bir bileşenin **Alternatifleri** alt bölümünde ana ham madde ve en fazla beş alternatif stok kendi tüketim miktarı/birimiyle görünür. Birlikte tüketim için yeni ana satır eklenir. Böylece serbest A/B grup numaraları yerine Mikro'nun bir bileşene bağlı alternatif yapısıyla doğrudan eşleşen bir ekran önerilir. Mevcut çoklu satır verileri silinmez; eski gruplardan bu modele geçiş kullanıcı önizlemesiyle ayrı migration planına alınır.

Gramaj doğrudan g/adet girilir; 100 = 100 gramdır. Kaynak KG ise görünüm ×1000, kayıt/aktarım ÷1000; birim işaretçisinin gerçek stok birimi önce çözülür. Alternatifin gramajı ana tüketimle çarpılmaz. Örnek HL-BL-HSS-M08 için 51,68 g ana veya 52,73009 g alternatif. Ana + alternatif toplamı tüketim sayılmaz. İki zorunlu bileşenin miktarları kendi birimleriyle ayrı korunur; farklı birimler körlemesine toplanmaz.

Reçete cinsi Asıl/Alternatif/Diğer ile bir satırın alternatif hammaddesi ayrı kavramlar olarak tutulur. İlk düzenlenebilir kapsam Asıl ve stok tüketimi olabilir; diğer kaynak türleri kayıpsız referansta saklanır, desteklenmeyen tür aktarımı durdurur.

### Rota ekranı

Operasyon sırası, operasyon kodu/açıklaması, iş merkezi/grup türü, **süre kaynağı**, hazırlık süresi, değişken süre, sabit operasyon süresi ve bu sürenin üretim miktarı gösterilir. Sıra numarası, operasyon ID ve bağlı ID ayrı saklanır.

Kaynak 0 ise eşleşen operasyon detayı, öncelik ve miktar kriterleri ayrıca gösterilir. Kaynak 1 ise rotanın değerleri, kaynak 2 ise uygun rota detayı dikkate alınır. Eşleşme yoksa süre 0 varsayılmaz; **etkin süre doğrulanamadı** olarak işaretlenir. Ham rota ve operasyon detayı değerleri korunur. Kullanıcı mevcut Mikro ayarlarını esas almayı seçtiği için otomatik 0→1 kaynak dönüşümü yapılmaz.

Saniye birimi ve Mikro hesaplama davranışı doğrulandıktan sonra yerel süre görünümü/dönüşümü kesinleştirilir. Üretim miktarı sıfırken adet başı süre hesaplanmaz. Paket, parti ve sabit operasyon süreleri hazırlık süresine karıştırılmaz. Fason kaplama bilgisi gerekiyorsa açıkça operasyon veya süreç bilgisi olarak tanımlanır; mevcut kaynakta bulunmayan kaplama adımı kendiliğinden eklenmez.

## Zamandan tasarruf: bağımsız kopyalama önerisi

**Başka karttan kopyala** ile kaynak seçilir; reçete ve rota ayrı seçilebilir. Hedef kartlar, farklılıklar, miktarlar ve süre kaynağı önizlenir. Planlama uygularsa her hedefe bağımsız kayıt yazılır. Daha sonra kaynak değiştiğinde hedefler değişmez.

Toplu uygulamada hedefler ürün sayısıyla değil gerçek stok kartı kimliğiyle tekilleştirilir. Aynı yarı mamulü kullanan beş mamul varsa yarı mamul rotası beş kez yazılmaz. Var olan tanımlar varsayılan olarak korunur; farklı mevcut kayıt varsa işlem durur ve çelişki gösterilir. Üzerine yazma ancak somut fark önizlemesinden yapılan açık seçimle mümkün olur. Farklı Blank, bileşen veya birim otomatik uyarlanmaz. M/MF, soğutma, kılavuz tipi gibi alanlar kullanıcıya karşılaştırmada gösterilir; kopyalamanın uygunluğu teyitsiz varsayılmaz.

Bu işlev bir öneridir; kodlanmış veya kullanıcı tarafından onaylanmış değildir.

## Mantıksal veri modeli taslağı

| Varlık | Tutulacak bilgiler / ilişkiler |
| --- | --- |
| Stok kartı ve mamul bağlantısı | Kod, yerel kimlik, kaynak GUID, aşama, birimler; mevcut kimlikler korunur |
| Reçete başlığı | Çıktı stok/mamul kimliği, stok/hizmet türü, tanım kodu, reçete cinsi, ana miktar/birim, sürüm |
| Reçete satırı | Başlık FK, sıra, bileşen türü/kartı, miktar/birim, tüketim/üretim yönü, bileşen reçete cinsi, safha, fire, açıklama |
| Satır alternatifi | Satır FK, sıra 1–5, stok kimliği, kendine ait miktar/birim; bir satırda benzersiz seçenek |
| Rota başlığı | Çıktı stok/mamul kimliği, rota cinsi, sürüm |
| Rota adımı | Başlık FK, sıra, ID/bağlı ID, operasyon, süre kaynağı, merkez/grup, ham süreler, ana üretim miktarı, ek kaynak alanları |
| Operasyon detay referansı | Operasyon FK, öncelik, miktar aralığı, merkez/grup ve süreler; güncel Mikro kaynak GUID/ham değerleri |
| Kaynak snapshot / eşleme | Kaynak DB, zaman, hash, ham GUID/alanlar, yerel eşleme, doğrulama ve fark durumu |
| İşlem geçmişi | Aktör, önce/sonra, kopya kaynak sürümü ve hedefleri; canlı ortak şablon bağlantısı yok |

Mevcut ProductionCard, ProductionLink ve mamul kayıtları yeniden oluşturulmaz. Taslak mantıksal modeldir; tablo isimleri ve migration betikleri onay sonrası hazırlanır. Kaynak float değerleri ham snapshotta saklanır; yerel hesaplamalarda decimal hassasiyeti ve yuvarlama kontrol edilir. Kod düzeltildiğinde kimlikler bozulmamalı. Kaynak GUID ve satır kimliği eşlemeleri koddan bağımsız tutulmalı.

## Uygulama aşamaları ve kabul ölçütleri

| Aşama | Kapsam / bağımlılık | Çıktı ve kabul ölçütü |
| --- | --- | --- |
| 1. Kaynak doğrulama | Tamamlanan SELECT incelemesi + Mikro ekranında örnek etkin süre kontrolü | HL-BL-HSS-M12/K için 7200/105 rota ve 600/0 detay farkının anlamı; kaynaksız M/Pc ve miktarı 0 TG/WS davranışı; süre birimi açıklığa kavuşur. Veri değişmez. |
| 2. Katalog karşılaştırması | Aşama 1 ve plan onayı | 71 ham madde, 57 merkez, 17 grup, 11 operasyon kod bazında yerel verilerle karşılaştırılır. Ekle/değiştir/çakışma listesi; onaysız üzerine yazma yok. |
| 3. Veri modeli ve geçiş | Onaylı plan, yedek, ayrı test DB | Çoklu bileşen/bağlı alternatifler ve rota alanları desteklenir; mevcut ürün/reçete/rota miktarları korunur. Eski A/B grupları önizleme dışında taşınmaz. |
| 4. İlk küçük uçtan uca akış | Aşama 1–3 | Tek bir kaynak mamulün zinciri kaynak/yerel farklarıyla görülür. HL-BL-HSS-M08 ana 51,68 g ve alternatif 52,73009 g doğru açılır. Ayrı test kopyasında alternatif değişimi diğer zorunlu bileşenleri silmez; kaynak Mikro'ya yazılmaz. |
| 5. Bağımsız kopyalama | Reçete/rota editörleri doğrulanmış | Bir yarı mamulden seçilmiş farklı toleranstaki hedefe kopya. Kaynak değişimi hedefi değiştirmez; mevcut farklı hedef durdurulur; kart tekilleştirme ve eşzamanlı sürüm kontrolü geçer. |
| 6. Kontrol raporları ve dışa aktarma | Önceki aşamalar | Eksik birim, stok kartı olmayan rota, safha farkı, süre çözümsüzlüğü ve algoritma/eski bağ farkı ayrı raporlanır. Sorunlu kayıt aktarılabilir sayılmaz; kullanıcı eksik ürünü görüntüleyebilir. |
| 7. En son Mikro entegrasyonu | Yerel kabul ve API sözleşmesi doğrulaması | Stok→reçete→rota bağımlılık sırası; idempotency, hata/yeniden deneme, fark önizlemesi, test firma kontrolü. Gerçek gönderim bu çalışma kapsamında yok. |

Her yazma aşamasında Planlama yetkisi, alan doğrulama, sürüm kontrolü ve transaction test edilir. Alternatiflerin birlikte tüketilmemesi, gram/KG çevrimi, beş seçenek sınırı, safha korunması, sıfıra bölmeme, rota döngüsü ve kopya bağımsızlığı anlamlı testlerdir. Gerçek kullanıcı kimlik doğrulama ve şirket sunucusu kurulumu daha önce ertelenmiştir; mevcut rol seçicisi üretim güvenliği sayılmaz.

## Açık kalan doğrulamalar

1. Kaynak süre birimi ve süre kaynağı=0 iken Mikro'nun etkin süreyi/iş merkezini nasıl seçtiği: rota ve detay değerleri farklı olan örneklerden teyit gerekir. Kaynak veri değiştirilmeden incelenecek.
2. 180757732090004 iki safhada aynı bileşeni gerçekten iki kez mi tüketiyor? Otomatik düzeltme yapılmayacak.
3. Birimi boş 1.258 kartın doğru birimi ve stok kartı olmayan rota kodlarının kullanım durumu ayrı ele alınacak.
4. Önerilen bağımsız kopyalama ve ekran akışı kullanıcıyla kesinleştirilecek. Kaldırılan ortak şablon sistemi yeniden eklenmeyecek.

Kullanıcının **alternatifin kendi gramajı** ve **mevcut Mikro süre/ayarları esas alınacak** yanıtları kesin karardır; bunlar açık varsayım değildir. İncelemenin teknik kısıtı süre hesaplama semantiğidir; veriyi korumakla hesaplama sonucunun doğru olduğunu kabul etmek birbirinden ayrıdır.


## M08 tek ürün doğrulaması — 8 Kasım 2026

180747032080008 → 7470-32080008 → HL-BL-HSS-M08 zinciri taze SELECT ile kontrol edildi. Ana hammadde 51,68 g, alternatif 52,73009 g. 49 mevcut iş emri plan satırının 43’ü güncel rota değerleriyle hazırlık dahil hesapla eşleşiyor. 50 adetlik mamulde markalama 2300 sn, paketleme 1700 sn; başlangıç/bitiş aralıkları saniye birimini doğruluyor. Mikro SQL tahmin fonksiyonu hazırlığı dışarıda bırakan farklı bir hesap kullanıyor. Kaynak=0 ayarı korunacak; etkin planlama davranışı tek bir fonksiyonla genellenmeyecek. CG sıfır süresi ve altı eski plan farkı açık kontrol konusudur. Uygulama/şema/Mikro verisi değiştirilmedi. [Ayrıntılı kanıt](25-m08-mamul-recete-rota-sure-kontrolu.md).


## Ürün tanıtım kartının ayrı kapsamı — 9 Kasım 2026

Kullanıcının paylaştığı Ürün tanıtım kartı, stok kartıyla aynı kayıt değildir. Resmî Mikro URUNLER tablosu uru_stok_kod ile STOKLAR kartına bağlanır. Önceki stok/reçete/rota aktarım kapsamına bu ayrı ürün tanıtım kaydı da dahil edilmelidir; API desteği ve zorunlu alanları henüz doğrulanmadı. Akış önerisi stok kartı + ürün tanıtım kartı + reçete + rota olarak güncellendi. Son M08 yerel aktarımında URUNLER alanları aktarılmamıştı; 180747032080008, 7470-32080008 ve HL-BL-HSS-M08 için bu kayıtlar şimdi yalnız SELECT ile okunup .local/MikroDesktop_SBACNC-M08-product-definitions.json dosyasına alındı. Yerel şema/kod veya Mikro verisi değiştirilmedi. Üretim şekli, fason şekli, fire, parti, ortak çarpan, depo, varsayılan merkez, maliyet ve reçete varsayımları ayrıca modellenip kaynakla karşılaştırılmalıdır. Ekrandaki boş/yeni kart varsayımları tüm ürünlere otomatik uygulanmaz. Kaynak: https://apidocs.mikro.com.tr/tablo-alan-adlari/urunler .
