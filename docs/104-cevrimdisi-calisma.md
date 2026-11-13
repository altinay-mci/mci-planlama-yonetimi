# Mikro bağlantısı olmadan çalışma

13.11.2026 — Mikro bağlantısından bağımsız yerel çalışma ve bekleyen işlem listesi eklendi.

## Kullanım

“Bekleyen Mikro işlemleri” ekranından çevrimdışı mod seçilir. Bu mod uygulamanın kendi sunucusunun/yerel SQL veritabanının durması anlamına gelmez; uygulama açık kalmalıdır. Ürün kartları, algoritmalar, yerel reçete/rota ve teknik bilgiler mevcut yerel kayıt sistemiyle düzenlenir.

Mikro’ya yapılacak işlemler yerel kalıcı taslak olarak saklanır:

- Yeni iş emri: miktar, tarihler, Planlama notu ve varsa ihtiyaçsız üretim onayı.
- Ürün kartı / reçete / rota aktarım isteği (1–20 ürün). Aktarımda güncel yerel değişiklikler önizlenir.
- Operasyon tamamlama fişinde üretim/fire düzeltmesi ve iş emri hammadde değişikliği.
- İş emri kapatma isteği; mevcut üretim bildirimi değiştirilmez.

Taslak kaydetmek Mikro’da talep, iş emri, fiş veya stok hareketi oluşturmaz. Taslaklar tarayıcı yerine uygulama sunucusunda `.local/offline/outbox` altında tutulur; sayfa yenileme ve yeniden başlatmada korunur. İptal edilenler geçmiş kayıt olarak kalır.

## Verilerin görüntülenmesi

Başarılı çevrimiçi ekran okumaları hedef bağlantı ayarlarına ve sorguya göre `.local/offline/cache` altında saklanır. Çevrimdışı modda yalnız bu kopyalar gösterilir. Daha önce okunmamış iş emri/fiş/satış detayları uydurulmaz; yerel kopya bulunmadığı belirtilir. PDF çıktısı daha önce indirilmiş aynı formun kopyası varsa kullanılabilir.

Mevcut ilk planlama kopyası `.local/planning/last-read.json` dosyasından, firma ve ayar sürümü eşleştiğinde okunabilir. Yeni tam okumalar da kalıcı saklanır. İlk kopyada beklenen girişler bulunmuyorsa yeni hesaplama için eksik girişler varsayılmaz; eski sonuçlar veri tarihiyle gösterilir. Modun açık olduğu tüm ekranlarda verilerin güncel olmayabileceği belirtilir. Çevrimdışı stoklar gerçek üretim onayı değildir.

## Bağlantı geldiğinde

1. Çevrimiçi moda geçilir; otomatik gönderim yapılmaz.
2. Her taslak için “Mikro’da kontrol et” seçilir. Yeni önizleme ve mevcut stok, ihtiyaç, reçete/rota, tüketim/kilit kontrolleri çalışır.
3. Fiş/malzeme değişikliğinde eski alanlar Mikro’daki güncel satırla uyuşmazsa aktarım durur. Kapatmada tamamlanan miktar değişmişse yeni kontrol gerekir. Hedef bağlantı ayarları değişmişse eski hedefin taslağı gönderilmez.
4. Kullanıcı önizlemeyi inceleyip “Onayla · Mikro’ya gönder” seçer. Mevcut güncelleme servislerinin kaynak/fingerprint denetimleri korunur.
5. İş emri ve ürün aktarımı arka planda ilerler; “Sonucu kontrol et” ile durum doğrulanır. Sonucu belirsiz yazma işlemi otomatik tekrar gönderilmez.

Mikro/API ve doğrudan SQL yazma yolları çevrimdışı modda engellenir. Yerel taslaklar canlı stok/bakiye/iş emri durumuna eklenmez.

## Doğrulama

API/frontend derlemesi; çevrimdışı gönderim engeli, Planlama yetkisi, mükerrer taslak/gönderim, ayrı kontrol/onay, hedef ayrımı, satır çakışması, belirsiz sonuç ve iptal testleri. Gerçek Mikro bağlantısı olmadan yapılan testler Mikro’ya veri yazmaz.

## Eski kopya ekran uyumluluğu — 13.11.2026

İlk yerel kopyada items listesi yalnız kod/ad/tür/minimum metadatası içeriyordu. Stok, birim ve reçete yalnız ihtiyaç satırlarında vardı. Sipariş ekranı eksik stok değerinde toLocaleString çağırarak çöküyordu. Ekrana yüklerken detaylar kod bazında mevcut ihtiyaç satırlarından tamamlanır; bilinmeyen stok null/“—” kalır ve eksik tanımlar işaretlenir. Eksik üst seviye beklenen giriş listesi boş kabul edilip yeniden hesap yapılmaz. Blank görünümünde yalnız stok detayı bilinen kayıtlar hesaplanır; satırdaki mevcut beklenen kaynaklar kullanılır. Kaynak dosya değiştirilmez. Gerçek 18.811 ürün / 210 sipariş kopyasıyla eksik stok ve statü/bağlantı işlemleri regresyon testi eklendi.
