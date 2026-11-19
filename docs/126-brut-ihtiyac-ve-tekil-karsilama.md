# Brüt ihtiyaç ve tekil karşılama hesabı

Kaynak yazılım öneri.docx ve 17 Kasım 2026 tarihli kullanıcı açıklamalarıdır. Önceki 125 numaralı nottaki mevcut iş emrinin üretim malzemelerinin yeniden alt üretim önerisine eklenmesi kuralı bu belgeyle değiştirilir. GitHub gönderimi yapılmaz.

Satır ihtiyacı ve tüm siparişler toplamı kalan açık siparişlerden, reçete katsayılarıyla ve stok/iş emri düşülmeden hesaplanır. grossAllocations ve grossDemand bu bilgileri taşır. Üst aşamalarca karşılanan miktar ayrıca gösterilir.

İlgili ürüne ait stoğun ve açık iş emrinin yanı sıra üst aşama stok/iş emri ve doğrulanmış kaplamasız mamul stok eşdeğerleri bir kez paylaştırılır. Aynı uncoated stok SKU'su birden fazla kaplama veya doğrudan satış tarafından iki kez kullanılamaz. Aynı yarı mamul reçete bağlantısı veya doğrudan reçete bağlantısı doğrulanmadan kaplamasız ürün eşdeğer sayılmaz. Reçete katsayısı dönüşümü yapılır. Kaplamasız stok sevke hazır kaplanmış mamul olarak raporlanmaz.

Mevcut iş emrinin henüz sevk edilmemiş üretim malzemesi eldeki stoktan, gerekirse beklenen girişten ayrılır. Bu miktar ikinci sipariş için serbest stok sayılamaz. Malzeme daha önce iş emrine çıkmışsa o çıkış stokta zaten bulunmadığından tekrar düşülmez. 500 yarı mamul iş emri, blank çıkmış veya 500 blank henüz depodayken yeni blank önerisi yaratmaz. Aynı kural mamul/yarı mamul için de geçerlidir. Malzeme stok/bağlantı eksikliği varsa ayrı materialCommitments uyarısı gösterilir; aynı mevcut iş emrine ikinci üretim önerisi yaratılmaz. Ham madde satın alma ihtiyacı izlenmeye devam eder.

Stok ve fason/diğer beklenen giriş payları sipariş terminine göre tahsis edilir. Eşit terminlerde mevcut küçük miktar önceliği korunur, ardından sipariş tarihi/numarası ile tutarlı sıralama uygulanır. Görüntü filtreleri tahsisi değiştirmez. İş emri kaydının gerçek sipariş bağlantısı korunur ve yeşil işaretlenir; hesaplanan tahsis ayrı gösterilir. Beklenen geliş sipariş termininden sonraysa ekranda açıkça belirtilir.

Parti/minimum iş emri fazlası karşılanmış ilk müşteriye yüklenmez. plan: kaynakları ile ortak stok/parti planına ayrılır. orderNet siparişlerin yeni iş emri ihtiyacıdır; planNet üst aşamanın ortak stok/parti planından gelen ihtiyacı gösterir. Minimum stok tamamlama stockReplenishment ile ayrıca gösterilir. Tek ortak öneri proposal bu toplamların mevcut minimum iş emri/parti politikası uygulanmış hâlidir. Ortak öneri sipariş satırlarına bölünmüş farklı toplamlar olarak sunulmaz.

Sipariş planlama, aksiyon panosu, Blank planlama ve iş emri ön kontrolü aynı modern hesabı kullanır. Eski veri kopyaları için geri uyumlu alan okumaları korunur. Hesap JSON sürümü calculationVersion 3 olmuştur; veri tabanına şema değişikliği gerektirmez.

Doğrulama: 44 core testi, UI sunucu render testi, 500 adet örneği, stok/iş emri korunumu ve değişmez girdi testleri, minimum stok ayrımı, ortak parti toplamı, kaplamasız stok ve termin uyarıları. API/web TypeScript ve production web derlemesi. Gerçek Mikro stok/iş emri kayıtlarına yazma yapılmaz; yalnız yerel hesap önbelleği ve aksiyon panosu güncellenir.
