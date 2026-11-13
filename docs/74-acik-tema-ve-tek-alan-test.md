# Açık tema ve gerçek test firmasında tek alan güncelleme

12 Kasım 2026

Tema Açık olarak sabitlendi. Eski tarayıcı ayarı koyu olsa bile başlangıçta açık tema uygulanır. Tema seçicisi kaldırıldı; yazı boyutu seçimi korundu.

## SBACNC_TEST aktarım denemesi

Ürün: 180658233080514-ICA
Yerel kimlik: 2dcf7cca-29f7-4047-8007-b9cb40f23187
SQL hedefi: 192.168.1.184 / MikroDesktop_SBACNC_TEST

Başlangıç önizlemesinde değişiklik yoktu. Ürünün Türkçe adına geçici [TEST] eki eklendi. Uygulamanın PATCH, Mikro önizleme ve aktarım API’leri kullanıldı. SQL yalnız okuma ve karşılaştırma için kullanıldı.

Karşılaştırılan STOKLAR satırında iş alanlarından yalnız sto_isim değişti. Mikro’nun işlem metadata alanları sto_lastup_user ve sto_lastup_date de güncellendi. URUNLER, URUN_RECETELERI, URUN_ROTALARI ve STOKLAR_USER satırlarının bütün alanları aynı kaldı.

Özgün adı geri gönderirken kaynakla eşit değerlerin elenmesi nedeniyle geri dönüşün gönderilmediği yakalandı. Elle ad değiştirme işareti bulunan alanlar kaynakla aynı değere dönse bile aktarım adayında tutulacak şekilde düzeltildi. Güncel Mikro değeriyle eşitse tekrar yazılmaz; farklıysa yalnız ad güncellenir. Bu durum için sahte istemci regresyon kontrolü eklendi.

Özgün ad uygulamada ve Mikro test firmasında geri yüklendi. Test revizyonları ve değişiklik geçmişi korundu. Canlı firmaya yazılmadı.

Kanıtlar: .local/name-update-test/report.json, before.json ve after.json. Bu dosyalar kaynak iş verisi içerir, ekip arayüzünde yayımlanmaz.

Kontroller: web build, API build, test-mikro-transfer.mjs. Gerçek aktarım gidiş/dönüş geri okumayla doğrulandı. Tarayıcıda tema görsel kontrolü yapılmadı.
