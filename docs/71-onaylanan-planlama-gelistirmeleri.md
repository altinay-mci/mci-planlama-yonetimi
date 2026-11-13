# Planlama incelemesi sonrası onaylanan geliştirmeler

Tarih: 11 Kasım 2026
Kaynak: Masaüstündeki MCI YAZILIM.docx ve kullanıcının bu sohbet içindeki onayları.

## Kesin kararlar

- Kaplamasız mamul kendi siparişini karşılar, uygun kaplamalı mamul reçetesinde alt ürün olarak tüketilebilir. Eşdeğerlik mevcut reçete bağlantısından alınır; tahmin edilmez. Aynı stok iki kere ayrılmaz.
- Termin önceliklidir. Eşit terminde sipariş miktarı az olandan çok olana sıralanır. Eşitlik sürerse sipariş tarihi ve kimlik ile kararlı sıralama uygulanır. Bu sıra alt ürünlerin stok dağıtımında da korunur.
- Toplu işlem talep fişi, planlanan iş emri ve aktifleştirmeyi kapsar. Planlama onayı gerekir. Bu akışın genel SQL kısıtları için 70 numaralı belge geçerlidir.
- Toplanan miktarın kaynağı BiWMS olacak. Bilinmeyen toplanan miktar sıfır kabul edilmez.

## Bu aşamada uygulananlar

- Sipariş miktarına göre eşit termin sıralaması; alt aşamalarda aynı sipariş önceliğinin korunması.
- Stok siparişi tamamen karşılasa bile manuel ek üretim miktarı girilebilmesi; alt reçete ihtiyaçlarının yeniden doğması.
- İncele / Planla miktar değişiminden 400 ms sonra hesap otomatik yenilenir. Aynı ürünün tüm siparişlerini kapsayan ortak plan hesabı korunur.
- Ayrı sipariş tarihi / termin, sipariş tarihi aralığı filtresi ve kısa kod gösterimi.
- Stoktan ayrılan pay ile ürünün hesapta kullanılabilir stok miktarı ayrı gösterilir. Ürün toplam ihtiyacı gösterilir.
- Üst aşama karşılandığında bağlı alt ürünün stok bilgisi görünür kalır.
- İş emri düğmesi yalnız siparişe pay ayrılmış ilk iş emrini değil ürüne ait hesapta bulunan tüm açık iş emirlerini listeler.
- Alt reçetedeki fiziksel stok payı yeterliyse Açılması gereken iş emri, yetmiyorsa İş emri önerisi gösterilir. Açık iş emrinden karşılanan ihtiyaç fiziksel stok gibi Karşılanıyor gösterilmez.
- Mikro stok verisi WMS olarak adlandırılmaz. Kaynak ve BiWMS bağlantısının beklediği ekranda belirtilir.

## Sonraki aşamalar ve bağımlılıklar

1. BiWMS: Yetkili salt okunur kaynak/API ile stok, toplanan miktar ve üretime verilen malzeme bağlantıları doğrulanacak. Önceki API hesabının BSK_WMS erişim reddi 63 numaralı belgede kayıtlı. Bu aşamada bağlantı tamamlanmadı.
2. Fason: Gerçek sevk/dönüş miktarları ve tarihleri bağlanacak; yalnız Fason iş emri var diye Fasonda denmeyecek. Depo aksiyonu ve üretim devamı durumları gerçekleşme kanıtına bağlanacak.
3. Kaplamasız mamul: Hesap mevcut açık reçete bağlantısını destekliyor. Yarı mamul tüketen kaplamalı reçeteler için otomatik kaplamasız stok ikamesi henüz eklenmedi. Eşleşme, seçim ve kendi siparişine ayırma işlemleri ayrıca doğrulanacak.
4. İhtiyaç tablosu: Durum filtreleri, geciken/toplanan satır renkleri, sipariş dışı minimum stok ve bağımsız üretim planı; ortak alt stoklar tek havuzda hesaplanacak.
5. Toplu talep → planlanan → aktif iş emri: Ürün/fiş sınırı kaldırıldı fakat SQL eşleme sınırlamaları var. Önizleme, işlem bazında sonuç ve yeniden denemede mükerrer kayıt korumasıyla toplu akış tamamlanacak. Henüz tamamlanmadı.
6. Ayrı iş emri izleme: Aşamaya/operasyona göre filtre, sipariş/müşteri bağlantıları, fason bilgi, toplu yazdırma.
7. Toplu varyasyon stok/reçete/rota oluşturma; mamulden alt ürüne sorgulama.

## Kontroller

Core testleri: 27/27. Yeni testler: eşit termin/küçük sipariş, erken termin, karşılanan siparişte manuel ek üretim ve alt aşama, kaplamasız mamulün kendi siparişi ve kaplamalı reçete arasında tek stoktan ayrılması.
Mevcut test-planning-quantities ve test-planning-progress kontrolleri geçti. API/web build geçti. BiWMS ve tam toplu iş emri işlemi test edilmiş olarak sunulmadı. Görsel tarayıcı kontrolü yapılmadı.
