# İş emri kullanıcı alanlarının birlikte silinmesi

28 Kasım 2026: Kullanıcının talebiyle `ISEMIRLERI_USER` kaydı bulunması silmeyi tek başına engellemez. İş emri diğer silme koşullarını sağlıyorsa bağlı kullanıcı alanları da aynı SQL transaction içinde silinir.

- `jobDeletionSource`, isteğe bağlı tablonun varlığını kontrol eder; iş emrinin GUID'ine ait satırların bütün alanlarını okur. Bunlar önizleme parmak izine ve mevcut silme öncesi yedeğe dahildir.
- `Record_uid` aralığı onay transaction'ında kilitlenir. Önizlemeden sonra ek kayıt veya içeriği değişmişse kaynak karşılaştırması silmeyi durdurur; yeni önizleme gerekir.
- Önizleme, kullanıcı tanımlı alan kaydının da yedeklenerek silineceğini açıkça bildirir.
- `deleteJobUserFields`, yalnız `Record_uid = silinen iş emrinin is_Guid` koşuluyla siler ve kalan satır olmadığını doğrular. Ana iş emri daha sonra silinir. Silme veya doğrulama hatası bütün transaction'ı geri alır.
- USER tablosu bulunmayan firmalar desteklenir. Başlamış üretim, stok hareketi, kilit, rezervasyon ve başka belge bağlantısı korumaları korunur.

API derlemesi ve `node scripts/test-work-order-delete.mjs` geçti. Bu test kaynak/yedek kapsamını, değişen önizlemeyi, GUID ile sınırlı temizliği, kalan kayıt hata kontrolünü ve bulunmayan tablo senaryosunu doğrular.

`node scripts/test-work-order-user-delete-sql.mjs` mevcut `MikroDesktop_SBACNC_TEST` üzerinde yalnız yeni, izole transaction kayıtlarıyla çalıştırıldı ve tamamı geri alındı. Tam kullanıcı verisinin okunması, doğru iş emri ekinin silinmesi, diğer deneme ekinin korunması, silme sonrası hata ve savepoint üzerinden verinin geri gelmesi doğrulandı. Test öncesi/sonrası `ISEMIRLERI` ve `ISEMIRLERI_USER` tablolarının tüm kayıt sayıları ve SHA-256 özetleri aynı kaldı. Eski kayıtlara müdahale veya kalıcı deneme kaydı oluşturma yapılmadı.

İlk API yeniden başlatma girişimi otomatik onay denetimince politika nedeniyle engellendi; ayrıntılı gerekçe verilmedi. Kullanıcının sonraki açık yeniden başlatma talebiyle 28 Kasım 2026 16:39 Türkiye saatinde API yeniden başlatıldı. Yeni süreç ve API sağlık kontrolü doğrulandı; arayüz HTTP 200 döndürdü. Değişiklik çalışan uygulamada devrede.
