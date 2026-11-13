# Sipariş satırında yarı mamul kontrolü

11 Kasım 2026

Sipariş izleme satırına **Yarı mamul kontrolü** sütunu eklendi. Siparişe ve mamule bağlı yarı mamul ihtiyaçları; stoktan ayrılan pay, açık iş emirlerinden ayrılan pay ve yeni yarı mamul ihtiyacı ayrı gösterilir. Üretimden ayrılan paya tıklanınca ilgili yarı mamulün iş emirleri ve operasyon aşamaları açılır.

**Yeni mamul ihtiyacı**, yarı mamul hazır olsa bile mamule dönüşüm gereksinimini gösterir. Yarı mamul payı mamul stoku gibi düşülmez. Minimum üretim miktarı uygulandığında yarı mamul ihtiyacı sipariş kalanından fazla olabilir.

Kontrol edilen örnek: B4D 1492/2, 180767122180005 mamulü, kalan 10 adet. Reçetedeki 7670-22180005 yarı mamulünün 0000856 0003 iş emrindeki 200 adet beklenen miktardan 10 adet bu siparişe ayrılmış. Yeni yarı mamul önerisi 0, mamule dönüşüm ihtiyacı 10. Önceki hesaplama bunu içeriyordu; sipariş satırında görünür değildi.

Web derlemesi başarılı. Sunulan geliştirme modülünde yeni sütun doğrulandı. Hesaplama verileri ve iş emri operasyonları API üzerinden okundu; Mikro kayıtları değiştirilmedi.
