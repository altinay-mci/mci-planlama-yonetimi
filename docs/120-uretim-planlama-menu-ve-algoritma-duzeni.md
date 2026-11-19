# ÜRETİM PLANLAMA yerleşimi — 14 Kasım 2026

Sol menüde ilgili üretim ekranları tek ÜRETİM PLANLAMA başlığı altında toplandı. Üst sekmeler: Sipariş planlama, Ürün şeması, Aksiyon panosu, İş emri izleme, Ürünler, Ürün oluştur ve Üretim tanımları. Ayrı sol menü bağlantıları kaldırıldı; mevcut ekran bileşenleri ve yetkileri korunur. Kayıtlı ekran seçimi yeni yerleşimde de çalışır.

Kodlama algoritmaları Ürün oluştur sayfasındaki alt sekmeye alındı. Algoritma listesi büyük kartlardan kısa tablo satırlarına çevrildi. Kuralları düzenle mevcut tanımdan yeni sürüm taslağı açar; kopyalama farklı diş tipi için yeni algoritma başlatır. Önceki sürümler istenirse gösterilir. Ürün ailesi ve Blank/yarı mamul kuralları gelişmiş açılır bölümlerde korunur.

Kod parçası düzenleyicisi tek tek açılan bölümlerdir; ilk seçenek/ölçüden türetilen kod örneği düzenleme adımlarında gösterilir. Mevcut kaydetme/ayrıca aktifleştirme akışı değişmedi; eski ürünlere algoritma uygulanmaz. Kullanıcının bildirdiği alanların üst üste binmesi flex yerine genişlikleri belirli responsive grid ile düzeltildi. Telefon genişliğinde alanlar alt alta geçer.

Web tip kontrolü ve üretim derlemesi geçti. Sunucu render testinde sekiz sayfada yedi üst sekme, yalnız bir aktif sekme, eski sol bağlantıların kaldırılması, ürün oluştur altında algoritma erişimi ve aktif tanımların korunması doğrulandı. Tarayıcıda görsel kontrol yapılmadı. Mikro kayıtları değiştirilmedi; GitHub’a gönderilmedi.

Son kullanıcı düzeltmesiyle görünen ad **Üretim Planlama** olarak değiştirildi. Sekmeler işlem akışına göre Ürünler → Ürün oluştur → Üretim tanımları → Ürün şeması → Sipariş planlama → İş emri izleme → Aksiyon panosu sırasındadır. Eşit sütunlu yerleşim geniş ekranda tek satırda; daha dar genişlikte dört/iki sütunla taşmadan gösterilir.
