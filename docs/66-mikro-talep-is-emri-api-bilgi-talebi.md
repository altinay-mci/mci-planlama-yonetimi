# Talep fişinden planlanan iş emrine geçiş — API bilgi talebi

11.11.2026 tarihinde resmi üretim API belgeleri ve test firmasındaki mevcut talep tekrar kontrol edildi. Bu belge teknik destek için hazırlanmıştır; herhangi bir kişiye gönderilmemiştir.

## İstenen akış

MCi Planlama Yönetimi ekranından, Planlama onayıyla:
1. Mevcut üretim talep fişini seçme ve miktar belirleme.
2. Talebe bağlı **planlanan** iş emri oluşturma (Mikro 230039 karşılığı).
3. Ayrı onayla planlanan iş emrini aktifleştirme (230070 karşılığı).

## Doğrulanan test kaydı

- Firma: SBACNC_TEST
- Talep: MCI 1
- Talep satırı UID: 826208BC-B528-45BB-BB57-57A97D3868D4
- Ürün: 180747132180002,5
- Talep miktarı: 25
- Planlanan miktar: 0
- Talebe bağlı iş emri: bulunamadı

Bu kontrolde yalnız SELECT çalıştırıldı; yeni iş emri oluşturulmadı.

## Mikro çözüm ortağından gereken bilgiler

- 230039 işleminin desteklenen API metodu ve eksiksiz istek/yanıt örneği. Talep satırı UID, miktar, depo, plan/teslim tarihi ve planlanan durum nasıl gönderilir?
- İşlem talebin planlanan miktarını, iş emri talep bağlantısını, malzeme/rota planlarını ve varsa sipariş eşlemelerini birlikte günceller mi?
- 230070 aktifleştirmesinin desteklenen API metodu ve istek/yanıt örneği; sadece durum alanından başka hangi kayıtlar etkilenir?
- Kısmi aktarım, tekrarlanan istek, zaman aşımı ve işlem sonucu sorgulama yöntemi. Tekrar gönderimde mükerrer iş emri nasıl önlenir?
- Kullanılan v17 sürümünde gerekli API sürümü, lisans ve yetkiler.

UretimIsEmriOlusturV2 için yayımlanan şemada yalnız `urun_kodu` ve `uretilecek_miktar` bulunuyor. Bu metodun mevcut talep UID'siyle bağlantı ve planlanan durum desteği varsa ilgili gerçek parametrelerin paylaşılması gerekiyor. Belgelenmemiş alanlar tahmin edilerek gönderilmedi. Generic kayıt güncellemesi, bu iş akışının yerine uygulanmadı.

Kaynak: https://apidocs.mikro.com.tr/apis/uretim/paths/~1api~1apimethods~1uretimisemriolusturv2/post

## Kabul kriterleri

- Onay öncesi ERP yazımı yok.
- Seçilen talep UID'sine bağlı, doğru ürün ve miktarda planlanan iş emri okunarak doğrulanır.
- Talepte planlanan miktar ve malzeme/rota planları doğrulanır.
- Tekrar tıklama ve belirsiz sonuç yeni mükerrer iş emri oluşturmaz.
- Aktifleştirme ayrı Planlama onayı ister; sonuç tekrar okunur.
- Tüm işlemler yalnız SBACNC_TEST üzerinde denenir.
