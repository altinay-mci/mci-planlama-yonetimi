# Ürün ağacı, aktarım sekmesi ve D1 alanının kaldırılması

10 Kasım 2026. Kullanıcının son ekran düzenleme kararları önceki liste/detay aktarım yerleşimini değiştirir.

## Güncel ekran düzeni

- Ürün listesi üstündeki toplu Mikro düğmesi, sol aktarım sütunu ve seçim kutuları kaldırıldı. Ürün ayrıntısındaki Mikro düğmesi de kaldırıldı.
- Reçete ve rota penceresinde sekmeler: **Rota ve operasyonlar → Hammadde reçetesi → Ürün tanıtım kartları → Görsel akış → Mikro’ya aktar**.
- Aktarımın önizleme, gönderim ve sonuç ekranı yeni sekmenin içinde açılır. İç içe ikinci modal kullanılmaz; seçili ürün bağlamı korunur. Planlama yetkisi, kaydedilmemiş değişiklik kontrolü, test firma kilidi ve geri okuma aynı şekilde çalışır. Bu düzenleme sırasında Mikro’ya ürün gönderilmedi.

## Mikro’ya benzeyen modern ürün ağacı

Eski dört kartlı yatay akış yerine mamul köklü hiyerarşik tablo kullanılır. Mamul operasyonlarının altında yarı mamul, onun altında Blank ve hammadde bulunur. Her aşamanın kendi operasyon sırası korunur.

Kod/ad, miktar/birim, iş merkezi veya grup, tek seferlik hazırlık, adet başına işlem, aşama/operasyon toplamı ve durum ayrı sütunlardır. Dallar tek tek veya topluca açılıp kapanır. Kod ve operasyon adına tıklamak mevcut düzenleme alanına gider. Uzun ağaçta başlık ve kod sütunu sabit kalır, masaüstünde yalnız tablo bölümü kayar.

Hammaddeler gram olarak gösterilir; alternatif gruplarında tek seçeneğin kullanıldığı açıklanır. Sarflar ait oldukları operasyonun açılan alt satırlarında tanımlı miktar/birimle gösterilir. Kapasite veya saha sarf takibi geri eklenmedi.

Aşama toplamı yalnız o aşamanın operasyonlarıdır. Genel toplam üç üretim aşamasını bir kez toplar; ürün ağacındaki ara toplamları tekrar eklemez. Üretim miktarı hazırlığı çoğaltmaz, adet başına işlem süresini çarpar. Eksik Blank CG, eksik merkez ve çözümlenmemiş kaynak süreler uyarıyla gösterilir; sıfır süreyle tamamlanmış sayılmaz. Bu değişiklik reçete veya rotalara veri yazmaz.

## Gerçek D1 kaldırıldı

Gerçek D1 teknik girişten, eksik alan hesabı/filtresinden, teknik Excel şablonu ve dışa aktarımdan kaldırıldı. Artık yedi aktif ölçü var: L1, L2, L3, P, DK, D2, SW. API yeni D1 yazımını reddeder; yalnız D1 sütunlu teknik Excel kabul edilmez. Mikro ölçü gönderimi artık gerçek D1 üretmez/güncellemez.

Önceden saklanmış D1 değerleri ve kaynak Mikro nominal D1 verisi silinmez. Kodlamadaki nominal çap/diş seçimi aynen kalır. Yedi ölçüsü dolu ürün, D1 boş olsa da eksik sayılmaz.

## Doğrulama

Derleme, çekirdek kuralları, izole SQL ve Excel/aktarım testleri uygulandı. SQL testinde eski D1 verisinin teknik güncellemede korunması ve yeni D1 yazımının reddedilmesi kontrol edildi. Arayüzdeki mevcut akış/miktar/süre/alternatif testleri hesaplama davranışını doğrular. Tarayıcı üzerinden görsel doğrulama yapılmadı; tasarım kullanıcı ekranları referans alınarak uygulandı.
