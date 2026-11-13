# Yerel ağ erişim kontrolü

10 Kasım 2026 — Diğer bilgisayar erişimi incelendi.

Doğrulanan ekip adresi: https://192.168.1.120:8443. Bu bilgisayar Wi-Fi IPv4 192.168.1.120/24 kullanır. HTTPS paylaşımı bu adreste 8443, API yalnız 127.0.0.1:3100, yerel geliştirme yalnız 127.0.0.1:5173 dinler. Diğer bilgisayarlarda localhost/127.0.0.1 adresleri sunucuyu göstermez.

Aktif güvenlik duvarı kuralı Node çalıştırılabilir dosyasını, TCP 8443 portunu ve 192.168.1.0/24 kaynak aralığını kapsar. Kuralın program yolu dinleyen süreçle eşleşti. Güvenlik duvarı veya güvenlik kuralları gevşetilmedi. Yalnız sunucudan kendisine yapılan HTTPS kontrolü uzak bilgisayar erişiminin kanıtı sayılmadı.

Ağ geçidine izin verilmeyen IP/Host, TLS bağlantı hatası ve uzak giriş sayfası istekleri için tanı günlükleri eklendi; parola, çerez veya CSRF değeri günlüğe yazılmaz. Uygulama/API güncellendi, ağ geçidi yeniden başlatıldı. Oturum/yetki/CSRF testleri geçti.

Sonrasında günlüklerde **192.168.1.206** adresinden başarılı giriş ve başarılı API işlemleri (201) görüldü. Böylece en az bu uzak bilgisayarın erişimi doğrulandı. İlk erişim hatasının kesin istemci nedeni bildirilmedi; sertifika/ağ izolasyonu gibi varsayımlar kesin neden olarak kaydedilmedi. Başka bilgisayarda sorun sürerse o bilgisayarın IP’si ve tarayıcı hata metniyle ayrıca incelenmelidir.

Sertifika uyarısı olan bilgisayarlar için mevcut ekip sertifika kurulum paketi kullanılabilir. Kullanıcının hesabı kendi rolüyle oturum açar. Ağdaki erişim doğrulaması ürün verilerini temizleme veya değiştirme amacı taşımaz.
