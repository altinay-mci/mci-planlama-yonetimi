# Talep satırından genel iş emri planlama ve aktifleştirme

2026-11-11

MCI 1 ve MCI 2 ürün/fiş kimliği beyaz listesi kaldırıldı. Tüm talep satırları ürün üzerinden değerlendirilir. Seri, fiş numarası, satır ve ürün talebin kendisinden alınır. MCI ilk satır numaraları önceki biçimde korunur; diğer satırların kodu talep kimliğinden türetilir. Çakışma işlem içinde kontrol edilir.

Planlama önizlemesi tüm tüketim satırlarını ve operasyonları gösterir. Tüketim miktarı talep miktarı × reçete tüketimi / reçete ana miktarıdır. Çıktı deposu talep fişinden gelir. Aynı ürünün güncel reçete, rota ve süreyle eşleşen Mikro iş emri örneğinin tüketim deposu ve muhasebe tanımları kullanılır. Başka ürünün iş emri kopyalanmaz.

## Kapsam ve açık sınırlar

Fiş numarası sınırı yoktur; ancak her reçete çeşidinin SQL eşlemesi tamamlanmış değildir. Eşleşen Mikro iş emri örneği bulunmayan ürün, alternatif/koşullu reçete, farklı birim, fire, fason/master reçete, operasyon detayından seçim, grup iş merkezi, dallanan rota, parti/sabit süre ve tekrar kuralları henüz desteklenmez. Bu durumda önizleme nedenini gösterir ve yazma yapmaz. Bu nedenle tüm ürünlerin koşulsuz aktarımı tamamlandı olarak değerlendirilmemelidir.

Aktifleştirme ürün/fiş numarası bağımsızdır; yalnız yazılımın aynı talebe bağlı oluşturduğu, planlanan durumda, kilitsiz ve gerçekleşme hareketi olmayan iş emri onayla aktifleştirilir. Talep satırı başına tek iş emri desteklenir; kısmi planlanmış talep yeniden planlanmaz. Alt ürün iş emirleri kendiliğinden açılmaz.

SQL hedefi yalnız MikroDesktop_SBACNC_TEST. Planlama rolü, önizleme parmak izi ve 10 dakika geçerlilik, transaction kilidi, idempotent kontrol, yazılan malzeme/rota satırlarını geri okuma ve hata halinde rollback korunmuştur. Tarihler SQL sunucu zamanı ile yazılır.

## Doğrulama

- API ve web derlemeleri.
- test-request-job-general.mjs: sanal DENEME 999 / satır 3 talebi, 37 adet; gerçek test SQL transaction içinde iş emri, malzeme, rota, eşleme yazımı ve tam rollback. Kısmi yazım sonrası kasıtlı hata ve rollback. Yetki reddi.
- test-request-job-activation.mjs: Planlama önizlemesi, yanlış rol/onay türü, aktifleştirme ve hata sonrası rollback. Mevcut MCI 2 planlanan durumu korunur.
- Denemeler kalıcı iş emri oluşturmaz. Görsel tarayıcı kontrolü yapılmadı.
