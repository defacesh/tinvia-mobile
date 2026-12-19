import WidgetKit
import SwiftUI

// iOS counterpart of the Android widgets.
// Reads the shared snapshot from an App Group written by the RN bridge.
// NOTE: this repo has no iOS target yet; see README.md in this folder.

private let appGroup = "group.io.github.defacesh.tinviamobile"

private enum WidgetKeys {
    static let title = "widget.title"
    static let artist = "widget.artist"
    static let playing = "widget.playing"
    static let artworkFile = "widget.artworkFile"
    static let positionMs = "widget.positionMs"
    static let durationMs = "widget.durationMs"
    static let accentHex = "widget.accentHex"
}

struct WidgetSnapshot {
    var title: String
    var artist: String
    var playing: Bool
    var artworkFile: String?
    var positionMs: Double
    var durationMs: Double
    var accentHex: String

    static let placeholder = WidgetSnapshot(
        title: "TINVIA",
        artist: "",
        playing: false,
        artworkFile: nil,
        positionMs: 0,
        durationMs: 0,
        accentHex: "#E6E8EC"
    )

    static func load() -> WidgetSnapshot {
        guard let defaults = UserDefaults(suiteName: appGroup) else { return placeholder }
        return WidgetSnapshot(
            title: defaults.string(forKey: WidgetKeys.title) ?? "TINVIA",
            artist: defaults.string(forKey: WidgetKeys.artist) ?? "",
            playing: defaults.bool(forKey: WidgetKeys.playing),
            artworkFile: defaults.string(forKey: WidgetKeys.artworkFile),
            positionMs: defaults.double(forKey: WidgetKeys.positionMs),
            durationMs: defaults.double(forKey: WidgetKeys.durationMs),
            accentHex: defaults.string(forKey: WidgetKeys.accentHex) ?? "#E6E8EC"
        )
    }
}

private func color(hex: String) -> Color {
    var value: UInt64 = 0
    let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
    Scanner(string: clean).scanHexInt64(&value)
    let r = Double((value & 0xFF0000) >> 16) / 255
    let g = Double((value & 0x00FF00) >> 8) / 255
    let b = Double(value & 0x0000FF) / 255
    return Color(red: r, green: g, blue: b)
}

private func contrastOn(_ hex: String) -> Color {
    var value: UInt64 = 0
    let clean = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
    Scanner(string: clean).scanHexInt64(&value)
    let r = Double((value & 0xFF0000) >> 16) / 255
    let g = Double((value & 0x00FF00) >> 8) / 255
    let b = Double(value & 0x0000FF) / 255
    let luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
    return luminance > 0.45 ? Color(red: 0.08, green: 0.09, blue: 0.10) : .white
}

private func formatTime(_ ms: Double) -> String {
    guard ms > 0 else { return "00:00" }
    let total = Int(ms / 1000)
    return String(format: "%02d:%02d", total / 60, total % 60)
}

private func artworkImage(_ snapshot: WidgetSnapshot) -> Image? {
    guard
        let file = snapshot.artworkFile,
        let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroup),
        let data = try? Data(contentsOf: container.appendingPathComponent(file)),
        let ui = UIImage(data: data)
    else { return nil }
    return Image(uiImage: ui)
}

struct TinviaEntry: TimelineEntry {
    let date: Date
    let snapshot: WidgetSnapshot
}

