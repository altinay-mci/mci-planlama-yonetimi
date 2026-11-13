# MTC sektör tanımı eksikliği — giderildi

10 Kasım 2026. Kullanıcının ekranındaki `813165e9-4abe-4bef-b60f-71f506f55042` işlemi, `180747132080005` stok güncellemesinde durdu. API’nin gerçek hata metni: “Sektör kodu : MTC Lütfen uygun bir sektör kodu giriniz veya boş bırakınız.” Stokta `sto_sektor_kodu=MTC` olduğu halde SBACNC_TEST firmasının `STOK_SEKTORLERI` tablosu boştu. Diğer ana/alt grup, kategori ve muhasebe grup tablolarında tanımlar mevcuttu.

## Gerçek test firmasında yapılan düzeltme

- Firma SBACNC_TEST ve veritabanı MikroDesktop_SBACNC_TEST doğrulandı.
- Stok kartındaki sektör kodu silinmedi/değiştirilmedi. API `KayitKaydetV2`, tablo 8, ekleme ile `sktr_kod=MTC`, `sktr_ismi=MTC` tanımı oluşturuldu. İş anlamı tahmin edilmedi; ad mevcut kodun aynısıdır.
- Önceden kullanıcı tarafından gönderilmek istenen stok adı ve `Tam_Uzunluk_L1=7000` değeri yerelde hâlâ aynı olduğu doğrulandıktan sonra aynı stok GUID’iyle güncellendi. Ölçü kullanıcı girişidir; otomatik düzeltilmedi.
- Ad ve L1 Mikro’dan geri okunarak doğrulandı. Audit alanları dışındaki diğer stok sütunları ve diğer bütün kullanıcı alanları önceki değerlerle bire bir karşılaştırıldı; değişmemiştir. Blank/yarı mamul kodları, kısa isim, nominal D1, reçete ve rotalar değiştirilmedi.
- Önce/sonra görüntüleri ve işlem sonucu `.local/mikro-api/repair-mtc-1794339354163` klasöründedir. Gizli bağlantı bilgileri içermez. Hedefli düzeltme betiği `scripts/repair-mikro-mtc-test-update.mjs`.
- Sonrasında uygulamanın kendi önizleme/iş akışı çalıştırıldı: değişiklik kalmadı; yedi işlem de mevcut kaydı kullandı. `ec9d7816-ef8b-4845-b6a7-7a169d7c34bd` doğrulama işi **completed** oldu. Önceki başarısız iş geçmiş kaydı olarak korunur.

## Kalıcı yazılım düzeltmeleri

- Stok güncellemesinde mevcut sektör tanımı eksik/pasifse gönderim öncesinde açık hata gösterilir. Sistem kendiliğinden yeni sektör kodları üretmez veya mevcut stok sektörünü boşaltmaz.
- Mikro API’nin gerçek hata nedeni arayüze döner. Şifre, API anahtarı ve tarihli parola özeti maskelenir; yanıt boyutu sınırlandırılır.
- Hata alan son işlem satırı “Gönderiliyor” yerine “Gönderilemedi” olarak kaydedilir ve hata nedeni satırda da gösterilir.
- Derleme, sahte API aktarım/kimlik bilgisi testleri geçti; eksik MTC tanımının önizlemede engellenmesi ve hata içindeki gizli bilgi maskelemesi için regresyon kontrolü eklendi. Gerçek API üzerinde yukarıdaki güncelleme ve geri okuma başarılı.

Resmî tablo başvurusu: [STOK_SEKTORLERI, tablo 8](https://apidocs.mikro.com.tr/tablo-alan-adlari/stok_sektorleri).
