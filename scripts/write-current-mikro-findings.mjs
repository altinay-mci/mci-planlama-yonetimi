import fs from 'node:fs';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));const d=read('.local/MikroDesktop_SBACNC-production-readonly-data.json'),a=read('.local/MikroDesktop_SBACNC-production-analysis.json'),p=read('.local/MikroDesktop_SBACNC-planning-analysis.json');
const fmt=n=>new Intl.NumberFormat('tr-TR').format(n);
const report=`# Güncel Mikro reçete ve rota incelemesi

Tarih: 8 Kasım 2026. Kaynak: yerel varsayılan SQL Server / **MikroDesktop_SBACNC**. Yalnız SELECT sorguları çalıştırıldı. Mikro ve uygulama veritabanlarına yazılmadı; uygulama kodu/şeması değiştirilmedi. Bu rapor önceki MikroDB_V16_SBACNC incelemesinin yerine geçer.

## Kesinleşen kullanıcı kararları

- Alternatif ham madde katsayısı alternatifin **kendi tüketim miktarıdır**. Örneğin 0,05273009 kg = 52,73009 gram/adet. Ana malzemenin miktarıyla tekrar çarpılmaz.
- Mevcut Mikro süreleri ve süre kaynağı ayarları esas alınacak; Planlama tarafından tümünü sıfırdan tanımlama yaklaşımı uygulanmayacak.
- Ortak reçete/rota şablonları kaldırılmıştır. Yeni plan otomatik ortaklığa dayanmaz. Reçete/rota tanımlama yetkisi Planlama'dadır. API gönderimi en son aşamadadır.

## Sayım

| Veri | Güncel sayı |
| --- | ---: |
| Stok kartı | ${fmt(d.stocks.length)} |
| Cins 11 ham madde; hepsinin birinci birimi KİLOGRAM | 71 |
| Operasyon | 11 |
| İş merkezi | 57 |
| İş merkezi grubu | 17 |
| Reçete satırı | ${fmt(d.recipes.length)} |
| Reçete grubu / farklı çıktı kodu | ${fmt(a.recipes.groups)} |
| Rota satırı | ${fmt(d.routes.length)} |
| Rota kodu/cinsi grubu | ${fmt(a.routes.groups)} |
| Operasyon detay satırı | 5 |
| Rota detay satırı / operasyon reçetesi / reçete revizyonu | 0 / 0 / 0 |

Mevcut yerel 67 kaynak ham madde ve 53 iş merkezi listesi yeni kaynağın tamamını temsil etmiyor. Yeni kaynakta 71 ve 57 var. Bu yalnız sayısal farktır; kod bazında karşılaştırmadan 4 yeni kart ekleme kararı verilmez. Bu çalışma listeleri güncellemedi.

## Reçetelerin gerçek yapısı

15.738 reçete tek satırlı; 1 reçete iki satırlı. Tüm ana miktarlar 1, reçete cinsi 0, stok→stok tüketim ve fire 0. Tanım kodları boş. Tüm ana ve bileşen stok kodları STOKLAR'da mevcut. Geçersiz miktar, kendini tüketme veya reçete döngüsü tespit edilmedi. Bu bulgular mühendislik doğruluğu onayı değildir.

62 satırda birinci alternatif tüketim yuvası dolu. İkinci–beşinci yuvalar bu kopyada kullanılmıyor; tabloda toplam beş yuva var. Alternatiflerin her birinin stok kodu, katsayısı ve birim işaretçisi ayrı. Kontrol edilen alternatiflerde stok/birim referansı eksik veya katsayı sıfır bulunmadı.

**HL-BL-HSS-M08 örneği:** ana B-S705-Ø8,7 = 0,05168 kg = **51,68 g**. Bunun yerine B-S705-Ø8,8 = 0,05273009 kg = **52,73009 g** kullanılabilir. Bunlar iki zorunlu tüketim satırı değildir. Her iki tüketimi toplayarak 104,41009 g hesaplamak yanlıştır. Kullanıcı alternatifin kendi gramajı olduğunu doğruladı.

Birlikte tüketimde her bileşen ayrı reçete satırı; alternatif tüketimde seçenekler ilgili bileşenin altındadır. **Reçete cinsi Alternatif** ise bütün reçetenin ayrı varyantıdır; alternatif ham madde ile aynı kavram değildir. Güncel kaynakta tüm reçete/rota cinsleri Asıl(0), fakat model bu ayrımı saklamalı.

### Gerçek üretim zinciri

| Çıktı | Tüketilen | 1 adet çıktı için miktar |
| --- | --- | ---: |
| HL-BL-HSS-M12 | B-S705-Ø12,5 | 0,12897401 kg = 128,97401 g |
| 4470-31080012 | HL-BL-HSS-M12 | 1 adet |
| 180447031080012 | 4470-31080012 | 1 adet |

Bu zincirin operasyonları Blank'te K → HT → CG; yarı mamulde FG → TG → KO → WS → Db → P; mamulde M → Pc. Kaplama operasyonu bu örnekte yok; eklenmiş varsayılmadı.

Kod biçimi ve stok cinsiyle yapılan sınıflandırmada 12.424 mamul→yarı mamul ve 3.160 yarı mamul→Blank satırının oranı 1/1; 151 Blank→ham madde satırı bulunuyor. Beş mamul→mamul satırı da var; bunlar otomatik normalleştirilmemeli. Aşama sınıflandırması yardımcı çıkarımdır; Mikro'da Blank ve yarı mamulün cins 3 olması tek başına ayrımı belirlemez.

### Kontrol gerektiren reçeteler

- **180757732090004** aynı **7570-32090004** bileşenini 0 ve 1 numaralı safhalarda, ayrı satırlarda 1'er adet tüketiyor. Farklı safhalar korunmalı; otomatik tekilleştirme veya iki adet doğru tüketim kararı verilmemeli.
- 1.274 satırda ilgili stok/birim işaretçisinin karşılığı boş. Bu incelemenin bu satırlarla ilişkilendirdiği birinci birimi boş stok sayısı 1.258. Birim otomatik ADET'e çevrilmemeli; ayrı kontrol listesine alınmalı.
- Reçete safhaları: 15.731 satırda 1, altı satırda 2, üç satırda 0. Safha bilgisi modelde bulunmalı; hepsi 1'e zorlanmamalı.
- Mevcut kodlama algoritmasıyla karşılaştırılan 12.365 mamul→yarı mamul bağından 12.244'ü aynı, 121'i farklı; 59 bağ algoritmanın desteklediği biçimde değil. Mevcut bağ kaynak kabul edilir; algoritma ile kendiliğinden yeniden üretilmez. Örnek: 180647032040008 kaynağında 6470-33040008 tüketirken algoritma 6470-32040008 üretir.

## Rotaların gerçek yapısı ve kritik süre ayrımı

Mikro, rota satırında süre/iş merkezi kaynağını ayrıca saklar: operasyon detayından alma, rotadaki değerleri kullanma veya rota detayından kritere uygun olanı kullanma. İş merkezi ve iş merkezi grubu da ayrı türlerdir. [Resmî URUN_ROTALARI alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari).

**119.436 satırın tamamında süre kaynağı 0: operasyon detayından al.** Buna karşılık operasyon detayında yalnız FG, HT, K, TG ve WS için toplam beş kayıt var; hepsinde üretim miktarı 0. Diğer operasyonların geçtiği 108.547 rota satırında bu tabloda eşleşen detay yok. Bu durum veritabanının hatalı olduğunu tek başına kanıtlamaz; Mikro'nun gerçek ekran/hesaplama davranışı bu kayıtlarla doğrulanmalı.

Rota üzerinde ayrıca dolu süreler var. Örnek HL-BL-HSS-M12/K satırında hazırlık 7200, değişken süre 105, üretim miktarı 1; aynı K operasyonunun detayında hazırlık 600, operasyon süresi 0, üretim miktarı 0 ve sabit operasyon süresi 600. Sadece rota satırını okuyarak doğru etkin sürenin seçildiği söylenemez. Kaynak 0'ı sessizce 1'e çevirmek kullanıcının mevcut ayarları esas alma kararına aykırıdır.

- Rota süre alanlarının integer olması saniye birimini tek başına doğrulamaz. Uygulamanın yeni manuel girişleri saniye olsa da Mikro ham değerlerinin dönüşümü doğrulanmadan hesaplanmamalı.
- 21.806 rota satırında üretim miktarı sıfır/pozitif değil. Adet başına süre için sıfıra bölme veya otomatik miktar=1 dönüşümü yapılmamalı.
- 100.548 rota satırında iş merkezi kodu boş. Süre kaynağı operasyon detayı olduğundan hepsi doğrudan hatalı merkez sayılmaz; önce etkin kaynak çözülmeli.
- Rota satırları hem sıralama numarası hem operasyon ID hem bağlı rota ID içeriyor. Mevcut veri bütünlük kontrolünde tekrar ID/sıra, eksik bağlı ID veya döngü yok. 66.927 sıfır olmayan bağlantı mevcut sıralamada ilerideki bir satırı gösteriyor. Ekrandaki sıralama ile bu bağlantılar birlikte korunmalı.
- 52.509 rota grubunun 16.342'sinin stok kodu STOKLAR'da mevcut. Stok kartı olmayan 36.167 kodun 72.878 rota satırı vardır; bunlar otomatik stok kartı açma veya silme gerekçesi değildir. Ayrı raporlanmalı.
- Kaynaktaki bütün rota alanlarıyla karşılaştırılan tanımlar 117 farklı imzaya indirgenebiliyor. Bu yalnız benzerlik bulgusudur; ortak düzenleme yetkisi veya otomatik bağlantı anlamına gelmez.

## Kanıt dosyaları ve sınırlar

Ana veri: .local/MikroDesktop_SBACNC-production-readonly-data.json. SHA-256: ${a.sourceHash}.
Ek reçete alanları: .local/MikroDesktop_SBACNC-recipe-extra.json. Alan şeması: .local/MikroDesktop_SBACNC-extra-schema.json. Tam operasyon detayları: .local/MikroDesktop_SBACNC-operation-details-full.json. İşlenmiş raporlar: .local/MikroDesktop_SBACNC-production-analysis.json ve .local/MikroDesktop_SBACNC-planning-analysis.json.

Sayımlar ayrı SELECT sorgularıyla alındı; eşzamanlı kaynak değişimi için tek bir SQL snapshot transaction kullanılmadı. Veri incelemesi API desteğini, aktif hesaplama sonucunu veya iş kuralı doğruluğunu tek başına kanıtlamaz. Resmî alan adları [URUN_RECETELERI](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_receteleri), [URUN_ROTALARI](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari), [URETIM_OPERASYON_DETAYLARI](https://apidocs.mikro.com.tr/tablo-alan-adlari/uretim_operasyon_detaylari) ile karşılaştırıldı. Alternatif katsayının tüketim gramajı anlamı kullanıcı tarafından ayrıca teyit edildi.
`;
fs.writeFileSync('docs/23-guncel-recete-rota-incelemesi.md',report);