struct TinviaProvider: TimelineProvider {
    func placeholder(in context: Context) -> TinviaEntry {
        TinviaEntry(date: Date(), snapshot: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (TinviaEntry) -> Void) {
        completion(TinviaEntry(date: Date(), snapshot: .load()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<TinviaEntry>) -> Void) {
        let entry = TinviaEntry(date: Date(), snapshot: .load())
        completion(Timeline(entries: [entry], policy: .never))
    }
}

// 2x2 role: cover-first mini control card.
struct TinviaSmallView: View {
    let snapshot: WidgetSnapshot

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Group {
                if let image = artworkImage(snapshot) {
                    image.resizable().scaledToFill()
                } else {
                    ZStack {
                        Color.white.opacity(0.06)
                        Image(systemName: "music.note").foregroundStyle(.white.opacity(0.5))
                    }
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

            Text(snapshot.title)
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(Color(red: 0.96, green: 0.97, blue: 0.98))
                .lineLimit(1)

            HStack(spacing: 8) {
                Spacer(minLength: 0)
                Link(destination: URL(string: "tinvia://widget/toggle")!) {
                    ZStack {
                        Circle().fill(color(hex: snapshot.accentHex))
                        Image(systemName: snapshot.playing ? "pause.fill" : "play.fill")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(contrastOn(snapshot.accentHex))
                    }
                    .frame(width: 34, height: 34)
                }
                Link(destination: URL(string: "tinvia://widget/next")!) {
                    Image(systemName: "forward.end.fill")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(.white.opacity(0.85))
                        .frame(width: 30, height: 34)
                }
            }
        }
        .padding(8)
        .containerBackground(for: .widget) {
            ZStack {
                Color(red: 0.086, green: 0.106, blue: 0.137)
                LinearGradient(colors: [.white.opacity(0.08), .clear], startPoint: .topLeading, endPoint: .bottomTrailing)
            }
        }
    }
}

// 3x2 role: detail & time card.
struct TinviaMediumView: View {
    let snapshot: WidgetSnapshot

    private var progress: Double {
        snapshot.durationMs > 0 ? min(1, max(0, snapshot.positionMs / snapshot.durationMs)) : 0
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                Group {
                    if let image = artworkImage(snapshot) {
                        image.resizable().scaledToFill()
                    } else {
                        ZStack {
                            Color.white.opacity(0.06)
                            Image(systemName: "music.note").foregroundStyle(.white.opacity(0.5))
                        }
                    }
                }
                .frame(width: 52, height: 52)
                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))

                VStack(alignment: .leading, spacing: 2) {
                    Text(snapshot.title)
                        .font(.system(size: 15, weight: .bold))
                        .foregroundStyle(Color(red: 0.96, green: 0.97, blue: 0.98))
                        .lineLimit(1)
                    Text(snapshot.artist)
                        .font(.system(size: 12))
                        .foregroundStyle(.white.opacity(0.62))
                        .lineLimit(1)
                    Text("\(formatTime(snapshot.positionMs)) / \(formatTime(snapshot.durationMs))")
                        .font(.system(size: 11).monospacedDigit())
                        .foregroundStyle(.white.opacity(0.45))
                }
                Spacer(minLength: 0)
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(.white.opacity(0.14))
                    Capsule().fill(color(hex: snapshot.accentHex)).frame(width: geo.size.width * progress)
                }
            }
            .frame(height: 2)

            HStack(spacing: 18) {
                Spacer(minLength: 0)
                Link(destination: URL(string: "tinvia://widget/prev")!) {
                    Image(systemName: "backward.end.fill").font(.system(size: 14, weight: .bold)).foregroundStyle(.white.opacity(0.9))
                }
                Link(destination: URL(string: "tinvia://widget/toggle")!) {
                    ZStack {
                        Circle().fill(color(hex: snapshot.accentHex))
                        Image(systemName: snapshot.playing ? "pause.fill" : "play.fill")
                            .font(.system(size: 13, weight: .bold))
                            .foregroundStyle(contrastOn(snapshot.accentHex))
                    }
                    .frame(width: 36, height: 36)
                }
                Link(destination: URL(string: "tinvia://widget/next")!) {
                    Image(systemName: "forward.end.fill").font(.system(size: 14, weight: .bold)).foregroundStyle(.white.opacity(0.9))
                }
                Spacer(minLength: 0)
            }
        }
        .padding(12)
        .containerBackground(for: .widget) {
            ZStack {
                Color(red: 0.086, green: 0.106, blue: 0.137)
                LinearGradient(colors: [.white.opacity(0.08), .clear], startPoint: .topLeading, endPoint: .bottomTrailing)
            }
        }
    }
}

struct TinviaWidget: Widget {
    let kind = "TinviaWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: TinviaProvider()) { entry in
            if #available(iOSApplicationExtension 17.0, *) {
                // Role split matches Android: small = cover card, medium = detail/time card.
                TinviaWidgetEntryView(snapshot: entry.snapshot)
            } else {
                TinviaWidgetEntryView(snapshot: entry.snapshot)
            }
        }
        .configurationDisplayName("TINVIA")
        .description("Now playing for TINVIA.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct TinviaWidgetEntryView: View {
    @Environment(\.widgetFamily) private var family
    let snapshot: WidgetSnapshot

    var body: some View {
        switch family {
        case .systemMedium:
            TinviaMediumView(snapshot: snapshot)
        default:
            TinviaSmallView(snapshot: snapshot)
        }
    }
}

@main
struct TinviaWidgetBundle: WidgetBundle {
    var body: some Widget {
        TinviaWidget()
    }
}
