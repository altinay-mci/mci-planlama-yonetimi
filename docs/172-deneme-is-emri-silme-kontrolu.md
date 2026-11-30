# Deneme iş emri ve bağlantılarının silinmesi

28 Kasım 2026: Kullanıcının talebiyle yalnız `MC14976A8AC618835833A4C8` deneme iş emri, 20 adet durumundayken uygulamanın `deletePreview` ve `deleteConfirm` akışıyla silindi. Hedef `192.168.1.184 / MikroDesktop_SBACNC_TEST`, API firması `SBACNC_TEST`. GitHub'a gönderilmedi.

Önizlemede bu iş emrine bağlı tek satırlık `MCITST 1` talebi ve sahipliği kesin deneme GUID'leri doğrulandı. Silme öncesinde hareket, gerçekleşen üretim/maliyet, rezervasyon, alt iş emri ve başka belge bağlantılarını engelleyen uygulama kontrolleri geçti. İşlem öncesi kayıtlar özel denetim dosyalarında saklandı.

| Tablo | Silinen deneme satırı | Kalan deneme satırı |
|---|---:|---:|
| ISEMIRLERI | 1 | 0 |
| URETIM_MALZEME_PLANLAMA | 2 | 0 |
| URETIM_ROTA_PLANLARI | 3 | 0 |
| ISEMRI_MALZEME_DURUMLARI | 2 | 0 |
| SIPARIS_ESLEME | 1 | 0 |
| URETIM_TALEPLERI | 1 | 0 |

Önce gerçek SQL transaction içinde silme denenip geri alındı. Deneme kayıtlarının tamamı ve eski kayıtların özetleri başlangıçla aynı kaldı. Ardından aynı silme kalıcı uygulandı.

İş emri kodu, talep GUID'i ve bütün kesin deneme kayıt GUID'leriyle tekrar sorgulandı; kalan kayıt bulunmadı. Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` rapor fonksiyonu bu iş emri için sıfır satır döndürdü. Mikro masaüstü rapor ekranı açılmadı. Aynı iş emri için ikinci silme önizlemesi kayıt bulunamadığı için reddedildi.

İşlem öncesi ve sonrası yalnız kesin deneme GUID'leri hariç tutularak 12 tablonun GUID sıralı kayıt sayıları ve SHA-256 içerik özetleri karşılaştırıldı. Tamamı aynı kaldı: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`.

Eski kayıtlar, stok/ürün kartları, ana reçeteler ve ürün rotaları değişmedi. Stok veya üretim gerçekleşme hareketi oluşturulmadı.

Kanıt klasörü: `.local/sql-record-audit/delete-test-job-1795868534498/`. Uygulamanın silme öncesi yedeği: `.local/mikro-sql/audit/15a44ffa-012b-4663-9d4e-0de5c3ed7b98-delete-before.json`. Tek denemeyle sınırlı araç: `scripts/test-material-status-job-deletion.mjs --apply`. Silinmiş iş emri nedeniyle tekrar çalıştırılması yazma işleminden önce durur. Silme korumalarını doğrulayan `node scripts/test-work-order-delete.mjs` testi de geçti.
