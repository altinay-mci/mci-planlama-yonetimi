# Üretim kütüphanesi, tanımlar ve benzer rota kaydı

14.11.2026 — Yerel uygulama değişikliği. GitHub gönderimi yapılmadı.

## Ürün kütüphanesi

- Ürünler ekranına Tümü / Mamul / Yarı mamul / Blank filtresi eklendi. Son seçilen tür mevcut kullanıcıya ait görünüm durumunda saklanır.
- Mamul görünümü mevcut ürün listesi, teknik bilgiler, Excel işlemleri ve ayrıntı ekranını kullanmaya devam eder.
- Tümü, yarı mamul ve Blank görünümleri 25 kayıtlık sunucu sayfalaması kullanır. Aktif/pasif ve kısmi kod/ad araması bulunur. Bağlı mamulün sipariş/kısa koduyla arama, ilgili Blank/yarı mamul kartlarını da bulur.
- Bağlı mamulü olmayan stok kartları da listelenir. Yeni algoritma uygulanmaz; kaynak kodlar ve adlar türetilmez.
- Blank/yarı mamul satırındaki Reçete / rota düğmesi doğrudan seçilen stok kartını açar. Rota aşaması bu karta sabitlenir.
- Blank, mevcut gramaj ve alternatif hammadde editörünü kullanır. Yarı mamulde 1 Blank → 1 yarı mamul bağlantısı düzenlenebilir. Karmaşık kaynak reçeteleri için mevcut güvenlik sınırları korunur.
- Aynı stok kartını kullanan mamuller için değişikliğin kapsamı gösterilir. Farklı stok kartlarına kendiliğinden kopyalama yapılmaz.

## Benzer rota kaydı

Önceki sorun: içeri alınan rotanın satır sayısı değiştiğinde kayıt reddediliyordu. İlk kayıtta operasyon kodu değişirse sonraki kayıtta kaynak operasyon koduyla eşleme de başarısız oluyordu.

- Alan değişiklikleri son yerel kayda göre izlenir; kaynak JSON korunur.
- Açıkça eklenen/silinen operasyonlar, yalnız hedef karta ait rota değişikliği olarak saklanır. Kopyalanan kaynak rota değişmez.
- Süre/operasyon/iş merkezi düzenlemelerinde editörün saniye/adet değerlerinin kullanılması açıkça işaretlenir.
- Mevcut sürüm kontrolü, Planlama yetkisi ve operasyon/iş merkezi doğrulaması sürer.
- Mikro aktarım planı alan yaması ile açık rota yapısı değişikliğini ayırır. Bu çalışmada gerçek Mikro kaydı gönderilmedi. Sarf aktarımının henüz desteklenmeyen API eşlemesine dair engel korunur.

## Üretim tanımları

Sol menüde ayrı Üretim tanımları sayfası bulunur. Reçete sayfasındaki tanım oluşturma alanı kaldırıldı.

- Operasyon tanıtımı (231170)
- Operasyon detayları (231180)
- İş merkezi ve iş merkezi grubu
- Makine tanıtımı (237100)
- Makine grubu (801000)

Tanımlar uygulamaya yerel olarak kaydedilir; Mikro kartı otomatik oluşturulmaz. Reçete editöründe kayıtlı operasyon detayından iş merkezi/süre seçimi yapılabilir.

## Doğrulama

- API ve web derlemeleri geçti.
- `scripts/test-production-library.mjs`: tür/sayfa sayıları, bağımsız kartlar, kısmi ve sipariş kodu araması; rota ekleme/silme, tekrar kayıt, sürüm çakışması, aşama izolasyonu, reçete kaydı ve yetki kontrolleri geçti. SQL değişiklikleri transaction sonunda geri alındı.
- `scripts/test-production-reference-create.mjs`: kod benzersizliği, grup/makine bağlantıları ve operasyon detayları; SQL işlemleri geri alındı.
- `scripts/test-mikro-transfer.mjs`: sahte istemciyle aktarım planı, değişmeyen alanların korunması, GUID ve tekrar kayıt kontrolleri geçti.
- `scripts/test-order-workbench.mjs`: mevcut sipariş planlama regresyon kontrolü geçti.
- React sunucu render kontrolü: dört tür filtresi, mevcut mamul listesinin korunması ve ayrı tanım sayfası doğrulandı. Etkileşimli tarayıcı görsel testi bu oturumda yapılmadı.
- Çalışan yerel API üzerinden dört tür listesi, Blank/yarı mamul çalışma alanları ve üç tür rota araması HTTP kontrolleri geçti.
- Kontrol anındaki yerel sayılar: 12.982 mamul, 3.688 yarı mamul, 198 Blank. Bunlar veri durumuna göre değişebilir.

Migration, veri silme, otomatik ERP aktarımı veya GitHub gönderimi yapılmadı.
