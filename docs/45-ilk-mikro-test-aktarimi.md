# İlk tam Mikro test aktarımı — 9752283039

10 Kasım 2026

## Sonuç

192.168.1.184:8094 API sunucusunda SBACNC_TEST firma koduyla gerçek hedef veritabanı MikroDesktop_SBACNC_TEST doğrulandı. Planlama rotayı tamamladıktan sonra aşağıdaki kayıtlar API ile açıldı; aynı API üzerinden SQL SELECT ile geri okunarak alan bazında doğrulandı.

| Aşama | Stok kodu | Stok cinsi | Üretim şekli |
| --- | --- | --- | --- |
| Blank | 9752283039-BL | 3 — Yarı mamul | Stoğa üretim |
| Yarı mamul | 9752283039-YM | 3 — Yarı mamul | Planlamada sorulacak |
| Mamul | 9752283039 | 4 — Mamul | Sipariş bazında üretim |

Üç stok kartı ADET biriminde; üç ürün tanıtım kartında ürün tipi Stoklanan Yarı Ürün veya Ürün, fason şekli İçerde Üretim olarak doğrulandı. Diğer tanıtım kartı değerleri uygulamadaki kayıt/defaultlarla aynı gönderildi.

## Reçete

| Çıktı (1 adet) | Tüketim | Miktar |
| --- | --- | --- |
| 9752283039-BL | B-S705-Ø4,7 | 0,01 kg = 10 g |
| 9752283039-YM | 9752283039-BL | 1 adet |
| 9752283039 | 9752283039-YM | 1 adet |

Mevcut ham madde kartı yeniden oluşturulmadı ve değiştirilmedi. Bu ürünün reçetesindeki tek seçenekli alternatif grubu, seçili ana tüketim satırıyla aktarıldı. Birden fazla alternatif ve operasyon sarfı ilk aktarım betiğinde engellenir; bunlara ait genel entegrasyon henüz tamamlanmadı.

## Rota

| Kart | Operasyon | İş merkezi grubu | Hazırlık (sn) | İşlem (sn/adet) |
| --- | --- | --- | --- | --- |
| Blank | FG | T | 1 | 60 |
| Yarı mamul | FG | TP01 | 60 | 60 |
| Mamul | HT | T | 60 | 60 |

Bu seçimler Planlama'nın deneme kayıtlarıdır; fiziksel üretim doğruluğu için değiştirilmedi. Rota süre kaynağı 1 — Rotada verilen değerleri kullan, üretim miktarı 1 olarak gönderildi. API'nin sakladığı süre değerleri geri okumada eşleşti. Mikro arayüzünde süre gösteriminin ve üretim kullanımının Planlama tarafından kontrolü sonraki kullanıcı kabulüdür.

## API uçları ve güvence

- Stok: StokKaydetV2.
- Ürün tanıtım kartı: KayitKaydetV2, tablo 63 URUNLER, kayıt tipi 0.
- Reçete: UrunReceteKaydetV2.
- Rota: UrunRotaKaydetV2.
- Doğrulama: SqlVeriOkuV2; yalnız SELECT sorguları.

Test betiği scripts/transfer-special-product-test.mjs yalnız bu ürün ve SBACNC_TEST hedefine sabitlenmiştir. Önce/sonra görüntüleri ve gizli bilgilerden arındırılmış işlem günlüğü .local/mikro-api/transfer-9752283039-1794331097050 altında tutulur. Ham şifre, API anahtarı ve günlük MD5 kaydedilmez. Yerel ürün/reçete/rota değişirse aktarım durur. Farklı mevcut hedef kayıtların üzerine otomatik yazılmaz. Tekrar ön kontrolde yeni açılacak stok sayısı 0 bulundu ve mevcut alanlar eşleşti. Bu ilk kontrollü deneme, uygulamada genel bir aktarım düğmesini etkinleştirmez.

Doğrulanmış aktarım yerel ürün geçmişine MIKRO_TEST_TRANSFER_VERIFIED olarak kaydedildi. Ürün özellikleri/sürümü değiştirilmedi. Canlı firma kullanılmadı.

## Kullanıcı tanımlı alanlar — son karar

Kullanıcı özel ürünlerde kullanıcı tanımlı alanların doldurulmayacağını netleştirdi. İnceleme sırasında mamul kartına eklenmiş olan 24 STOKLAR_USER alanı API ile temizlendi ve tekrar okuma ile doğrulandı. scripts/mikro-user-fields-model.mjs özel üründe boş nesne döndürür. Özel ürünün mamul, yarı mamul ve Blank kullanıcı alanları boş kalır. Standart ürün kullanıcı alanı eşlemesi ayrı konudur; özel ürün müşterisi bu tabloya aktarılmayacak.

Temizleme kanıtı: .local/mikro-api/user-fields-cleared.json. Stok kartının diğer sütunları, ürün tanıtım kartları, reçeteler ve rotalar korunmuştur.

## Testler

- Tam derleme ve izole SQL testleri geçti.
- Aktarım modelinde hedef kapsamı, stok cinsleri, gram/kg miktarı, süreler, boş rota ve desteklenmeyen sarf kontrolleri doğrulandı.
- Gerçek API dönüşleri ve son hedef kayıtlar doğrulandı.
- Özel üründe kullanıcı alanı aktarımının boş olması, standart üründe kısa kodun baştaki sıfırının korunması ve gerçek D1 eşlemesi test edildi.

## Resmî kaynaklar

- https://apidocs.mikro.com.tr/apis/stok
- https://apidocs.mikro.com.tr/apis/urun-recete
- https://apidocs.mikro.com.tr/apis/urun-rota
- https://apidocs.mikro.com.tr/apis/kayit-kaydet/paths/~1api~1apimethods~1kayitkaydetv2/post
- https://apidocs.mikro.com.tr/tablo-alan-adlari/urunler
- https://apidocs.mikro.com.tr/tablo-alan-adlari/stoklar

## Sonraki işlem — deneme kayıtları silindi
Kullanıcının 10 Kasım 2026 talebiyle bu rapordaki üç kart ve bağlı veriler SBACNC_TEST firmasından kaldırıldı; yazılımdaki tüm örnek ürünler temizlendi. Bu belge geçmişte başarıyla yapılan testi kaydeder. Güncel sonuç: [46-deneme-urunlerinin-temizlenmesi.md](46-deneme-urunlerinin-temizlenmesi.md).
