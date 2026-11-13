# Ürün tanıtım kartı varsayılanları

9 Kasım 2026. Kullanıcı kuralları kesinleştirdi.

| Alan | Blank | Yarı mamul | Mamul |
| --- | --- | --- | --- |
| Kod ve isim | Mevcut kart verisi | Mevcut kart verisi | Mevcut ürün verisi |
| Ürün tipi | Stoklanan Yarı Ürün veya Ürün | Aynı | Aynı |
| Üretim şekli | Stoğa üretim | Planlamada sorulacak | Sipariş bazında üretim |
| Fason şekli | İçerde üretiliyor | Aynı | Aynı |

Resmî Mikro URUNLER alan eşlemesi: uru_tip=0, uru_fasonsekli=0. uru_uretimsekli Blank=1, yarı mamul=2, mamul=0. İleride yarı mamuller topluca stoğa üretime çevrilecek; bu değişiklik şimdi yapılmadı.

Reçete ve rota penceresinde **Ürün tanıtım kartı taslakları** açılır bölümünde bu bilgiler gösterilir. Bu yerel taslaktır; Mikro'da stok/URUNLER kartı oluşturulmaz. Henüz kullanıcı tarafından belirlenmeyen maliyet, depo, sorumluluk merkezi, fire veya diğer alanlara varsayılan atanmadı. Gerçek URUNLER API desteği/eşleme ve aktarım en son entegrasyon aşamasıdır.

M08 HTTP kontrolünde üç aşamanın 1/2/0 üretim şekli ve 0 ürün/fason tipleri doğrulandı. Kaynak: https://apidocs.mikro.com.tr/tablo-alan-adlari/urunler .
