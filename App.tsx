import React, { useEffect, useState } from "react";
import { SafeAreaView, View, Text, FlatList, TouchableOpacity, StyleSheet, Alert } from "react-native";
import * as Speech from "expo-speech";

const APP_GROUP = "group.com.baro.vocablock";

type VocabItem = {
  id: string;
  word: string;
  meaning: string;
  detail: string;
};

const SAMPLE_WORDS: VocabItem[] = [
  { id: "1", word: "close", meaning: "đóng", detail: "(đg.) Ngừng mở hoặc sử dụng chương trình, cửa sổ hay tập tin." },
  { id: "2", word: "kind", meaning: "tử tế", detail: "(ex.) It was **kind** of you to help your neighbor." },
  { id: "3", word: "resilient", meaning: "kiên cường", detail: "(ex.) She remained **resilient** despite the setbacks." },
  { id: "4", word: "pragmatic", meaning: "thực tế", detail: "(tt.) Giải quyết vấn đề dựa trên tình huống thực tiễn." },
];

export default function App() {
  const [words] = useState<VocabItem[]>(SAMPLE_WORDS);

  const syncToWidget = (list: VocabItem[], showAlert = false) => {
    try {
      const { ExtensionStorage } = require("@bacons/apple-targets");
      const storage = new ExtensionStorage(APP_GROUP);
      storage.set("vocab_json", JSON.stringify(list));
      ExtensionStorage.reloadWidget();
      if (showAlert) Alert.alert("Đã đồng bộ", "Widget màn hình khóa đã cập nhật.");
    } catch {
      if (showAlert) {
        Alert.alert("Đang ở Expo Go", "App chính chạy tốt. Widget sẽ hoạt động khi cài file .ipa.");
      }
    }
  };

  useEffect(() => {
    syncToWidget(words, false);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>VocabLock</Text>
        <TouchableOpacity style={styles.btn} onPress={() => syncToWidget(words, true)}>
          <Text style={styles.btnText}>Đẩy ra Widget</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={words}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            onPress={() => Speech.speak(item.word, { language: "en-US" })}
          >
            <Text style={styles.word}>{item.word}</Text>
            <Text style={styles.meaning}>{item.meaning}</Text>
            <Text style={styles.detail}>{item.detail.replace(/\*\*/g, "")}</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#111", paddingHorizontal: 16 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 16 },
  title: { color: "#fff", fontSize: 24, fontWeight: "700" },
  btn: { backgroundColor: "#2563eb", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  btnText: { color: "#fff", fontWeight: "600" },
  card: { backgroundColor: "#1e1e1e", padding: 16, borderRadius: 14, marginBottom: 12 },
  word: { color: "#fff", fontSize: 20, fontWeight: "700" },
  meaning: { color: "#93c5fd", fontSize: 15, marginTop: 2 },
  detail: { color: "#aaa", fontSize: 13, marginTop: 6 },
});