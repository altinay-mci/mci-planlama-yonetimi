# Mikro test veritabanı — üretim yapısı ve veri inceleme raporu

İnceleme: 8 Kasım 2026. Kaynak MikroDB_V16_SBACNC; yerel varsayılan MSSQLSERVER instance’ı. Kullanıcı bu kaynağın yedekten yüklenen **test kopyası** olduğunu doğruladı. Bu rapor yalnız veri incelemesidir. Kaynakta SELECT dışında işlem yapılmadı; MCi ürün veritabanına kayıt yüklenmedi; Mikro API çağrısı yapılmadı. Entegrasyon ve API işlemleri kullanıcı kararıyla en son aşamadadır.

## Kısa değerlendirme

Kaynak, kullanıcının tarif ettiği ham madde → Blank → yarı mamul → mamul akışını doğruluyor. Ortak yarı mamul/Blank kullanımı ve 1 adetlik ara geçişler mevcut. Ancak tarihsel kodlar, stok kartı bulunmayan çok sayıda reçete/rota tanımı ve iş merkezi grubu kullanımı nedeniyle veriler doğrudan kopyalanacak temiz bir katalog olarak değerlendirilmemeli. Hiçbir kayda otomatik düzeltme veya silme uygulanmadı.

## Envanter

| Kaynak | Satır |
| --- | --- |
| stocks | 15.351 |
| operations | 11 |
| workCenters | 53 |
| workCenterGroups | 17 |
| routes | 83.095 |
| routeDetails | 0 |
| operationDetails | 0 |
| recipes | 39.948 |
| operationRecipes | 0 |

- Reçeteler 39.937 farklı üretilecek stok koduna ait; bunların 4.835 tanesinin bu kopyada stok kartı var.
- Rotalar 39.947 ayrı kod/tür grubuna ait; stok kartı bulunan rota kodu sayısı 4.844.
- Stok cinsi 4: 13.508 kart. Stok cinsi 3: 634 kart; kod biçimine göre 480 eski yarı mamul ve 154 Blank. Stok cinsi 11: 67 kart, tamamında birinci birim KİLOGRAM.
- Diğer stok cinsi kodları: 7 için 596, 0 için 495, 1 için 51 kart. Bu sınıflar otomatik olarak mamul/Blank olarak etiketlenmedi.
- Kod biçimi 180/181 olan 190 kartın Türkçe adı boş ve stok cinsi 0. Genel olarak 190 boş stok adı ve 7 boş birinci birim var.
- İncelenen stok/operasyon/iş merkezi/reçete/rota iptal bayrakları sıfır; stok pasif bayrağı da bu kopyada sıfır. Bu, tüm kayıtların iş açısından kullanılabilir veya güncel olduğu anlamına gelmez.

## Gerçek bir uçtan uca örnek

Mamul: **180647031040014** — Makine Kılavuzu HSS-E-PM / Kör Delik / M14 / 4HX / Sağ Diş / DIN 376 / Form C

| Üretilecek kart | Tüketilecek kart | 1 adet çıktı için tüketim |
| --- | --- | --- |
| HL-BL-PM-M14 | B-S390-Ø14,5 | 0,1672 kg |
| 6470-14000 | HL-BL-PM-M14 | 1 adet |
| 180647031040014 | 6470-14000 | 1 adet |

Bu örnekteki Mikro rotaları:

| Aşama | Operasyon sırası |
| --- | --- |
| Mamul | M → Pc |
| Yarı mamul | FG → TG → KO → WS → Db → P |
| Blank | K → HT → CG |

K = Blank işleme, HT = Isıl işlem, CG = Blank taşlama, FG = Kanal açma, TG = Diş açma, KO = Konik taşlama, WS = Yıkama, Db = Çapak alma, P = Parlatma, M = Markalama, Pc = Paketleme.

### Miktar ve birim doğrulaması

