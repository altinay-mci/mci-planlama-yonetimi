# SQL üzerinden oluşturulan kayıtların tekrar karşılaştırılması

Sonraki süreç açıklaması: Kullanıcı operasyon tamamlama ve ürün giriş/çıkış fişlerinin ayrı olduğunu doğruladı. Aşağıdaki API stok zinciri yorumları bu açıklamadan önceki birleşik kapatma varsayımına aittir. Operasyon fişinin tek başına stok hareketi oluşturmaması hata sayılmamalıdır; ilgili kapatma akışı ayrıca değerlendirilecektir.

28 Kasım 2026, Türkiye saati 15:36 ve devamı. Hedef `MikroDesktop_SBACNC_TEST`. Bu incelemede veritabanına yalnız SELECT gönderildi; yeni talep, iş emri veya üretim fişi oluşturulmadı. Eski kayıtlar ve ayarlar değiştirilmedi. GitHub'a gönderilmedi.

## Sonuç

Güncel SQL oluşturma modelinde incelenen beş tablonun toplam **271 alanında eksik/fazladan kolon yok**. Son oluşturulan iki SQL iş emrinin malzeme durum başlangıçları ve plan miktarları doğru; aynı ürünün Mikro örneğiyle birim tüketim oranı eşleşiyor. Eski kayıtların eksikleri kendiliğinden düzelmiş değil. Üretim fişi API'sindeki gerçekleşen stok zinciri eksikliği de ayrı olarak devam ediyor; SQL iş emri oluşturma eksikliğiyle karıştırılmamalı.

## Kapsam

Uygulama işareti taşıyan 24 iş emri ve Mikro karşılaştırması olarak seçilen 137 iş emri: toplam 161 kayıt. Mikro örneklemi 17 planlanan, son 60 aktif ve son 60 kapalı kayıttan oluşuyor. Bu, tüm Mikro geçmişinin incelendiği anlamına gelmez. Uygulama işareti kaynak göstergesidir; her eski kaydın bugünkü kodla oluşturulduğunu kanıtlamaz.

161 iş emrine ait 322 malzeme planı, 388 operasyon planı, 367 malzeme durum satırı, 89 operasyon hareketi, 205 stok hareketi, 93 talep ve 179 eşleme okundu. Şema, indeks, tetikleyici, yabancı anahtar, iş emri koduyla ilişkili tablolar ve genel USER bağlantıları tarandı. Mevcut SQL modüllerinin tanımları okundu; prosedür çalıştırılmadı. Tarama hata vermedi.

| SQL ile oluşturulan tablo | Şema alanı | Model alanı | Eksik / fazla |
|---|---:|---:|---|
| ISEMIRLERI | 74 | 74 | 0 / 0 |
| URETIM_MALZEME_PLANLAMA | 49 | 49 | 0 / 0 |
| URETIM_ROTA_PLANLARI | 58 | 58 | 0 / 0 |
| SIPARIS_ESLEME | 33 | 33 | 0 / 0 |
| ISEMRI_MALZEME_DURUMLARI | 57 | 57 | 0 / 0 |
| **Toplam** | **271** | **271** | **0 / 0** |

Alan kapsamının tam olması her boş/sıfır değerin bütün iş senaryolarında doğru olduğunu tek başına kanıtlamaz. Üretim talebi API'den oluşturulur; SQL oluşturma akışı ayrıca `URETIM_TALEPLERI.utl_planlanan_miktar` alanını günceller. SQL miktar/rota düzenleme, aktifleştirme ve silme de bu kayıtlar üzerinde çalışır. SQL fiş düzeltme servisi mevcut `URETIM_OPERASYON_HAREKETLERI` ve rota toplamını günceller, uygulama günlüğü `MCI_RECEIPT_EDIT_LOG` oluşturur; üretim fişi oluşturma bu SQL servisiyle yapılmaz.

## Yeni SQL kayıtları

| İş emri | Miktar | Malzeme durum satırı | Malzeme planıyla eşleşme |
|---|---:|---:|---|
| MCA845F94E1E61BB9ED45C08 | 3 | 2 | Uygun |
| MC7C219B4A0DDABB4EA4EF4A | 2 | 2 | Uygun |

Ürün `180748333180105`, tüketim ürünü `7480-33180105`. Aynı ürünün eski Mikro iş emri `0000368 0004` ile karşılaştırıldı. İkisinde de tüketim 1 adet yarı mamul / 1 adet mamul. Talep miktarı ve planlanan talep miktarı sırasıyla 3/3 ve 2/2. Malzeme durumlarının doğal anahtarları, satır sayısı ve plan değerleri güncel modelle eşleşiyor. Eski Mikro örneğinde fason hareketleri bulunduğu için gerçekleşen muhasebe/depo değerleri yeni kayda kopyalanmadı.

Örneklemdeki 17 planlanan Mikro iş emrinin tamamında malzeme durumları güncel başlangıç algoritmasının ürettiği planla eşleşti.

