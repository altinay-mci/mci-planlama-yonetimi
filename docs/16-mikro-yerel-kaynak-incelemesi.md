# Mikro yerel veritabanı ilk incelemesi

8 Kasım 2026. Kullanıcı Mikro veritabanının yedeğini aldığını bildirdi ve SSMS ekranını paylaştı. Yerel varsayılan SQL Server instance’ına Windows bütünleşik bağlantısıyla erişildi. Yedek dosyası veya geri yükleme geçmişi bu incelemede doğrulanmadı; kullanıcı bu veritabanının yedekten yüklenen test kopyası olduğunu açıkça doğruladı.

## Salt okunur inceleme

- Veritabanı: `MikroDB_V16_SBACNC`.
- Instance: yerel varsayılan MSSQLSERVER; MCi uygulamasının MCIEXPRESS instance’ından ayrıdır.
- SQL sürümü: 17.0.1000.7, Express Edition.
- Durum: ONLINE; kullanıcı erişim ayarı RESTRICTED_USER. Bu ayar değiştirilmedi.
- Bağlantı dizesinde SQL parolası kullanılmadı veya kaydedilmedi. İşlem boyunca yalnız SELECT sorguları çalıştırıldı; uygulamanın kalıcı veritabanı bağlantısı değiştirilmedi.

| Üretim kaynağı | Satır sayısı |
| --- | ---: |
| STOKLAR | 15.351 |
| URETIM_OPERASYONLARI | 11 |
| IS_MERKEZLERI | 53 |
| URUN_ROTALARI | 83.095 |
| URUN_RECETELERI | 39.948 |
| URETIM_OPERASYON_DETAYLARI | 0 |

Rota ve reçete sayıları satır sayısıdır; farklı ürün/rota başlığı sayısı değildir. Finans, cari ve personel tabloları okunmadı.

Mevcut operasyon örnekleri CG (Blank Taşlama), Db (Çapak Alma), FG (Kanal Açma), HT (Isıl İşlem), K (Blank İşleme), KO (Konik Taşlama), M (Markalama), P (Parlatma). Ekran listesine aktarım henüz yapılmadı.

## Teknik bulgular

- Gerçek tabloda iş merkezi alanı `URt_IsmerkeziveyaGrupKod` biçimindedir. Küçük i ile yazılan eşdeğer ad bu veritabanında çözümlenmedi; kaynak alan adları aynen kullanılmalı.
- Okunan altı örnek rota satırında iş merkezi kodu boştu. Bu bulgu bütün rotalara genellenmez; zorunlu iş merkezi girişi kuralını mevcut veriye körlemesine uygulamadan önce detaylı eşleme gerekir.
- İki operasyonlu örneklerde satır numaraları 0/1, rota ID’leri 1/2, bağlı ID’ler 2/0 idi. Bu örnek, mevcut yerel taslak yönüyle eşleşir; tüm verinin veya API yazımının doğrulandığı anlamına gelmez.
- Süre alanlarının mevcut sayısal değerleri okundu; bu değerlerden tek başına saniye/dakika birimi kesinleştirilemez. Mikro ekranındaki bir örnekle karşılaştırma hâlâ gerekir.

## Tekrar kullanılabilir inceleme ve sonraki işler

`scripts/inspect-mikro-readonly.ps1` yalnız izin listesindeki altı üretim tablosunun kolonlarını/sayımlarını ve sınırlı operasyon/rota örneğini okur. JSON raporu `.local/mikro-readonly-inspection.json` içinde yereldir ve Git dışında tutulur. Betik restore, kullanıcı/servis ayarı veya INSERT/UPDATE/DELETE yapmaz. Kaynak veritabanına giriş/şema değişikliği yapılmadı; canlı API çağrısı da yapılmadı.

Sonraki işler: test kopyası/canlı ayrımını netleştirmek; operasyon ve iş merkezi sözlüklerini kullanıcı seçimine hazırlamak; boş iş merkezi/operasyon eşlemelerini ve süre birimini örneklerle doğrulamak; mevcut mamul/yarı mamul/Blank kodlarını uygulama kayıtlarıyla salt okunur karşılaştırmak. Kaynak Mikro’ya yazma veya toplu reçete/rota aktarımı bu inceleme kapsamında yapılmadı.

## Kullanıcının son kapsam kararı

Kullanıcı, bu veritabanının yedekten yüklenen test kopyası olduğunu ve şu an yapılacak çalışmaların test amaçlı olduğunu doğruladı. Entegrasyon ve API işlemleri en sona bırakılacak. Mevcut aşama uygulama içi ürün/reçete/rota denemeleridir. Mikro API bağlantısı, dış sisteme kayıt gönderimi, otomatik eşitleme ve canlı aktarım bu aşamada başlatılmayacak. Mevcut yerel aktarım önizlemesi gönderim yapmaz.

## Ayrıntılı inceleme tamamlandı

Üretim verileri salt okunur tarandı; reçete zincirleri, 11 operasyon, 53 merkez/17 grup, eksik stok başlıkları, eski yarı mamul kodları ve çok satırlı reçeteler incelendi. Güncel bulgular ve somut örnekler [17-mikro-uretim-veri-analizi.md](17-mikro-uretim-veri-analizi.md) belgesindedir. Kaynağa yazma veya MCi uygulamasına aktarım yapılmadı.