- 480 yarı mamul→Blank tüketim satırında oran 1/1. Mamul→yarı mamul olarak sınıflanan 39.346 satırın her birinde de oran 1/1.
- **Satır oranının 1 olması toplam reçetenin mutlaka tek bileşen/1 adet olduğu anlamına gelmez.** Aşağıdaki çok satırlı reçeteler ayrıca kontrol edilmeli.
- 121 Blank reçetesi kilogramla tutulan 25 farklı ham maddeyi kullanıyor. Kg/adet değerleri 0,0077 ile 0,73 arasında. Bunlar mevcut kayıt değerleridir; mühendislik doğruluğu bu incelemede onaylanmadı.
- 154 Blank kartının 33’ünde reçete ve rota yok. Örnekler: HL-BL-HSS-M02, HL-BL-HSS-M07, HL-BL-HSS-M09, HL-BL-HSS-M11, HL-BL-HSS-M27. Satın alınan veya henüz tanımlanmamış Blank olabilir; otomatik hata/düzeltme kararı verilmedi.
- Reçetelerin tümünde ana miktar 1, ana/tüketim birim işaretçisi 1 ve fire alanı 0. Negatif/sıfır miktar bulunmadı.
- 13.508 cins-4 mamul kartının 9.275’inde reçete, 9.266’sında rota bulunmuyor. Bu kartlar arasında her ürünün işletmede üretilip üretilmediği ayrıca belirlenmeli.

## Operasyon sözlüğü

| Kod | Mevcut açıklama | Kullanıldığı rota satırı |
| --- | --- | --- |
| CG | Centerless Grinding ( Blank Taşlama ) | 121 |
| Db | Deburring (Çapak Alma) | 480 |
| FG | Flute Grinding (Kanal Açma) | 384 |
| HT | Heat Treatment (Isıl İşlem) | 121 |
| K | Swiss Type Lathe ( Blank İşleme ) | 121 |
| KO | Conical Grinding (Konik Taşlama) | 96 |
| M | Markalama | 39.349 |
| P | Polishing (Parlatma) | 2.121 |
| Pc | Paketleme | 39.342 |
| TG | Thread Grinding (Diş Açma) | 480 |
| WS | Washing (Yıkama) | 480 |

Operasyon kodu eşleşmeyen rota satırı yok. Parlatma P için Op_Birimi=0, diğer on operasyonda 1; bu alan farkı yalnız kaydedildi, süre birimi olarak yorumlanmadı.

Sık görülen rota kalıpları (stok kartı olmayan tarihsel tanımlar da sayıya dahildir):

| Kod biçimine göre aşama / sıra | Rota grubu |
| --- | --- |
| finished: M → Pc | 37.703 |
| finished: P → M → Pc | 1.637 |
| semi: FG → TG → WS → Db → P | 288 |
| blank: K → HT → CG | 121 |
| semi: FG → TG → KO → WS → Db → P | 96 |
| semi: TG → WS → Db → P | 96 |
| finished: P → M → M | 4 |
| finished: Pc | 1 |
| other: M → Pc | 1 |

Yarı mamul rotaları çoğunlukla 5 veya 6 operasyon; bazı tiplerde kanal açma veya konik taşlama adımı yok. Dört mamul rotasında P → M → M sırası görülüyor; tekrarlı markalama hata olarak varsayılmadı, inceleme adayıdır.

## İş merkezi ve grup ayrımı

- 53 iş merkezi ve 17 grup tanımı var. 971 rota satırı doğrudan iş merkezi yerine gruba bağlanıyor.
- Rotaların 80.453 satırında iş merkezi/grup kodu boş. 180 ile başlayan mamul rotalarının 80.322 satırının tamamında alan boş; eski yarı mamul rotalarının 2.400 satırının tamamında dolu.
- Dolu merkez/grup referanslarının hepsi ilgili sözlükte bulundu. Boş merkez alanına otomatik tahmin atanmamalı.
- İş merkezi J/KA01 gibi grup kodları ile FG-01 gibi tekil merkez kodları aynı kavram değildir. Uygulamanın mevcut yalnız zorunlu tekil iş merkezi alanı bu kaynağı bire bir temsil etmez. Yerel ekran geliştirmesinde **iş merkezi / grup seçimi** ve boş alan politikası ayrıca ele alınmalı; bu raporda uygulama alanları değiştirilmedi.

