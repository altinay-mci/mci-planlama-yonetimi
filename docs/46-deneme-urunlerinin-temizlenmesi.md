# Deneme ürünlerinin temizlenmesi

10 Kasım 2026 — kullanıcı talebiyle tamamlandı.

## Mikro SBACNC_TEST

9752283039, 9752283039-YM ve 9752283039-BL için 3 stok kartı, 3 ürün tanıtım kartı, 3 reçete ve 3 rota operasyonu API üzerinden silindi. Kalan STOKLAR_USER kaydı da stok silme işlemiyle kaldırıldı; eski stok GUID'leriyle yetim kullanıcı alanı kaydı bulunmadığı doğrulandı. Başka ürünün bu kartları tüketmediği, stok hareketi/sipariş bulunmadığı silmeden önce kontrol edildi. B-S705-Ø4,7 ham madde kartı tam satır karşılaştırmasında değişmedi.

Yalnız sabit SBACNC_TEST hedefi ve bu üç kod kullanıldı. KayitKaydetV2 kayıt tipi 2 ile stok/ürün tanıtım kartları, UrunReceteSilV2 ve UrunRotaSilV2 ile evraklar silindi. SQL yalnız SELECT doğrulamalarında kullanıldı. Canlı firmaya yazılmadı.

Önce/sonra görüntüleri ve işlem günlükleri .local/mikro-api/delete-9752283039-* klasörlerinde. İlk rota silme yanıtında Mikro başarı metnini ErrorMessage içinde döndürdüğünden istemci başlangıçta işlemi hata olarak yorumladı. Sonuç IsError=false ve StatusCode=200 ile değerlendirilecek şekilde düzeltildi; tekrar okumayla eksik kalan hedef kayıtlar temizlendi. Silinmiş kayıt tekrar silinmedi.

## Yerel yazılım

Silinenler:

- 3 örnek mamul ürünü ve 3 ürün ailesi.
- 8 örnek Blank/yarı mamul kartı; önceki örneklerden kalan bağlantısız kartlar dahil.
- 3 üretim bağlantısı, 9 reçete, 2 reçete tüketim satırı, 4 rota.
- 4 toplu üretim sonuç kaydı.

69 ham madde kartı aynen korundu. Kodlama algoritmaları, operasyon/iş merkezi/grupları, sarf kartları ve Mikro referans kataloğu satır özetleri karşılaştırılarak değişmediği doğrulandı. Mikro bağlantı ayarları korunur. Geçmiş işlem kayıtları yedek/audit amaçlı saklanır; silinen ürün bağlantıları geçmişten ayrıldı.

Silmeden önce MciProductPilot için COPY_ONLY/CHECKSUM yedeği alındı ve RESTORE VERIFYONLY WITH CHECKSUM kontrolü geçti:

C:\Program Files\Microsoft SQL Server\MSSQL17.MCIEXPRESS\MSSQL\Backup\MciProductPilot-before-example-cleanup-1794331933490.bak

Satır görüntüleri ve sonuç: .local/example-cleanup-1794331933165.

Temizlik uygulamanın yazma kilidi ve SQL transaction içinde yapıldı. Önizlemeden sonra ürün/sürüm değişmiş olsaydı işlem duracaktı. Korunacak tablolarda fark çıksaydı işlem geri alınacaktı.

## Son kontrol

Yerel API ürün sayısı 0, üretim bağlantısı 0, reçete 0; üretim kartları yalnız 69 ham maddeden oluşuyor. Mikro'da üç hedef kod için stok, ürün tanıtım kartı, reçete ve rota sayıları 0. Eski kullanıcı alanı GUID kaydı 0.
