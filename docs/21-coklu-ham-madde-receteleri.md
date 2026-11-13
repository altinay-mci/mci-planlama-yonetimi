# Çoklu ham madde reçeteleri

Güncelleme: 8 Kasım 2026. Bir Blank hem birlikte tüketilen ham maddeleri hem birbirinin alternatifi olan seçenekleri içerebilir.

## Ekranda kullanım

Ürünler → **Reçetelerini oluştur** → **Blank için ham madde tüketimi** bölümünde **Ham madde satırı ekle** düğmesini kullanın. Her satırda stok kartını, gramajı ve tüketim şeklini seçin.

- **Birlikte tüketilir · Zorunlu satır:** Her üretimde tüm bu satırlar tüketilir.
- **Alternatif grup A/B/…:** Her gruptan yalnız bir seçenek tüketilir. Birbirinin yerine kullanılanları aynı gruba koyun. Bağımsız seçenek kümeleri için farklı grup kullanın.
- Her alternatif grubunda bir **varsayılan** işaretleyin. Yerel aktarım önizlemesi bu seçeneği kullanır; alternatiflerin tümünü toplam tüketime eklemez.
- Gramaj doğrudan gramdır: **100 = 100 gram = 0,1 kg**. Virgül veya noktayla ondalık girilebilir. Her alternatifin kendi gramajı vardır.

Örnek: zorunlu 100 g A + zorunlu 20 g B + alternatif grup A'da 30 g C / 40 g D. C varsayılan ise toplam 150 g, D varsayılan ise 160 g olur. C ve D birlikte tüketilmez.

**Reçeteyi güncelle/kaydet** tüm satırları birlikte kaydeder. Aynı Blank'a bağlı ürünler aynı reçeteyi görür. Birden fazla satırda aynı stok aynı grupta tekrar edemez. 1–50 satır ve en fazla 20 alternatif grup desteklenir. Her satır aktif KG ham madde kartına bağlı olmalıdır. HSS/PM etiketiyle otomatik ham madde seçimi yapılmaz; doğru kartı Planlama belirler.

## Saklama ve geçiş

ProductionRecipeLine, reçete başlığına bağlı bileşen, KG/adet miktarı, sıra, alternatif grubu ve varsayılan bilgisini tutar. Gramaj kayıtta 1000'e bölünür; geri açılırken tekrar grama çevrilir. Eski tek bileşenli Blank reçeteleri miktarları değişmeden bir zorunlu satıra aktarıldı. Eski tek satırlı API çok satırlı reçetenin üzerine yazamaz. Revision kontrolü, Planlama yetkisi, işlem kilidi, SQL transaction ve değişiklik geçmişi korunur.

Şema geçişinden önce yerel yedek/snapshot alındı. Ürünler, kartlar, mevcut başlık miktarları, rotalar ve bağlantılar karşılaştırılarak korundu. Çok satırlı/alternatif veri varken migration geri alma engellenir.

## Mikro taslağı ve sınırlar

Yerel JSON taslağında zorunlu satırlar ve her grubun varsayılanı reçete satırlarına yazılır. Diğer seçenekler recipeAlternatives alanında ayrıca korunur. Bu aşama üretim emri bazında ham madde seçimi veya stok düşümü yapmaz. Mikro'nun gerçek alternatif bileşen API alanları henüz eşlenmedi; alternativeMappingVerified=false ve connected=false döner. Gerçek gönderim en son yapılacak entegrasyon aşamasıdır.

## Doğrulama

16 frontend yardımcı testinin tamamı geçti. Ayrı SQL test veritabanında birlikte tüketim, alternatif değiştirme, gram/KG miktarları, satır sırası, kayıt/yeniden okuma, aynı Blank paylaşımı, yetki/sürüm reddi, hatalı varsayılanlar, tekrar eden satırlar ve eski API'nin koruması doğrulandı. HTTP DTO kontrolleri ve üretim derlemesi geçti. Pilot ürünlerine test reçetesi yazılmadı. Tarayıcı görsel kontrolü yapılmadı.
