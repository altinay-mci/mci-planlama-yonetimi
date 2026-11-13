# Sarf kapasitesi ve saha sarf ekranının kaldırılması

10 Kasım 2026 — Kullanıcı talebiyle uygulandı.

## Güncel davranış

Operasyon sarf tanımında yalnız sarf malzemesi, sarf miktarı ve stok birimi bulunur. “Bu sarfla üretilebilen adet” alanı, kapasite doğrulaması, üretim miktarından teorik ihtiyaç hesaplama, tam adet yuvarlama ve kalan sarf hesabı kaldırıldı. Görsel şema, üretim miktarıyla çarpmadan veya bölmeden tanımlı sarf miktarını ve birimini gösterir.

Sahadaki Sarf Malzemeler menüsü/ekranı, rota ekranındaki iş emri/saha bilgi kaydı bölümü ve saha bilgi kaydı oluşturma işlemleri kapatıldı. Eski GET/POST/DELETE field-consumables uçları artık 404 döner. Sarf kataloğu, arama ve rota adımında sarf seçimi devam eder. Planlama düzenler, Ar-Ge görüntüler.

Bu karar, 29 numaralı belgedeki kapasite ve saha izleme davranışının yerini alır.

## Veri uyumluluğu

Yeni sarf satırı yalnız consumableId, quantity ve unitIndex içerir. API yeni kayıtlarda eski basis/basisQuantity alanlarını kabul etmez. Eski kayıtlar okunurken bu alanlar API görünümünden çıkarılır; miktar ve birim aynen korunur, otomatik dönüşüm yapılmaz. Rota yeniden kaydedildiğinde güncel üç alanlı biçim yazılır; önceki değerler mevcut rota değişiklik geçmişinde bulunur.

Veritabanındaki eski kapasite içeren JSON kayıtları veya ProductionFieldConsumable geçmiş tablosu topluca silinmedi/değiştirilmedi. Eski saha kayıtlarına uygulama ekranı/API erişimi kapalıdır. Geri dönüş/audit için tablo, entity ve migration geçmişi korunur. Yeni şema migration’ı gerekmedi. Mikro’ya yazılmadı.

## Kontroller

- TypeScript ve üretim derlemesi geçti.
- 39 arayüz/model testi geçti; kapasite hesap testleri kaldırılıp yalnız miktar/birim kontrolleriyle değiştirildi.
- İzole gerçek SQL testleri: kapasitesiz sarf kaydı; miktar/birim/aktif katalog/tekrar satır ve rol doğrulaması; eski kaydın okuma sırasında değişmemesi; eski alanların API’den çıkartılması; eski saha kaydının korunması geçti.
- HTTP testleri: saha uçları 404, üç alanlı sarf DTO’su geçerli, kaldırılan kapasite alanları 400, sarf kataloğu korunuyor.
- LAN HTTPS, oturum, yetki ve CSRF kontrolleri geçti. Pilot ürün veya rota verisi deneme amacıyla değiştirilmedi.
- Tarayıcı görsel kontrolü yapılmadı. Web derlemesi ve API güncellendi; açık tarayıcıda Ctrl+F5 yapılmalı.
