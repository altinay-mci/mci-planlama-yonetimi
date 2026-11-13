# Tek işlemle aktif iş emri oluşturma

13.11.2026 — Kullanıcı talebiyle üç ayrı onay ekranı tek form ve tek “İş emri oluştur” düğmesine dönüştürüldü.

- Miktar, tarihler ve 40 karakterlik Planlama notu tek formda girilir. Not ayrı bir paneldedir; iş emri ve PDF formunda kullanılır.
- Mevcut talep fişi → planlanan iş emri → aktifleştirme sırası sunucuda korunur. Doğrudan aktif iş emri kaydı açılmaz.
- Tek düğme Planlama onayıdır. İhtiyaç yoksa mevcut ek onay sorusu korunur. Mamul/yarı mamul alt stok kontrolleri geçerlidir; Blank için hammadde stok engeli uygulanmaz.
- İşlem sunucuda arka planda ilerler; tarayıcı durum bilgisini sorgular. Ağ isteği boyunca üç aşamanın tamamlanması beklenmez.
- Her aşamanın sonucu yerel kalıcı işlem kaydına yazılır. Hata sonrası “Kalan aşamaları tamamla” aynı talebi kullanır; mevcut planlanan/aktif iş emri yeniden oluşturulmaz. Talep gönderim sonucu belirsizse otomatik yeni talep gönderilmez.
- Önceden oluşturulmuş talep ve planlanan iş emirleri bağlantı tablosundan tek işlemle aktif iş emrine tamamlanabilir. Not değiştirilmezse mevcut talep notu korunur.
- İşlem kesildiyse aynı ürün yeniden açıldığında tamamlanmamış işlem gösterilir. Kaynak değişirse mevcut önizleme/doğrulama kontrolleri yeniden çalışır.
- Üç aşama tek SQL transaction değildir. Sonraki aşama başarısız olursa önceki kayıt korunur, durum ve hata gösterilir.

Doğrulama: API/frontend derlemesi; taklit servislerle sıralama, çift tıklama, kısmi hata, devam, rol ve yeniden başlatma testleri; taklit SQL ile aktifleştirme notu ve diğer alanların korunması. Bu geliştirme için Mikro’da gerçek yeni iş emri oluşturulmadı.

## Boş işlem yanıtı düzeltmesi — 13.11.2026

Devam eden işlem bulunmadığında Nest boş gövde döndürebiliyordu. Ortak HTTP yardımcı fonksiyonunun oluşturduğu hata nesnesi ekran tarafından işlem sanıldığı için kimliksiz sorgu “Geçersiz işlem” hatasına yol açıyordu. Son işlem sorgusu artık `{workflow:null}` döndürür. Ekran geçerli UUID ve durum içermeyen nesneleri işlem olarak kabul etmez. Gerçek HTTP boş sonuç testi ve frontend yanıt doğrulama testi eklendi; Mikro verisi değiştirilmedi.
