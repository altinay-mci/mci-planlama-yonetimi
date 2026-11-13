# Ürün listesinden tekli/toplu Mikro güncellemesi ve manuel adlar

10 Kasım 2026. Bu kararlar 48 numaralı belgedeki yalnız-yeni-ürün kısıtını değiştirir.

Kullanıcının son kararıyla uygulamanın görünen adı **MCi Planlama Yönetimi** oldu. Tarayıcı başlığı/açıklaması, sol menü başlığı, üst gezinti, alt bilgi ve ekip giriş ekranına uygulandı. Yerel proje dizini ve SQL veritabanı adları değişmedi. Yeni başlık hem yerel sunucuda hem HTTPS ekip girişinde HTTP üzerinden doğrulandı.

- Listenin en solunda seçim kutuları ve her ürün için **Mikro’ya aktar / güncelle** düğmesi bulunur. Üstteki düğme seçilen en fazla 20 ürünü birlikte açar. Seçimler sayfalar ve filtreler arasında korunur; temizleme düğmesi vardır. Soldaki seçim ve aktarım sütunları yatay kaydırmada görünür kalır.
- Yeni ve Mikro’dan gelmiş ürünler aynı akışta kullanılabilir. Mevcut kayıt farklıysa güncelleme olarak önizlenir; artık otomatik çakışma sayılmaz. Hedef yine yalnız SBACNC_TEST / MikroDesktop_SBACNC_TEST’tir.
- Ürün detayındaki Türkçe ve İngilizce adlar Planlama tarafından elle düzenlenebilir. Türkçe ad boş olamaz ve 127 karakteri aşamaz. İngilizce stok adı en fazla 127, standart üründeki İngilizce kullanıcı alanı 120 karakterdir. Kaydedilmemiş değişiklik varken Mikro düğmesi önce kaydetmeyi ister.
- Manuel adlar teknik ölçü/özellik güncellemesinde korunur. Kod, teknik ölçüler ve üretim bağlantıları yalnız ad değişikliğinden etkilenmez. Ar-Ge ürün adını değiştiremez. SQL kayıt sürümü ve değişiklik geçmişi korunur.
- Kaynak ürünlerde yalnız yerelde değişmiş stok ve kullanıcı alanları gönderilir. Kaynak kısa isim/sipariş gösterimi yeniden türetilmez; nominal kaynak D1, boş gerçek D1 nedeniyle silinmez. Sayısal ölçünün virgül/nokta gösterimi değişiklik sayılmaz.
- Kaynak reçete/rota çalışma sürümü 1 ise değiştirilmez. Yerelde kaydedilmiş sürüm 2+ reçete/rota güncellemeye alınır; eksik merkez/süre ve desteklenmeyen alternatif/sarf eşlemeleri bildirilir. Kaynakta olmayan tanıtım kartına otomatik varsayılan gönderilmez; yerel tanıtım seçimi yapılmışsa oluşturulur.
- Ortak Blank/yarı mamul kartlarında değişiklik diğer bağlı mamulleri de etkiler. Önizleme ilgili kartları ortak olarak işaretler. Stok ve tanıtım kartı güncellemeleri mevcut GUID ile yapılır; reçete/rota satırları GUID korunarak güncellenir. Yeni satırlar eklenir, yerelde kaldırılan yönetilen satırlar önizlemede `SATIR_SIL` olarak gösterilir. Diğer reçete cinsleri/tanım kodları ve modellenmemiş sütunlar korunur.
- Güncelleme API `KayitKaydetV2` üzerinden yapılır: stok tablo 13, ürün 63, reçete 18, rota 138. SQL ile yazılmaz. Gönderilecek alanların önce/sonra değerleri gösterilir. Hedef kayıt önizlemeden sonra değişirse gönderim durur; başarılı yazmalar geri okunur. Günlükler önceki değerleri ve gönderilen alanları da saklar; kimlik bilgilerini içermez.

## Doğrulama

- API ve web derlemesi geçti.
- İzole MciProductTest veritabanında 29 test grubu geçti; manuel TR/EN adları, kaynak 181 kodunu koruma, teknik güncelleme ve özellik değişikliğinde manuel adı koruma dahil. Pilot ve Mikro verileri değiştirilmedi.
- Sahte HTTP aktarım testlerinde GUID ile stok/reçete/rota güncellemesi, modellenmeyen alanları koruma, satır ekleme/silme planı, hedefte eşzamanlı değişikliği reddetme, kaynak ürün seçimi ve değişmemiş kaynak rota koruması geçti. DPAPI/test hedefi/rol/ayar kilidi testleri geçti.
- 40 arayüz modeli ve LAN oturum/rol/CSRF testleri geçti. Tarayıcı üzerinden görsel QA yapılmadı.
- Gerçek Mikro üzerinde yalnız okuma ile `180747132080005` kaynak ürününün seçilebildiği ve mevcut teknik ölçü değişikliklerinin güncelleme olarak önizlendiği doğrulandı. Bu geliştirme sırasında kullanıcı ürünleri Mikro’da güncellenmedi.

Resmî başvurular: [KayitKaydetV2 ekleme/güncelleme/silme](https://apidocs.mikro.com.tr/apis/kayit-kaydet/paths/~1api~1apimethods~1kayitkaydetv2/post), [reçete tablo 18](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_receteleri), [rota tablo 138](https://apidocs.mikro.com.tr/tablo-alan-adlari/urun_rotalari).
