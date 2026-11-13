# Sipariş planlama çalışma masası ve kişisel sütun görünümü

13.11.2026 — Kullanıcının sohbet içinde onayladığı kısa satırlar + sabit alt detay tasarımı uygulandı.

## Ekran

- Sipariş listesinde müşteri/ürün, kalan miktar ve üç üretim aşamasının kısa durumları gösterilir. Liste 20 satırlık sayfalama kullanır.
- Satır seçildiğinde alttaki sabit bölümde sipariş bilgileri, Mamul/Fason → Yarı mamul → Blank stok/ihtiyaçları, açık iş emirleri ve miktar girişleri güncellenir. Sipariş seçimi artık ayrı bir uzun ekran/katman açmaz.
- Açık iş emri bağlantıları mevcut operasyon/tamamlama fişi penceresini açar. Sipariş notları Mikro evrak açıklamalarından gelen mevcut veriyle gösterilir.
- Mevcut sütun filtreleri, kodla arama, sıralama, üretim filtresi, ortak ürün planı, alt stok kontrolü ve çevrimdışı taslak akışı korunur. Yeni görünüm ihtiyaç hesaplama motorunu değiştirmez.
- Bir aşamada birden fazla ürün varsa ayrıntıda ayrı gösterilir; bilinmeyen stoklar “—” kalır. Net toplam ihtiyaç ile sipariş satırının ihtiyacı açıkça ayrılır.

## Kişisel görünüm

“Görünüm” ile sütunlar gösterilir/gizlenir; ürün sütunu ana referans olarak görünür kalır. Başlık kenarı sürüklenerek, odaklı genişlik tutamacında sağ/sol okla veya ayar ekranındaki piksel alanıyla genişlik değiştirilebilir. Minimum/maksimumlar ve sütun kimlikleri ortak şemada doğrulanır. Varsayılan görünüm geri yüklenebilir.

Tercihler kullanıcı başına `.local/view-preferences/<hesap-özeti>.json` altında saklanır. LAN girişinde hesabı mevcut oturum proxy’sinin eklediği `x-lan-user` belirler; proxy istemcinin gönderdiği kullanıcı başlığını kullanmaz. API ayrıca hesabın tanımlı ve Planlama yetkili olduğunu kontrol eder. İstek gövdesinden başka hesap seçilemez. Aynı ekip hesabı başka bilgisayardan açıldığında sunucudaki tercihleri kullanır. Doğrudan localhost pilotunda giriş hesabı bulunmadığından sunucuyu çalıştıran Windows hesabının ayrı yerel profili kullanılır.

Önce sunucudaki tercih yüklenir, varsayılanlar yükleme sırasında üzerine yazılmaz. Değişiklikler 500 ms bekletilerek kaydedilir; sürükleme sonunda tek tercih değişikliği yapılır. Tarayıcıya da yedeklenir. Sunucuya kayıt yapılamazsa “bu tarayıcıda saklandı” durumu gösterilir; başarılı sunucu kaydı olarak sunulmaz. Revision kontrolü eski sekmenin daha yeni ayarları sessizce ezmesini engeller. Sayfa ve seçili sipariş mevcut oturum görünüm kaydıyla korunur.

## Doğrulama

- API, core ve frontend derlemesi.
- Gerçek yerel 210 sipariş ile aşama modelleri ve React sunucu renderi: 20 kısa satır, 6 sütun, alt detay, eksik alanların güvenli gösterimi.
- İki ekip hesabı için ayrı kayıt, yeni controller örneğiyle kalıcılık, eski revision engeli, rol ve kullanıcı doğrulama, sütun sınırları ve zorunlu ürün sütunu.
- LAN testine istemcinin başka kullanıcı başlığıyla profil seçememesi kontrolü eklendi. Son ağ testi bu bilgisayar şirket ağı dışında (192.168.0.61) olduğundan 192.168.1.120 adresine erişemedi; bu HTTP kontrolü henüz tamamlanmadı. Hesap ayrımı ve kalıcılık controller testlerinde doğrulandı.
- Üretim alt stok kontrolleri ve eski çevrimdışı kopya regresyon testleri. Bu çalışma Mikro iş verilerini değiştirmez.
