# Rota ekranından üretim tanımları

13.11.2026

Rota ve operasyonlar > Üretim tanımları / Kart aç üzerinden Planlama yeni yerel tanım oluşturabilir.

- Operasyon tanıtımı: 231170 karşılığı kod ve açıklama.
- Operasyon detayları: 231180 karşılığı yerel süre/iş merkezi şablonu. Hazırlık ve adet başına işlem süresi ayrı; dakika/saniye dönüşümlü. Seçili rota satırına açık seçimle uygulanır; rota ayrıca kaydedilir. Tam Mikro detay kartının parti/sabit süre/kalıp/personel alanlarını kapsamaz.
- Makine tanıtımı: 237100 karşılığı kod, ad ve en fazla beş makine grubu.
- Makine grubu: 801000 karşılığı kod ve ad.
- İş merkezi ve iş merkezi grupları ayrı kalır. İş merkezi makineye ve en fazla beş iş merkezi grubuna bağlanabilir.

Bu kayıtlar yalnız uygulamanın ProductionReference tablosundadır; Mikro kartı oluşturulmaz. Ekranda bu sınır belirtilir. Mikro aktarımı öncesinde ilgili Mikro tanımları bulunmalıdır. İş merkezi için makine alanı eklemek mevcut iş emri planlama eşlemesini otomatik değiştirmez.

Kodlar tür içinde benzersizdir, pasif kayıt da tekrar kullanılamaz. Ar-Ge yazamaz. Tanımlar ve detaylar ChangeLog ile kaydedilir. İçe aktarılan referansların mevcut alanları değiştirilmez; detay eklenirken JSON kaynak bilgisi korunur. Tekrar toplu referans içe aktarma işlemi yerel ekleri koruyacak şekilde ayrıca ele alınmalıdır.

Migration: MachineReferences1794000012000 yalnız yerel tanım türü kontrolünü genişletir; veri silmez.

Test: test-production-reference-create.mjs gerçek yerel SQL transaction içinde makine/grup/merkez/operasyon/detay oluşturup geri alır. Yetki, yinelenen kod, geçersiz grup, süre ve grup sayısı sınırları doğrulandı. API ve web derlendi; tarayıcıda görsel kontrol yapılmadı.
