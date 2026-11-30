# Rota düzenleme kayıt engelleri

Rota kaydet düğmesini pasif bırakan koşullar tek bir genel uyarı yerine satır bazlı listelenir: operasyon, üretim yeri bağlantısı, hazırlık/işlem süresi, sarf ve hesaplama miktarı. Üstteki uyarıdan ilgili operasyon seçilebilir; listede hatalı satırlar işaretlenir. Kontrol, kaydet düğmesi ve kaydet işlevinin erken kontrolü aynı sonucu kullanır. Eksik bağlantılar tahmin edilerek doldurulmaz, süre ve reçete verileri değiştirilmez.

Sağ operasyon paneli seçilen satır, rota hedefi veya yükleme durumu değiştiğinde başlangıca döner. Sabit operasyon başlığının negatif üst konumu kaldırıldı; başlık kaydırmada kesilmez. Kaydedilmemiş değişiklik varken sekme kilidi korunur; kaydetme veya mevcut geri alma düğmesiyle çıkılır.

Test: `node scripts/test-route-validation.mjs`, web derlemesi ve mevcut web seçim testleri. Kullanıcının rota taslağına veya Mikro verilerine otomatik kayıt yapılmadı. GitHub'a gönderilmedi.
