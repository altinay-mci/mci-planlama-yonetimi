# Yarı mamul adı ve rota kopyalama

10 Kasım 2026

- Standart yarı mamul adına delik tipi, sağ/sol diş ve Form eklendi. Kaplama yarı mamul adına eklenmez. Kod ve reçete bağlantısı değişmez.
- Mevcut 6670-21040003 kartının adı yedeklenip güncellendi. Önceki ad .local/semi-name-backup-*.json dosyasında, değişiklik ChangeLog içinde saklanır. Mikro kaynağına yazılmadı.
- Üretim rotası alanındaki “Benzer rota veya operasyon ekle” düğmesi yerelde kaydedilmiş aktif yarı mamul kartlarının boş olmayan rotalarını kod/ad ile arar. Liste sayfalıdır; joker karakterler düz metin olarak aranır.
- Kaynak seçilince operasyon sırası, açıklaması, iş merkezi/grubu, hazırlık/işlem süreleri ve sarf tanımları gösterilir.
- Seçili operasyonlar mevcut taslağın sonuna eklenebilir veya tüm kaynak rota mevcut taslağın yerine alınabilir. Kalıcı kayıt her zaman Rotayı kaydet ile yapılır. Mevcut hedef/sürüm ve Planlama yetki kontrolleri korunur.
- Kaynak rota ile otomatik ortaklık kurulmaz. Kopyayı değiştirmek kaynak kartı değiştirmez. Kaynak eksik iş merkezi içeriyorsa hedefte tamamlanmalıdır.
- Bu liste Mikro veritabanındaki bütün rotaları otomatik içeri almaz; uygulamada kaydedilmiş yarı mamul rotalarını içerir. Yayın anında bu tür kayıt sayısı sıfırdı.

## Doğrulama

Tam derleme ve 39 frontend/model testi geçti. İzole MciProductTest SQL testleri: isim bileşenleri, kod bazlı listeleme, literal arama ve kaynak/kopya bağımsızlığı doğrulandı. Pilot ürünleri testlerle değiştirilmedi; yalnız yukarıda belirtilen ad güncellemesi uygulandı. API yeniden başlatıldı ve route-library uç noktası doğrulandı. Tarayıcıda görsel doğrulama yapılmadı.
