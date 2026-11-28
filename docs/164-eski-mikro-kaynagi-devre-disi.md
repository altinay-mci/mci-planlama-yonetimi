# Eski Mikro kaynağının akıştan çıkarılması

28 Kasım 2026: Kullanıcı talebiyle `MikroDB_V16_SBACNC` uygulama aktarım akışından çıkarıldı.

- Güncel Mikro API ve SQL hedefi `MikroDesktop_SBACNC_TEST`; firma kodu `SBACNC_TEST`.
- `import-mikro-raw-materials.mjs` eski snapshot aktarımı kapatıldı. `--apply` dahil tüm çağrılar bağlantı kurmadan ve veri okumadan durur.
- Ham madde aktarım modeli yalnız güncel test kaynağını kabul eder. Eski snapshot ile aktarım reddedilir.
- Güncel tam kaynak akışı `export-mikro-api-source.mjs` → `import-mikro-api-source.mjs` üzerinden devam eder.
- Eski tarihli raporlar ve uygulanmış başlangıç migration'ının kaynak metadatası tarihçe olarak korunur; bunlar eski veritabanına bağlantı kurmaz.
- SQL veritabanları, mevcut uygulama kayıtları ve Mikro verileri silinmedi veya değiştirilmedi.

Doğrulama: `node scripts/test-retired-mikro-source.mjs`.
