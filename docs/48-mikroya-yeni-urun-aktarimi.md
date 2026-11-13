# Yeni ürünleri Mikro test firmasına aktarma

10 Kasım 2026. Kullanıcı kararı: otomatik gönderim yerine ürün ekranındaki **Mikro’ya aktar** düğmesi kullanılır. Stok kartı, ürün tanıtım kartı, reçete ve rota birlikte gönderilir. Ayrı Mikro aktarım kontrolü sayfası ve reçete ekranındaki eski taslak kontrol sekmesi kaldırıldı. PDM kod kontrol raporu korunur.

## Kullanım

1. Planlama rolüyle yeni ürünü oluşturun; üretim kartlarını, hammadde reçetesini, üç aşamanın rotalarını ve ürün tanıtım kartı seçimlerini kaydedin.
2. Ürün ayrıntısındaki **Mikro’ya aktar** düğmesini kullanın. Ürün listesindeki **Mikro’ya ürünleri aktar** düğmesi en fazla 20 yeni aktif ürünün seçilmesine de izin verir.
3. **Mikro’da kontrol et ve önizle** ile hedef kayıtları ve gönderilecek alanları görün. Eksikler/çelişkiler varsa önce düzeltin.
4. **SBACNC_TEST’e aktar** ile gönderimi başlatın. Her kayıt Mikro’dan geri okunur; sonuç pencerede gösterilir.

Yeni ürün oluşturulduğu anda boş reçete/rota gönderilmez. Ar-Ge’nin bütün teknik ölçülerinin tamamlanması zorunlu değildir. Özel ürünlerde kullanıcı tanımlı alanlar gönderilmez; standartlarda alan adları/uzunlukları hedef şemaya karşı denetlenir. Nominal çap gerçek D1 yerine yazılmaz.

## Kapsam ve koruma

- Hedef firma kesinlikle `SBACNC_TEST`, veritabanı kesinlikle `MikroDesktop_SBACNC_TEST` olmalıdır. Her oturumda `DB_NAME()` salt okunur sorgusuyla kontrol edilir.
- DPAPI ile saklanan bağlantı bilgileri yalnız sunucuda çözülür. Tarayıcıya, hata yanıtlarına ve aktarım günlüklerine şifre/API anahtarı yazılmaz. Ayar kaydı/testi ile aktarım aynı anda çalışmaz.
- `StokKaydetV2`, tablo 63 için `KayitKaydetV2`, `UrunReceteKaydetV2`, `UrunRotaKaydetV2` kullanılır; SQL üzerinden veri yazılmaz. Süreler saniye; hazırlık ve adet başına işlem ayrı alanlardır.
- Mikro’dan ithal edilmiş ürünler yeni ürün seçimine girmez. Aynı hedef kayıt tekrar oluşturulmaz. Mevcut farklı kayıtlar otomatik değiştirilmez. Seçilmiş kaynak Blank/yarı mamul kartları, tanıtım kartı/reçete/rotasıyla mevcut olarak kullanılır ve değiştirilmez; hedefte eksikse bildirilir. Hammadde kartı hedefte mevcut ve kg birimli olmalıdır.
- Önizleme 15 dakika geçerli; ayarlar veya yerel ürün/reçete/rota değişirse yeniden önizleme gerekir. İşler arka planda tek sıra çalışır; pencere kapanınca devam eder. Aynı tarayıcı sekmesinde pencere yeniden açılınca son iş gösterilir.
- API işlemleri tek bir dağıtık transaction değildir. Bir hata olursa önce tamamlanmış kartlar hedefte kalabilir. Belirsiz yanıtlar otomatik tekrar edilmez. Yeni önizleme hedefi okuyup doğrular; aynı kayıtları yeniden açmaz. Sunucu yeniden başlamışsa eski iş kesildi olarak gösterilir.
- Günlükler `.local/mikro-api/transfers/<iş-kimliği>.json` altında hedef, zaman, kayıt türü/kodu ve doğrulama sonucunu saklar.

**Henüz desteklenmeyen tam aktarım durumları:** alternatif hammadde grupları ve operasyona bağlı sarf malzemelerinin Mikro alan eşlemesi. Bunlar tespit edildiğinde bütün aktarım öncesinde durdurulur; sessizce atlanmaz. Kaynak süre detaylarının çözülmediği yerel rotalar da doğrulama ister.

## Doğrulama

- `pnpm build` geçti.
- `node scripts/test-mikro-transfer.mjs`: sahte veri/HTTP ile tam stok–tanıtım–reçete–rota akışı, hazırlık/işlem saniyeleri, geri okuma, yeniden gönderimde çoğaltmama, farklı kayıt, kısmi hata, değişmiş önizleme, kaynak ürün hariç tutma; DPAPI, test hedefi kilidi, yetki, ayar kilidi ve gizli bilgi koruması geçti. Bu test gerçek Mikro’ya yazmaz.
- Mevcut bağlantı/DPAPI testleri ve 40 arayüz model testi geçti. LAN oturum/rol/CSRF testleri de uygulanır.
- Gerçek API üzerinde yalnız salt okunur önizleme yapıldı: `4699931189` için ilk kontrolde 13 kayıt işlemiyle tam aktarım hazır; `180647061040008` için eksik reçete/rota bildirildi. Kullanıcının yeni ürünleri bu geliştirme sırasında Mikro’ya gönderilmedi.
- Tarayıcı üzerinden görsel doğrulama yapılmadı. Yerel `127.0.0.1:5173` HTTP 200 ve API `status=ok` doğrulandı; ekip sunucusu `https://192.168.1.120:8443` başlatıldı.