Diğer dört aynı ürün karşılaştırmasında da tüketim oranları aynı:

- `MCI0000023 0001` / `0000846 0005`: 0,08386602 kg/adet.
- `MCI0000021 0001` / `000056 001`: 1 adet/adet.
- `MCI0000020 0001` / `000052 001`: 1 adet/adet.
- `MCI0000014 0001` / `0000809 0010`: 0,2155438 kg/adet.

## Eski kayıtlarda süren farklar

**16 eski uygulama iş emrinde malzeme durum satırı hiç yok:**

`MCI0000031 0001`, `MCI0000027 0001`, `MCI0000026 0001`, `MCI0000025 0001`, `MCI0000024 0001`, `MCI0000023 0001`, `MCI0000022 0001`, `MCI0000021 0001`, `MCI0000020 0001`, `MCI0000014 0001`, `MCI0000012 0001`, `MCI0000011 0001`, `MCI0000006 0001`, `MCI0000003 0001`, `MCI0000001 0001`, `MCI0000002 0001`.

Bunlar 1 planlanan, 14 aktif, 1 kapalı iş emri. Yeni oluşturma düzeltmesi geçmişe uygulanmadığı için bu durum beklenen eski eksiktir. Eski satırlar oluşturulmadı veya güncellenmedi.

**6 kapalı eski iş emrinde durum satırı var, plan alanları başlangıç planıyla eşleşmiyor:**

`MCI0000033 0001`, `MCI0000032 0001`, `MCI0000030 0001`, `MCI0000029 0001`, `MCI0000028 0001`, `MCI0000007 0001`.

Bu kayıtların gerçekleşen miktarları bulunurken durum plan alanları sıfır. `MCI0000007 0001` için yalnız yarı mamul durum satırı var; mamul durum satırı yok. Örneklemdeki 60 kapalı Mikro iş emrinin tamamında sıfırdan farklı plan değeri bulunuyor. Dolayısıyla bu altı eski kaydı yalnız “durum satırı var” diyerek uygun kabul etmiyoruz. Bu gözlem, kapatma anında hangi eski işlem/parametrenin farkı oluşturduğunu tek başına kanıtlamaz. Otomatik plan doldurma veya gerçekleşen değer değiştirme yapılmadı.

**3 eski iş emrinde güncel muhasebe tanımlarına göre 11'er alan farkı sürüyor:**

`MCI0000001 0001`, `MCI0000011 0001`, `MCI0000012 0001`.

Güncel tanımlarla karşılaştırılabilen 93 kaydın 69'u Mikro, 24'ü uygulama örneği. Mikro örneklerinde fark bulunmadı; iki yeni deneme de bu muhasebe farkını taşımıyor. Eski dolu hesap ile bugünkü boş tanım arasındaki farkın tarihsel nedeni kanıtlanmadan hesaplar boşaltılmamalı.

## Bağlantılar ve ayrı kalan API bulgusu

İncelenen kayıtlarda talep → iş emri → çıktı planı → eşleme, operasyon sonraki aşama zinciri, malzeme aşaması → rota, operasyon fişi → rota GUID'i ve rota tamamlanan/fire toplamları kontrollerinde kopukluk bulunmadı. Bu, yukarıdaki eksik malzeme durumlarını ortadan kaldırmaz; ayrı kontrollerdir.

USER tablolarındaki Statu/Aciklama gibi alanlar tüm Mikro kayıtlarında bulunmadığından zorunlu başlangıç kaydı sayılmadı. Grup bazlı makine ataması nedeniyle boş iş merkezi otomatik rastgele doldurulmadı.

173 numaralı üretim fişi testindeki iki denemede operasyon tamamlanmış görünürken stok üretimi/çıkışı ve malzeme durum gerçekleşenleri sıfır kalıyor. Bu, SQL başlangıç planının eksik olması değil, API üretim bildirimi zincirinin eksikliği. Bu tekrar karşılaştırmada üretim bildirimi gönderilmedi ve yeni düzeltme uygulanmadı.

## Kanıtlar

Özel ham veriler ve ek karşılaştırma: `.local/sql-record-audit/2026-11-28T12-36-13-793Z/`. `summary.json`, `rows.json`, `columns.json`, `accounting.json` ve `sql-only-comparison.json` dosyaları kapsamı ve bulguları içerir; Git kapsamı dışındadır.

Çalıştırılan araçlar:

- `node scripts/audit-mikro-sql-records.mjs` — salt okunur yeni Mikro taraması.
- `node scripts/compare-sql-created-records.mjs .local/sql-record-audit/2026-11-28T12-36-13-793Z` — yeni malzeme durum modeli, aynı ürün oranları ve eski kapalı kayıtların ek karşılaştırması; veritabanında yalnız SELECT.
- `node scripts/test-initial-material-status.mjs` — 57 alanlı başlangıç modeli ve miktar/doğal anahtar korumaları geçti; veritabanına yazmaz.
