# HL-BL-HSS-M08 — tek mamul üzerinde reçete ve süre kontrolü

İnceleme: 8 Kasım 2026. Kaynak MikroDesktop_SBACNC. Yalnız SELECT çalıştırıldı; herhangi bir reçete, rota, iş emri, süre kaynağı veya uygulama kaydı değiştirilmedi. Mikro API çağrısı yapılmadı. Veritabanı tanımları, salt okunur SQL fonksiyonu sonucu ve mevcut iş emri planları ayrı kanıt olarak incelendi. Mikro arayüzünden yeni plan oluşturulmadı; gerçek üretimde ölçülen sürelerle plan süreleri aynı kabul edilmedi.

## Seçilen ürün ve reçete

**180747032080008** — Makine Kılavuzu HSS-E / Kör Delik / M08 / 6HX / Sağ Diş / DIN 371 / Form C.

| Üretilen kart | Tüketilen kart | 1 adet çıktı için tüketim |
| --- | --- | ---: |
| HL-BL-HSS-M08 | B-S705-Ø8,7 | 0,05168 kg = 51,68 g |
| 7470-32080008 | HL-BL-HSS-M08 | 1 adet |
| 180747032080008 | 7470-32080008 | 1 adet |

Blank'in alternatifi **B-S705-Ø8,8**, kendi tüketimi **0,05273009 kg = 52,73009 g/adet**. Ana ve alternatif birlikte toplanmaz. Kullanıcı bu alanın alternatifin kendi gramajı olduğunu önceki yanıtta teyit etti. Bu beş stok kartı mevcut, aktif ve iptal edilmemiş; Blank/yarı mamul/mamul birimi ADET, iki ham maddenin birinci birimi KİLOGRAM.

Üç reçetenin ana miktarı 1, cinsi Asıl, yönü tüketim. Bu inceleme mevcut bağları okudu; algoritmayla yeniden bağlamadı.

## Rota üzerinde kayıtlı değerler

Aşağıdaki süreler rota alanlarıdır. Plan tarihi aralıkları ve SQL fonksiyonundaki 60/3600/86400 dönüşümleri, incelenen süre hesabında saniye kullanımını destekler. İşlem sütunu üretim miktarı bazındaki değişken süredir; CG satırında miktar 0 olduğu için 0 sn/adet şeklinde kesin süre tanımı yapılmaz.

| Aşama | Operasyon | Yer | Hazırlık | Değişken işlem | Baz üretim miktarı |
| --- | --- | --- | ---: | ---: | ---: |
| Blank | K | Grup: K | 7.200 | 100 | 1 |
| Blank | HT | Boş | 3.600 | 27 | 1 |
| Blank | CG | Merkez: P.TAŞLAMA | 0 | 0 | 0 |
| Yarı mamul | FG | Grup: J | 5.400 | 120 | 1 |
| Yarı mamul | TG | Grup: T | 7.200 | 90 | 1 |
| Yarı mamul | KO | Merkez: K.O. | 3.600 | 75 | 1 |
| Yarı mamul | WS | Merkez: KSP | 1.200 | 55 | 1 |
| Yarı mamul | Db | Merkez: Db | 1.800 | 90 | 1 |
| Yarı mamul | P | Merkez: Otec1 | 900 | 90 | 1 |
| Mamul | M | Boş | 300 | 40 | 1 |
| Mamul | Pc | Boş | 1.200 | 10 | 1 |

Operasyonlar: K=Blank işleme, HT=Isıl işlem, CG=Blank taşlama, FG=Kanal açma, TG=Diş açma, KO=Konik taşlama, WS=Yıkama, Db=Çapak alma, P=Parlatma, M=Markalama, Pc=Paketleme. Sıralar yukarıdaki sırayla ve bağlı ID'lerle kayıtlıdır. Bu 11 satırda sabit operasyon süresi 0; hazırlık süresi bundan ayrı bir alandır.

## Operasyon detayı ile fark

Bütün rota satırlarında süre kaynağı 0, resmî dokümanda 'Operasyon detayından al' anlamındadır. Bu ayar değiştirilmedi. [Mikro URUN_ROTALARI alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari).

| Operasyon | Detay grubu | Hazırlık | Operasyon süresi | Sabit operasyon süresi | Baz miktar |
| --- | --- | ---: | ---: | ---: | ---: |
| FG | J | 10 | 20 | 10 | 0 |
| HT | BI01 | 3.600 | 3.600 | 3.600 | 0 |
| K | BK01 | 600 | 0 | 600 | 0 |
| TG | T | 864.000 | 2.592.000 | 1.728.000 | 0 |
| WS | TY01 | 864.000 | 2.592.000 | 1.728.000 | 0 |

Diğer altı operasyonda bu tabloda eşleşen detay yok; zincire bağlı rota detayı bulunmuyor. Örneğin FG rotasında hazırlık 5400, işlem 120 iken operasyon detayında 10/20; TG rotasında 7200/90 iken detayda 864000/2592000. Bunlar fark kaydıdır. Detay miktarları 0 olduğu için otomatik adet başına dönüşüm yapılmadı.

## Mikro'nun kendi SQL tahmin fonksiyonu

Yerel veritabanındaki **dbo.fn_UrunTahminiUretimSuresi** tanımı SELECT ile okundu, içeriği kontrol edildikten sonra SELECT üzerinden 1 ve 100 adet için çalıştırıldı. Fonksiyon Asıl rotayı okuyor ve şu hesabı yapıyor:

Toplam = Σ(sabit operasyon süresi + değişken süre × miktar / pozitif baz miktar).

