# Ürün tanıtım kartı düzenleme ve dakika/saniye girişi

9 Kasım 2026 — Uygulandı.

## Ürün tanıtım kartları

Reçete ve rota penceresindeki Blank, yarı mamul ve mamul kartlarında üç açılır alan bulunur:

- Ürün tipi: stoklanan yarı ürün/ürün, stoklanmayan ara ürün, sabit maliyetli yan ürün, ana ürüne bağlı değişken maliyetli yan ürün.
- Üretim şekli: sipariş bazında, stoğa, planlamada sorulacak.
- Fason şekli: içerde üretim, fasonda üretim, planlamada sorulacak.

Planlama bir kartı düzenleyip **Kartı kaydet** düğmesiyle kaydeder. Diğer kartı düzenlemeden önce mevcut değişiklik kaydedilir veya geri alınır. Ar-Ge yalnız görüntüler. Kod/isim ilgili ürün verilerinden gelir. Kullanıcının önceki kuralları yeni kartlarda başlangıç değeridir; bu üç alan sabit değildir. Bu karar 30 numaralı belgedeki salt gösterim açıklamasının yerini alır.

Ayarlar yerel kart/ürünün dataJson alanındaki productDefinition içinde saklanır; başka teknik veya kaynak alanlar korunur. Ayrı revizyon kontrolü, üretim bağlantısı hedef kontrolü ve denetim kaydı vardır. Aynı fiziksel Blank/yarı mamul kartına başka mamul üzerinden erişildiğinde o kartın ayarı görülür; farklı stok kartlarına yayılım yapılmaz. Yerel aktarım önizlemesinde productDefinitionDrafts bulunur. Mikro'ya gönderim ve gerçek kart güncellemesi henüz yoktur.

Alan seçenekleri ve sayısal karşılıkları [resmî Mikro URUNLER belgesinden](https://apidocs.mikro.com.tr/tablo-alan-adlari/urunler) doğrulandı: uru_tip 0–3, uru_uretimsekli 0–2, uru_fasonsekli 0–2.

## Süre girişi

Hazırlık ve adet başına işlem için yan yana dakika ve saniye alanları vardır. Birindeki değişiklik diğerini günceller. Örnek: 1,5 dakika = 90 saniye; 120 saniye = 2 dakika. Dakika girişinde virgül ve nokta kabul edilir. Kayıt birimi mevcut yapıdaki gibi tam saniyedir; dakika girişi en yakın tam saniyeye yuvarlanır ve altta açıklanır. Dakika gösterimi en fazla altı ondalık basamaktır; gösterimin kendisi kayıtlı saniyeyi değiştirmez. Boş/geçersiz giriş sıfır sayılmaz. Hazırlık bir kez uygulanır, işlem süreleri miktarla çarpılır. Eksik Blank taşlama uyarısı korunur.

## Kontroller

37 arayüz/model testi, TypeScript/üretim derlemesi, HTTP ve HTTPS/oturum/yetki kontrolleri geçti. İzole MciProductTest veritabanında üç kart alanının kaydet/aç davranışı, yetkisiz/yanlış hedef/eski revizyon reddi, teknik kaynak verisinin ve rotaların korunması doğrulandı. Pilot/Mikro kayıtlarında deneme değişikliği yapılmadı. Şema geçişi gerekmedi. Tarayıcı görsel kontrolü yapılmadı.

Ekip tarayıcılarında Ctrl+F5 ile yenileyin. Mevcut kayıtlara toplu değer ataması yapılmaz.
