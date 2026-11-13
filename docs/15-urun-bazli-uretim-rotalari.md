# Ürün bazlı üretim rotaları

8 Kasım 2026. Kullanıcı, mevcut ürünün reçete penceresine üretim rotaları eklenmesini istedi. Ayrı menü açılmadı; ürün listesindeki **Reçetelerini oluştur** düğmesi başlangıç noktasıdır.

## Kullanım ve kapsam

1. Ürünün reçete penceresini açın. Üretim bağlantıları yoksa önce **Bu ürünün reçetelerini oluştur** düğmesini kullanın.
2. **Üretim rotası** bölümünde Blank, yarı mamul veya mamul aşamasını seçin.
3. **Operasyon ekle** ile operasyon kodu, açıklaması, iş merkezi kodu, hazırlık süresi ve işlem süresi girin. Operasyon/iş merkezi kodları hedef Mikro’daki kodlarla eşlenecektir; şu anda Mikro’dan otomatik liste çekilmez.
4. Yukarı/aşağı düğmeleriyle operasyon sırasını değiştirin. Gereksiz satırları kaldırın ve **Rotayı kaydet** düğmesine basın.
5. Kaydedilmemiş rota varken aşama değiştirme ve Mikro kontrolü kapalıdır. Kaydedin veya **Değişiklikleri geri al** düğmesini kullanın.
6. **Bu ürünün Mikro aktarımını kontrol et** ile malzeme reçetelerine ek olarak rota sayısını ve rota taslaklarını inceleyip paketi indirin.

Süre birimi uygulamada **saniye**: hazırlık sabit operasyon hazırlığı, işlem süresi 1 adet içindir. Negatif, kesirli, boş veya 32 bit tamsayı sınırını aşan süre kabul edilmez. Sıfır süre girilebilir. Bir rotada en fazla 100 satır vardır; aynı operasyonun farklı sıralarda tekrar edilmesine izin verilir.

Operasyon kodu ve iş merkezi kodu zorunlu, en fazla 25 karakter; açıklama isteğe bağlı, en fazla 80 karakterdir. Otomatik operasyon listesi veya kaplama adımı doldurulmaz. Kaplamasız mamul de kendi rotasını kullanıcı ihtiyacına göre alır; kaplama zorlanmaz. Rotanın boş bırakılması malzeme reçetesini geçersiz kılmaz; tüm satırları kaldırıp kaydetmek rotayı boşaltır.

## Ortak kartlar ve yetkiler

- Blank rotası Blank kartına; yarı mamul rotası yarı mamul kartına; mamul rotası seçili mamul Product kaydına aittir.
- Ortak Blank/yarı mamul kullanan mamuller aynı fiziksel kartın rotasını paylaşır. Ekranda kaç mamulün etkilendiği gösterilir. Bir mamulden yapılan ortak rota değişikliği diğerlerinde de görünür.
- Mamul rotaları birbirinden bağımsızdır. Bir kaplamanın mamul rotası diğer kaplamalara otomatik kopyalanmaz.
- Kullanıcının kesin kararıyla reçete/rota tanımlama, düzenleme ve satır kaldırma tamamen Planlama personelindedir; Ar-Ge görüntüler. Gerçek kimlik doğrulaması henüz sonraki sunucu aşamasındadır.

## Veri modeli ve tutarlılık

`ProductionRoutes1794000004000` migration’ı `ProductionRoute` tablosunu ekler. Var olan ürün/kart/reçete satırları değiştirilmez.

| Alan | Anlam |
| --- | --- |
| id | UUID |
| outputCardId / outputProductId | Tam olarak biri doludur; Blank/yarı mamul kartına veya mamule yabancı anahtar |
| stepsJson | Sıralı operasyon listesi; operationCode, description, workCenterCode, setupSeconds, runSeconds |
| revision | Kaydın eşzamanlı düzenleme sürümü |
| updatedAt | Son değişiklik zamanı |

Her çıktı için tek rota vardır; filtreli benzersiz indekslerle SQL’de korunur. Sıra JSON dizisindeki konumdur. Rota yazımı ürünlerle aynı SQL uygulama kilidini kullanır. Kaydetme sırasında rota revision, mamul revision ve hedef kart UUID’si kontrol edilir. Başka kullanıcı kaydı veya ürün bağlantısını değiştirmişse 409 döner; eski ekran yeni kaydı ezmez. `PRODUCTION_ROUTE_SAVED` audit kaydı önceki/yeni operasyonları ve ortak mamul sayısını tutar.

Mamul kodlama özellikleri/kodu değiştirilip üretim bağlantısı geçersizleştirilirse, kendi mamul rotası da önceki reçete/bağlantı gibi audit ile kaldırılır. Eski ortak Blank/yarı mamul kartlarının rotaları korunur. Yeni bağlantıya eski mamul rotası sessizce kopyalanmaz. Mamul silindiğinde yalnız kendi rotası kaldırılır; ortak kart rotaları korunur.