| Grup | Ad | Bağlı iş merkezi | Grubu kullanan rota satırı |
| --- | --- | --- | --- |
| BI01 | ISIL İŞLEM GRUBU | 1 | 0 |
| BK01 | KAYAR OTOMAT GRUBU | 2 | 0 |
| BP01 | PUNTASIZ TAŞLAMA GRUBU | 2 | 0 |
| CT01 | HST KESME GRUBU | 1 | 0 |
| E01 | ETİKETLEME GRUBU | 1 | 0 |
| F01 | FİLTRELEME GRUBU | 5 | 0 |
| J | KANAL AÇMA GRUBU | 3 | 370 |
| K | KAYAR OTOMAT GRUBU | 2 | 121 |
| KA01 | KANAL AÇMA GRUBU | 3 | 0 |
| KD01 | DİŞ AÇMA GRUBU | 5 | 0 |
| KK01 | KALİTE KONTROL ÖLÇÜM GRUBU | 10 | 0 |
| KO01 | K.O GRUBU | 1 | 0 |
| M01 | MARKALAMA GRUBU | 2 | 0 |
| T | DİŞ AÇMA GRUBU | 5 | 480 |
| TP01 | PARLATMA GRUBU | 2 | 0 |
| TY01 | YIKAMA- GURUBU | 1 | 0 |
| Y | YIKAMA - PARLATMA GRUBU | 3 | 0 |

### Rota sırası ve süre alanları

- 39.947 rota grubunda yinelenen satır no/ID, bulunamayan bağlı ID veya döngü saptanmadı.
- Kaynakta satır no 0’dan, ID 1’den başlayıp sonraki ID’ye bağlanıyor; terminal bağlı ID 0. Bu, mevcut taslağın yönünü destekliyor; henüz API yazma testi yapılmadı.
- Tüm rota satırlarında süre/merkez tespit tipi 0. Buna rağmen rota satırlarında süreler bulunuyor; operasyon ve rota detay tabloları boş. Bu alanın Mikro ekranındaki kullanım biçimi teyit edilmeden kaynak süreleri yorumlanmamalı.
- Hazırlık sayısal değerleri 0–54.000, değişken işlem değerleri 0–259.350 arasında. **Saniye/dakika birimi yalnız sayılardan kesinleştirilemez.** Uygulamadaki saniye tanımıyla eşleme için Mikro ekranında bilinen bir operasyon karşılaştırılmalı.

## Veri kalitesi ve dikkat gerektiren kayıtlar

### Stok kartı eşleşmeyen tanımlar

- 35.112 reçete satırının üretilecek stok kartı yok; 35.102 farklı kod. Tüketilen bileşenlerde ise stok kartı bulunamayan satır yok.
- 70.206 rota satırının ürün stok kartı yok; 35.103 farklı kod.
- Örnek eşleşmeyen kodlar: 180647031010014-L, 180647031010014-R, 180647031010016-L, 180647031010016-R.
- Mevcut stoklarda sağ diş için -R son eki yokken tarihsel tanımlarda -R kodları var. Bu, farkların bir kısmını açıklayabilir; bütün farkların nedeni olduğu kanıtlanmadı. Önceden toplu açılmış veya stok kartı sonradan kaldırılmış tanımlar olabilir. Kaynak kayıtlar silinmedi.
- Bu sayımlar bağımsız SELECT sorgularıyla doğrudan SQL üzerinde tekrar doğrulandı.

### Çok satırlı reçeteler

39.927 reçete tek satır, 9 reçete iki satır, 1 reçete üç satır. Dokuz çok satırlı reçetede aynı yarı mamul birden fazla satırda 1’er adet tüketiliyor; bu kodların stok kartları yok. Bir reçetede ise mevcut mamul iki farklı yarı mamul tüketiyor:

| Üretilecek kod | Stok kartı | Tüketilen yarı mamuller | Toplam satır miktarı |
| --- | --- | --- | --- |
| 180687031160030-R | Yok | 6870-30000 | 3 |
| 180687132080011-R | Yok | 6870-11000 | 2 |
| 180747132080003-L | Yok | 7470-03000 | 2 |
| 180747532080003-L | Yok | 7470-03000 | 2 |
| 180747532080003-R | Yok | 7470-03000 | 2 |
| 180748132050104-L | Yok | 7480-04001 | 2 |
| 180748132080106-L | Yok | 7480-06001 | 2 |
| 180777032160005 | Var | 7770-06000 + 7770-05000 | 2 |
| 180787131120020-R | Yok | 7870-20000 | 2 |
| 180787331110024-L | Yok | 7870-24000 | 2 |

Özellikle **180777032160005 → 7770-06000 + 7770-05000** ilişkisi kullanıcının yeni 1 mamul→1 yarı mamul kuralından farklıdır. Doğrusu kullanıcı tarafından incelenmeli; otomatik birleştirme/silme yapılmadı.

