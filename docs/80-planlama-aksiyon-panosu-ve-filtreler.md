# Planlama aksiyon panosu bildirimler ve durum filtreleri

12 Kasım 2026

## Onaylanan kapsam

Ayrı Planlama aksiyon panosu yalnız görüntüleme içindir. İncele / Planla, İşleme al, iş emri açma veya benzer işlem düğmesi eklenmedi. İş emri işlemleri mevcut Siparişten üretim planlama ekranından yapılır. Panoda yalnız veri yenileme ve görünüm filtreleri vardır.

Üç yan yana sütun: Fason iş emri açılacaklar, Yarı mamul iş emri açılacaklar, Blank iş emri açılacaklar. Aynı ürün tek satırda birleştirilir; tüm bağlı sipariş/müşteriler açılır detayda korunur. Önerilen miktar, net ihtiyaç, minimum miktar, stok, beklenen giriş, alt malzeme kontrolleri, en erken termin ve gecikme görünür. Fiziksel alt stoklar yeterliyse İş emri açılabilir; beklenen girişe dayanıyorsa Malzeme bekliyor; eksik tanım varsa Kontrol gerekli gösterilir. Stok kaynağı halen Mikro stok toplamıdır; BiWMS bağlantısı tamamlanmış sayılmaz.

## Saatli kontroller

Sunucu 30 saniyede bir İstanbul saatini kontrol eder. Günlük 08:00, 12:00, 15:00 kontrollerinde Mikro salt okunur yenilenir, ihtiyaç hesabı çalışır, pano ve bildirim kalıcı saklanır. Sunucu çalışıyor olmalıdır. Kapalı kalıp sonradan açılırsa o günün en son geçmiş kontrolü güncel veriyle yapılır; tarihi hesap uydurulmaz. Gecikme 2 dakikayı aşıyorsa bildirim Gecikmeli kontrol olarak etiketlenir. Bugünkü tamamlanmış kontrol yeniden çalıştırılmaz. Yeniden başlatma sonrası kayıtlar korunur.

Mikro hatasında önceki başarılı pano korunur, tarih değiştirilmez, hata bildirimi çıkar; aynı kontrol en fazla 3 deneme ve 1 dakika bekleme ile yeniden denenir. Bir sonraki planlı saatte yeni kontrol mümkündür. Manuel yenileme zamanlı bildirim oluşturmaz. Kontroller Mikro’ya iş emri/rezervasyon yazmaz.

Bildirimler üst çan, okunmamış sayaç ve ekran bildirimiyle gösterilir. Tarayıcı kapalıyken sunucuda birikir. Pano açılınca ilgili bildirimler okundu olur. LAN’da oturum açmış kullanıcı adı güvenilir proxy tarafından API’ye iletilir; okunma hesabı kullanıcı bazındadır. Yerel pilotsuz hesap olmadığı için localhost ortak local-planlama kimliği kullanır. Son 200 bildirim saklanır, ekranda son 30 görünür. Durum .local/planning-actions/state.json içinde geçici dosya + atomic rename ile saklanır; SQL veya ERP tablosuna yazılmaz. Bu dosya da uygulama yedeklerine dahil edilmelidir.

## Sipariş filtreleri

Açık sipariş kartı tümünü, üretim önerisi kartı üretim gereken ürünlere bağlı siparişleri, kontrol kartı veri kontrolüne bağlı siparişleri filtreler. Üretim önerisi sayısı ürün sayısıdır; filtrelenmiş sipariş sayısı farklı olabilir. Filtrelenmiş/toplam sipariş sayısı ayrıca gösterilir.

Durumlar: Karşılanıyor, Üst aşama karşılanıyor, İş emri önerisi, Açılması gereken iş emri, Açık iş emri var, Fason iş emri var, Kontrol gerekli. Mamul/yarı mamul/Blank aşaması, termin ve sipariş tarihi aralıkları, müşteri/sipariş/bağlı ürün araması ve gecikenler birlikte kullanılabilir. Filtreleri temizle tümünü sıfırlar. Hesap tam sipariş kümesinde yapılır; filtreler stok dağıtımını değiştirmez. Durum etiketi ve filtre aynı yardımcı işlevi kullanır.

## Ürün şemasında açık iş emri

Her stok için aktif/planlanan/total sayısı gösterilir; tüketim satırları sayılmaz, aynı iş emri tekrar sayılmaz. Detayı aç planlanan ve aktif işleri beraber açar. Bilgi son Mikro okumasına aittir, detay güncel veri okur.

## Fason fişi doğrulaması

Kullanıcı görseli Fasona Çıkış Fişi (233310): 3786, belge MIR2026000001749, iş emri 001521 001, 06.11.2026, cari 320.01.0012, stok 180745032234508, 5 adet. Test DB ile tümü eşleşti. sth_evraktip=0, sth_cins=8, sth_tip=1; menü alanı testte boş. Diğer 3786 numarası giriş evrakıdır ve çıkışa karıştırılmaz.

Bu iş emri kaplamasız mamul tüketip TiN mamul üretir. Önceki yalnız yarı mamul koşulu bu gerçek sevki dışarıda bırakıyordu. Yarı mamul → mamul birincil fason kuralı korunur; mamul → mamul dönüşümünde gerçek Fasona Çıkış Fişi bulunması da fasonu doğrular. Gönderilen stok iş emrinin girdisi veya çıktısı olmalıdır. 001521 001 / 3786 / 5 adet / 06.11.2026 güncel API’de doğrulandı.

## Kontroller

pnpm build, test-planning-actions.mjs, test-order-status.mjs, test-planning-open-jobs.mjs, test-planning-departures.mjs, test-planning-outsourcing.mjs, test-planning-quantities.mjs geçti. Saatler, mükerrer çalıştırma, yeniden başlatma, okundu izolasyonu, hata durumunda eski sonucu koruma, toplulaştırma ve alt stok ayrımı sahte kaynaklarla test edildi. Gerçek test firmasından ilk pano 52 mamul/fason, 14 yarı mamul, 2 Blank aksiyonu üretti. Yeniden API başlatıldığında aynı bildirim bir kere kaldı. Ekip HTTPS oturumuyla pano okunabildi. Ar-Ge 403 aldı. Bu geliştirmelerde Mikro’ya yazma yapılmadı. Tarayıcı görsel/etkileşim testi yapılmadı.
