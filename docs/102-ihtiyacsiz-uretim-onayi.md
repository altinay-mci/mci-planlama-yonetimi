# İhtiyaçsız üretimde açık onay

12.11.2026: Kullanıcı son düzeltmesiyle, net üretim ihtiyacı bulunmayan ürünlerde de iş emri oluşturulmasına izin verilecek. Katı ihtiyaç engeli yerine miktar girildikten sonra “Üretim ihtiyacı yok. Yine de … adet için iş emri oluşturmak istiyor musunuz?” sorusu gösterilir.

- Ürün şemasındaki düğme, geçerli tanımı olup net ihtiyacı sıfır olan ürünlerde açıktır. Açıklamada onay gerektiği belirtilir.
- Talep formunun bağlamı sunucudan ürün ve ortak miktarlar ile okunur. Miktar girilmesi tek başına ihtiyaçsız üretim onayı sayılmaz.
- Kullanıcı uyarıyı kabul ederse önizleme isteğinde `allowNoNeed: true` gönderilir. Onay, talep bileti içinde saklanır ve yeniden hesaplama/parmak izi kontrolüne dahildir.
- Önizleme ve gerçek kayıt öncesinde kaynak tekrar kontrol edilir. `allowNoNeed` verilmeden sıfır net ihtiyaç için kayıt yapılmaz. Daha önce ihtiyaç varken onay aşamasında ihtiyaç kalmadıysa yeni önizleme ve açık ihtiyaçsız üretim onayı gerekir.
- Eksik reçete veya başka planlama sorunu, tanımsız ürün, hammadde aşaması ve geçersiz net miktar bu onayla aşılamaz.
- Mamul için yarı mamul, yarı mamul için Blank stok kontrolü korunur. Blank iş emrinde hammadde stok engeli uygulanmaz.
- Süreç talep fişi → planlanan → aktif iş emridir; doğrudan aktif iş emri oluşturma eklenmedi.

İhtiyaç ve uygunluk işlevleri core paketinde ortaktır. Ürün şeması tüm kartlar için kod indeksleri kullanır; tekrar tekrar doğrusal ürün araması yapılmaz.

Doğrulama: core/API/web derlemesi; `test-production-request-need.mjs`, `test-production-requests.mjs`, `test-production-stock-guard.mjs`. Mock testte onaysız sıfır ihtiyaç reddi, onaylı sıfır ihtiyaç kaydı, onay öncesi ihtiyacın ortadan kalkması ve bozuk hesap doğrulandı. Bu değişiklik denemesinde Mikro'da yeni talep veya iş emri oluşturulmadı.

Yerel ağ ayrıca kontrol edildi: HTTPS sunucusu 192.168.1.120:8443 üzerinde dinliyor; oturum/yetki/CSRF testleri geçti. 192.168.1.178 istemcisinde sertifika tanınmaması (`CERTIFICATE_UNKNOWN`) görüldü. İstemci sertifika kurulumu kullanıcı/BT tarafından yapılmalı; istemci güvenlik ayarı otomatik değiştirilmedi.
