# Operasyon özeti mesajları

19.11.2026 kontrolünde `192.168.1.184:8094` Mikro API ve `192.168.1.184:1433` SQL bağlantıları zaman aşımına uğradı. Yerel planlama kopyasında `0000800 0002`, `4470-31080016` kodlu 10 adetlik aktif iş emri olarak bulunuyor; ilgili siparişe 5 adet pay ayrılmış. Bu kopya iş emrinin şu anki Mikro operasyon satırlarını doğrulamaz.

Arayüzde `currentOperation` boş olduğunda doğrudan “Operasyon verisi alınamadı” yazılması da yanıltıcıydı: operasyonlar tamamlandığında güncel operasyon boş olabilir.

Mesajlar ayrıldı:

- Özet mevcutsa güncel operasyon, yoksa mevcut aşama metni gösterilir. Tamamlanan iş emri bu nedenle bağlantı hatası gibi görünmez.
- Genel operasyon okuması başarısızsa “Mikro’dan güncel operasyon bilgisi okunamadı” gösterilir. Ekranın genel hata alanı asıl API hata ayrıntısını korur.
- Okuma başarılı fakat bu iş emri/ürün eşleşmesi yoksa “Bu iş emrinin operasyon özeti bulunamadı” yazılır. Planlanan iş emri ayrıca belirtilir.
- Önceki özet tutulmuşsa başarısız yeni okumada “Son okunan ilerleme” açıklaması eklenir.
- Ölçülmemiş ilerleme için boş yüzde sıfır çizgisi çizilmez. Gerçek yüzde sıfır korunur.

Bağlantı düzeldikten sonra Mikro'dan yenileyerek gerçek iş emri operasyon satırları ayrıca kontrol edilmelidir. Bu değişiklik Mikro kaydı oluşturmaz veya değiştirmez. GitHub'a gönderilmedi.

Doğrulama: web TypeScript/Vite; satış Excel filtre testinde tamamlanmış operasyon, bağlantı hatası, başarılı okumada eksik özet, önceki verinin korunması ve bilinmeyen ilerlemenin yüzde sıfır olmaması senaryoları.
