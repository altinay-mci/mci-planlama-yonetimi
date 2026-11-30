# Üretim Planlama odaklı uygulama kapsamı

Satış & Sipariş Analizi ve Satış Operasyon çalışma alanları kapatıldı. İstemci sayfa kayıtları, render dalları ve menü girişleri kaldırıldı. Kayıtlı eski sayfa tercihleri geçersiz sayılıp varsayılan sayfaya düşer. Planlama ve Yönetim için varsayılan sayfa Sipariş planlamadır; Ar-Ge mevcut teknik bilgi yetkileriyle ürünlere erişir.

Yönetim satış analizi controller/service kayıtları ve satış görünüm tercih controller kaydı API modülünden çıkarıldı. Böylece satış analizinin açılışta ve periyodik Mikro veri toplama görevi de çalışmaz. Kapatılan API yolları yönetici dahil tüm departmanlara reddedilir. Mevcut satış kullanıcıları için çalışma alanının kapandığını açıklayan bir ekran ve çıkış düğmesi vardır; bu hesaplara Planlama yetkisi verilmez. Kullanıcı kayıtları ve önceki veri dosyaları silinmez.

Üretim Planlamanın ürün, reçete/rota, tanım, sipariş planlama, iş emri izleme, operasyon bekleme ve aksiyon özellikleri korunur. Teknik veri raporları, Mikro ayarları ve yönetici kullanıcı yönetimi erişimleri devam eder. Üretim planlamanın ortak stok/sipariş/operasyon API'leri kapatılmaz.

Bu değişiklik canlıya dağıtım veya gerçek Mikro firmasına hedef değişikliği değildir. Mevcut bağlantı hedefi korunur. GitHub'a gönderim yapılmaz.

Kontroller: `node scripts/test-production-only.mjs`, `node scripts/test-auth.mjs`, API ve web derlemeleri.
