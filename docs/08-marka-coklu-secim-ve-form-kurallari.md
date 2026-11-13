# Marka, çoklu seçim ve form kuralları

8 Kasım 2026. Kullanıcının geliştirme sırasında ilettiği ek istekler uygulandı.

## MCi görsel kimliği

- Yazıyla oluşturulan geçici işaret yerine orijinal MCi Tool PNG logosu kullanıldı. Kaynak, kullanıcının mevcut `MCi Tap Navigator/mci-tap-navigator/public/mci-logo.png` dosyasıdır; piksel içeriği değiştirilmeden bu projenin `apps/web/public/brand/mci-logo.png` yoluna kopyalandı.
- [MCi Tool resmî sitesi](https://mcitool.com/) ve sitedeki `images/logo.png` işaretiyle karşılaştırıldı. Resmî sitede beyaz yazılı sürüm, kullanıcının yerel dosyasında beyaz zemin için lacivert yazılı sürüm var; dosyalar aynı hash'e sahip değildir.
- Beyaz menü, lacivert aktif öğeler, turuncu vurgular; kartlar, formlar, filtreler, durum ve seçim görünümleri güncellendi. Logo oranı korundu; dar ekran için boyutlandırıldı. HTML başlığı ve sekme ikonu güncellendi.

## Çoklu seçim

Katalog serisi, kanal/kılavuz tipi, kaplama, form ve tolerans **tekli/toplu anahtarından bağımsız** çoklu seçilir. İkinci seçenek ilk seçeneği kaldırmaz; tekrar tıklamak yalnız o seçeneği çıkarır. Bir alanda ikinci seçenek işaretlenince toplu oluşturma otomatik açılır. Böylece kanal alanında çoklu seçimin kaybolduğu durum giderildi.

Tek kayıt düzenleme ekranında bir ürünün tek toleransı/formu vardır; çoklu seçim yeni ürün kombinasyonları üretmek içindir. Algoritmadaki diğer alanlar mevcut tekli seçim davranışını korur.

## Kullanıcı tarafından kesinleştirilen form matrisi

| Kanal / Kılavuz tipi | İzin verilen formlar |
| --- | --- |
| Helix (4) | C (3), E (5) |
| Straight (5) | C (3), E (5) |
| Straight Gun Point (6) | B (2) |
| Former Fluteless (7) | C (3) |
| Former with Oil Groove (8) | C (3) |

- Form B seçilince Straight Gun Point de seçime eklenir; diğer seçilmiş kanallar korunur.
- Toplu kombinasyon motoru uyumsuz eşleşmeleri üretmez. Hiç uyumlu çift yoksa açık hata döner, kayıt yapılmaz.
- Doğrudan tek ürün çözümleme/güncelleme de uyumsuz formu reddeder; yalnız arayüz sınırlaması değildir.
- Matris algoritmanın `formCompatibility` alanında, kararlı seçenek kimlikleriyle saklanır. Algoritmalar → Yeni sürüm → Form / Kanal sekmesinden Planlama düzenleyebilir.
- `FormCompatibility1794000001000` migration mevcut altı algoritmanın yeni sürümünü oluşturup aktif etti. Eski sürümler ve onlara bağlı ürünler değiştirilmedi. Yeni boş kurulumlarda ilk migration zaten bu kuralları taşır; ikinci migration ek sürüm üretmez.

## Kullanıcının ürünleri silme talebi

Kullanıcı “oluşturduğum tüm ürünleri sil” dedi. Workspace sahipliği ve pilot DB adı doğrulandı, yazma kilidi altında **84 ürün silindi; kalan ürün sayısı 0**. Eski işlem anahtarlarının silinen ürünleri döndürmesini önlemek için kayıt sonucu önbellekleri temizlendi. Algoritmalar, aile kısa kod tahsisleri, değişiklik günlüğü ve kaynak Excel dosyaları korundu. Silme işlemi audit kaydına yazıldı; ürünlere bağlı eski audit kayıtları FK olmadan tutuluyor ve ürün aramasına katılmıyor.

`scripts/clear-pilot-products.mjs` yalnız açık `--delete-all-pilot-products` parametresiyle çalışır; normal başlatmanın parçası değildir. Testler silme sonrası pilot DB'ye ürün yazmadı.

## Doğrulama

- Üretim derlemesi: core/API/web başarılı.
- 13 çekirdek testi başarılı. Beş kanal × B/C/E seçiminde yalnız 7 geçerli çift; 2 tolerans × 2 kaplama × 2 çap ile **56** ürün doğrulandı.
- 3 arayüz seçim mantığı testi başarılı: moddan bağımsız çoklu seçim, Form B'nin Gun Point eklemesi, former için E'nin çıkarılıp C'nin kalması.
- 13 gerçek SQL kontrolü başarılı; ayrı test DB'de 56 ürün oluşturuldu ve fixture'lar temizlendi. Pilot DB'ye test ürünü eklenmedi.
- 5 HTTP kontrol grubu başarılı; API üzerinden 56 uyumlu önizleme doğrulandı. 6 aktif algoritmanın 6'sı da form matrisi taşıyor.
- Canlı logo isteği HTTP 200; SQL health=ok ve pilot productCount=0. API/web kullanıcı kullanımı için açık bırakıldı.
- Görsel tarayıcı etkileşim testi, daha önce kaydedilen izin/politika engeli nedeniyle bu değişiklikte yapılmadı; derleme/HTTP ve seçim mantığı testleri bunun yerine görsel test yapılmış sayılmaz.

Mevcut açık sekmede eski algoritma sürümü bellekte kalmış olabilir; güncellemeden sonra sayfa yenilenmelidir.