API:

- `GET /api/production/products/:id/routes/:stage` — stage: blank/semi/finished.
- `POST /api/production/route` — productId, stage, targetId, productRevision, revision, steps.
- Mevcut `POST /api/production/transfer-plan` cevabı rota taslaklarını da içerir.

## Mikro eşlemesi ve açık sınırlar

[Ürün rota alanları](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari), ürün kodu, rota türü, satır/rota kimliği, bağlı rota, operasyon, iş merkezi, açıklama ve süre alanlarını tanımlar. [UrunRotaKaydetV2](https://apidocs.mikro.com.tr/apis/urun-rota) ürün rota kayıt işlemidir.

Yerel aktarım paketi şunları içerir:

- `routeDrafts`: stok kodu, aşama ve saniye cinsinden tüm yerel operasyon bilgileri.
- `routeRequestDraft.Mikro.evraklar[].satirlar[]`: ürün kodu, asıl rota türü (0), sıfırdan başlayan satır no, 1’den başlayan ID, sonraki operasyona bağlı ID (son adım 0), operasyon/iş merkezi/açıklama alanları için **taslak** eşleme. Ortak kartlar pakette tekrar edilmez.
- `routeMappingVerified:false` ve `routeNotice`: doğrulanması gereken hususlar.

**Mikro belgesinde sürelerin sayısal birimi açık değildir.** Uygulamadaki saniyeler Mikro süre alanlarına tahmin edilerek yazılmaz; yerel `routeDrafts` içinde korunur. Bağlı rota ID yönü/sonlandırılması, satır numarası başlangıcı ve operasyon/iş merkezi kartlarının varlığı da hedef sürüm/test firmasında doğrulanacaktır. Bu nedenle `routeRequestDraft` doğrudan gönderime hazır API isteği olarak kullanılmamalıdır.

Önceki `ready` değeri malzeme/stok ön kontrolünün sonucudur; Mikro rota uyumluluğu onayı değildir. Gerçek ağ gönderimi, rota üzerine yazma/silme eşlemesi, alternatif rotalar, iş merkezi grupları, maliyet, iş emri ve operasyon gerçekleşmesi bu değişiklik kapsamında uygulanmadı. Mevcut Mikro verisi okunmadı veya değiştirilmedi.

## Doğrulama ve sonraki aşama

- API/web TypeScript ve Vite derlemesi kontrol edildi.
- Ayrı MciProductTest’te ortak Blank rotası, ortak yarı mamul rotası, mamule özel rota, sıra değişikliği, tekrar kaydetmede sürüm kontrolü, yanlış hedef/mamul revision ve Ar-Ge yazma yasağı doğrulandı.
- Mikro önizleme testinde iki mamulün ortak rotaları tek kez listelendi; süre alanlarının Mikro istek taslağına tahminen yazılmadığı kontrol edildi.
- Mamul değişikliği ve silmede mamul rotası temizliği/ortak rotaların korunması test edildi.
- HTTP kontrolleri UUID/aşama/negatif-kesirli süre/rol doğrulamasını kapsar; pilot verisine rota eklemez.
- Görsel tarayıcı doğrulaması yapılmadı. Gerçek operasyon kodları/sırası kullanıcı tarafından birkaç ürün üzerinde denenmeli.

Sonraki entegrasyon adımı: test firmasında Mikro operasyon/iş merkezi kodlarını eşleme, süre birimi ve rota bağlantı yönünü doğrulama, tek rota kayıt/okuma karşılaştırması, sonra kontrollü güncelleme/silme davranışını kesinleştirme. Canlı yazım bundan sonra ele alınacak.

## Mamul rotasının kapsamı ve eski yanıt koruması

8 Kasım — kullanıcı mamul rotalarının ortak göründüğünü bildirdi. Salt okunur kontrolde BF 180667021080008 için 1 operasyon/revision 1, TiN 180667121080008 için boş rota/revision 0 ve farklı mamul hedef UUID’leri görüldü. Bu bulgu fiziksel mamul kaydının paylaşıldığını doğrulamadı. Ekranda seçili aşama ve kayıt hedefi belirginleştirildi: “Mamul rotasını düzenliyorsunuz”, mamule özel kapsam açıklaması ve “Mamul rotasını kaydet” düğmesi. Geç gelen önceki ürün/aşama yanıtları istek sürümüyle yok sayılır; eşleşmeyen ürün/aşama verisi gösterilmez/kaydedilmez. Kullanıcı rotaları taşınmadı veya değiştirilmedi.

Yeni regresyon kontrolleri BF ve TiN mamullerine farklı operasyon/merkez kaydı, TiN rotasını boşaltırken BF rotasının korunması, yanlış mamul hedefinin reddi ve önizlemede iki mamul rotasının ayrı kalmasını kapsar. Blank/yarı mamul ortaklığı devam eder.
