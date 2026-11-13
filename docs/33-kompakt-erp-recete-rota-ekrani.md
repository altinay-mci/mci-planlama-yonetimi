# Kompakt ERP reçete ve rota çalışma alanı

9 Kasım 2026 — Uygulandı.

## Düzen

Uzun tek sayfa beş bölüme ayrıldı: **Rota ve operasyonlar**, **Hammadde reçetesi**, **Ürün tanıtım kartları**, **Görsel akış**, **Aktarım kontrolü**. Pencere ekran yüksekliğini kullanır. Ürün kodu, bölüm düğmeleri ve durum çubuğu görünür kalır. İçerik kendi panelinde kaydırılır.

Rota varsayılan bölümdür. Blank / yarı mamul / mamul aşamaları üstten seçilir. Solda sıra, operasyon, iş merkezi, hazırlık, adet başına işlem ve sarf adedi tablosu bulunur. Satır seçilince sağda yalnız o operasyon düzenlenir. Ekleme, sıralama ve silme seçili satır üzerinden yapılır; kaydetme aşamanın tüm rota taslağını kaydeder. Başka satıra geçmek önceki satırdaki taslağı silmez. Sağ panel yeni satırda başa döner. Rota kaydet / geri al düğmeleri uzun operasyon listesinin altında kaybolmaz.

Kaynak bilgisi, kartın kaç mamulde kullanıldığı, ayrıntılı süre hesabı ve saha sarf bilgi kaydı açılır bölümlere alındı. Eksik Blank taşlama uyarısı ana görünümde tutuldu. Dakika/saniye girişi ve operasyon sarf seçimleri sağ düzenleyicide korunur. Hammadde reçetesinde geniş ekranda dört alan aynı satırdadır; kaydet düğmeleri panel içinde yapışıktır.

Görsel şema ayrı bölümde korunur. Şemadaki hammaddeye tıklamak reçete bölümüne; aşama veya operasyona tıklamak rota bölümündeki ilgili kayda gider. Ürün kartları ve aktarım kontrolü kendi bölümlerindedir.

Dar ekranlarda operasyon listesi üstte, seçili operasyon alt paneldedir. Tüm operasyon düzenleyicileri alt alta açılmaz.

## Kayıt ve yetki davranışı

Kaydedilmemiş reçete, rota veya ürün kartı değişikliği varken başka bölüme geçiş, çalışma alanı değişikliği, pencereyi kapatma ve yenileme engellenir. Önce ilgili kaydet veya geri al düğmesi kullanılır. Bölümler görüntü değişiminde mevcut düzenleyici durumunu korur. Planlama yazma ve Ar-Ge görüntüleme yetkileri değişmez.

Bu çalışma yalnız arayüz düzenidir. Veritabanı, mevcut ürünler, reçete içerikleri ve rotalar topluca değiştirilmedi. Mikro gönderimi açılmadı.

## Doğrulama

TypeScript ve üretim derlemesi, 37 mevcut arayüz/model testi, HTTP ve yerel ağ HTTPS/oturum/yetki kontrolleri geçti. Kontrol istekleri ürün/reçete/rota yazmadı. Tarayıcıda görsel doğrulama yapılmadı; gerçek ekran görünümü ekip değerlendirmesine açıktır.

Güncel derleme yerel ağda sunulur. Tarayıcıda Ctrl+F5 yapıp ürünün reçete ve rota penceresini yeniden açın.
