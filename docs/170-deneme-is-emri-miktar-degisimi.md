# Deneme iş emri miktar değişikliği kontrolü

Sonraki azaltma testinde aynı iş emri 50 → 20 adet olarak güncellendi. Güncel sonuç [171 numaralı rapordadır](171-deneme-is-emri-miktar-azaltma.md); aşağıdaki değerler önceki artırma testine aittir.

28 Kasım 2026 tarihinde kullanıcının talebiyle yalnız `MC14976A8AC618835833A4C8` deneme iş emri 37 adetten 50 adede çıkarıldı. Hedef `192.168.1.184 / MikroDesktop_SBACNC_TEST`; API firması `SBACNC_TEST`. Bağlı talep `MCITST 1`. GitHub'a gönderilmedi.

## Sonuçlar

| Kontrol | Önce | Sonra |
|---|---:|---:|
| Üretim miktarı `HL-BL-HSS-M10` | 37 adet | 50 adet |
| Hammadde `B-S705-Ø10,5` | 3,10304274 kg | 4,193301 kg |
| Bağlı talep ve planlanan miktar | 37 | 50 |
| Talep–iş emri eşleşme miktarı | 37 | 50 |
| Malzeme durum satırı sayısı | 2 | 2 |
| Mikro raporu satırı sayısı | 2 | 2 |

Uygulamanın gerçek `planChangePreview` ve `planChangeConfirm` akışı çalıştırıldı. Önce aynı işlem SQL transaction içinde denenip geri alındı; deneme iş emrinin bütün kayıtları ve eski kayıtların özetleri başlangıçla aynı kaldı. Ardından değişiklik kalıcı uygulandı ve SQL'den tekrar okundu.

`URETIM_MALZEME_PLANLAMA` ile `ISEMRI_MALZEME_DURUMLARI` plan miktarları eşleşti. Mikro'nun `fn_IsEmriPlanSevkKarsilastirma` rapor fonksiyonu üretim planını 50, hammadde plan/sevk ihtiyacını 4,193301 gösterdi. Gerçekleşen miktarlar sıfır kaldı. Bu kontrol rapor fonksiyonu üzerinden yapıldı; Mikro masaüstü rapor ekranı açılmadı.

K, HT ve CG operasyonlarının plan miktarları 50 oldu. Operasyon GUID'leri, kodları ve merkezleri korundu. İlk oluşturma denetiminden K için 7.200 saniye hazırlık + 102 saniye/adet, HT için 3.600 saniye hazırlık + 40 saniye/adet, CG için 0 + 0 doğrulandı. Mevcut toplam sürelerle 37 adet üzerinden birebir eşleştikten sonra miktar değişikliğinde bu değerler kullanıldı. Hazırlık süresi bir kez, işlem süresi 50 adet için hesaplandı. Kaynak ana rota değiştirilmedi.

## Eski kayıtların korunması

İşlem öncesi ve sonrası 12 tablonun GUID sıralı tüm kayıtları, yalnız bu denemeye ait kesin GUID'ler dışarıda bırakılarak sayıldı ve SHA-256 ile karşılaştırıldı. Tamamı aynı kaldı: `ISEMIRLERI`, `URETIM_MALZEME_PLANLAMA`, `URETIM_ROTA_PLANLARI`, `SIPARIS_ESLEME`, `URETIM_TALEPLERI`, `ISEMRI_MALZEME_DURUMLARI`, `URETIM_OPERASYON_HAREKETLERI`, `STOK_HAREKETLERI`, `STOKLAR`, `URUNLER`, `URUN_RECETELERI`, `URUN_ROTALARI`.

Denemeye ait kayıt GUID'leri ve sayıları da aynı kaldı; yeni/çift kayıt oluşmadı. Malzeme durum satırlarında plan miktarları ve güncelleme tarihi dışındaki bütün alanlar öncekiyle karşılaştırılarak aynı bulundu. Stok/operasyon hareketi oluşturulmadı. İş emri planlanan (0) durumda bırakıldı.

Özel kanıtlar: `.local/sql-record-audit/quantity-change-1795868162512/`. Önce/sonra test kayıtları, 12 tablonun içerik özetleri, önizleme ve sonuç raporu burada saklandı. Yeniden çalıştırılabilir deneme aracı `scripts/test-material-status-quantity-change.mjs --apply` yalnız belirtilen test kimliklerini ve başlangıç miktarı 37'yi kabul eder; mevcut sonuç 50 olduğundan tekrar yazmadan durur.
