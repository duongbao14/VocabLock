import WidgetKit
import SwiftUI

struct VocabItem: Codable, Identifiable {
    let id: String
    let word: String
    let meaning: String
    let detail: String
}

struct VocabEntry: TimelineEntry {
    let date: Date
    let wordItem: VocabItem
    let streakDays: Int
    let todayProgress: String
}

struct Provider: TimelineProvider {
    private let appGroup = "group.com.baro.vocablock"

    private let fallbackWord = VocabItem(
        id: "default_1",
        word: "resilient",
        meaning: "kiên cường, bền bỉ",
        detail: "(ex.) Small businesses proved remarkably resilient."
    )

    func placeholder(in context: Context) -> VocabEntry {
        VocabEntry(date: Date(), wordItem: fallbackWord, streakDays: 1, todayProgress: "0/10")
    }

    func getSnapshot(in context: Context, completion: @escaping (VocabEntry) -> Void) {
        let data = loadSharedData()
        let first = data.words.first ?? fallbackWord
        completion(VocabEntry(date: Date(), wordItem: first, streakDays: data.streak, todayProgress: data.progress))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<VocabEntry>) -> Void) {
        let data = loadSharedData()
        let words = data.words.isEmpty ? [fallbackWord] : data.words
        let interval = [5, 15, 30, 60].contains(data.refreshMinutes) ? data.refreshMinutes : 15

        var entries: [VocabEntry] = []
        let currentDate = Date()

        for index in 0..<words.count {
            let entryDate = Calendar.current.date(byAdding: .minute, value: index * interval, to: currentDate) ?? currentDate
            entries.append(
                VocabEntry(
                    date: entryDate,
                    wordItem: words[index],
                    streakDays: data.streak,
                    todayProgress: data.progress
                )
            )
        }

        let timeline = Timeline(entries: entries, policy: .atEnd)
        completion(timeline)
    }

    private func loadSharedData() -> (words: [VocabItem], streak: Int, progress: String, refreshMinutes: Int) {
        guard let defaults = UserDefaults(suiteName: appGroup) else {
            return ([fallbackWord], 1, "0/10", 15)
        }

        let streak = Int(defaults.string(forKey: "streak_days") ?? "1") ?? 1
        let progress = defaults.string(forKey: "today_progress") ?? "0/10"
        let refreshMinutes = Int(defaults.string(forKey: "widget_refresh_minutes") ?? "15") ?? 15

        var decodedWords: [VocabItem] = []
        if let jsonString = defaults.string(forKey: "vocab_json"),
           let jsonData = jsonString.data(using: .utf8),
           let items = try? JSONDecoder().decode([VocabItem].self, from: jsonData) {
            decodedWords = items
        }

        return (decodedWords, streak, progress, refreshMinutes)
    }
}

struct VocabLockWidgetEntryView: View {
    var entry: Provider.Entry
    @Environment(\.widgetFamily) var family

    private var cleanDetail: String {
        entry.wordItem.detail.replacingOccurrences(of: "**", with: "")
    }

    var body: some View {
        switch family {
        case .accessoryRectangular:
            // Giao diện Widget chữ nhật ngoài Màn hình khóa iPhone
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: 4) {
                    Text(entry.wordItem.word)
                        .font(.headline)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    Text("🔥\(entry.streakDays)d")
                        .font(.caption2.bold())
                }

                Text(entry.wordItem.meaning)
                    .font(.subheadline.weight(.semibold))
                    .lineLimit(1)

                Text(cleanDetail)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .widgetBackgroundCompat()

        default:
            // Giao diện Widget trên Màn hình chính iPhone
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("VocabLock")
                        .font(.caption2.bold())
                        .foregroundStyle(.secondary)
                    Spacer()
                    Text("🔥 \(entry.streakDays) ngày · \(entry.todayProgress)")
                        .font(.caption2.bold())
                        .foregroundStyle(.orange)
                }

                Text(entry.wordItem.word)
                    .font(.title3.bold())
                    .lineLimit(1)

                Text(entry.wordItem.meaning)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(.blue)
                    .lineLimit(1)

                Text(cleanDetail)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .widgetBackgroundCompat()
        }
    }
}

extension View {
    @ViewBuilder
    func widgetBackgroundCompat() -> some View {
        if #available(iOS 17.0, *) {
            self.containerBackground(.fill.tertiary, for: .widget)
        } else {
            self.padding(8)
        }
    }
}

@main
struct VocabLockWidget: Widget {
    let kind: String = "VocabLockWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            VocabLockWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("VocabLock Từ Vựng")
        .description("Học từ vựng và theo dõi chuỗi ngày học ngay ngoài màn hình khóa.")
        .supportedFamilies([.accessoryRectangular, .systemSmall, .systemMedium])
    }
}