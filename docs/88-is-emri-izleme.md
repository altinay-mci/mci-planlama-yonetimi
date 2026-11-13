# İş emri izleme, firma/tarih ve kapatma

Sol menüde İş Emri İzleme eklendi. Liste SQL tarafında 20 kayda sayfalanır; detay yalnız seçili iş emri/ürün için okunur. Açılış tarihi Mikro is_BaslangicTarihi alanıdır. Planlanan/Aktif/Kapalı durumları, Mamul (tümü)/Yarı mamul/Blank/Fason tipi, tarih aralığı ve üretim/sipariş kodu–ad araması vardır. İş emri numarası ve ilerleme yüzdesi operasyon detayını seçer. Malzeme planı ayrı sekmededir.

Operasyon yüzdesi mevcut operationProgress hesabıdır; fişlerin aşama adet oranlarının eşit ağırlıklı ortalaması stok giriş miktarından ayrı gösterilir. Eksik rota/uyuşmazlık bildirilir. Kapalı iş emri de tam iş emri koduyla detaydan incelenebilir.

Fason firması ve çıkış tarihi gerçek Fasona Çıkış Fişi stok hareketinden (cins 8, evrak tipi 0, çıkış, iade değil, pozitif miktar, tarihi gelmiş) alınır. Cari kodu CARI_HESAPLAR'dan firma adına bağlanır. Çoklu firma/tarih ayrı gösterilir. Gerçek test örneği 001521 001: PRIMUS COATING TURKEY KAPLAMA SAN. VE TİC. A.Ş., 06.11.2026.

Son kullanıcı kararı: kapatırken adet sorulmaz. Sunucu güncel kayıtlı tamamlanan miktarı okur. Delta sıfırdır; yeni üretim tamamlama fişi oluşturulmadan Planlama onayıyla iş emri kapatılır. Gerçek firma verisinde kapatma testi yapılmadı; taklit bağlantıda onay parmak izi ve yalnız durum değişikliği doğrulandı. Kapatma düğmesi aktif iş emirlerinde görünür.

Testler: test-work-order-monitor.mjs (gerçek kaynak, dört tip, üç durum, sayfalama, tam iş emri seçimi, liste–detay yüzdesi, sipariş kodu, firma alanları, giriş doğrulaması, Ar-Ge erişim reddi); test-close-current-job.mjs; test-planning-progress; test-planning-departures; tam derleme. Önceki birleşik yeniden başlatma/test komutu politika denetiminde engellendi; yalnız doğrulanan API PID'si üzerinde sınırlandırılmış yeniden yükleme ve bağımsız salt okunur testler başarılı oldu. Tarayıcıda görsel doğrulama yapılmadı.
