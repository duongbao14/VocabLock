import React, { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { CATEGORIES, INITIAL_WORDS, VocabItem } from "./src/initialWords";

const APP_GROUP = "group.com.baro.vocablock";
const STORAGE_WORDS_KEY = "@vocablock_words_v1";
const STORAGE_MODE_KEY = "@vocablock_widget_mode_v1";

type TabKey = "study" | "library" | "widget";
type WidgetMode = "unlearned" | "my_words" | "all";

// Tự động định dạng chữ nằm giữa **...** thành chữ in đậm
function renderFormattedDetail(text: string, baseStyle: any, boldStyle: any) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <Text key={idx} style={boldStyle}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    return (
      <Text key={idx} style={baseStyle}>
        {part}
      </Text>
    );
  });
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("study");
  const [words, setWords] = useState<VocabItem[]>(INITIAL_WORDS);
  const [widgetMode, setWidgetMode] = useState<WidgetMode>("unlearned");
  const [isLoaded, setIsLoaded] = useState(false);

  // State cho Tab Học thẻ (Flashcard)
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [studyOnlyUnlearned, setStudyOnlyUnlearned] = useState(true);

  // State cho Tab Kho từ & Modal thêm từ
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [modalVisible, setModalVisible] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newCategory, setNewCategory] = useState("Từ của tôi");

  // 1. Tải dữ liệu đã lưu trên iPhone khi mở app
  useEffect(() => {
    (async () => {
      try {
        const savedWords = await AsyncStorage.getItem(STORAGE_WORDS_KEY);
        const savedMode = await AsyncStorage.getItem(STORAGE_MODE_KEY);
        if (savedWords) setWords(JSON.parse(savedWords));
        if (savedMode) setWidgetMode(savedMode as WidgetMode);
      } catch (e) {
        console.log("Lỗi đọc dữ liệu:", e);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  // Danh sách từ dùng để đẩy ra Widget theo chế độ người dùng chọn
  const widgetQueue = useMemo(() => {
    let filtered = words;
    if (widgetMode === "unlearned") {
      filtered = words.filter((w) => !w.learned);
    } else if (widgetMode === "my_words") {
      filtered = words.filter((w) => w.category === "Từ của tôi");
    }
    const finalList = filtered.length > 0 ? filtered : words;
    return finalList.slice(0, 24);
  }, [words, widgetMode]);

  // Hàm đồng bộ xuống AsyncStorage + đẩy sang Lock Screen Widget
  const persistAndSync = async (
    updatedWords: VocabItem[],
    mode: WidgetMode,
    showAlert = false
  ) => {
    try {
      await AsyncStorage.setItem(STORAGE_WORDS_KEY, JSON.stringify(updatedWords));
      await AsyncStorage.setItem(STORAGE_MODE_KEY, mode);
    } catch (e) {
      console.log("Lỗi lưu AsyncStorage:", e);
    }

    let queue = updatedWords;
    if (mode === "unlearned") queue = updatedWords.filter((w) => !w.learned);
    if (mode === "my_words") queue = updatedWords.filter((w) => w.category === "Từ của tôi");
    if (queue.length === 0) queue = updatedWords;

    const payload = queue.slice(0, 24).map(({ id, word, meaning, detail }) => ({
      id,
      word,
      meaning,
      detail,
    }));

    try {
      const { ExtensionStorage } = require("@bacons/apple-targets");
      const storage = new ExtensionStorage(APP_GROUP);
      storage.set("vocab_json", JSON.stringify(payload));
      ExtensionStorage.reloadWidget();
      if (showAlert) {
        Alert.alert("Đã đồng bộ", `Đã nạp ${payload.length} từ ra Widget màn hình khóa.`);
      }
    } catch {
      if (showAlert) {
        Alert.alert(
          "Đã lưu trên App",
          "Dữ liệu đã lưu cục bộ. Widget ngoài màn hình khóa sẽ cập nhật khi chạy trên bản cài .ipa."
        );
      }
    }
  };

  useEffect(() => {
    if (isLoaded) {
      persistAndSync(words, widgetMode, false);
    }
  }, [words, widgetMode, isLoaded]);

  // Danh sách thẻ học trong Tab 1
  const studyDeck = useMemo(() => {
    return studyOnlyUnlearned ? words.filter((w) => !w.learned) : words;
  }, [words, studyOnlyUnlearned]);

  const currentCard = studyDeck.length > 0 ? studyDeck[cardIndex % studyDeck.length] : null;
  const learnedCount = useMemo(() => words.filter((w) => w.learned).length, [words]);

  const speakWord = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: "en-US", rate: 0.92 });
  };

  const handleMarkLearned = (id: string, status: boolean) => {
    const updated = words.map((item) =>
      item.id === id ? { ...item, learned: status } : item
    );
    setWords(updated);
    setIsFlipped(false);
    if (!studyOnlyUnlearned) {
      setCardIndex((prev) => prev + 1);
    }
  };

  // Xử lý thêm từ mới (tự động bôi đậm từ khóa nếu xuất hiện trong câu ví dụ)
  const handleAddWord = () => {
    const cleanWord = newWord.trim();
    const cleanMeaning = newMeaning.trim();
    let cleanDetail = newDetail.trim();

    if (!cleanWord || !cleanMeaning) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập đầy đủ từ tiếng Anh và nghĩa tiếng Việt.");
      return;
    }

    if (!cleanDetail) {
      cleanDetail = `(tv.) ${cleanMeaning}`;
    } else if (!cleanDetail.includes("**")) {
      const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b(${escaped})\\b`, "i");
      cleanDetail = cleanDetail.replace(regex, "**$1**");
    }

    const item: VocabItem = {
      id: Date.now().toString(),
      word: cleanWord,
      meaning: cleanMeaning,
      detail: cleanDetail,
      category: newCategory,
      learned: false,
      createdAt: Date.now(),
    };

    setWords([item, ...words]);
    setNewWord("");
    setNewMeaning("");
    setNewDetail("");
    setModalVisible(false);
  };

  const handleDeleteWord = (item: VocabItem) => {
    Alert.alert("Xóa từ vựng", `Bạn muốn xóa từ "${item.word}" khỏi kho?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: () => setWords(words.filter((w) => w.id !== item.id)),
      },
    ]);
  };

  // Lọc danh sách cho Tab 2
  const filteredLibrary = useMemo(() => {
    return words.filter((item) => {
      const matchQuery =
        item.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.meaning.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchQuery) return false;
      if (selectedCategory === "Tất cả") return true;
      if (selectedCategory === "Chưa thuộc") return !item.learned;
      return item.category === selectedCategory;
    });
  }, [words, searchQuery, selectedCategory]);

  // ==================== GIAO DIỆN TAB 1: HỌC THẺ ====================
  const renderStudyTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.statsBar}>
        <View>
          <Text style={styles.statsLabel}>Tiến độ ghi nhớ</Text>
          <Text style={styles.statsValue}>
            {learnedCount} / {words.length} từ đã thuộc
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.filterPill, studyOnlyUnlearned && styles.filterPillActive]}
          onPress={() => {
            setStudyOnlyUnlearned(!studyOnlyUnlearned);
            setCardIndex(0);
            setIsFlipped(false);
          }}
        >
          <Text style={styles.filterPillText}>
            {studyOnlyUnlearned ? "Đang lọc: Chưa thuộc" : "Đang hiện: Tất cả"}
          </Text>
        </TouchableOpacity>
      </View>

      {currentCard ? (
        <View style={styles.flashcardWrapper}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.flashcard}
            onPress={() => setIsFlipped(!isFlipped)}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{currentCard.category}</Text>
              </View>
              <TouchableOpacity
                style={styles.speakBtn}
                onPress={() => speakWord(currentCard.word)}
              >
                <Text style={styles.speakBtnText}>🔊 Phát âm</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.cardCenter}>
              <Text style={styles.flashWord}>{currentCard.word}</Text>
              {isFlipped ? (
                <View style={styles.cardBackBox}>
                  <Text style={styles.flashMeaning}>{currentCard.meaning}</Text>
                  <Text style={styles.flashDetail}>
                    {renderFormattedDetail(
                      currentCard.detail,
                      styles.flashDetail,
                      styles.flashDetailBold
                    )}
                  </Text>
                </View>
              ) : (
                <Text style={styles.flipHint}>Chạm vào thẻ để lật xem nghĩa</Text>
              )}
            </View>

            <Text style={styles.cardCounter}>
              Thẻ {(cardIndex % studyDeck.length) + 1} / {studyDeck.length}
            </Text>
          </TouchableOpacity>

          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.btnSkip]}
              onPress={() => {
                setIsFlipped(false);
                setCardIndex((prev) => prev + 1);
              }}
            >
              <Text style={styles.actionBtnText}>Chưa thuộc →</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.btnLearned]}
              onPress={() => handleMarkLearned(currentCard.id, !currentCard.learned)}
            >
              <Text style={styles.actionBtnText}>
                {currentCard.learned ? "Học lại từ này" : "Đã thuộc ✓"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Bạn đã thuộc hết bộ từ này!</Text>
          <Text style={styles.emptySub}>
            Thêm từ mới ở tab Kho từ hoặc chuyển sang chế độ xem tất cả để ôn lại.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => setStudyOnlyUnlearned(false)}
          >
            <Text style={styles.primaryBtnText}>Ôn tập lại tất cả từ</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  // ==================== GIAO DIỆN TAB 2: KHO TỪ ====================
  const renderLibraryTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Tìm từ tiếng Anh hoặc nghĩa..."
          placeholderTextColor="#777"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <TouchableOpacity style={styles.addBtn} onPress={() => setModalVisible(true)}>
          <Text style={styles.addBtnText}>+ Thêm từ</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 42 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {["Tất cả", "Chưa thuộc", ...CATEGORIES].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.catChipText,
                  selectedCategory === cat && styles.catChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredLibrary}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 24, paddingTop: 6 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.wordCard}
            onPress={() => speakWord(item.word)}
            onLongPress={() => handleDeleteWord(item)}
          >
            <View style={styles.wordCardHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Text style={styles.wordTitle}>{item.word}</Text>
                <Text style={styles.wordCatTag}>{item.category}</Text>
              </View>

              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <TouchableOpacity
                  style={[styles.statusBadge, item.learned && styles.statusBadgeDone]}
                  onPress={() => handleMarkLearned(item.id, !item.learned)}
                >
                  <Text style={styles.statusBadgeText}>
                    {item.learned ? "Đã thuộc" : "Đang học"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => handleDeleteWord(item)}>
                  <Text style={styles.deleteIcon}>✕</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.wordMeaning}>{item.meaning}</Text>
            <Text style={styles.wordDetail}>
              {renderFormattedDetail(item.detail, styles.wordDetail, styles.wordDetailBold)}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  // ==================== GIAO DIỆN TAB 3: WIDGET ====================
  const renderWidgetTab = () => {
    const leftPreview = widgetQueue[0] || INITIAL_WORDS[0];
    const rightPreview = widgetQueue[1] || INITIAL_WORDS[1];

    return (
      <ScrollView style={styles.tabContent} contentContainerStyle={{ paddingBottom: 32 }}>
        <Text style={styles.sectionTitle}>Xem trước Màn hình khóa</Text>
        <View style={styles.lockScreenMock}>
          <Text style={styles.mockDate}>CN, 13 thg 12 · 5/11 năm Bính Ngọ</Text>
          <Text style={styles.mockClock}>15:56</Text>

          <View style={styles.mockWidgetRow}>
            <View style={styles.mockWidgetBox}>
              <Text style={styles.mockWWord} numberOfLines={1}>
                {leftPreview.word}
              </Text>
              <Text style={styles.mockWMeaning} numberOfLines={1}>
                {leftPreview.meaning}
              </Text>
              <Text style={styles.mockWDetail} numberOfLines={2}>
                {renderFormattedDetail(
                  leftPreview.detail,
                  styles.mockWDetail,
                  styles.mockWDetailBold
                )}
              </Text>
            </View>

            <View style={styles.mockWidgetBox}>
              <Text style={styles.mockWWord} numberOfLines={1}>
                {rightPreview.word}
              </Text>
              <Text style={styles.mockWMeaning} numberOfLines={1}>
                {rightPreview.meaning}
              </Text>
              <Text style={styles.mockWDetail} numberOfLines={2}>
                {renderFormattedDetail(
                  rightPreview.detail,
                  styles.mockWDetail,
                  styles.mockWDetailBold
                )}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Nguồn từ đẩy ra Widget ({widgetQueue.length} từ)</Text>
        {[
          {
            key: "unlearned",
            title: "Chỉ từ chưa thuộc (Khuyên dùng)",
            desc: "Tự ẩn những từ bạn đã bấm Đã thuộc để nhường chỗ cho từ mới.",
          },
          {
            key: "my_words",
            title: "Chỉ từ tự thêm (Từ của tôi)",
            desc: "Chỉ hiển thị các từ vựng bạn tự nhập thủ công.",
          },
          {
            key: "all",
            title: "Toàn bộ kho từ",
            desc: "Luân phiên toàn bộ từ vựng có trong ứng dụng.",
          },
        ].map((opt) => (
          <TouchableOpacity
            key={opt.key}
            style={[styles.modeCard, widgetMode === opt.key && styles.modeCardActive]}
            onPress={() => setWidgetMode(opt.key as WidgetMode)}
          >
            <Text style={styles.modeTitle}>
              {widgetMode === opt.key ? "● " : "○ "}
              {opt.title}
            </Text>
            <Text style={styles.modeDesc}>{opt.desc}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[styles.primaryBtn, { marginTop: 12 }]}
          onPress={() => persistAndSync(words, widgetMode, true)}
        >
          <Text style={styles.primaryBtnText}>Đẩy dữ liệu ra Widget ngay</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <View style={styles.topHeader}>
        <Text style={styles.appTitle}>VocabLock</Text>
        <Text style={styles.appSub}>Học từ vựng màn hình khóa</Text>
      </View>

      {activeTab === "study" && renderStudyTab()}
      {activeTab === "library" && renderLibraryTab()}
      {activeTab === "widget" && renderWidgetTab()}

      {/* Thanh điều hướng 3 Tab */}
      <View style={styles.bottomBar}>
        {[
          { key: "study", label: "Học thẻ" },
          { key: "library", label: `Kho từ (${words.length})` },
          { key: "widget", label: "Widget" },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tabBtn, activeTab === tab.key && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab.key as TabKey)}
          >
            <Text
              style={[
                styles.tabBtnText,
                activeTab === tab.key && styles.tabBtnTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Modal thêm từ mới */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Thêm từ vựng mới</Text>

            <Text style={styles.inputLabel}>Từ tiếng Anh *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ví dụ: resilient"
              placeholderTextColor="#666"
              autoCapitalize="none"
              value={newWord}
              onChangeText={setNewWord}
            />

            <Text style={styles.inputLabel}>Nghĩa tiếng Việt *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Ví dụ: kiên cường"
              placeholderTextColor="#666"
              value={newMeaning}
              onChangeText={setNewMeaning}
            />

            <Text style={styles.inputLabel}>Định nghĩa hoặc câu ví dụ</Text>
            <TextInput
              style={[styles.modalInput, { height: 72, textAlignVertical: "top" }]}
              placeholder="Ví dụ: (ex.) She remained resilient despite the setbacks."
              placeholderTextColor="#666"
              multiline
              value={newDetail}
              onChangeText={setNewDetail}
            />

            <Text style={styles.inputLabel}>Chủ đề</Text>
            <View style={styles.modalCatRow}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.catChip, newCategory === cat && styles.catChipActive]}
                  onPress={() => setNewCategory(cat)}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      newCategory === cat && styles.catChipTextActive,
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.btnSkip]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.actionBtnText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.btnLearned]}
                onPress={handleAddWord}
              >
                <Text style={styles.actionBtnText}>Lưu từ mới</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0d0d0f",
    paddingTop: Platform.OS === "android" ? 28 : 0,
  },
  topHeader: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  appTitle: { color: "#fff", fontSize: 24, fontWeight: "800" },
  appSub: { color: "#71717a", fontSize: 13 },
  tabContent: { flex: 1, paddingHorizontal: 16 },

  // Tab 1: Flashcard
  statsBar: {
    backgroundColor: "#18181b",
    padding: 14,
    borderRadius: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  statsLabel: { color: "#a1a1aa", fontSize: 12 },
  statsValue: { color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 2 },
  filterPill: {
    backgroundColor: "#27272a",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  filterPillActive: { backgroundColor: "#1d4ed8" },
  filterPillText: { color: "#fff", fontSize: 12, fontWeight: "600" },

  flashcardWrapper: { flex: 1, justifyContent: "space-between", paddingBottom: 18 },
  flashcard: {
    flex: 1,
    backgroundColor: "#18181b",
    borderRadius: 24,
    padding: 20,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#27272a",
  },
  cardTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  badge: {
    backgroundColor: "#27272a",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  badgeText: { color: "#d4d4d8", fontSize: 12, fontWeight: "600" },
  speakBtn: {
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  speakBtnText: { color: "#93c5fd", fontSize: 13, fontWeight: "600" },
  cardCenter: { alignItems: "center", paddingHorizontal: 10 },
  flashWord: { color: "#fff", fontSize: 36, fontWeight: "800", textAlign: "center" },
  flipHint: { color: "#71717a", fontSize: 14, marginTop: 18 },
  cardBackBox: { marginTop: 20, alignItems: "center" },
  flashMeaning: {
    color: "#60a5fa",
    fontSize: 22,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  flashDetail: { color: "#d4d4d8", fontSize: 15, textAlign: "center", lineHeight: 22 },
  flashDetailBold: { color: "#fff", fontWeight: "800" },
  cardCounter: { color: "#71717a", fontSize: 12, textAlign: "center" },

  actionRow: { flexDirection: "row", gap: 12, marginTop: 16 },
  actionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  btnSkip: { backgroundColor: "#27272a" },
  btnLearned: { backgroundColor: "#2563eb" },
  actionBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },

  emptyBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  emptyTitle: { color: "#fff", fontSize: 20, fontWeight: "700", textAlign: "center" },
  emptySub: {
    color: "#a1a1aa",
    fontSize: 14,
    textAlign: "center",
    marginTop: 8,
    marginBottom: 20,
  },

  // Tab 2: Kho từ
  searchRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  searchInput: {
    flex: 1,
    backgroundColor: "#18181b",
    color: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  addBtn: {
    backgroundColor: "#2563eb",
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 12,
  },
  addBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  catChip: {
    backgroundColor: "#18181b",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    height: 32,
    justifyContent: "center",
  },
  catChipActive: { backgroundColor: "#2563eb" },
  catChipText: { color: "#a1a1aa", fontSize: 13, fontWeight: "600" },
  catChipTextActive: { color: "#fff" },

  wordCard: {
    backgroundColor: "#18181b",
    padding: 15,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  wordCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  wordTitle: { color: "#fff", fontSize: 19, fontWeight: "700" },
  wordCatTag: {
    color: "#a1a1aa",
    fontSize: 11,
    backgroundColor: "#27272a",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusBadge: {
    backgroundColor: "#27272a",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusBadgeDone: { backgroundColor: "#14532d" },
  statusBadgeText: { color: "#e4e4e7", fontSize: 11, fontWeight: "600" },
  deleteIcon: { color: "#71717a", fontSize: 16, paddingLeft: 6 },
  wordMeaning: { color: "#60a5fa", fontSize: 15, fontWeight: "600", marginTop: 4 },
  wordDetail: { color: "#a1a1aa", fontSize: 13, marginTop: 6, lineHeight: 18 },
  wordDetailBold: { color: "#fff", fontWeight: "700" },

  // Tab 3: Widget Preview
  sectionTitle: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 10,
  },
  lockScreenMock: {
    backgroundColor: "#27272a",
    borderRadius: 24,
    padding: 18,
    alignItems: "center",
    marginBottom: 18,
  },
  mockDate: { color: "#e4e4e7", fontSize: 13, fontWeight: "600" },
  mockClock: { color: "#fff", fontSize: 54, fontWeight: "700", marginVertical: 2 },
  mockWidgetRow: { flexDirection: "row", gap: 12, width: "100%", marginTop: 8 },
  mockWidgetBox: { flex: 1, padding: 6 },
  mockWWord: { color: "#fff", fontSize: 16, fontWeight: "800" },
  mockWMeaning: { color: "#f4f4f5", fontSize: 13, fontWeight: "600", marginTop: 1 },
  mockWDetail: { color: "#d4d4d8", fontSize: 11, marginTop: 2, lineHeight: 14 },
  mockWDetailBold: { color: "#fff", fontWeight: "800" },

  modeCard: {
    backgroundColor: "#18181b",
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  modeCardActive: { borderColor: "#2563eb", backgroundColor: "#172554" },
  modeTitle: { color: "#fff", fontSize: 15, fontWeight: "700" },
  modeDesc: { color: "#a1a1aa", fontSize: 12, marginTop: 4 },

  primaryBtn: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: "center",
  },
  primaryBtnText: { color: "#fff", fontSize: 15, fontWeight: "700" },

  // Bottom Tab Bar
  bottomBar: {
    flexDirection: "row",
    backgroundColor: "#141417",
    borderTopWidth: 1,
    borderTopColor: "#27272a",
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: "center",
  },
  tabBtnActive: { backgroundColor: "#27272a" },
  tabBtnText: { color: "#71717a", fontSize: 13, fontWeight: "700" },
  tabBtnTextActive: { color: "#fff" },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "flex-end",
  },
  modalBox: {
    backgroundColor: "#18181b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 34,
  },
  modalTitle: { color: "#fff", fontSize: 19, fontWeight: "800", marginBottom: 12 },
  inputLabel: { color: "#a1a1aa", fontSize: 12, marginBottom: 6, marginTop: 8 },
  modalInput: {
    backgroundColor: "#0d0d0f",
    color: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#27272a",
  },
  modalCatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  modalActions: { flexDirection: "row", gap: 12, marginTop: 20 },
});