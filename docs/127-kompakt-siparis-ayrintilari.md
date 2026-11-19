# Kompakt sipariş ayrıntıları

18 Kasım 2026 kullanıcı ekran görüntüsündeki sipariş satırı ve altında açılan üç aşamalı panel sıkılaştırıldı.

Tablo başlık/satır boşlukları azaltıldı. Seçilen siparişin müşteri/ürün/tarih bilgileri daha kısa bir başlık alanına alındı; adet özeti yatay düzenlendi. Mamul, yarı mamul ve blank başlıklarında tekrar eden Üretim aşaması metni yerine aşama numarası kullanılır. Ürün kodu ve durum aynı satırda yer alır, gerekirse satır kırılır.

Geniş aşama panellerinde bütün sayısal bilgiler iki sütunda, dar panellerde tek sütunda gösterilir. Uzun müşteri, ürün, alan açıklamaları ve iş emri bilgileri kesilmez. İş emri bağlantıları, sevk/termin uyarıları, ortak öneriler ve üretim miktarı eylemleri korunur. Giriş ve düğmeler 33 piksel yükseklikte yan yana yerleşir. Sipariş notu etiket ve içerik olarak aynı satırdan başlar; uzun notlar sarılır.

Değişiklik görsel yerleşimle sınırlıdır; ihtiyaç hesabı, veri kaynağı, işlem yetkileri ve kullanıcı sütun tercihleri değiştirilmedi. Büyük yazı tercihi korunur. Kontroller web TypeScript, mevcut sipariş ayrıntısı/iş akışı arayüz render testleri ve production derlemesidir. GitHub gönderimi yapılmadı.
