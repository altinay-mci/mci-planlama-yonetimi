# İş emri kapatma düzeltmesi

Tarih: 12.11.2026

## Sorun ve çözüm

MCI0000003 0001 kapatılırken Mikro, kayıt değişikliği nedeniyle güncellemeyi reddediyordu. SQL okuma API'si `is_lastup_date` değerini saniye hassasiyetinde döndürüyor; asıl SQL kaydında milisaniye bulunuyor. Tam kayıt nesnesini güncelleme isteğine eklemek bu teknik alanı da geri gönderiyordu.

Kapatma artık yalnız doğrulanmış `is_Guid`, `is_EmriDurumu` ve `is_KapanisTarihi` alanlarını gönderiyor. API'nin süslü parantezli GUID gösterimi normalize ediliyor. Önizleme ve onay arasındaki kaynak parmak izi kontrolü korunuyor. Güncelleme ardından durum tekrar okunarak kapanış doğrulanıyor.

Sonucu belirsiz eski bir kapatma denemesinden sonra yalnız üretim bildirimi farkı sıfırsa, güncel kayıt hâlâ açıksa ve kaynak parmak izi aynıysa yeni onay hazırlanabiliyor. Eski onay uzlaştırılmış olarak saklanıyor. Üretim bildirimi içeren veya kaynağı değişmiş belirsiz işlemler otomatik tekrar edilmiyor.

API işlem türü referansı: [Mikro Kayıt Kaydet V2](https://apidocs.mikro.com.tr/apis/kayit-kaydet/paths/~1api~1apimethods~1kayitkaydetv2/post).

## Doğrulama

- API TypeScript derlemesi başarılı.
- `test-close-current-job.mjs`: yalnız üç alan gönderimi, miktarsız kapanış, yeni üretim bildirimi olmaması, sıfır farkla güvenli yeniden önizleme ve değişen/belirsiz üretim bildirimlerinin engellenmesi başarılı.
- `test-planning-jobs.mjs`: tekil onay, kaynak değişikliği, yetki ve tamamlanma bildirimi doğrulama kontrolleri başarılı.
- Gerçek test: SBACNC_TEST firmasındaki MCI0000003 0001 (180767022080003) API ile kapatıldı; bağımsız SQL okumasında durum 1 → 2 doğrulandı.
- Başlıkta yalnız is_lastup_date, is_KapanisTarihi ve is_EmriDurumu değişti. Stok hareketi ve operasyon tamamlama fişi satır sayıları önce ve sonra sıfır.
- Tamamlanan üretim sıfır olarak korundu; planlanan miktar 10. Bu deneme üretim bildirimi gerçekleştirmeden kapatma davranışını doğrular.
- API yeniden başlatıldı ve sağlık kontrolü başarılı.
