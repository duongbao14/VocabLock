import WidgetKit
import SwiftUI

let APP_GROUP = "group.com.baro.vocablock"

struct VocabItem: Codable {
    let id: String
    let word: String
    let meaning: String
    let detail: String
}

struct VocabEntry: TimelineEntry {
    let date: Date
    let item: VocabItem
}

struct VocabProvider: TimelineProvider {
    let slotOffset: Int // 0 = ô trái (từ chẵn), 1 = ô phải (từ lẻ)

    let fallbackList: [VocabItem] = [
        VocabItem(id: "1", word: "close", meaning: "đóng", detail: "(đg.) Ngừng mở hoặc sử dụng chương trình, cửa sổ hay tập tin."),
        VocabItem(id: "2", word: "kind", meaning: "tử tế", detail: "(ex.) It was **kind** of you to help your neighbor."),
        VocabItem(id: "3", word: "resilient", meaning: "kiên cường", detail: "(ex.) She remained **resilient** despite the setbacks."),
        VocabItem(id: "4", word: "pragmatic", meaning: "thực tế", detail: "(tt.) Giải quyết vấn đề dựa trên tình huống thực tiễn.")
    ]

    func loadWords() -> [VocabItem] {
        guard let defaults = UserDefaults(suiteName: APP_GROUP),
              let jsonString = defaults.string(forKey: "vocab_json"),
              let data = jsonString.data(using: .utf8),
              let list = try? JSONDecoder().decode([VocabItem].self, from: data),
              !list.isEmpty else {
            return fallbackList
        }
        return list
    }

    func placeholder(in context: Context) -> VocabEntry {
        VocabEntry(date: Date(), item: fallbackList[slotOffset % fallbackList.count])
    }

    func getSnapshot(in context: Context, completion: @escaping (VocabEntry) -> Void) {
        let words = loadWords()
        completion(VocabEntry(date: Date(), item: words[slotOffset % words.count]))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<VocabEntry>) -> Void) {
        let words = loadWords()
        var entries: [VocabEntry] = []
        let now = Date()

        // Lên lịch tự lật sang từ mới mỗi 30 phút trong 12 giờ tới
        for step in 0..<24 {
            let entryDate = Calendar.current.date(byAdding: .minute, value: step * 30, to: now)!
            let index = (step * 2 + slotOffset) % words.count
            entries.append(VocabEntry(date: entryDate, item: words[index]))
        }

        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

struct VocabLockScreenView: View {
    var entry: VocabEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 1) {
            Text(entry.item.word)
                .font(.system(size: 16, weight: .bold, design: .serif))
                .lineLimit(1)

            Text(entry.item.meaning)
                .font(.system(size: 13, weight: .semibold))
                .lineLimit(1)

            Text(LocalizedStringKey(entry.item.detail))
                .font(.system(size: 10.5))
                .lineLimit(2)
                .opacity(0.9)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
        .containerBackground(.clear, for: .widget)
    }
}

struct VocabWidgetLeft: Widget {
    let kind: String = "VocabWidgetLeft"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: VocabProvider(slotOffset: 0)) { entry in
            VocabLockScreenView(entry: entry)
        }
        .configurationDisplayName("Từ vựng (Ô trái)")
        .description("Tự đổi từ vựng mỗi 30 phút.")
        .supportedFamilies([.accessoryRectangular])
    }
}

struct VocabWidgetRight: Widget {
    let kind: String = "VocabWidgetRight"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: VocabProvider(slotOffset: 1)) { entry in
            VocabLockScreenView(entry: entry)
        }
        .configurationDisplayName("Từ vựng (Ô phải)")
        .description("Đặt cạnh ô trái để học 2 từ cùng lúc không trùng.")
        .supportedFamilies([.accessoryRectangular])
    }
}

@main
struct VocabWidgetBundle: WidgetBundle {
    var body: some Widget {
        VocabWidgetLeft()
        VocabWidgetRight()
    }
}