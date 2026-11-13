import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const r=read('.local/mikro-production-analysis.json');const d=read('.local/mikro-production-readonly-data.json');const extra=read('.local/mikro-production-additional.json');const sql=read('.local/mikro-production-sql-crosscheck.json');const details=read('.local/mikro-production-confirmed-details.json');
assert.equal(createHash('sha256').update(readFileSync('.local/mikro-production-readonly-data.json')).digest('hex'),r.sourceHash);
assert.equal(r.recipes.unknownOutputRows,sql.missingRecipeHeadRows);assert.equal(r.recipes.unknownOutputCodes,sql.missingRecipeHeadCodes);assert.equal(r.routes.unknownOutputRows,sql.missingRouteHeadRows);assert.equal(r.recipes.unknownComponentRows,sql.missingComponentRows);assert.equal(r.routes.emptyCenters,sql.emptyCenterRows);
const n=v=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:6}).format(v);const cell=v=>String(v??'').replaceAll('|','\\|').replaceAll('\n',' ');
const table=(headers,rows)=>[headers.map(cell).join(' | '),headers.map(()=>'---').join(' | '),...rows.map(row=>row.map(cell).join(' | '))].map(row=>'| '+row+' |').join('\n');
const key=s=>String(s??'').trim().toLocaleUpperCase('tr-TR');
const groupData=d.workCenterGroups.map(g=>({...g,centers:d.workCenters.filter(c=>[c.group1,c.group2,c.group3,c.group4,c.group5].some(x=>key(x)===key(g.code))).length,routeRows:d.routes.filter(row=>row.centerType===1&&key(row.center)===key(g.code)).length}));
const example=r.examples[0];assert.ok(example);
const report=`# Mikro test veritabanı — üretim yapısı ve veri inceleme raporu

İnceleme: 8 Kasım 2026. Kaynak \\${r.database}; yerel varsayılan MSSQLSERVER instance’ı. Kullanıcı bu kaynağın yedekten yüklenen **test kopyası** olduğunu doğruladı. Bu rapor yalnız veri incelemesidir. Kaynakta SELECT dışında işlem yapılmadı; MCi ürün veritabanına kayıt yüklenmedi; Mikro API çağrısı yapılmadı. Entegrasyon ve API işlemleri kullanıcı kararıyla en son aşamadadır.

## Kısa değerlendirme

Kaynak, kullanıcının tarif ettiği ham madde → Blank → yarı mamul → mamul akışını doğruluyor. Ortak yarı mamul/Blank kullanımı ve 1 adetlik ara geçişler mevcut. Ancak tarihsel kodlar, stok kartı bulunmayan çok sayıda reçete/rota tanımı ve iş merkezi grubu kullanımı nedeniyle veriler doğrudan kopyalanacak temiz bir katalog olarak değerlendirilmemeli. Hiçbir kayda otomatik düzeltme veya silme uygulanmadı.

## Envanter

${table(['Kaynak','Satır'],Object.entries(r.counts).map(([name,value])=>[name,n(value)]))}

- Reçeteler ${n(r.recipes.outputCodes)} farklı üretilecek stok koduna ait; bunların ${n(r.recipes.stockOutputCodes)} tanesinin bu kopyada stok kartı var.
- Rotalar ${n(r.routes.groups)} ayrı kod/tür grubuna ait; stok kartı bulunan rota kodu sayısı ${n(r.routes.stockCodes)}.
- Stok cinsi 4: 13.508 kart. Stok cinsi 3: 634 kart; kod biçimine göre 480 eski yarı mamul ve 154 Blank. Stok cinsi 11: 67 kart, tamamında birinci birim KİLOGRAM.
- Diğer stok cinsi kodları: 7 için 596, 0 için 495, 1 için 51 kart. Bu sınıflar otomatik olarak mamul/Blank olarak etiketlenmedi.
- Kod biçimi 180/181 olan 190 kartın Türkçe adı boş ve stok cinsi 0. Genel olarak ${n(r.missingNames)} boş stok adı ve ${n(r.missingUnits)} boş birinci birim var.
- İncelenen stok/operasyon/iş merkezi/reçete/rota iptal bayrakları sıfır; stok pasif bayrağı da bu kopyada sıfır. Bu, tüm kayıtların iş açısından kullanılabilir veya güncel olduğu anlamına gelmez.

## Gerçek bir uçtan uca örnek

Mamul: **${example.finished}** — ${example.finishedName}

${table(['Üretilecek kart','Tüketilecek kart','1 adet çıktı için tüketim'],[
 [example.blank,example.raw,n(example.kgPerBlank)+' kg'],
 [example.semi,example.blank,'1 adet'],
 [example.finished,example.semi,'1 adet']
])}

Bu örnekteki Mikro rotaları:

${table(['Aşama','Operasyon sırası'],example.routeChains.map((chain,index)=>[[ 'Mamul','Yarı mamul','Blank'][index],chain.operations.join(' → ')]))}

K = Blank işleme, HT = Isıl işlem, CG = Blank taşlama, FG = Kanal açma, TG = Diş açma, KO = Konik taşlama, WS = Yıkama, Db = Çapak alma, P = Parlatma, M = Markalama, Pc = Paketleme.

### Miktar ve birim doğrulaması

- 480 yarı mamul→Blank tüketim satırında oran 1/1. Mamul→yarı mamul olarak sınıflanan 39.346 satırın her birinde de oran 1/1.
- **Satır oranının 1 olması toplam reçetenin mutlaka tek bileşen/1 adet olduğu anlamına gelmez.** Aşağıdaki çok satırlı reçeteler ayrıca kontrol edilmeli.
- 121 Blank reçetesi kilogramla tutulan 25 farklı ham maddeyi kullanıyor. Kg/adet değerleri ${n(r.recipes.blankRawRange.min)} ile ${n(r.recipes.blankRawRange.max)} arasında. Bunlar mevcut kayıt değerleridir; mühendislik doğruluğu bu incelemede onaylanmadı.
- 154 Blank kartının 33’ünde reçete ve rota yok. Örnekler: ${extra.blankMissingRecipes.slice(0,5).join(', ')}. Satın alınan veya henüz tanımlanmamış Blank olabilir; otomatik hata/düzeltme kararı verilmedi.
- Reçetelerin tümünde ana miktar 1, ana/tüketim birim işaretçisi 1 ve fire alanı 0. Negatif/sıfır miktar bulunmadı.
- 13.508 cins-4 mamul kartının 9.275’inde reçete, 9.266’sında rota bulunmuyor. Bu kartlar arasında her ürünün işletmede üretilip üretilmediği ayrıca belirlenmeli.

## Operasyon sözlüğü

${table(['Kod','Mevcut açıklama','Kullanıldığı rota satırı'],r.operations.map(o=>[o.code,o.name,n(o.routeRows)]))}

Operasyon kodu eşleşmeyen rota satırı yok. Parlatma P için Op_Birimi=0, diğer on operasyonda 1; bu alan farkı yalnız kaydedildi, süre birimi olarak yorumlanmadı.

Sık görülen rota kalıpları (stok kartı olmayan tarihsel tanımlar da sayıya dahildir):

${table(['Kod biçimine göre aşama / sıra','Rota grubu'],r.routes.patterns.map(p=>[p.value,n(p.count)]))}

Yarı mamul rotaları çoğunlukla 5 veya 6 operasyon; bazı tiplerde kanal açma veya konik taşlama adımı yok. Dört mamul rotasında P → M → M sırası görülüyor; tekrarlı markalama hata olarak varsayılmadı, inceleme adayıdır.

## İş merkezi ve grup ayrımı

- 53 iş merkezi ve 17 grup tanımı var. 971 rota satırı doğrudan iş merkezi yerine gruba bağlanıyor.
- Rotaların 80.453 satırında iş merkezi/grup kodu boş. 180 ile başlayan mamul rotalarının 80.322 satırının tamamında alan boş; eski yarı mamul rotalarının 2.400 satırının tamamında dolu.
- Dolu merkez/grup referanslarının hepsi ilgili sözlükte bulundu. Boş merkez alanına otomatik tahmin atanmamalı.
- İş merkezi J/KA01 gibi grup kodları ile FG-01 gibi tekil merkez kodları aynı kavram değildir. Uygulamanın mevcut yalnız zorunlu tekil iş merkezi alanı bu kaynağı bire bir temsil etmez. Yerel ekran geliştirmesinde **iş merkezi / grup seçimi** ve boş alan politikası ayrıca ele alınmalı; bu raporda uygulama alanları değiştirilmedi.

${table(['Grup','Ad','Bağlı iş merkezi','Grubu kullanan rota satırı'],groupData.map(g=>[g.code,g.name,n(g.centers),n(g.routeRows)]))}

### Rota sırası ve süre alanları

- ${n(r.routes.groups)} rota grubunda yinelenen satır no/ID, bulunamayan bağlı ID veya döngü saptanmadı.
- Kaynakta satır no 0’dan, ID 1’den başlayıp sonraki ID’ye bağlanıyor; terminal bağlı ID 0. Bu, mevcut taslağın yönünü destekliyor; henüz API yazma testi yapılmadı.
- Tüm rota satırlarında süre/merkez tespit tipi 0. Buna rağmen rota satırlarında süreler bulunuyor; operasyon ve rota detay tabloları boş. Bu alanın Mikro ekranındaki kullanım biçimi teyit edilmeden kaynak süreleri yorumlanmamalı.
- Hazırlık sayısal değerleri 0–54.000, değişken işlem değerleri 0–259.350 arasında. **Saniye/dakika birimi yalnız sayılardan kesinleştirilemez.** Uygulamadaki saniye tanımıyla eşleme için Mikro ekranında bilinen bir operasyon karşılaştırılmalı.

## Veri kalitesi ve dikkat gerektiren kayıtlar

### Stok kartı eşleşmeyen tanımlar

- 35.112 reçete satırının üretilecek stok kartı yok; 35.102 farklı kod. Tüketilen bileşenlerde ise stok kartı bulunamayan satır yok.
- 70.206 rota satırının ürün stok kartı yok; 35.103 farklı kod.
- Örnek eşleşmeyen kodlar: ${r.details.unknownOutputExamples.slice(0,4).map(row=>row.code).join(', ')}.
- Mevcut stoklarda sağ diş için -R son eki yokken tarihsel tanımlarda -R kodları var. Bu, farkların bir kısmını açıklayabilir; bütün farkların nedeni olduğu kanıtlanmadı. Önceden toplu açılmış veya stok kartı sonradan kaldırılmış tanımlar olabilir. Kaynak kayıtlar silinmedi.
- Bu sayımlar bağımsız SELECT sorgularıyla doğrudan SQL üzerinde tekrar doğrulandı.

### Çok satırlı reçeteler

39.927 reçete tek satır, 9 reçete iki satır, 1 reçete üç satır. Dokuz çok satırlı reçetede aynı yarı mamul birden fazla satırda 1’er adet tüketiliyor; bu kodların stok kartları yok. Bir reçetede ise mevcut mamul iki farklı yarı mamul tüketiyor:

${table(['Üretilecek kod','Stok kartı','Tüketilen yarı mamuller','Toplam satır miktarı'],details.multi.map(row=>[row.code,row.masterExists?'Var':'Yok',row.components.join(' + '),n(row.total)]))}

Özellikle **180777032160005 → 7770-06000 + 7770-05000** ilişkisi kullanıcının yeni 1 mamul→1 yarı mamul kuralından farklıdır. Doğrusu kullanıcı tarafından incelenmeli; otomatik birleştirme/silme yapılmadı.

Başlık stok 1, kaynakta adı “silinecek kodlar !” olan bir karttır; birinci birimi boş olmasına rağmen reçetede birim işaretçisi 1 kullanılıyor. Bulunan tek birim referansı sorunu budur. Etiket metni silme talimatı olarak uygulanmadı.

Reçete grafiğinde kendi kendini tüketen ürün veya döngü; stok kodlarında normalize eşleme çakışması; reçete başlık/satır no grubunda tekrar bulunmadı. Çok satırlı aynı bileşen tüketimi bu teknik kontrollerden ayrı değerlendirildi.

## Yeni yazılım kurallarıyla karşılaştırma

1. **Yarı mamul kodları farklı.** Mevcut örnekte ${example.finished} → ${example.semi}; yeni onaylı kural ${example.finished} → 6470-31040014 üretir. Uygulamanın desteklediği biçimde karşılaştırılan ${n(r.ruleComparison.checked)} kaynak tüketim satırının tamamında yeni kod farklı çıktı. Eski kodlar yeni kuralın doğruluk örneği olarak kullanılmamalı. Özel ürün yarı mamul kodlaması kullanıcı kararıyla ertelendi.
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
- Çıktı: .local/mikro-production-readonly-data.json; SHA-256 ${r.sourceHash}.
- Ayrıntılar: .local/mikro-production-analysis.json, mikro-production-additional.json, mikro-production-confirmed-details.json, mikro-production-sql-crosscheck.json. Bu dosyalar Git dışındadır.
- Sonuçlar bu test kopyasının inceleme anına aittir. Salt okunur tarama yapılmıştır; canlı Mikro, API, MCi ürün kayıtları veya SQL kullanıcı/servis ayarları değiştirilmemiştir.
`;
writeFileSync('docs/17-mikro-uretim-veri-analizi.md',report.replace('Kaynak \\Mikro','Kaynak Mikro'));
console.log('Rapor oluşturuldu; SQL çapraz sayımları ve kaynak SHA-256 doğrulandı.');