Baz miktar 0/negatifse bu fonksiyon paydada 1 kullanıyor. Hazırlık süresini, iş merkezi seçimlerini, operasyon detayını ve süre kaynağı alanını bu hesapta kullanmıyor. Boş/sıfır toplam için 1 döndürme ve dakika/saat/gün sonuçlarını yukarı yuvarlama davranışı da var. Bu özel fonksiyonun davranışı bütün Mikro ekranlarının/planlama motorunun tek hesaplama kuralı olarak genellenemez.

| Kart | 1 adet için fonksiyon sonucu (ham saniye) | 100 adet için |
| --- | ---: | ---: |
| HL-BL-HSS-M08 | 127 | 12700 |
| 7470-32080008 | 520 | 52000 |
| 180747032080008 | 50 | 5000 |

**697 saniye**, bu üç kartın 1 adet için fonksiyon sonuçları toplamıdır. Hazırlıkları ve tanımsız CG süresini kapsamayan bu sayı tamamlanmış uçtan uca üretim süresi veya teslim süresi diye sunulmamalı.

## Gerçekte kaydedilmiş iş emri planı kanıtı

URETIM_ROTA_PLANLARI tablosunda bu üç karta ait SELECT TOP(60) sorgusu 49 satır döndürdü. Üretim emri açılmadı. Güncel rota üzerinden hazırlık + sabit operasyon + miktar × değişken süre/baz miktar hesabı 43 satırla bire bir eşleşiyor; 6 eski satırda kayıtlı plan süresi sıfır ve güncel hesap farklı. Geçmiş planlar güncel rota ile yeniden yazılmamalı.

**22 Ekim 2026 tarihinde oluşturulan 001436 002 iş emri, 50 adet mamul:**

| Operasyon | Mevcut rotayla karşılaştırma | Kaydedilmiş plan süresi |
| --- | --- | ---: |
| Markalama | 300 + 50 × 40 | 2300 sn = 38 dk 20 sn |
| Paketleme | 1200 + 50 × 10 | 1700 sn = 28 dk 20 sn |

Bu iki satır toplamı 4000 sn = 1 saat 6 dk 40 sn. Rota SQL tahmin fonksiyonunun 50 adet için hazırlıksız karşılığı ise 2500 sn; fark 1500 sn hazırlıktır. RtP_PlanlananSetupSuresi bu kayıtların her birinde 0 olduğu halde hazırlık ana plan süresinin içinde görünmektedir; ikinci kez eklenmemeli.

Markalama planı 29 Ekim 2026 22:53:20–23:31:40; paketleme 23:31:40–30 Ekim 00:00:00. Zaman farkları 2300 ve 1700 saniyedir. Bu, incelenen plan sürelerinin saniye olduğuna doğrudan kanıttır.

**24 Haziran 2026 tarihli 0000674 0001, 600 adet yarı mamul:** FG 77400 = 5400+600×120; TG 61200 = 7200+600×90. Altı yarı mamul operasyonunun tamamı ve bu karta ait toplam 18 plan satırı mevcut rota hesabıyla eşleşir. Bu örneklerde kayıtlı planlar, farklı operasyon detayı değerlerinden ziyade rota değerleriyle örtüşmektedir; güncel Mikro'nun tüm kaynak=0 durumlarında daima böyle davranacağı iddia edilmez.

**21 Haziran 2026 tarihli 0000659 0002, 200 adet Blank:** K 27200 = 7200+200×100; HT 9000 = 3600+200×27; CG 0. CG'nin 0 olması gerçek taşlamanın zaman almadığı anlamına gelmez; eksik süre tanımı olarak kontrol edilmeli.

Eşleşmeyen altı satır 2025 tarihlidir: mamul için 0000021 0003 ve 0000021 0001 iş emirlerinin M/Pc adımları, Blank için 0000129 0001 iş emrinin K/HT adımları. Nedenleri bu incelemeyle kesinleşmedi. Bunlara otomatik düzeltme yapılmadı.

## Yeni yazılım için bu örnekten çıkan sonuç

- Mevcut reçete zinciri ve ana/alternatif gramajları korunacak.
- Rota ham değerleri, süre kaynağı ve operasyon detayları ayrı saklanacak; farklar görünür olacak. Kaynak=0 otomatik kaynak=1 yapılmayacak.
- 'SQL tahmini', 'hazırlık dahil plan süresi' ve 'gerçekleşen üretim süresi' ayrı anlamlardır. Bu çalışma gerçekleşen süre ölçümünü doğrulamaz.
- Mevcut iş emri planları tarihsel snapshot olarak korunacak; güncel rota değişikliği bunlara yansıtılmayacak.
- CG süresi doğrulanmadan zincirin bütün süreleri tamamlandı denmeyecek. Yeni otomatik ortaklık/kopyalama veya API gönderimi bu incelemede eklenmedi.

## Kanıt dosyaları

.local/MikroDesktop_SBACNC-M08-chain.json (taze stok/reçete/rota/detay sorguları), .local/MikroDesktop_SBACNC-M08-time-check.json (SQL tanımları ve fonksiyon sonuçları), .local/MikroDesktop_SBACNC-M08-existing-plans.json, .local/MikroDesktop_SBACNC-M08-plan-comparison.json, .local/MikroDesktop_SBACNC-M08-time-intervals.json.

Zincir snapshot SHA-256: bef6f89ca6a5705e9f9868f1f31e401ca4088832a69f37273fd300fd4af56269.

Kaynak sorguları ayrı SELECT'lerdir; tek transaction snapshotı değildir. Yorumlar kaynak kodu, kayıtlı plan ve güncel tanımların karşılaştırmasına dayanır. GUI üzerinden yeni plan üretme davranışı ayrıca doğrulanabilir; bu çalışma böyle bir test yapıldığı iddiasında bulunmaz.
