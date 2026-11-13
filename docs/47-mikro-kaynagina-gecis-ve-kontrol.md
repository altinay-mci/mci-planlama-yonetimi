# Mikro test kaynağına geçiş ve PDM kontrol raporu

10 Kasım 2026

## Güncel kaynak ve sonuç

Kaynak, API adresi 192.168.1.184:8094 üzerindeki SBACNC_TEST firmasıdır. Gerçek veritabanı MikroDesktop_SBACNC_TEST olarak doğrulandı. Önceki Excel/PDM aktarımı veya bu bilgisayardaki eski MikroDesktop_SBACNC kopyası bu geçişin kaynağı değildir. Mikro üzerinde yalnız SELECT istekleri kullanıldı; stok/kod/reçete/rota değiştirilmedi.

| Veri | Kaynakta | Çalışma modeline alınan |
| --- | ---: | ---: |
| Tüm stok kartları | 18.802 | Kapsama göre aşağıdaki kartlar |
| Standart mamul (180…) | 12.842 | 12.842 |
| Eski özel mamul (181…) | 115 | 115 |
| Blank | 190 | 190 |
| Yarı mamul | 3.680 | 3.680 |
| Temel ham madde | 71 | 71 |
| Sarf (157.01 muhasebe grubu) | 860 | 860 |
| Operasyon / merkez / grup | 11 / 57 / 17 | 11 / 57 / 17 |
| Ürün tanıtım kartları | 16.163 | İlgili kartların verileri ve ham kaynak kayıtları |
| Reçete satırları | 15.740 | 15.685 temel reçete + 213 ham madde/alternatif tüketim satırı |
| Rota satırları | 119.436 | 16.340 çalışma rotasında 46.551 satır |

12957 mamulün tamamı kaynak kodu, Türkçe/İngilizce adı, türü, birimi, ana grubu, kısa kodu, ölçüleri ve kaynak kullanıcı alanları üzerinden karşılaştırıldı. 12.374 mamul → yarı mamul → Blank bağlantısı kaynak reçetelerine göre kuruldu. Kodlara yeni DIN eki, soğutma eki veya sol diş eki uygulanmadı; mevcut kaynak kodları aynen korundu. Yeni ürünler mevcut güncel algoritmaları kullanmaya devam eder.

181 ile başlayan 115 eski özel ürün özel türde listelenir. Kodlar rastgele 10 haneye çevrilmez. Bu eski ürünlerde yeniden kodlama engellidir; teknik ölçüler Ar-Ge tarafından düzenlenebilir. 16 standart ürünün kod bileşeni de doğrulama beklediğinden aynı koruma uygulanır. Kaynak tanım algoritmaları sourceOnly ve pasiftir; yeni ürün oluşturmak için aktif edilemez.

Yerelde önceki kaynaktan kalan, yeni kaynakta bulunmayan 2 ham madde kartı silinmeden pasife alındı; yeni seçim listesinde gösterilmez. Böylece toplam 73 yerel ham madde kaydı olsa da güncel kaynakta 71 ham madde bulunur.

## PDM kontrol raporu

Sol menüde **PDM kontrol raporu** güncel ürünlerden yeniden hesaplanır:

- 20 article ailesinde birden fazla kısa kod.
- 2 kısa kod farklı article ailelerinde kullanılıyor.
- Toplam 291 farklı ürün etkileniyor. Grup satırlarında tekrar eden ürünler toplamı 293'tür; 291 tekil kayıt sayısıdır.

Eski sıfırla başlayan kısa kodlar korunur. Çelişkili aileler için yeni kısa kod atanmadı. 181 özel ürünler aile/kısa kod kontrolünün dışındadır. Rapordaki kodla ürün ayrıntısı açılır. Kaynak adı MikroDesktop_SBACNC_TEST olarak gösterilir.

Büyük kaynak JSON'ları yerine mevcut ProductFamily ilişkisi ve yalnız çelişkili satırların kaynak detayları kullanılarak rapor süresi yaklaşık 6–11 saniyeden 0,5 saniyeye indirildi; sonuç grupları değişmedi.

## Mikro aktarım kontrolü

Yeni **Mikro aktarım kontrolü** ekranı kategori, kod/açıklama araması ve sayfalama içerir. Kontroller aktarım anındaki kaynağın durumunu gösterir; PDM raporu ise güncel aile/kısa kod durumunu yeniden hesaplar.

Öne çıkan açık noktalar:

