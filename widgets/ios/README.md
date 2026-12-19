# iOS WidgetKit karşılığı

Bu klasör **referans şablonudur**; bu repoda iOS hedefi yok (uygulama Android odaklı).
`TinviaWidget.swift`, Android widget'larının iOS karşılığıdır ve aynı rol ayrımını kullanır:

- `.systemSmall` (2x2): kapak odaklı mini kontrol kartı (Play/Pause + Next).
- `.systemMedium` (3x2): küçük kapak + parça/sanatçı + süre + progress + Prev/Play/Next.

## Paylaşılan state sözleşmesi

App Group: `group.io.github.defacesh.tinviamobile`

| Anahtar | Tip | Açıklama |
|---|---|---|
| `widget.title` | String | Parça adı |
| `widget.artist` | String | Sanatçı |
| `widget.playing` | Bool | Çalıyor mu |
| `widget.artworkFile` | String? | App Group container içindeki kapak dosyası adı |
| `widget.positionMs` | Double | Pozisyon (ms) |
| `widget.durationMs` | Double | Süre (ms) |
| `widget.accentHex` | String | Kapaktan türetilen vurgu rengi (`#RRGGBB`) |

Android tarafındaki `WidgetData` (SharedPreferences `tinvia_widget`) ile aynı alanları taşır;
JS köprüsü (`src/widgets/widgetBridge.js`) her iki platformda bu anlık görüntüyü yazar.

## Kurulum adımları (iOS hedefi eklendiğinde)

1. Xcode'da bir **Widget Extension** hedefi ekle (`TinviaWidget`).
2. Ana uygulama ve widget hedefine **App Groups** yeteneği ekle: `group.io.github.defacesh.tinviamobile`.
3. `TinviaWidget.swift` dosyasını widget hedefine ekle.
4. URL scheme: `tinvia://widget/{toggle|next|prev}` yollarını ana uygulamada dinle
   (React Native `Linking` ile) ve mevcut `controller` fonksiyonlarına bağla.
5. Kapak dosyasını App Group container'ına yaz (Android'deki `tinvia-art` cache klasörünün karşılığı).

## Notlar

- iOS 17+ ile `Button(intent:)` / `AppIntent` kullanılırsa uygulama açılmadan kontrol mümkün olur;
  şablon şimdilik `Link` ile uygulamaya yönlendiriyor (widgetURL).
- Gerçek blur/cam efekti için `containerBackground` + materyal kullanıldı; Android'de RemoteViews
  blur desteklemediği için yarı saydam cam yüzey taklit edilir.
