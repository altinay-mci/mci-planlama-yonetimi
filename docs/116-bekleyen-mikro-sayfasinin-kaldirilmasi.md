# Bekleyen Mikro işlemleri sayfasının kaldırılması

14 Kasım 2026

Kullanıcı isteğiyle Bekleyen Mikro işlemleri sayfası, sol menü bağlantısı ve çevrimdışı banttaki bu sayfaya giden düğme kaldırıldı. Sayfayı gösteren bileşen silindi; diğer ekranların çevrimdışı durum bilgisi ayrı OfflineContext bileşenine taşındı.

Eski oturumda `offline` sayfası seçiliyse geçersiz sayfa olarak değerlendirilip Ürünler ekranına dönülür. Aktarım bildirimi artık kaldırılan sayfaya yönlendirme yapmaz.

Bu değişiklik ekran kapsamındadır: SQL kayıtları, mevcut çevrimdışı taslaklar ve API kuyruğu silinmedi. Çevrimdışı durum uyarısı korunur; otomatik Mikro gönderimi eklenmedi.

Web TypeScript kontrolü ve Vite derlemesi geçti. GitHub gönderimi kullanıcı onayı bekler.
