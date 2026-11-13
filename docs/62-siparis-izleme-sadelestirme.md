# Sipariş izleme sadeleştirmesi

Ana listede sipariş/sevk/kalan tek miktar sütununda birleştirildi. Mamul, yarı mamul ve Blank yan yana kısa özetler gösterir: üretim önerisi payı, WMS miktarı, ihtiyaç ve beklenen giriş. Beklenen giriş iş emri detayına açılır. Öneri miktarı gerçekleşen üretim olarak adlandırılmaz.

İncele / Planla, aynı ekran üzerinde geniş bir detay penceresi açar; liste altında bölüm açılmaz. Minimum, net ihtiyaç, toplam ürün planı, miktar değiştirme, yeniden hesaplama ve iş emri onayı burada korunur. Ortak ürün miktarlarının bütün siparişlerin planı olduğu açıkça belirtilir. Arama filtresi detay seçimini değiştirmez.

TypeScript ve Vite derlemesi geçti. Tarayıcıda görsel doğrulama mevcut erişim kısıtı nedeniyle yapılmadı. Hesaplama kuralları değiştirilmedi.