Başlık stok 1, kaynakta adı “silinecek kodlar !” olan bir karttır; birinci birimi boş olmasına rağmen reçetede birim işaretçisi 1 kullanılıyor. Bulunan tek birim referansı sorunu budur. Etiket metni silme talimatı olarak uygulanmadı.

Reçete grafiğinde kendi kendini tüketen ürün veya döngü; stok kodlarında normalize eşleme çakışması; reçete başlık/satır no grubunda tekrar bulunmadı. Çok satırlı aynı bileşen tüketimi bu teknik kontrollerden ayrı değerlendirildi.

## Yeni yazılım kurallarıyla karşılaştırma

1. **Yarı mamul kodları farklı.** Mevcut örnekte 180647031040014 → 6470-14000; yeni onaylı kural 180647031040014 → 6470-31040014 üretir. Uygulamanın desteklediği biçimde karşılaştırılan 22.729 kaynak tüketim satırının tamamında yeni kod farklı çıktı. Eski kodlar yeni kuralın doğruluk örneği olarak kullanılmamalı. Özel ürün yarı mamul kodlaması kullanıcı kararıyla ertelendi.
2. **Blank DIN ayrımı farklı.** Kaynak Blank kodlarında DIN376 eki yok; kullanıcı yeni sistemde yalnız DIN376 eki istedi. Eski Blank ilişkisinin yeni ailelere otomatik taşınması doğru kabul edilmez.
3. **Stok cinsi eşlemesi farklı.** Mevcut ham maddeler 11 (KİLOGRAM), Blank ve yarı mamuller 3 (ADET) kullanıyor. Önceki aktarım önizlemesindeki ham madde=1 / Blank=2 önerisi kaynakla aynı değil. Entegrasyon sona bırakıldığı için gerçek hedef eşlemesi henüz uygulanmadı.
4. **Birim gösterimi farklı.** Kaynakta ham madde birimi KİLOGRAM, yerel pilotta KG. İş anlamı benzer olsa da Mikro sözlüğü aynen varsayılmamalı.
5. **Grup ve boş merkez desteği gerekiyor.** İş merkezini her satırda zorunlu tekil kod olarak almak eski kaynağa uymaz. Yeni kullanıcı kuralı mı, eski veri uyumluluğu mu isteneceği ayrı karar olarak ele alınmalı.
6. **Operasyon sözlükleri hazır.** 11 operasyon ve 53 merkez/17 grup yerel test seçim listeleri için referans olabilir. Bu incelemede uygulamaya aktarılmadı.

## Önerilen sonraki yerel test sırası

1. Bir Blank, bir yarı mamul ve bir mamul üzerinde gerçek operasyon sırasını ve süre birimini birlikte doğrulamak.
2. Planlama’nın reçete/rota penceresinde operasyon sözlüğünden seçim; iş merkezi/grup seçimi ve boş alan davranışını netleştirmek.
3. Aynı yarı mamulü paylaşan iki kaplama varyasyonunda ortak reçete/rota davranışını test etmek.
4. Yeni kodlama ile eski kod/ilişki farklarını ayrı raporda korumak; kaynak veriyi otomatik düzeltmemek.
5. Mikro API ve entegrasyon çalışmalarını bu testlerden sonraya bırakmak.

## Kanıtlar ve sınırlar

- Veri okuma: scripts/export-mikro-production-readonly.ps1. Üretim stok/sözlük/reçete/rota tabloları için sabit SELECT izin listesi; maliyet/cari/personel verileri dışarı aktarılmadı.
- Yerel analiz: scripts/analyze-mikro-production.mjs. Kaynak özetindeki eşleşmeme sayıları bağımsız SQL sorgularıyla doğrulandı.
- Çıktı: .local/mikro-production-readonly-data.json; SHA-256 754dfae5c190c30a2c6e23171514176a43f1192c2f7180b0ae19a4a07dcf435f.
- Ayrıntılar: .local/mikro-production-analysis.json, mikro-production-additional.json, mikro-production-confirmed-details.json, mikro-production-sql-crosscheck.json. Bu dosyalar Git dışındadır.
- Sonuçlar bu test kopyasının inceleme anına aittir. Salt okunur tarama yapılmıştır; canlı Mikro, API, MCi ürün kayıtları veya SQL kullanıcı/servis ayarları değiştirilmemiştir.
