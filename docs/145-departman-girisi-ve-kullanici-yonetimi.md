# Departman girişi ve kullanıcı yönetimi

Uygulama hem yerel bilgisayarda hem HTTPS ekip erişiminde oturum açmayı gerektirir. Mevcut LAN hesapları ve scrypt şifre özetleri bir defalık geçişle korunur. Yeni kimlik deposu `.local/auth/users.json` içindedir; bu dizin Git kapsamı dışındadır. Giriş bilgileri ve şifre özetleri API kullanıcı listesine veya işlem günlüklerine yazılmaz.

## Yetki profilleri

- **Planlama:** Ürün/kod, reçete/rota, üretim tanımları, planlama, iş emirleri ve satış durum ekranı. Teknik ölçüleri değiştiremez; bu alanların mevcut Ar-Ge sahipliği korunur.
- **Satış Operasyon:** Sipariş, stok, fason, operasyon ilerlemesi, filtre ve kendi görünüm ayarları. Sipariş verisini yenileyebilir ve iş emri formunu görüntüleyip yazdırabilir. Ürün, reçete, rota veya iş emrini değiştiremez.
- **Ar-Ge:** Ürünleri, eksik bilgileri ve PDM raporunu okuyabilir. Yalnız ürünün L1, L2, L3, P, DK, D2, SW teknik ölçüleri ve üretici kodunu kaydedebilir. Ürün kodu/özellik/ad, aktiflik, reçete, rota, operasyon, iş emri ve Excel'den toplu değişiklik yetkisi yoktur.
- **Yönetici:** Ayrı hesapla kullanıcı açar, ad/departman profili değiştirir, aktif/pasif yapar ve geçici şifre belirler. Mevcut Planlama ve Ar-Ge çalışma alanlarına da erişebilir. Kendi yönetici yetkisini kapatamaz; son aktif yönetici korunur.

Menü gizleme tek başına yetkilendirme değildir: tüm API istekleri oturumdan belirlenen departmanla kontrol edilir. Rol veya kullanıcı adını HTTP başlığında değiştirmek yetki kazandırmaz. İçerideki iki eski işlem rolüyle uyumluluk korunmuş; Satış Operasyon erişimi ayrıca sunucu politikasında yalnız gerekli okumalara sınırlandırılmıştır. Ar-Ge PATCH gövdesinde teknik alanlar dışındaki bir alan dahi varsa istek reddedilir; controller ölçü şeması ayrıca doğrular.

## Oturum ve hesap işlemleri

Rastgele sunucu oturumu, HttpOnly/SameSite çerezi, HTTPS'te Secure çerez, CSRF ve Origin kontrolü kullanılır. HTTPS geçidi API'ye sunucuya özel anahtarla bağlanır ve tarayıcıdan gelen kullanıcı başlığını kimlik saymaz. Oturumsuz yerel erişimin eskiden sağladığı rol seçimi kaldırılmıştır. Kullanıcı kimliği kişisel görünüm kayıtlarına da uygulanır.

Yeni hesap ve şifre sıfırlama sonrasında ilk girişte şifre değişikliği zorunludur. Şifreler en az 10 karakterdir; salt+scrypt özeti tutulur. Profil değişimi, pasifleştirme veya şifre sıfırlama sürüm değiştirerek eski oturumları bir sonraki istekte geçersiz kılar. Giriş denemeleri sınırlanır ve şifre içermeyen denetim günlüğü tutulur. Hesapları fiziksel olarak silmek yerine pasifleştirme kullanılır.

Mevcut `yonetici`, `planlama1/2/3`, `arge1/2` hesapları korundu. Başlangıç için `satis1` hesabı oluşturuldu. Yönetici ve Satış başlangıç bilgileri yalnız `.local/auth/yonetici-ilk-giris.txt` ve `.local/auth/satis-ilk-giris.txt` dosyalarındadır. Gerçek kişiler için yönetici ekranından kişisel hesaplar açılabilir.

## Doğrulama

- `node scripts/test-auth.mjs`: izole geçici dizinde eski şifre geçişi, oturum, üç departman, teknik alan sınırı, CSRF/origin, rol/kullanıcı taklidi, yönetici sınırı, hesap açma/pasifleştirme, şifre değiştirme/sıfırlama, sürüm çakışması ve oturum iptali. İş verileri kullanılmaz.
- `node scripts/test-lan.mjs`: gerçek HTTPS sertifika/host, giriş/çıkış, güvenli çerez, CSRF/origin, başlıktan rol ve kullanıcı taklidi, özel dosya koruması. Ürün yalnız önizlenir, eklenmez.
- Gerçek yerel API'de oturumsuz ürün erişimi, Ar-Ge reçete/iş emri yasağı, kullanıcı yönetim sınırı ve kullanıcıya özel görünüm kimliği kontrol edildi.
- Tarayıcıda yönetici kullanıcı ekranı ve yetki açıklamaları; Ar-Ge'de yedi ölçü ve üretici kodu, reçete/kod değişikliklerinin kapalı olması; Satış'ın ilk şifre değişikliği, yalnız satış menüsü ve çıkışı test edildi. Satış başlangıç geçici şifresi test sonunda yeniden ilk-giriş değişikliği gerektirecek şekilde korundu.
- API/web TypeScript, Vite ve kişisel görünüm regresyon kontrolleri.

Mikro ve ürün kayıtları bu çalışma için değiştirilmedi. GitHub'a gönderilmedi.

Son açılışta bilgisayar şirket ağı yerine `172.20.10.2` adresli ağa geçtiğinden `192.168.1.120:8443` dinleme adresi bulunamadı. Yerel giriş çalışır. Başlatıcı, şirket ağı yokken yerel API/web açılışını durdurmaz; uygun ağa dönüldüğünde yeniden çalıştırılarak ekip erişimi açılır. HTTPS izinleri ve sertifika adresi farklı ağa genişletilmedi.
