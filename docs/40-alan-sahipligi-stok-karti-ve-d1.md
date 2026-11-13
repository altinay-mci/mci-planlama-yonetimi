# Alan sahipliği, stok kartı bilgileri ve gerçek D1

10 Kasım 2026 — Kullanıcının alan_listesi.xlsx dosyası ve ek açıklamalarına göre uygulandı.

## Sorumluluk

Excel’in Alanlar sayfasında 39 alan vardır: 30 Planlama, 9 Ar-Ge. Mevcut kod/özellik/ad üretme kuralları Planlama’nın yönettiği algoritmalardan hesaplanmaya devam eder; hesaplanan alanlar serbest metne çevrilmedi.

Yeni veya açık hale getirilen alanlar:

| Alan | Sorumlu | Davranış |
| --- | --- | --- |
| Müşteri Grup Kodu | Planlama | Ürün detayında metin, en fazla 25 karakter |
| Birim adı 1 | Planlama | En fazla 10 karakter, Mikro’daki 5 birim adından öneriler; başlangıç ADET |
| Stok ana grup kodu | Planlama | Mikro test kopyasından alınmış 41 grup içinden seçim |
| Stok ana grup adı | Planlama | Seçilen kodun adı otomatik gelir; kod/ad tutarsızlığına izin verilmez |
| Web sayfasına gönderilecek | Planlama | Stok kartı bayrağı olarak evet/hayır |
| D1 (Gerçek Çap Ölçüsü) | Ar-Ge | mm cinsinden pozitif gerçek ölçü |
| Üretici Kodu | Ar-Ge | En fazla 25 karakter |

L1, L2, L3, P, DK, D2 ve SW de Ar-Ge’de kalır. Ürün tipi ve özel ürün müşterisi Planlama’dadır. Müşteri grup kodu, özel ürün müşterisinin adıyla aynı alan değildir.

## D1 ayrımı

Kullanıcının onayıyla nominal çap/diş seçimi Planlama’nın kodlama girdisi olarak korunur. Ar-Ge ayrıca gerçek D1’i mm olarak girer. Gerçek D1 veya üretici kodu değişikliği ürün kodunu, nominal çapı, aileyi, üretim bağlantısını ve rotayı değiştirmez.

Teknik eksiklik hesabı artık D1 dahil sekiz ölçüyü kapsar. D1’i boş olan mevcut ürünlerde yeni eksik alan gösterilir; değer uydurulmaz veya nominal çaptan kopyalanmaz. Eksik teknik bilgi ürün kullanımını engellemez. Üretici kodu ek bir metin alanıdır; teknik eksik ölçü sayısına katılmaz.

## Ekran ve kayıt

Ürün detayı → Planlama bölümünde Stok kartı alanları bulunur. Özellikleri kaydet ile müşteri grup kodu ve stok kartı bilgileri kaydedilir. Ar-Ge bölümünde gerçek D1 ve üretici kodu Teknik bilgileri kaydet ile kaydedilir.

Sunucu rol ve revizyon kontrolü yapar. Ar-Ge stok kartı/Planlama alanlarını, Planlama gerçek ölçü/üretici kodunu yazamaz. Mevcut dataJson içine stockCard, customerGroupCode, manufacturerCode ve technical.D1 alanları eklenir; yeni tablo/migration gerekmez. Ana grup adı sunucuda koddan çözülür. Boş grupta ad da boştur.

Mikro STOKLAR şemasından salt okunur olarak doğrulanan standart alanlar: sto_birim1_ad (10 karakter), sto_anagrup_kod (25), sto_uretici_kodu (25), sto_webe_gonderilecek_fl (bit). Grup tanımı STOK_ANA_GRUPLARI.san_kod/san_isim üzerinden okundu. Kaynak snapshot apps/api/src/stock-card-references.ts içindedir; canlı senkronizasyon değildir.

Mamul için aktarım taslağında kayıtlı birim, ana grup ve web bayrağı; üretici kodu kaydedilmişse bu değer kullanılır. Kullanıcı tanımlı alanların Mikro alan kimliklerine eşlenmesi ve gerçek API gönderimi ayrı entegrasyon aşamasıdır. Bu çalışma Mikro’ya veya web sitesine veri yayınlamaz.

## Excel

Çıktıda nominal alan **Nominal Çap / Diş Ölçüsü**, gerçek ölçü ise **D1 (Gerçek Çap Ölçüsü)** olarak ayrıdır. Stok birim/grup/web bayrağı, müşteri grup kodu ve üretici kodu da dışa aktarılır. Eski PDM ilk 41 sütunundaki veri sırası korunur; yeni fiziksel D1 ayrı sütuna eklenir.

Eksik teknik bilgi şablonu kod + sekiz ölçü olmak üzere 9 sütundur. Geri yüklemede D1 veya açık gerçek D1 başlığı teknik ölçü olarak tanınır. Eski nominal D1 başlığı fiziksel D1’e dönüştürülmez; nominal metnin ölçüye yanlış yazılması önlenir. Dolu ölçü koruma kuralı devam eder.

## Kontroller

Derleme, 20 çekirdek testi, 39 arayüz/model testi, gerçek SQL testleri, 68 sütunlu Excel dışa aktarma/yeniden okuma, HTTP ve LAN oturum/yetki kontrolleri geçti. Kontroller nominal kodun değişmemesini, rol ayrımını, ana grup adı çözümünü, eski revizyon reddini ve reçete/rota korumasını doğruladı. Gerçek D1 içe aktarma önizlemesi nominal metni yok sayarak test edildi. Pilot ürünlere deneme alanı yazılmadı. Tarayıcı görsel kontrolü yapılmadı.

Kaynak Excel dosyası okunarak incelendi; değiştirilmedi. Ekip tarayıcılarında Ctrl+F5 yapın.
