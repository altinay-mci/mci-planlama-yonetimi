# Sunucu taşıma hazırlığı sonucu

13 Kasım 2026 · 16:19 (Türkiye)

## Hazırlanan özel paket

Yerel konum: `.local/server-transfer/20261113-161944/MCi-Sunucu-Tasima.zip`

Boyut: 118.333.931 bayt (yaklaşık 113 MiB).

SHA256:

```text
09a451503f4e19782a66f88916cff66aeb5f10491b9c45e05b61ade68f8df160
```

Paket GitHub'da değildir. Şirket kayıtları, `.env`, LAN hesap hashleri, özel TLS anahtarı ve Windows hesabına bağlı şifreli Mikro bağlantıları içerir. Paket klasörünün erişimi mevcut kullanıcı, SYSTEM ve yöneticilerle sınırlandırıldı; SQL servisine yalnız yeni yedek klasöründe gereken izin verildi. Paket şifreli bir ZIP değildir: yalnız yetkili sunucuya güvenli dosya aktarımıyla taşıyın; herkese açık bağlantı oluşturmayın.

Paket yanındaki `SHA256SUMS.txt` ve `verification.json` dosyaları da yereldir. ZIP içinde `manifest.json`, SQL yedeği, 323 doğrulanan dosya ve sunucu Codex talimatının kopyası bulunur.

## Veri doğrulaması

Kaynak uygulama DB: `MciProductPilot`, SQL sürümü `17.0.1000.7`.

COPY_ONLY/CHECKSUM yedeği alındı, RESTORE VERIFYONLY geçti. Benzersiz yeni geçici DB'ye gerçek restore yapıldı, DBCC CHECKDB geçti, 16 tablonun tüm sayımları kaynakla karşılaştırıldı. Yalnız oluşturulan geçici doğrulama DB'si ardından kaldırıldı. ZIP içindeki her dosyanın boyutu/SHA256 değeri manifestle doğrulandı.

| Kayıt | Sayı |
|---|---:|
| Ürün | 12.982 |
| Algoritma sürümü | 30 |
| Ürün ailesi | 1.126 |
| Üretim kartı | 3.959 |
| Reçete | 15.706 |
| Reçete satırı | 218 |
| Rota | 16.358 |
| Üretim referansı | 88 |
| Sarf kartı | 860 |
| Değişiklik kaydı | 13.207 |
| Migration | 13 |

Diğer tablolar dahil tam sayımlar özel paket manifestindedir. Yerel 14 iş akışı korundu (6 ready, 4 failed, 4 done). Çevrimdışı outbox'ta 0 kayıt bulundu. Başarısız/belirsiz iş akışları silinmedi veya otomatik yeniden yürütülmedi.

Kaynak LAN/API kısa süre durdurulup yeniden açıldı. API ve geliştirme arayüzü HTTP 200 döndü; 8443 LAN dinleyicisi doğrulandı. Yedekten sonra kaynakta devam eden çalışmalar bu hazırlık paketine dahil değildir; son geçişte güncel yedek gerekir.

## Sunucuda kullanılacak talimat

[Sunucudaki Codex promptu](114-sunucudaki-codex-promptu.md)

[Genel taşıma rehberi](113-github-ve-sunucuya-tasima.md)

Hedefe paketi ve hash dosyasını ayrı kopyalayın. Sunucu SQL'i en az kaynak sürümü desteklemeli. SQL loginleri, Windows servis/görevleri, tarayıcı localStorage'ı ve Mikro/WMS veritabanlarının kendisi uygulama yedeğinde değildir. Mikro sırları yeni kullanıcıda yeniden girilecek; eski onaylar karantinada kalacak. Canlı hedefe geçiş yapılmadı.
