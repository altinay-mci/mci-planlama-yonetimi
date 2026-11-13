# Blank kodlarında tüm DIN ekleri ve diş tipi gösterimi

10 Kasım 2026 — Yeni üretim kuralı v3 olarak etkinleştirildi.

## Kullanıcı tarafından onaylanan biçim

Normal Blank kodu: `HL/ST-BL-HSS/PM-ÖLÇÜ-Dxxx`.

| Diş tipi | Örnek |
| --- | --- |
| M | HL-BL-HSS-M08-D371 |
| MF | ST-BL-HSS-MF12-D374 |
| G / BSP | HL-BL-HSS-G1/4-D5156 |
| UNC | ST-BL-HSS-UNC1/2-13-D371 |
| UNF | ST-BL-PM-UNF10-32-D371 |
| UNJF | HL-BL-PM-UNJF6-40-D371 |

DIN 371, 374, 376 ve 5156 için sırasıyla -D371, -D374, -D376, -D5156 zorunludur. Eski yalnız DIN376 ekleme kuralı yeni türetmeler için sona erdi. Diş tipi önekleri ölçüye bitişiktir; UNJF ile ölçü arasında boşluk yoktur. Kanal tipi önekleri ve HSS/PM eşlemesi korunur.

**İstisna:** Özel ürüne özel üretilen `1111111111-BL` kodu değişmez. Soğutma/sol diş varsa tam kod + -BL kullanımı (`1111111111-ICAR-L-BL`) devam eder. Yarı mamul kod algoritması bu çalışmada değiştirilmedi.

## Sürüm ve kayıt kimliği

Üretim kuralları suffixStyle=din-code ve diameterPrefixes eşlemeleriyle sürümlüdür. Eski sürümlerde suffixStyle yoksa legacy davranış korunur. Yeni Blank fiziksel kimliği DIN normunu ve diş tipini de içerir; böylece farklı normlar ve M/MF yanlışlıkla aynı yeni karta birleşmez. Kaydedilmiş bağlantılar daima mevcut kartlarını gösterir; yeni sürüm bunları kendiliğinden değiştirmez.

Aktivasyon yalnız PRODUCTION_CODE_RULES denetim kaydı oluşturdu. Önceki/sonraki kurallar .local/blank-format-upgrade.json içindedir. Ürün, üretim kartı, reçete, rota, bağlantı ve Mikro seçim kataloğu içerikleri değişmediği özet karşılaştırmasıyla kontrol edildi. Mikro’ya yazılmadı.

## Eski kodların geçiş önizlemesi

Algoritmalar → Üretim kodlama kuralları → **Eski Blank kodları için geçiş kontrolü** → Geçişi incele.

GET /api/production/blank-code-transition yalnız rapor üretir. Eski kod, aday yeni kodlar, bağlı yarı mamul sayısı ve inceleme gerekçeleri gösterilir. Kaynak, daha önce MikroDesktop_SBACNC’den alınmış yerel seçim kataloğudur. Katalogda olmayan yerel Blank’ler de rapora eklenir.

İlk çalıştırmada 190 Blank: 91 tek hedefli, 99 inceleme gerektiren kayıt. Raporun dosya karşılığı .local/blank-code-transition-plan.json içindedir.

- Kaynak adı/kodunda açık DIN bilgisi varsa kullanılır. Bağlı standart yarı mamulün adı veya doğrulanan kod konumundan DIN bilgisi de çıkarılır.
- DIN bilgisi olmayan kodlara D371 varsayımı yapılmaz.
- Bir eski Blank farklı DIN’lerde kullanılmışsa birden fazla aday yeni kod gösterilir. Reçeteler norm bazında ayrılmalıdır.
- Birden fazla eski kart aynı yeni kodu hedefliyorsa birleştirme kontrolü işaretlenir.
- Bağlı yarı mamullerde farklı diş tipi varsa ölçü/aday kod elle kontrol edilir; yalnız eski Blank etiketinden tam diş tipi dönüşümü varsayılmaz.
- Eski UNS gösterimleri, standart dışı ölçü son ekleri, belirsiz DIN veya eksik birim gibi durumlar incelemeye bırakılır.
- Özel ürüne özel …-BL kodları değişmeyecek olarak gösterilir.

Bu rapor bir toplu güncelleme düğmesi değildir. Henüz eski kartı yeniden adlandırma, Mikro’ya yeni stok kodu gönderme, Mikro reçete bileşenlerini değiştirme veya eski stok kartını pasife alma işlemi yapmaz. Kullanıcının planladığı gerçek geçiş, entegrasyon aşamasında onaylı eşleme üzerinden yapılacaktır. Bire-çok ayrılan kartlarda yeni stok kartları ve tüketim referansları birlikte ele alınmalıdır; doğrudan metin son eki değiştirmek yeterli değildir.

## Sınırlar ve doğrulama

Mikro’nun mevcut 25 karakter kod sınırı korunur. Uzun inç ölçülerinde sınır aşılırsa kod kırpılmaz; açık hata gösterilir. Böyle ölçüler için kısaltma standardı ayrıca netleştirilmelidir.

20 çekirdek testi, 40 arayüz/model testi, izole gerçek SQL testleri, HTTP ve LAN HTTPS/yetki kontrolleri geçti. Testler tüm DIN eklerini, MF/UNC/UNF/G/UNJF biçimlerini, eski biçim uyumluluğunu, uzunluk sınırını, DIN bazında ayrı kartları, kayıtlı bağlantıların değişmemesini, raporun ayrılma/eksik norm durumlarını ve özel Blank istisnasını doğruladı. Pilot veritabanına deneme ürünü eklenmedi. Tarayıcı görsel kontrolü yapılmadı.

Web derlemesi güncellendi ve yerel ağ erişimi yeniden başlatıldı. Ekip tarayıcılarında Ctrl+F5 yapın.
