# TINVIA Mobile

TINVIA, Android telefonundaki müzikleri çalan hızlı ve sade bir müzik oynatıcıdır. Kitaplık oluşturmak için dosyalarını başka bir yere taşıman gerekmez; telefonundaki ses dosyalarını bulur ve çalar.

[English README](./README.md)

## Kurulum

1. GitHub Releases sayfasından son `app-release.apk` dosyasını indir.
2. Telefonda dosyaya dokun.
3. Android "Bilinmeyen kaynaklar" için izin isterse, TINVIA için izni aç (Ayarlar → Uygulamalar → Özel erişim → Bilinmeyen uygulamaları yükle).
4. Kurulduktan sonra TINVIA'yı aç; ilk açılışta müziklerine erişim izni ver.

> Not: APK imzası sürümden sürüme aynı olmalıdır; yeni sürümü kurarken eski sürümün üzerine güncelleme olarak kur.

## Özellikler

- **Kitaplık:** Şarkılar, albümler, sanatçılar, beğenilenler ve çalma listeleri.
- **Arama:** Şarkı, albüm ve sanatçıya göre gruplu sonuçlar.
- **Oynatıcı:** Kuyruk yönetimi, karıştır, tekrar, oynatma hızı, uyku zamanlayıcısı.
- **Arka plan:** Uygulama kapalıyken de çalar; bildirim ve kilit ekranından kontrol edilir.
- **Şarkı sözleri:** İnternet varsa sözleri bulur; zamanlı sözlerde aktif satır vurgulanır ve tam ekran modu vardır.
- **Dosyadan aç:** Dosya yöneticisinden “TINVIA ile aç” seçebilirsin. Bu şekilde açılan dosyalar kitaplığına otomatik eklenmez, geçici olarak çalınır.
- **Ana ekran widget'ları:** Uygulamayı açmadan çal/duraklat, ileri/geri.
- **Görünüm:** Koyu/açık/sistem teması, vurgu rengi, Türkçe/İngilizce arayüz, mini oynatıcı ve alt bar yerleşim seçenekleri.

## SSS

**Müziklerim görünmüyor.**
İlk açılışta ses dosyalarına erişim izni ver. İzin yoksa Kitaplık ekranındaki uyarı kartından yeniden isteyebilirsin. İzin kalıcı olarak reddedildiyse “Ayarları aç” butonuyla izni aç.

**Kapaklar (albüm görselleri) neden sonradan geliyor?**
Kapaklar ilk taramada değil, arka planda kademeli çözülür. Birkaç saniye içinde görünmeye başlar; gömülü kapağı olmayan dosyalarda ikon görünür.

**Şarkı sözleri için internet gerekli mi?**
Sadece sözler ilk kez aranırken. Bulunan sözler cihazda önbelleğe alınır ve internetsiz de açılır.

**Dosyadan açtığım şarkı kitaplığıma eklenmedi.**
Bu bilinçli: “TINVIA ile aç” geçici çalma içindir; dosya kitaplığa, geçmişe veya tarama verisine eklenmez. Kalıcı olmasını istiyorsan dosyayı telefona indirip normal taramayla kitaplığa ekleyebilirsin.

**Uygulama arka planda duruyor mu?**
Evet. Bildirimden veya kilit ekranından kontrol edebilirsin. Bazı üreticiler pil tasarrufu için uygulamayı kısıtlayabilir; TINVIA için pil optimizasyonunu kapatmak arka plan çalmayı daha kararlı yapar.

**Widget'ı nasıl eklerim?**
Ana ekrana uzun bas → Widget'lar → TINVIA → istediğin boyutu (bar, kompakt, kare kapak) seç.

**Hangi ses formatları desteklenir?**
Cihazın desteklediği formatlar (genellikle mp3, m4a/aac, flac, wav, ogg/opus).

## Gizlilik

TINVIA hiçbir analiz/takip verisi göndermez, reklam içermez. Sadece şarkı sözü ve sanatçı görseli gibi özellikler kullanıldığında genel API'lere istek yapılır.

## Lisans

[LICENSE](./LICENSE) dosyasına bak.
