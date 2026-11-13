# Görsel reçete ve rota şeması

9 Kasım 2026 — Uygulandı.

Ürün listesindeki **Reçetelerini oluştur / Reçete ve rota** ekranı, üst bölümünde Hammadde → Blank → Yarı mamul → Mamul akışını gösterir. Üretim kartlarının kodları ve kayıtlı operasyon sıraları korunur. Farklı kartlar arasında ortak şablon veya otomatik yayılım oluşturulmaz.

## Kullanım

1. Ürünün reçete ve rota penceresini açın.
2. Üretim miktarını girin. Hazırlık bir kez, işlem süresi adet başına hesaplanır. Aynı miktar aşağıdaki rota düzenleyicisinde de kullanılır.
3. Aşama başlığına veya operasyon kartına tıklayın. İlgili düzenleme alanına gidilir; seçilen operasyon vurgulanır.
4. Planlama değişiklikleri mevcut kaydet düğmeleriyle kaydeder. Kayıt sonrasında şema yenilenir. Kaydedilmemiş değişiklikler varken şemadan aşama geçişi kapalıdır.

Operasyon kartları hazırlık ve işlem sürelerini ayrı gösterir. İş merkezi/grubu, seçili sarflar ve seçili miktar için teorik sarf tüketimleri görünür. İş merkezi eksikleri ayrıca işaretlenir. Ar-Ge görüntüleyebilir; mevcut yetki kontrolleri geçerlidir.

Ham maddeler gram/Blank ve seçilen üretim miktarı için gram olarak gösterilir. Birlikte tüketilen satırlar ve alternatif gruplar ayrıdır. Alternatifler toplanmaz veya otomatik olarak seçilmez; tercih edilen satır işaretlenir.

Blank taşlama (CG) süresi bulunmuyorsa uyarı gösterilir. Bilinen sürelerin toplamı, tamamlanmış toplam gibi sunulmaz. Şema süre toplamı; kapasite, paralel üretim veya takvim çizelgelemesi değildir. Dar ekranlarda akış yatay kaydırılabilir.

## Doğrulama

- 34 arayüz/model testi geçti; şema için 7 test dahil.
- TypeScript denetimi ve üretim derlemesi geçti.
- Kayıtlı 180747032080008 örneğinin salt okunur API kontrolünde 11 operasyon, iki alternatif (51,68 ve 52,73009 gram), eksik CG süresi ve 50 mamul için 4.000 saniye doğrulandı.
- HTTP ve yerel ağ HTTPS/oturum/yetki/CSRF kontrolleri geçti. Denemelerde ürün, reçete ve rota kayıtları değiştirilmedi.
- Tarayıcıda görsel doğrulama yapılmadı; ekip ekranı üzerinden görünüm kontrolü bekleniyor.

Mikro'ya kayıt gönderimi bu değişiklik kapsamında değildir. Yerel ağda güncel derleme sunulur; açık tarayıcıda Ctrl+F5 ile yenilenir.

## Yerleşim düzeltmesi — 9 Kasım 2026

Ekip ekran görüntüsünde üst başlık, metrikler ve kaydırma alanının yanlışlıkla ayrı sütunlara yerleştiği görüldü. Sebep, eski üretim ekranındaki `.production-flow` sınıfının yeni şemada tekrar kullanılmasıydı; eski grid ve alt eleman kuralları yeni bileşeni etkiliyordu. Yeni şema kökü `.recipe-flow-visual` olarak ayrıldı; başlık ve metrikler üstte, dört aşama yalnız iç akış gridinde tutulur. Eski ekran stilleri korunur. Boş rotada yanıltıcı sıfır süre özeti yerine “Henüz rota tanımlanmamış” gösterilir. Düzeltmeden sonra 34 test ve üretim derlemesi geçti. Tarayıcı görsel kontrolü henüz yapılmadı.
