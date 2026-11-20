# Operasyon bekleme listesi

Üretim Planlama üst sekmelerindeki **Operasyon bekleme listesi**, aktif ve planlanan iş emirlerinin tamamlanmamış operasyonlarını iki bölümde gösterir. Planlama ve yönetici erişebilir; Satış Operasyon ve Ar-Ge erişemez.

- İşleme hazır: önceki aşamalardan kullanılabilir sağlam adet gelmiş veya ilk operasyon.
- Önceki operasyonu bekleyenler: kullanılabilir adet yok. Eşleşmeyen fiş ya da geçersiz miktar da kontrol gerekçesiyle bu bölümde kalır.
- Kısmi hazır iş yalnız hazır bölümünde görünür; kalan, hazır ve önceki aşamaları bekleyen adetler ayrı sütunlardadır.
- Operasyon seçimi tüm kayıtlı operasyonları içerir. Referans kartı bulunamayan açık rota kodları da seçilebilir. Operasyon, iş merkezi veya grubu, iş emri durumu, metin, termin aralığı ve gecikme filtreleri birlikte çalışır. Filtreler mevcut kullanıcıya ait oturum görünümünde korunur.
- İş emri bağlantısı mevcut iş emri formunu açar. Sayfalama yoktur; iki bölümün tabloları kendi içinde kaydırılır.

## Hesaplama

Kaynaklar: `ISEMIRLERI`, `URETIM_ROTA_PLANLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOKLAR`, operasyon ve iş merkezi tanımları. Bütün sorgular salt okunurdur. Önce tüm aşamalar okunur, sonra arayüz filtresi uygulanır; yalnız seçili operasyonu okuyarak önceki aşama bilgisi kaybedilmez.

Tamamlama fişleri rota GUID'i, iş emri ve ürün bazında eşleştirilir. Rota üzerindeki tamamlanan sayaçtan üretim uydurulmaz.

`Kalan = max(0, planlanan − sağlam tamamlanan)`

Sonraki aşamada `hazır = max(0, min(kalan, önceki aşamalardaki en düşük sağlam tamamlanan − bu aşamadaki sağlam tamamlanan − bu aşamadaki bozuk))`. Aynı safhadaki operasyonlar paralel değerlendirilir. Önceki aşamanın kapalı olması tek başına sağlam üretim sayılmaz. İlk operasyon için sıra bakımından hazır miktar kalan miktardır; malzeme ve makine uygunluğu bu ekranın hesabına dahil değildir. Planlanan iş emrinin aktifleştirilmesi ayrıca gerekir.

Kalan süre, iş emrindeki kayıtlı toplam işlem süresi / plan miktarı × kalan miktardır. Henüz başlanmamışsa kayıtlı hazırlık süresi eklenir. Bu kayıtlar mevcut reçete/rota sürelerinin iş emrine aktarılmış halidir; hesap güncel reçeteyi veya operasyon tanımındaki süreyi sonradan üzerine yazmaz. Eksik süre tahmini üretilmez. Gecikme, Mikro sunucusunun gününe göre hesaplanır.

30 saniyelik bellek önbelleği vardır; **Mikro’dan yenile** atlar. Yenileme sırasında eski hazır listesi gösterilmez. Çevrimdışı modda hazır liste hesaplanmaz. 20.000 rota veya gruplanmış fiş sınırı aşılırsa eksik sonuç gösterilmeden hata döner.

## Doğrulama

- API derlemesinden sonra `node scripts/test-operation-waiting.mjs`: ilk/kısmi/seri/paralel aşamalar, fire, iş emirleri arası ayrım, kapalı/tamamlanmış işlemler, eksik/geçersiz fiş, süre/termin, tüm filtreler, salt okuma ve yetki sınırları.
- `node scripts/test-planning-progress.mjs`: mevcut ilerleme hesabı regresyon kontrolü.
- `node scripts/test-production-navigation.mjs`: yeni sekme ve tek aktif sekme kontrolü.
- Mikro üzerinde salt okuma denemesi: 15 operasyon, 688 operasyon satırı; 292 hazır, 396 bekleyen, eşleşmeyen fiş kaynaklı kontrol gerektiren satır yok. Bunlar test anındaki sayılardır.
- Tarayıcıda gerçek Mikro okumasından alınan yerel sonuçla bölüm adetleri, Thread Grinding filtresi, arama, temizleme, ters tarih aralığı ve dar ekran kontrol edildi.
- API yeniden başlatıldıktan sonra çalışan `/api/planning/operation-waiting` uç noktası gerçek Mikro verileriyle ayrıca doğrulandı: Thread Grinding için 61 satırın 16'sı hazır, 45'i bekleyen olarak döndü. Bu kontrol hiçbir üretim kaydı oluşturmadı. Yeni kurulumda API ve arayüz güncel derlemeyle başlatılmalıdır.