- 8 mamul cinsli kart 180/181 kod aileleri dışında. Bunlardan biri ismi yarı mamul olan 7580-43050530-L; türleri varsayımla değiştirilmedi, kontrol listesine alındı.
- 583 mamulde mevcut çalışma modeline uygun tam yarı mamul–Blank zinciri yok.
- 520 yarı mamulün Blank reçetesi çalışma modeline eşleşmiyor veya yok.
- 39 Blank için kaynak ham madde reçetesi yok.
- 157 mamulde ve 512 ara stok kartında ürün tanıtım kartı yok. Bağlantılı kart ekranında bu durumda varsayılan yerel taslak olduğu açıkça belirtilir.
- 487 çalışma kartında rota yok.
- Kaynakta stok kartı bulunmayan 36.167 kod için 72.878 rota satırı var. Bunlar ham kaynak arşivinde ve kontrol listesinde saklandı; hayalî stok kartı oluşturulmadı.
- Kapsam dışındaki bilinen stok kodlarında 7 rota satırı var; çalışma ürünlerine bağlanmadı.
- Kaynak çap kodunda 57 adet virgül+nokta biçimi kontrolü var. Kaynak değerler değiştirilmedi.
- İki UNF 3/4-16 kaydının kaynak hatvesi 1,588; önceki kullanıcı kararı 1,587 olduğundan fark ayrıca raporlandı. Kaynak değere sessiz düzeltme uygulanmadı.

Bu liste kaynakta bulunan tutarsızlıkları ve çalışma modelinin sınırlarını gösterir. Çelişkiler birleştirilmedi, varsayımla eksik veri üretilmedi.

## D1 ve süreler

Mikro kullanıcı alanındaki D1 değerleri M12 gibi nominal ölçüler içeriyor. Bunlar nominal ölçü olarak ve ham kaynakta korundu; gerçek D1 mm ölçüsüne çevrilmedi. 12.957 üründe gerçek D1, Ar-Ge'nin tamamlayacağı ayrı alandır. Teknik eksiklik sayısının artması bu ayrımdan kaynaklanır.

Kaynak rotaların tamamında süre kaynağı 0 — Operasyon detayından al seçili. 100.548 kaynak rota satırında merkez/grup alanı boş. Uygulama kaynak rota satırlarının kayıtlı hazırlık ve işlem değerlerini aynen saklar. Bu değerlerin Mikro'nun efektif operasyon detay süresiyle aynı olduğu varsayılmaz. Rota ekranında sürekli kontrol uyarısı, görsel akışta tamamlanmamış süre durumu gösterilir. Kaynak operasyon detaylarının 5 satırı da ham kaynakta saklanır. Kaynakta operasyon sarf reçetesi satırı bulunmadığından sarf tüketimi türetilmedi.

Ar-Ge ölçü kaydında eski üretim kodunun kendiliğinden yeniden hesaplanması engellendi. Kaynak ana grup/birim/web bayrağı/kullanıcı grup değerleri, yeni ürün otomatik alan kuralları tarafından değiştirilmez. Özellik değişikliği açıkça yapılırsa mevcut yeniden kodlama ve reçete kontrol akışı devreye girer.

## Yedek, kaynak ve doğrulama

Aktarım öncesi COPY_ONLY/CHECKSUM yedeği alındı ve VERIFYONLY geçti:

C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\Backup\MciProductPilot-before-mikro-source-1794333747330.bak

Tam kaynak tabloları ve SHA-256 özetleri: .local/mikro-api/source-1794332569338. Kaynak özeti: 22b15f76266d757d0f256c4847274752d526ced3c3b246d694bd110b09c04c1f.

- export-mikro-api-source.mjs: API SELECT ile sayfalı, sayısı ve dosya özeti doğrulanan kaynak arşivi.
- mikro-source-plan.mjs: tür, kod, aile, ilişki ve kaynak sorunlarının analizi.
- import-mikro-api-source.mjs: boş yerel ürün veritabanına kilitli SQL transaction içinde aktarım; mevcut çalışma ürünlerinin üzerine yazmaz. Aynı kaynakla tekrar çalıştırıldığında kayıt çoğaltmadığı doğrulandı.
- verify-mikro-source-import.mjs: bütün mamul alanları, 3.870 ara kart, 71 ham madde, 12.374 bağlantı, çalışma reçeteleri/alternatif gramajları ve bütün 46.551 rota satırı kaynakla karşılaştırıldı. Mikro kaynak tablo sayıları değişmedi.

23 core testi, 40 frontend/model testi, izole gerçek SQL testleri, bağlantı ayarı/DPAPI testleri, gerçek HTTP/XLSX ve HTTPS/LAN rol-CSRF testleri geçti. Eski 181 kodunun Ar-Ge ölçü güncellemesinde ve kaynak ana grubunun otomatik kurallar karşısında korunması ayrıca test edildi. Tam derleme geçti. Tarayıcıda görsel doğrulama yapılmadı.

## Sonraki çalışma

Önce PDM raporundaki kod/aile çelişkileri, ardından eksik reçete bağlantıları ve Mikro efektif süre kaynağı incelenmeli. Blank DIN kod geçişi, genel yazma entegrasyonu ve karmaşık reçete modelleri bu aktarımda otomatik uygulanmadı.

