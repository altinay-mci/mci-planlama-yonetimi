# Seçilen ERP ürün ağacı ve makine sütunları

Kullanıcı 10 Kasım 2026 tarihinde üç alternatiften **ERP ürün ağacı** tasarımını seçti. Görsel akış seçime göre sıklaştırıldı: mamul köklü açılır ağaç, yeşil aşama satırları, hizalı miktar ve süreler, sabit başlık/kod sütunu. İlk taslakta alt satırda görünen iş merkezi kodu kullanıcı isteğiyle bağımsız sütunlara taşındı.

Güncel sütunlar: **Kod / Ürün ağacı · Ürün / Operasyon adı · Miktar · İş merkezi / Grup · Makine / Makineler · Hazırlık · İşlem / adet · Toplam**. Birim miktarın yanında gösterilir. Uyarılar ve alternatif/sarf etiketleri ad hücresinde korunur.

- Grup seçilmişse grup kodu/adı ve o gruba bağlı aktif makinelerin kodları/adları gösterilir. Bunlar seçilmiş tek makine olarak işaretlenmez; “Gruba bağlı makineler” etiketi vardır.
- Doğrudan iş merkezi seçilmişse yalnız seçilen makine gösterilir ve “Seçili makine” etiketi kullanılır.
- İki makineden fazlası varsa ilk ikisi görünür, diğerleri aynı hücrede açılabilir.
- Katalog `/api/production/references` üzerinden okunur. Yükleme/bağlantı/eksik eşleme durumları açıkça gösterilir; başka bir grup veya makine tahmin edilmez.
- Gerçek yerel katalogda TY01 = **YIKAMA- GURUBU**, bağlı makine W-01 = **KILAVUZ-YIKAMA** olarak doğrulandı. Operasyona uygunluk varsayımıyla bu kayıtlar değiştirilmedi.

Web derlemesi ve 43 arayüz/model testi geçti. Eklenen kontroller grup üyeliği, tek makine seçimi, eksik katalog kaydı, büyük/küçük harf ve kaynak kataloğun değişmeden kalmasını kapsar. Tarayıcı üzerinden görsel QA yapılmadı. Bu düzenleme rota, reçete veya Mikro verisi yazmaz. D1 kaldırma ve Mikro aktarım sekmesinin konumu önceki kararla korunur.

## Sarfların görünür olması

Kullanıcı isteğiyle operasyonlara tanımlanmış sarf malzemeleri ağaç ilk açıldığında açık alt satırlar olarak gösterilir. Kod, ad, tanımlı miktar ve seçilen stok birimi görünür; sarf koduna tıklamak bağlı operasyonun düzenleme alanına gider. Üst özet sarf satırı sayısını gösterir. Sarf tanımsız operasyonlarda “Sarf tanımlı değil”, katalog/birim eksikse açık uyarı bulunur. Tümünü aç/daralt kontrolleri sarf satırlarını da yönetir. Miktar üretim adediyle kendiliğinden çarpılmaz; kapasite ve saha sarf takibi eklenmez.

43 arayüz/model testi ve web derlemesi tekrar geçti. 180463021234607-ICAR ürününün üç rotası salt okunur kontrol edildi; bu örnekte henüz sarf kullanımı kaydı yok. Deneme sarfı veya başka iş verisi oluşturulmadı.
