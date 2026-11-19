# İş emri düzenleme ve Mikro’dan silme

## Malzeme seçimi

İlk 100 stok kaydıyla sınırlı açılır liste kaldırıldı. Yeni seçim alanı Mamul, Yarı mamul, Blank ve Ham madde filtreleri; ayrı stok kodu ve ürün adı araması; tür adetleri ve daha fazla sonuç yüklemeyi destekler. İlk açılışta mevcut tüketim satırının türü seçilir. Kod ve ad filtreleri sunucuda birlikte uygulanır. Seçilen ürün filtre değişiminde korunur; birim uyumu güncelleme sırasında tekrar doğrulanır.

## Adet ve operasyon düzenleme

İş emri detayındaki **Adet ve operasyonları düzenle** düğmesiyle adet, operasyon ekleme/kaldırma, iş merkezi ve hazırlık/işlem süreleri değiştirilebilir. Bu genel plan düzenlemesi yalnız işlem görmemiş, kilitsiz ve tek çıktılı adet iş emirlerinde kullanılır. Malzeme miktarları mevcut tüketim oranıyla ölçeklenir; hazırlık süresi bir kez uygulanır. Eski planda hazırlık/işlem ayrımı doğrulanamıyorsa kullanıcı süreleri kontrol eder.

Operasyon zinciri ve malzeme aşamaları yeni plana göre eşleştirilir. Mikro’nun iş emri/satır benzersiz indeksi nedeniyle satırlar işlem içinde geçici numaralara alınır. Çıkarılan operasyonlar plan içinde iptal edilir. Ürün kartının ana reçetesi ve ürün rotası değişmez. Tek iş emrine tamamen bağlı üretim talebinin miktarı ve eşleşmesi de değişir; paylaşılan talepler reddedilir. Miktar artışında üretim girdisi stok kontrolü yapılır. Miktar azalışı veya yalnız merkez düzenlemesi mevcut stok eksikliği nedeniyle engellenmez.

Operasyon satırındaki **İş merkezini değiştir** kısayolu, yalnız seçili bekleyen operasyonun merkezini değiştirir. Diğer operasyonların tamamlanmış olması bu tek alan değişikliğini engellemez; seçili operasyonda gerçekleşme, başlama veya kilit varsa değişiklik reddedilir. Süreler ve miktarlar değiştirilmez.

## Gerçek silme ve talep fişi

Önceki iptal işareti uygulaması yerine iş emri, rota/malzeme planı, sıfır gerçekleşmeli malzeme durum kayıtları, ilgili eşlemeler ve bağlı tek satırlı üretim talep fişi Mikro tablolarından birlikte kaldırılır. Hareket, gerçekleşmiş miktar/maliyet, rezervasyon, alt iş emri veya başka belge/iş emriyle paylaşılan talep varsa silme engellenir. İşlem öncesi tam yedek, kaynak parmak izi, seri işlem yalıtımı ve sonuç doğrulaması uygulanır.

Kullanıcının bildirdiği **MCI0000016 0001** ve bağlı **MCI 16** talebi 18.11.2026 tarihinde bu yöntemle silindi. Bağımsız okumada iş emri, talep, malzeme ve rota kayıt sayıları sıfır doğrulandı. Yedek: `.local/mikro-sql/audit/b02526c5-931c-4c49-8e41-89d733fde02a-delete-before.json`.

134 numaralı nottaki talebi koruyan iptal yöntemi bu son talep doğrultusunda değiştirilmiştir. MCI 19 talebi bu silme işlemine dahil değildir.

## Kontroller

- `test-material-search.mjs --live`: dört tür, kod/ad filtreleri ve ilk 100 kaydın ötesine erişim; salt okunur.
- `test-work-order-plan-change.mjs --live`: adet, malzeme, talep/eşleme, operasyon ekleme/kaldırma, zincir ve merkez değişiklikleri gerçek test SQL işlemi içinde doğrulanıp geri alınır.
- `test-work-order-delete.mjs --live`: tam silme gerçek test SQL işlemi içinde denenip geri alınır; canlı kayıtlar korunur.
- API/web TypeScript ve Vite derlemesi. GitHub’a gönderim yapılmaz.
