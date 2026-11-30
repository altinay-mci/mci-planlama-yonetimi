# Canlıya geçiş ön kontrolü — 27 Kasım 2026

**Sonuç: yerel teknik kontroller geçti; gerçek Mikro üretim hedefi ve sunucu düzeni kesinleşmeden canlıya geçiş yapılmadı. GitHub'a gönderilmedi.**

## Doğrulananlar

- Çekirdek ihtiyaç/kod kuralları, web birim testleri, oturum/departman/CSRF kontrolleri geçti.
- Üretim Planlama kapsamı, satış modüllerinin kapanması, operasyon bekleme, iş emri plan değişimi, talep devam/kurtarma ve ithal ürün korumaları test edildi.
- Yerel SQL bağlantısı açık; 13.033 ürün mevcut. Bekleyen veritabanı migration yok.
- HTTPS ağ geçidinde giriş/çıkış, Secure/HttpOnly/SameSite çerezleri, yetkiler, kimlik taklidi engeli ve özel dosya erişim korumaları geçti. Gerçek testte ürün eklenmedi.
- HTTPS sertifikası 9 Kasım 2027'ye kadar geçerli. İstemci bilgisayarların sertifikaya güvenmesi ayrıca doğrulanmalı.
- Kullanıcı hesapları SQL dışında `.local/auth` altında olduğundan taşıma/yedekleme kapsamına eklendi. Yerel muhasebe ve tarihsel satış kopyaları da korunur.
- 27 Kasım 2026 20:10 paketinde COPY_ONLY/CHECKSUM SQL yedeği alındı, benzersiz geçici DB'ye gerçekten restore edildi, CHECKDB ve 16 tablo sayımı eşleşti. 696 paket dosyasının SHA256 doğrulaması geçti. Bu paket Mikro veritabanının yedeği değildir.

## Canlı öncesi tamamlanacaklar

1. Gerçek Mikro firma kodu, çalışma yılı, SQL veritabanı adı ve kalıcı uygulama sunucusu belirtilmeli. Şu anda API ve SQL yazma yolları SBACNC_TEST / MikroDesktop_SBACNC_TEST hedefine sabit korumalı. Sadece ayar dosyasını değiştirerek geçiş yapılamaz; tüm okuma/yazma hedefleri birlikte uyarlanıp hedef doğrulaması korunmalıdır.
2. Kalıcı sunucuda Windows servis/görev otomatik açılışı, yeniden başlama ve ağ adresi sabitliği doğrulanmalı. Mevcut bilgisayarda MCi isimli kurulu zamanlanmış görev tespit edilmedi; kalıcı sunucu kurulumu henüz yapılmadı.
3. SQL + `.local` + tam kaynak sürümü için ayrı disk/sunucu yedek hedefi, zamanlama, saklama süresi ve sorumlusu belirlenmeli. Yeni makinede Windows CurrentUser DPAPI sırları yeniden girilmelidir. Yerel paketin tek başına bulunması felaket kurtarma planı değildir.
4. Gerçek Mikro DB yedeği Mikro yöneticisiyle alınmalı. İlk gerçek ürün/talep/iş emri/operasyon/malzeme/iptal akışı kullanıcıyla örnek kayıt üzerinden mutabık kalınarak kontrollü denenmeli; test verisi canlıya otomatik taşınmamalı.
5. Canlı kullanıcı listesi ve Planlama/Ar-Ge/Yönetim hesapları gözden geçirilmeli. Kapatılmış Satış hesabına otomatik Planlama yetkisi verilmez; parolalar otomatik değiştirilmedi.
6. Kullanıcı yeni kayıt oluşturmayı seçti. Mamul için mevcut kod oluşturma akışına giden, yarı mamul/blank için bağımsız kayıt formu açan ayrı düğmeler eklendi. SQL kayıt/geri alma ve rol/arayüz testleri geçti; ayrıntılar 152-ayri-stok-karti-olusturma.md belgesindedir.

## Tekrarlanabilir kontroller

`node scripts/check-release-readiness.mjs` salt okuma kontrollerini `.local/release-readiness.json` dosyasına yazar. REVIEW/BLOCKED kayıtları varken hazır sonucu üretmez. `scripts/archive-release-source.ps1` GitHub'a göndermeden kaydedilmemiş kod dahil tam kaynak arşivi oluşturur; veri/sırları ayrı tutar. `scripts/prepare-server-transfer.ps1` uygulamayı kısa süre durdurup yedek ve restore doğrulaması yapar, sonunda yeniden başlatır.

Bu rapor canlıya geçildiğini veya Mikro üretim DB'sinde yazma testi yapıldığını iddia etmez.
