# Yarı mamul ve Blank stok kartı adını düzenleme

Ürün kütüphanesinde Yarı mamul ve Blank satırlarına Planlama rolü için **Adı düzenle** eklendi. Pencere kart kodunu ve mevcut adını gösterir; yeni ad 1–127 karakter olarak kaydedilir. Kod, reçete/rota bağlantıları, birim ve ithal bilgisi korunur.

`POST /api/production/cards/:id/name` yalnız Planlama rolünde çalışır. Liste satırı kart sürümünü taşır. Ortak ürün kayıt kilidi ve SQL transaction içinde güncel sürüm kontrol edilir, yeni ad kaydedilir, sürüm artırılır ve `STOCK_CARD_NAME_CHANGED` geçmişi eklenir. Aynı ad tekrar gönderilirse gereksiz sürüm/geçmiş oluşmaz. Hammadde/mamul bu uçtan değiştirilemez.

İşlem yalnız yerel adı kaydeder. Mikro'ya göndermek için Reçete / rota → Mikro’ya aktar üzerinden yeni önizleme gerekir. Açık eski önizleme yerel sürüm değişiminden sonra kullanılamaz. Bağımsız stok aktarımında açıkça düzenlenen adın güncellenmesine izin verilir; kod, tür, birim ve katsayı uyuşmuyorsa çakışma devam eder. Güncelleme yalnız gönderilen alanları ve mevcut muhasebe eşlemesini kapsar; diğer stok alanları pakete eklenmez. Mikro kaynağından alınan kartta birim/katsayı kaynaktaki değerlerle korunur. Tam aktarım da elle düzenlenen kart adını önizlemeye dahil eder.

Doğrulama: yarı mamul/Blank değiştirme, rol ve eski sürüm engeli, geçerli ad, metadata/kod koruması, işlem geçmişi, yineleme ve dar Mikro ad güncellemesi sahte veri deposunda test edildi. Mevcut stok kartı oluşturma/aktarım arayüzü ve genel Mikro aktarım testleri geçti. API ve web derlendi. Gerçek kart adı veya Mikro kaydı test amacıyla değiştirilmedi. GitHub'a gönderilmedi.
