import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import {
  CATEGORIES,
  INITIAL_WORDS,
  SRS_INTERVAL_DAYS,
  VocabItem,
  normalizeVocabItem,
} from "./src/initialWords";
import { playQuizSound } from "./src/soundEffects";

const APP_GROUP = "group.com.baro.vocablock";
const STORAGE_WORDS_KEY = "@vocablock_words_v3";
const STORAGE_PREFS_KEY = "@vocablock_prefs_v3";
const STORAGE_STATS_KEY = "@vocablock_stats_v3";

const FREE_CUSTOM_WORD_LIMIT = 25;

type TabKey = "study" | "library" | "widget";
type StudySubMode = "flashcard" | "quiz";
type StudyFilter = "due" | "unlearned" | "all";
type WidgetMode = "srs_due" | "unlearned" | "my_words" | "all";

type DailyStats = {
  dailyGoal: number;
  streak: number;
  lastActiveDate: string;
  history: Record<string, number>;
};

type ThemePalette = {
  outerBg: string;
  bg: string;
  card: string;
  cardElevated: string;
  border: string;
  segmentBg: string;
  trackBg: string;
  primary: string;
  primarySoft: string;
  primaryBorder: string;
  primaryTagText: string;
  green: string;
  greenSoft: string;
  red: string;
  redSoft: string;
  amberSoft: string;
  amberBorder: string;
  amberText: string;
  targetCircleBg: string;
  dashedBg: string;
  dashedBorder: string;
  cancelBtnBg: string;
  proBannerBg: string;
  proBannerBorder: string;
  proBannerTitle: string;
  proBannerSub: string;
  planActiveBg: string;
  textDark: string;
  textBody: string;
  textMuted: string;
};

const LIGHT_PALETTE: ThemePalette = {
  outerBg: "#E8ECF3",
  bg: "#F3F5F9",
  card: "#FFFFFF",
  cardElevated: "#FFFFFF",
  border: "#E2E8F0",
  segmentBg: "#E6EAF2",
  trackBg: "#E2E8F0",
  primary: "#1D4ED8",
  primarySoft: "#EEF2FF",
  primaryBorder: "#C7D2FE",
  primaryTagText: "#3730A3",
  green: "#15803D",
  greenSoft: "#DCFCE7",
  red: "#B91C1C",
  redSoft: "#FEE2E2",
  amberSoft: "#FEF3C7",
  amberBorder: "#FDE68A",
  amberText: "#92400E",
  targetCircleBg: "#FFEDD5",
  dashedBg: "#F8FAFC",
  dashedBorder: "#CBD5E1",
  cancelBtnBg: "#E2E8F0",
  proBannerBg: "#FFFBEB",
  proBannerBorder: "#FDE68A",
  proBannerTitle: "#92400E",
  proBannerSub: "#B45309",
  planActiveBg: "#FFFBEB",
  textDark: "#0F172A",
  textBody: "#334155",
  textMuted: "#64748B",
};

const DARK_PALETTE: ThemePalette = {
  outerBg: "#05070B",
  bg: "#0B0E17",
  card: "#141926",
  cardElevated: "#182032",
  border: "#242D42",
  segmentBg: "#161C2B",
  trackBg: "#242D42",
  primary: "#3B82F6",
  primarySoft: "rgba(59, 130, 246, 0.16)",
  primaryBorder: "rgba(96, 165, 250, 0.35)",
  primaryTagText: "#93C5FD",
  green: "#10B981",
  greenSoft: "rgba(16, 185, 129, 0.16)",
  red: "#EF4444",
  redSoft: "rgba(239, 68, 68, 0.18)",
  amberSoft: "rgba(245, 158, 11, 0.16)",
  amberBorder: "rgba(251, 191, 36, 0.35)",
  amberText: "#FBBF24",
  targetCircleBg: "rgba(234, 88, 12, 0.18)",
  dashedBg: "#101522",
  dashedBorder: "#2E3A54",
  cancelBtnBg: "#242D42",
  proBannerBg: "#1B1914",
  proBannerBorder: "rgba(251, 191, 36, 0.35)",
  proBannerTitle: "#FBBF24",
  proBannerSub: "#D97706",
  planActiveBg: "#221E15",
  textDark: "#F8FAFC",
  textBody: "#CBD5E1",
  textMuted: "#94A3B8",
};

function getTodayKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getShortDayLabel(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const days = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  return days[d.getDay()];
}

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

function formatDetailBold(word: string, rawDetail: string): string {
  const clean = rawDetail.trim();
  if (!clean) return "";
  if (clean.includes("**")) return clean;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`\\b(${escaped})\\b`, "i");
  return clean.replace(regex, "**$1**");
}

function ScaleButton({
  onPress,
  style,
  children,
}: {
  onPress: () => void;
  style?: any;
  children: React.ReactNode;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, {
          toValue: 0.96,
          useNativeDriver: true,
          speed: 30,
        }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 24,
        }).start()
      }
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

// Linh vật ổ khóa mặt cười trên thẻ Flashcard
function LockMascot() {
  return (
    <View style={mascotStyles.wrapper}>
      <View style={mascotStyles.shackle} />
      <View style={mascotStyles.body}>
        <View style={mascotStyles.bodyBottomShade} />
        <View style={mascotStyles.eyesRow}>
          <View style={mascotStyles.eyeWhite}>
            <View style={mascotStyles.eyePupil}>
              <View style={mascotStyles.eyeGlint} />
            </View>
          </View>
          <View style={mascotStyles.eyeWhite}>
            <View style={mascotStyles.eyePupil}>
              <View style={mascotStyles.eyeGlint} />
            </View>
          </View>
        </View>
        <View style={mascotStyles.cheeksRow}>
          <View style={mascotStyles.cheek} />
          <View style={mascotStyles.smile} />
          <View style={mascotStyles.cheek} />
        </View>
      </View>
    </View>
  );
}

const mascotStyles = StyleSheet.create({
  wrapper: {
    alignItems: "center",
    marginBottom: 14,
  },
  shackle: {
    width: 46,
    height: 32,
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
    borderWidth: 8,
    borderBottomWidth: 0,
    borderColor: "#94A3B8",
    marginBottom: -6,
  },
  body: {
    width: 74,
    height: 62,
    borderRadius: 18,
    backgroundColor: "#FACC15",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    shadowColor: "#CA8A04",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  bodyBottomShade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 11,
    backgroundColor: "#EAB308",
  },
  eyesRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 2,
  },
  eyeWhite: {
    width: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  eyePupil: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#1E293B",
  },
  eyeGlint: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    marginTop: 1.5,
    marginLeft: 1.5,
  },
  cheeksRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 3,
  },
  cheek: {
    width: 9,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#FB7185",
  },
  smile: {
    width: 14,
    height: 7,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderWidth: 2.5,
    borderTopWidth: 0,
    borderColor: "#1E293B",
  },
});

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("study");
  const [words, setWords] = useState<VocabItem[]>(INITIAL_WORDS);
  const [isLoaded, setIsLoaded] = useState(false);

  // Giao diện Sáng / Tối, Widget, Âm thanh & Gói Pro
  const [isDark, setIsDark] = useState(false);
  const [widgetMode, setWidgetMode] = useState<WidgetMode>("srs_due");
  const [hideWidgetMeaning, setHideWidgetMeaning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallPlan, setPaywallPlan] = useState<"monthly" | "lifetime">(
    "lifetime"
  );

  const theme = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  // Thống kê chuỗi ngày học (Daily Streak)
  const [stats, setStats] = useState<DailyStats>({
    dailyGoal: 10,
    streak: 1,
    lastActiveDate: getTodayKey(0),
    history: { [getTodayKey(0)]: 0 },
  });
  const [streakModalVisible, setStreakModalVisible] = useState(false);

  // Tab 1: Flashcard & Mini Quiz
  const [studySubMode, setStudySubMode] = useState<StudySubMode>("flashcard");
  const [studyFilter, setStudyFilter] = useState<StudyFilter>("due");
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // State Mini Quiz 30s
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, total: 0 });

  // Tab 2: Kho từ & Modal Thêm từ
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [modalVisible, setModalVisible] = useState(false);
  const [addMode, setAddMode] = useState<"single" | "bulk">("single");
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newCategory, setNewCategory] = useState("Từ của tôi");
  const [bulkText, setBulkText] = useState("");

  // ==================== ANIMATION VALUES ====================
  const flipAnim = useRef(new Animated.Value(0)).current;
  const cardSlideX = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const tabFade = useRef(new Animated.Value(1)).current;
  const tabTranslateY = useRef(new Animated.Value(0)).current;
  const speakScale = useRef(new Animated.Value(1)).current;
  const quizShakeX = useRef(new Animated.Value(0)).current;
  const themeBtnRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      try {
        const [savedWords, savedPrefs, savedStats] = await Promise.all([
          AsyncStorage.getItem(STORAGE_WORDS_KEY),
          AsyncStorage.getItem(STORAGE_PREFS_KEY),
          AsyncStorage.getItem(STORAGE_STATS_KEY),
        ]);

        if (savedWords) {
          const parsed = JSON.parse(savedWords);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setWords(parsed.map((item, i) => normalizeVocabItem(item, i)));
          }
        }

        if (savedPrefs) {
          const prefs = JSON.parse(savedPrefs);
          if (typeof prefs.isDark === "boolean") setIsDark(prefs.isDark);
          if (prefs.widgetMode) setWidgetMode(prefs.widgetMode);
          if (typeof prefs.hideWidgetMeaning === "boolean") {
            setHideWidgetMeaning(prefs.hideWidgetMeaning);
          }
          if (typeof prefs.soundEnabled === "boolean") {
            setSoundEnabled(prefs.soundEnabled);
          }
          if (typeof prefs.isPro === "boolean") setIsPro(prefs.isPro);
        }

        if (savedStats) {
          const s: DailyStats = JSON.parse(savedStats);
          const today = getTodayKey(0);
          const yesterday = getTodayKey(-1);
          const validStreak =
            s.lastActiveDate === today || s.lastActiveDate === yesterday
              ? s.streak
              : 0;
          setStats({
            dailyGoal: s.dailyGoal || 10,
            streak: validStreak,
            lastActiveDate: s.lastActiveDate || today,
            history: s.history || { [today]: 0 },
          });
        }
      } catch (e) {
        console.log("Lỗi đọc dữ liệu:", e);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, []);

  const toggleTheme = () => {
    playQuizSound("flip", soundEnabled);
    Animated.sequence([
      Animated.timing(themeBtnRotate, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.back(1.5)),
        useNativeDriver: true,
      }),
      Animated.timing(themeBtnRotate, {
        toValue: 0,
        duration: 0,
        useNativeDriver: true,
      }),
    ]).start();
    setIsDark((prev) => !prev);
  };

  const todayKey = getTodayKey(0);
  const todayReviewed = stats.history[todayKey] || 0;
  const customWordCount = useMemo(
    () => words.filter((w) => !w.id.startsWith("preset_")).length,
    [words]
  );

  const recordStudyProgress = (step = 1) => {
    const today = getTodayKey(0);
    const yesterday = getTodayKey(-1);
    setStats((prev) => {
      const prevCount = prev.history[today] || 0;
      const currentCount = prevCount + step;
      if (prevCount < prev.dailyGoal && currentCount >= prev.dailyGoal) {
        setTimeout(() => playQuizSound("celebrate", soundEnabled), 300);
      }

      let nextStreak = prev.streak;
      if (prev.lastActiveDate !== today) {
        nextStreak = prev.lastActiveDate === yesterday ? prev.streak + 1 : 1;
      } else if (nextStreak === 0) {
        nextStreak = 1;
      }

      const nextStats: DailyStats = {
        ...prev,
        streak: nextStreak,
        lastActiveDate: today,
        history: {
          ...prev.history,
          [today]: currentCount,
        },
      };
      AsyncStorage.setItem(STORAGE_STATS_KEY, JSON.stringify(nextStats)).catch(
        () => {}
      );
      return nextStats;
    });
  };

  const switchTab = (nextTab: TabKey) => {
    if (nextTab === activeTab) return;
    tabFade.setValue(0.3);
    tabTranslateY.setValue(8);
    setActiveTab(nextTab);
    Animated.parallel([
      Animated.timing(tabFade, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(tabTranslateY, {
        toValue: 0,
        friction: 9,
        tension: 65,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const toggleFlipCard = () => {
    playQuizSound("flip", soundEnabled);
    const nextFlipped = !isFlipped;
    setIsFlipped(nextFlipped);
    Animated.spring(flipAnim, {
      toValue: nextFlipped ? 180 : 0,
      friction: 8,
      tension: 14,
      useNativeDriver: true,
    }).start();
  };

  const animateCardTransition = (
    direction: "left" | "right",
    onMidpoint: () => void
  ) => {
    const exitX = direction === "left" ? -70 : 70;
    const enterX = direction === "left" ? 50 : -50;

    Animated.parallel([
      Animated.timing(cardSlideX, {
        toValue: exitX,
        duration: 130,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: 130,
        useNativeDriver: true,
      }),
    ]).start(() => {
      flipAnim.setValue(0);
      setIsFlipped(false);
      onMidpoint();
      cardSlideX.setValue(enterX);
      Animated.parallel([
        Animated.spring(cardSlideX, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.timing(cardOpacity, {
          toValue: 1,
          duration: 170,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const widgetQueue = useMemo(() => {
    let list = [...words];
    if (widgetMode === "srs_due") {
      list = list
        .filter((w) => w.srsLevel < 5)
        .sort(
          (a, b) => a.srsLevel - b.srsLevel || a.nextReviewAt - b.nextReviewAt
        );
    } else if (widgetMode === "unlearned") {
      list = list.filter((w) => !w.learned);
    } else if (widgetMode === "my_words") {
      list = list.filter((w) => w.category === "Từ của tôi");
    }
    const finalList = list.length > 0 ? list : words;
    return finalList.slice(0, 24);
  }, [words, widgetMode]);

  const persistAndSync = async (
    updatedWords: VocabItem[],
    mode: WidgetMode,
    hideMeaning: boolean,
    proStatus: boolean,
    sfxOn: boolean,
    darkTheme: boolean,
    showAlert = false
  ) => {
    try {
      await AsyncStorage.setItem(
        STORAGE_WORDS_KEY,
        JSON.stringify(updatedWords)
      );
      await AsyncStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify({
          widgetMode: mode,
          hideWidgetMeaning: hideMeaning,
          isPro: proStatus,
          soundEnabled: sfxOn,
          isDark: darkTheme,
        })
      );
    } catch (e) {
      console.log("Lỗi lưu AsyncStorage:", e);
    }

    let queue = [...updatedWords];
    if (mode === "srs_due") {
      queue = queue
        .filter((w) => w.srsLevel < 5)
        .sort(
          (a, b) => a.srsLevel - b.srsLevel || a.nextReviewAt - b.nextReviewAt
        );
    } else if (mode === "unlearned") {
      queue = queue.filter((w) => !w.learned);
    } else if (mode === "my_words") {
      queue = queue.filter((w) => w.category === "Từ của tôi");
    }
    if (queue.length === 0) queue = updatedWords;

    const payload = queue.slice(0, 24).map(({ id, word, meaning, detail }) => ({
      id,
      word,
      meaning: hideMeaning ? "••• (Tự nhớ lại)" : meaning,
      detail,
    }));

    try {
      const { ExtensionStorage } = require("@bacons/apple-targets");
      const storage = new ExtensionStorage(APP_GROUP);
      storage.set("vocab_json", JSON.stringify(payload));
      ExtensionStorage.reloadWidget();
      if (showAlert) {
        Alert.alert(
          "Đã đồng bộ",
          `Đã cập nhật ${payload.length} từ ra màn hình khóa.`
        );
      }
    } catch {
      if (showAlert) {
        Alert.alert(
          "Đã lưu cấu hình",
          "Dữ liệu đã lưu cục bộ. Widget màn hình khóa sẽ đồng bộ khi cài bản .ipa."
        );
      }
    }
  };

  useEffect(() => {
    if (isLoaded) {
      persistAndSync(
        words,
        widgetMode,
        hideWidgetMeaning,
        isPro,
        soundEnabled,
        isDark,
        false
      );
    }
  }, [
    words,
    widgetMode,
    hideWidgetMeaning,
    isPro,
    soundEnabled,
    isDark,
    isLoaded,
  ]);

  const dueCount = useMemo(
    () => words.filter((w) => w.nextReviewAt <= Date.now()).length,
    [words]
  );

  const studyDeck = useMemo(() => {
    const now = Date.now();
    if (studyFilter === "due") {
      return words
        .filter((w) => w.nextReviewAt <= now)
        .sort(
          (a, b) => a.srsLevel - b.srsLevel || a.nextReviewAt - b.nextReviewAt
        );
    }
    if (studyFilter === "unlearned") {
      return words.filter((w) => !w.learned);
    }
    return words;
  }, [words, studyFilter]);

  const currentCard =
    studyDeck.length > 0 ? studyDeck[cardIndex % studyDeck.length] : null;

  const speakWord = (text: string) => {
    Animated.sequence([
      Animated.timing(speakScale, {
        toValue: 1.15,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(speakScale, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();
    Speech.stop();
    Speech.speak(text, { language: "en-US", rate: 0.92 });
  };

  const handleRateSRS = (
    item: VocabItem,
    rating: "forgot" | "good" | "easy"
  ) => {
    recordStudyProgress(1);
    animateCardTransition("right", () => {
      setWords((prev) =>
        prev.map((w) => {
          if (w.id !== item.id) return w;
          if (rating === "forgot") {
            return {
              ...w,
              srsLevel: 0,
              learned: false,
              nextReviewAt: Date.now(),
            };
          }
          const step = rating === "easy" ? 2 : 1;
          const nextLevel = Math.min(w.srsLevel + step, 5);
          const days = SRS_INTERVAL_DAYS[nextLevel];
          return {
            ...w,
            srsLevel: nextLevel,
            learned: nextLevel >= 2,
            nextReviewAt: Date.now() + days * 86400000,
          };
        })
      );
      if (studyFilter === "all") {
        setCardIndex((prev) => prev + 1);
      }
    });
  };

  // ==================== MINI QUIZ 30S ====================
  const quizPool = useMemo(() => {
    const unlearned = words.filter((w) => !w.learned);
    return unlearned.length >= 4 ? unlearned : words;
  }, [words]);

  const currentQuizWord =
    quizPool.length > 0 ? quizPool[quizIndex % quizPool.length] : words[0];

  const quizOptions = useMemo(() => {
    if (!currentQuizWord) return [];
    const others = words
      .filter(
        (w) =>
          w.id !== currentQuizWord.id && w.meaning !== currentQuizWord.meaning
      )
      .map((w) => w.meaning);
    const shuffledDistractors = [...others]
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [currentQuizWord.meaning, ...shuffledDistractors].sort(
      () => Math.random() - 0.5
    );
  }, [currentQuizWord?.id, quizIndex]);

  const handleSelectQuizOption = (option: string) => {
    if (selectedOption !== null || !currentQuizWord) return;
    setSelectedOption(option);
    const isCorrect = option === currentQuizWord.meaning;

    setQuizScore((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    recordStudyProgress(1);

    if (isCorrect) {
      playQuizSound("correct", soundEnabled);
      setTimeout(() => speakWord(currentQuizWord.word), 240);
      setWords((prev) =>
        prev.map((w) => {
          if (w.id !== currentQuizWord.id) return w;
          const nextLevel = Math.min(w.srsLevel + 1, 5);
          return {
            ...w,
            srsLevel: nextLevel,
            learned: nextLevel >= 2,
            nextReviewAt: Date.now() + SRS_INTERVAL_DAYS[nextLevel] * 86400000,
          };
        })
      );
    } else {
      playQuizSound("wrong", soundEnabled);
      Animated.sequence([
        Animated.timing(quizShakeX, {
          toValue: -10,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(quizShakeX, {
          toValue: 10,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(quizShakeX, {
          toValue: -8,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(quizShakeX, {
          toValue: 0,
          duration: 55,
          useNativeDriver: true,
        }),
      ]).start();

      setWords((prev) =>
        prev.map((w) =>
          w.id === currentQuizWord.id
            ? { ...w, srsLevel: 0, learned: false, nextReviewAt: Date.now() }
            : w
        )
      );
    }

    setTimeout(() => {
      setSelectedOption(null);
      setQuizIndex((prev) => prev + 1);
    }, 950);
  };

  // ==================== THÊM TỪ ĐƠN LẺ & HÀNG LOẠT ====================
  const handleAddSingleWord = () => {
    if (!isPro && customWordCount >= FREE_CUSTOM_WORD_LIMIT) {
      setModalVisible(false);
      setPaywallVisible(true);
      return;
    }
    const cleanWord = newWord.trim();
    const cleanMeaning = newMeaning.trim();
    if (!cleanWord || !cleanMeaning) {
      Alert.alert(
        "Thiếu thông tin",
        "Nhập đầy đủ từ tiếng Anh và nghĩa tiếng Việt."
      );
      return;
    }

    const formattedDetail = newDetail.trim()
      ? formatDetailBold(cleanWord, newDetail)
      : `(tv.) ${cleanMeaning}`;

    const item: VocabItem = {
      id: `custom_${Date.now()}`,
      word: cleanWord,
      meaning: cleanMeaning,
      detail: formattedDetail,
      category: newCategory,
      learned: false,
      createdAt: Date.now(),
      srsLevel: 0,
      nextReviewAt: Date.now(),
    };

    setWords([item, ...words]);
    setNewWord("");
    setNewMeaning("");
    setNewDetail("");
    setModalVisible(false);
  };

  const parsedBulkItems = useMemo(() => {
    return bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line, idx) => {
        const parts = line.includes("|")
          ? line.split("|")
          : line.includes("\t")
          ? line.split("\t")
          : line.split(" - ");
        const w = (parts[0] || "").trim();
        const m = (parts[1] || "").trim();
        const d = (parts[2] || "").trim();
        if (!w || !m) return null;
        return {
          id: `bulk_${Date.now()}_${idx}`,
          word: w,
          meaning: m,
          detail: d ? formatDetailBold(w, d) : `(tv.) ${m}`,
          category: newCategory,
          learned: false,
          createdAt: Date.now() + idx,
          srsLevel: 0,
          nextReviewAt: Date.now(),
        } as VocabItem;
      })
      .filter((x): x is VocabItem => x !== null);
  }, [bulkText, newCategory]);

  const handleImportBulk = () => {
    if (parsedBulkItems.length === 0) {
      Alert.alert(
        "Chưa đúng định dạng",
        "Mỗi dòng nhập theo mẫu: từ tiếng Anh | nghĩa tiếng Việt | câu ví dụ"
      );
      return;
    }
    if (
      !isPro &&
      customWordCount + parsedBulkItems.length > FREE_CUSTOM_WORD_LIMIT
    ) {
      setModalVisible(false);
      setPaywallVisible(true);
      return;
    }

    setWords([...parsedBulkItems, ...words]);
    setBulkText("");
    setModalVisible(false);
    Alert.alert(
      "Nhập thành công",
      `Đã thêm ${parsedBulkItems.length} từ mới vào kho.`
    );
  };

  const handleDeleteWord = (item: VocabItem) => {
    Alert.alert("Xóa từ vựng", `Xóa từ "${item.word}" khỏi kho từ?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: () => setWords(words.filter((w) => w.id !== item.id)),
      },
    ]);
  };

  const filteredLibrary = useMemo(() => {
    return words.filter((item) => {
      const matchQuery =
        item.word.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.meaning.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchQuery) return false;
      if (selectedCategory === "Tất cả") return true;
      if (selectedCategory === "Cần ôn SRS")
        return item.nextReviewAt <= Date.now();
      if (selectedCategory === "Chưa thuộc") return !item.learned;
      return item.category === selectedCategory;
    });
  }, [words, searchQuery, selectedCategory]);

  const frontRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["0deg", "180deg"],
  });
  const backRotateY = flipAnim.interpolate({
    inputRange: [0, 180],
    outputRange: ["180deg", "360deg"],
  });
  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [1, 1, 0, 0],
  });
  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 89, 90, 180],
    outputRange: [0, 0, 1, 1],
  });
  const themeSpin = themeBtnRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const goalSegments = Math.min(Math.max(stats.dailyGoal, 5), 12);
  const filledSegments = Math.round(
    (Math.min(todayReviewed, stats.dailyGoal) / Math.max(stats.dailyGoal, 1)) *
      goalSegments
  );

  // ==================== TAB 1: HỌC TẬP ====================
  const renderStudyTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.segmentedControl}>
        <TouchableOpacity
          style={[
            styles.segmentBtn,
            studySubMode === "flashcard" && styles.segmentBtnActive,
          ]}
          onPress={() => setStudySubMode("flashcard")}
        >
          <Ionicons
            name="albums-outline"
            size={16}
            color={studySubMode === "flashcard" ? "#FFFFFF" : theme.textBody}
          />
          <Text
            style={[
              styles.segmentText,
              studySubMode === "flashcard" && styles.segmentTextActive,
            ]}
          >
            Thẻ 3D (SRS)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            studySubMode === "quiz" && styles.segmentBtnActive,
          ]}
          onPress={() => {
            setSelectedOption(null);
            setStudySubMode("quiz");
          }}
        >
          <Ionicons
            name="flash-outline"
            size={16}
            color={studySubMode === "quiz" ? "#FFFFFF" : theme.textBody}
          />
          <Text
            style={[
              styles.segmentText,
              studySubMode === "quiz" && styles.segmentTextActive,
            ]}
          >
            Mini Quiz 30s
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsCard}>
        <View style={styles.statsTopRow}>
          <TouchableOpacity
            style={styles.statsLeftGroup}
            onPress={() => setStreakModalVisible(true)}
          >
            <View style={styles.targetIconCircle}>
              <Ionicons name="radio-button-on" size={20} color="#EA580C" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statsLabel}>Mục tiêu hôm nay</Text>
              <Text style={styles.statsValue}>
                {todayReviewed}{" "}
                <Text style={styles.statsTotal}>
                  / {stats.dailyGoal} từ · Đến hạn ôn: {dueCount}
                </Text>
              </Text>
            </View>
          </TouchableOpacity>

          {studySubMode === "flashcard" ? (
            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => {
                const order: StudyFilter[] = ["due", "unlearned", "all"];
                const next =
                  order[(order.indexOf(studyFilter) + 1) % order.length];
                setStudyFilter(next);
                setCardIndex(0);
                flipAnim.setValue(0);
                setIsFlipped(false);
              }}
            >
              <Ionicons name="funnel" size={12} color={theme.primary} />
              <Text style={styles.filterPillText}>
                {studyFilter === "due"
                  ? "Đến hạn SRS"
                  : studyFilter === "unlearned"
                  ? "Chưa thuộc"
                  : "Tất cả"}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.quizScorePill}>
              <Text style={styles.quizScoreText}>
                Đúng {quizScore.correct}/{quizScore.total}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.segmentedTrackRow}>
          {Array.from({ length: goalSegments }).map((_, idx) => (
            <View
              key={idx}
              style={[
                styles.trackSegment,
                idx < filledSegments && styles.trackSegmentFilled,
              ]}
            />
          ))}
        </View>
      </View>

      {studySubMode === "flashcard" ? (
        currentCard ? (
          <View style={styles.flashcardWrapper}>
            <Animated.View
              style={[
                styles.cardStage,
                {
                  opacity: cardOpacity,
                  transform: [{ translateX: cardSlideX }],
                },
              ]}
            >
              {/* MẶT TRƯỚC THẺ */}
              <Animated.View
                pointerEvents={isFlipped ? "none" : "auto"}
                style={[
                  styles.flashcard,
                  {
                    opacity: frontOpacity,
                    transform: [{ perspective: 1200 }, { rotateY: frontRotateY }],
                  },
                ]}
              >
                <Pressable style={styles.cardInnerHit} onPress={toggleFlipCard}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.catBadgeSoft}>
                      <Text style={styles.catBadgeSoftText}>
                        {currentCard.category}
                      </Text>
                    </View>

                    <Animated.View style={{ transform: [{ scale: speakScale }] }}>
                      <TouchableOpacity
                        style={styles.speakBtn}
                        onPress={() => speakWord(currentCard.word)}
                      >
                        <Ionicons
                          name="volume-high"
                          size={16}
                          color="#FFFFFF"
                        />
                        <Text style={styles.speakBtnText}>Nghe</Text>
                      </TouchableOpacity>
                    </Animated.View>
                  </View>

                  <View style={styles.cardCenter}>
                    <LockMascot />
                    <Text style={styles.flashWord}>{currentCard.word}</Text>

                    <View style={styles.srsDotsRow}>
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <View
                          key={lv}
                          style={[
                            styles.srsDotBar,
                            lv <= currentCard.srsLevel &&
                              styles.srsDotBarActive,
                          ]}
                        />
                      ))}
                      <Text style={styles.srsLevelLabel}>
                        Cấp {currentCard.srsLevel}/5
                      </Text>
                    </View>

                    <View style={styles.flipHintDashed}>
                      <Ionicons
                        name="refresh"
                        size={14}
                        color={theme.textBody}
                      />
                      <Text style={styles.flipHint}>
                        Chạm thẻ để lật & đánh giá SRS
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardCounter}>
                    Thẻ {(cardIndex % studyDeck.length) + 1} /{" "}
                    {studyDeck.length}
                  </Text>
                </Pressable>
              </Animated.View>

              {/* MẶT SAU THẺ */}
              <Animated.View
                pointerEvents={isFlipped ? "auto" : "none"}
                style={[
                  styles.flashcard,
                  styles.flashcardBack,
                  {
                    opacity: backOpacity,
                    transform: [{ perspective: 1200 }, { rotateY: backRotateY }],
                  },
                ]}
              >
                <Pressable style={styles.cardInnerHit} onPress={toggleFlipCard}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.badgeGreenSoft}>
                      <Text style={styles.badgeGreenSoftText}>
                        Ôn lại sau{" "}
                        {
                          SRS_INTERVAL_DAYS[
                            Math.min(currentCard.srsLevel + 1, 5)
                          ]
                        }{" "}
                        ngày
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.speakBtn}
                      onPress={() => speakWord(currentCard.word)}
                    >
                      <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                      <Text style={styles.speakBtnText}>Nghe</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardCenter}>
                    <Text style={styles.flashWordSmall}>
                      {currentCard.word}
                    </Text>
                    <Text style={styles.flashMeaning}>
                      {currentCard.meaning}
                    </Text>
                    <View style={styles.dividerLine} />
                    <Text style={styles.flashDetail}>
                      {renderFormattedDetail(
                        currentCard.detail,
                        styles.flashDetail,
                        styles.flashDetailBold
                      )}
                    </Text>
                  </View>

                  <Text style={styles.cardCounter}>
                    Chọn mức độ ghi nhớ bên dưới
                  </Text>
                </Pressable>
              </Animated.View>
            </Animated.View>

            <View style={styles.srsActionRow}>
              <View style={{ flex: 1 }}>
                <ScaleButton
                  style={[styles.srsBtn, { backgroundColor: theme.red }]}
                  onPress={() => handleRateSRS(currentCard, "forgot")}
                >
                  <Text style={styles.srsBtnTitle}>Quên</Text>
                  <Text style={styles.srsBtnSub}>Ôn hôm nay</Text>
                </ScaleButton>
              </View>

              <View style={{ flex: 1 }}>
                <ScaleButton
                  style={[styles.srsBtn, { backgroundColor: theme.primary }]}
                  onPress={() => handleRateSRS(currentCard, "good")}
                >
                  <Text style={styles.srsBtnTitle}>Nhớ (+1)</Text>
                  <Text style={styles.srsBtnSub}>
                    {SRS_INTERVAL_DAYS[Math.min(currentCard.srsLevel + 1, 5)]}{" "}
                    ngày
                  </Text>
                </ScaleButton>
              </View>

              <View style={{ flex: 1 }}>
                <ScaleButton
                  style={[styles.srsBtn, { backgroundColor: theme.green }]}
                  onPress={() => handleRateSRS(currentCard, "easy")}
                >
                  <Text style={styles.srsBtnTitle}>Rất thuộc</Text>
                  <Text style={styles.srsBtnSub}>
                    {SRS_INTERVAL_DAYS[Math.min(currentCard.srsLevel + 2, 5)]}{" "}
                    ngày
                  </Text>
                </ScaleButton>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="checkmark-done" size={34} color={theme.green} />
            </View>
            <Text style={styles.emptyTitle}>Đã ôn xong từ đến hạn!</Text>
            <Text style={styles.emptySub}>
              Hệ thống SRS sẽ tự động nhắc lại vào chu kỳ tiếp theo.
            </Text>
            <ScaleButton
              style={styles.primaryBtn}
              onPress={() => setStudyFilter("all")}
            >
              <Text style={styles.primaryBtnText}>Xem toàn bộ kho thẻ</Text>
            </ScaleButton>
          </View>
        )
      ) : (
        /* ==================== MINI QUIZ 30S ==================== */
        <Animated.View
          style={[
            styles.quizWrapper,
            { transform: [{ translateX: quizShakeX }] },
          ]}
        >
          <View style={styles.quizQuestionCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.catBadgeSoft}>
                <Text style={styles.catBadgeSoftText}>
                  {currentQuizWord.category}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.speakBtn}
                onPress={() => speakWord(currentQuizWord.word)}
              >
                <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                <Text style={styles.speakBtnText}>Nghe từ</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.quizWord}>{currentQuizWord.word}</Text>
            <Text style={styles.quizHint}>Chọn nghĩa tiếng Việt đúng nhất:</Text>
          </View>

          <View style={styles.quizOptionsList}>
            {quizOptions.map((opt, idx) => {
              const isSelected = selectedOption === opt;
              const isCorrectAnswer = opt === currentQuizWord.meaning;
              const showResult = selectedOption !== null;

              let optionStyle: any = styles.quizOptionBtn;
              if (showResult && isCorrectAnswer) {
                optionStyle = [styles.quizOptionBtn, styles.quizOptionCorrect];
              } else if (showResult && isSelected && !isCorrectAnswer) {
                optionStyle = [styles.quizOptionBtn, styles.quizOptionWrong];
              }

              return (
                <TouchableOpacity
                  key={`${idx}_${opt}`}
                  activeOpacity={0.85}
                  style={optionStyle}
                  onPress={() => handleSelectQuizOption(opt)}
                >
                  <Text style={styles.quizOptionLetter}>
                    {String.fromCharCode(65 + idx)}.
                  </Text>
                  <Text style={styles.quizOptionText}>{opt}</Text>
                  {showResult && isCorrectAnswer && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={theme.green}
                      style={{ marginLeft: "auto" }}
                    />
                  )}
                  {showResult && isSelected && !isCorrectAnswer && (
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={theme.red}
                      style={{ marginLeft: "auto" }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      )}
    </View>
  );

  // ==================== TAB 2: KHO TỪ ====================
  const renderLibraryTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm từ hoặc nghĩa..."
            placeholderTextColor={theme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <ScaleButton
          style={styles.addBtn}
          onPress={() => {
            setAddMode("single");
            setModalVisible(true);
          }}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Thêm</Text>
        </ScaleButton>
      </View>

      <View style={{ height: 44 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {["Tất cả", "Cần ôn SRS", "Chưa thuộc", ...CATEGORIES].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catChip,
                selectedCategory === cat && styles.catChipActive,
              ]}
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
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24, paddingTop: 6 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.wordCard}
            onPress={() => speakWord(item.word)}
            onLongPress={() => handleDeleteWord(item)}
          >
            <View style={styles.wordCardHeader}>
              <View style={styles.wordTitleGroup}>
                <Text style={styles.wordTitle}>{item.word}</Text>
                <View style={styles.wordCatTag}>
                  <Text style={styles.wordCatTagText}>{item.category}</Text>
                </View>
              </View>

              <View style={styles.wordActionsRight}>
                <TouchableOpacity
                  style={[
                    styles.statusBadge,
                    item.learned && styles.statusBadgeDone,
                  ]}
                  onPress={() =>
                    setWords((prev) =>
                      prev.map((w) =>
                        w.id === item.id
                          ? {
                              ...w,
                              learned: !w.learned,
                              srsLevel: !w.learned ? 3 : 0,
                            }
                          : w
                      )
                    )
                  }
                >
                  <Text
                    style={[
                      styles.statusBadgeText,
                      item.learned && { color: theme.green },
                    ]}
                  >
                    {item.learned ? "Đã thuộc" : "Đang học"}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDeleteWord(item)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color={theme.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.wordMeaningRow}>
              <Text style={styles.wordMeaning}>{item.meaning}</Text>
              <View style={styles.lvBadgeRow}>
                <View style={styles.lvMiniTrack}>
                  <View
                    style={[
                      styles.lvMiniFill,
                      { width: `${(item.srsLevel / 5) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.lvText}>Lv.{item.srsLevel}</Text>
              </View>
            </View>

            <Text style={styles.wordDetail}>
              {renderFormattedDetail(
                item.detail,
                styles.wordDetail,
                styles.wordDetailBold
              )}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  // ==================== TAB 3: WIDGET ====================
  const renderWidgetTab = () => {
    const leftPreview = widgetQueue[0] || INITIAL_WORDS[0];
    const rightPreview = widgetQueue[1] || INITIAL_WORDS[1];

    return (
      <ScrollView
        style={styles.tabContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <Text style={styles.sectionTitle}>Mô phỏng Màn hình khóa iPhone</Text>

        <View style={styles.lockScreenMock}>
          <View style={styles.lockDecorBlob} />
          <View style={styles.lockDateRow}>
            <Ionicons name="lock-closed" size={13} color="#FFFFFF" />
            <Text style={styles.mockDate}>Thứ Hai, 14 thg 12</Text>
          </View>
          <Text style={styles.mockClock}>23:45</Text>

          <View style={styles.mockWidgetRow}>
            {[leftPreview, rightPreview].map((item, idx) => (
              <View key={idx} style={styles.mockWidgetBox}>
                <Text style={styles.mockWWord} numberOfLines={1}>
                  {item.word}
                </Text>
                <Text
                  style={[
                    styles.mockWMeaning,
                    hideWidgetMeaning && { fontStyle: "italic", opacity: 0.7 },
                  ]}
                  numberOfLines={1}
                >
                  {hideWidgetMeaning ? "••• (Tự nhớ lại)" : item.meaning}
                </Text>
                <Text style={styles.mockWDetail} numberOfLines={3}>
                  {renderFormattedDetail(
                    item.detail,
                    styles.mockWDetail,
                    styles.mockWDetailBold
                  )}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.switchCard}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
              <Text style={styles.modeTitle}>
                Ẩn nghĩa tiếng Việt trên Widget
              </Text>
              <View style={styles.proPillAmber}>
                <Text style={styles.proPillAmberText}>PRO</Text>
              </View>
            </View>
            <Text style={styles.modeDesc}>
              Che nghĩa tiếng Việt ngoài màn hình khóa để kích thích não tự nhớ
              lại từ.
            </Text>
          </View>

          <Switch
            value={hideWidgetMeaning}
            onValueChange={(val) => {
              if (val && !isPro) {
                setPaywallVisible(true);
                return;
              }
              setHideWidgetMeaning(val);
            }}
            trackColor={{
              false: isDark ? "#334155" : "#CBD5E1",
              true: theme.primary,
            }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.sourceHeaderRow}>
          <Text style={styles.sectionTitle}>Nguồn từ hiển thị</Text>
          <View style={styles.queueCountPill}>
            <Text style={styles.queueCountText}>
              {widgetQueue.length} từ trong hàng đợi
            </Text>
          </View>
        </View>

        {[
          {
            key: "srs_due",
            icon: "time-outline",
            iconBg: theme.primary,
            iconColor: "#FFFFFF",
            recommended: true,
            title: "Ưu tiên từ sắp quên theo SRS",
            desc: "Tự động đẩy các từ cấp độ thấp và đến hạn ôn ra màn hình khóa.",
          },
          {
            key: "unlearned",
            icon: "sparkles",
            iconBg: isDark ? "rgba(168,85,247,0.2)" : "#F3E8FF",
            iconColor: isDark ? "#C084FC" : "#7E22CE",
            recommended: false,
            title: "Chỉ từ chưa thuộc",
            desc: "Ẩn những từ đã thuộc để tập trung học từ mới.",
          },
          {
            key: "my_words",
            icon: "person-outline",
            iconBg: isDark ? "rgba(245,158,11,0.2)" : "#FEF3C7",
            iconColor: isDark ? "#FBBF24" : "#B45309",
            recommended: false,
            title: "Chỉ từ tự thêm (Từ của tôi)",
            desc: "Chỉ luân phiên các từ vựng bạn tự nhập hoặc dán hàng loạt.",
          },
          {
            key: "all",
            icon: "albums-outline",
            iconBg: theme.greenSoft,
            iconColor: theme.green,
            recommended: false,
            title: "Toàn bộ kho từ",
            desc: "Hiển thị luân phiên toàn bộ từ có trong ứng dụng.",
          },
        ].map((opt) => {
          const active = widgetMode === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              activeOpacity={0.88}
              style={[styles.modeCard, active && styles.modeCardActive]}
              onPress={() => setWidgetMode(opt.key as WidgetMode)}
            >
              {opt.recommended && (
                <View style={styles.recommendBadge}>
                  <Text style={styles.recommendBadgeText}>Khuyên dùng</Text>
                </View>
              )}

              <View style={styles.modeCardRow}>
                <View
                  style={[styles.modeIconBox, { backgroundColor: opt.iconBg }]}
                >
                  <Ionicons
                    name={opt.icon as any}
                    size={20}
                    color={opt.iconColor}
                  />
                </View>

                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.modeTitle}>{opt.title}</Text>
                  <Text style={styles.modeDesc}>{opt.desc}</Text>
                </View>

                <View
                  style={[styles.radioOuter, active && styles.radioOuterActive]}
                >
                  {active && <View style={styles.radioInner} />}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        <ScaleButton
          style={[styles.primaryBtn, { marginTop: 8 }]}
          onPress={() =>
            persistAndSync(
              words,
              widgetMode,
              hideWidgetMeaning,
              isPro,
              soundEnabled,
              isDark,
              true
            )
          }
        >
          <Ionicons name="sync" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>Đẩy dữ liệu ra Widget ngay</Text>
        </ScaleButton>

        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.proBannerCard}
          onPress={() => setPaywallVisible(true)}
        >
          <View style={styles.proBannerLeft}>
            <View style={styles.proCrownIcon}>
              <Ionicons
                name="diamond"
                size={20}
                color={isDark ? "#FBBF24" : "#D97706"}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.proBannerTitle}>
                {isPro
                  ? "Đang kích hoạt VocabLock Pro"
                  : "Nâng cấp VocabLock Pro"}
              </Text>
              <Text style={styles.proBannerSub}>
                {isPro
                  ? "Đã mở khóa thêm từ không giới hạn & ẩn nghĩa Widget."
                  : `Đang dùng bản miễn phí (${customWordCount}/${FREE_CUSTOM_WORD_LIMIT} từ tự thêm).`}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.outerShell}>
      <StatusBar
        barStyle={isDark ? "light-content" : "dark-content"}
        backgroundColor={theme.bg}
      />
      <View style={styles.appFrame}>
        {/* Top Header */}
        <View style={styles.topHeader}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Ionicons name="book-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.appTitle}>VocabLock</Text>
            {isPro && (
              <View style={styles.proPillAmber}>
                <Text style={styles.proPillAmberText}>PRO</Text>
              </View>
            )}
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            {/* Nút chuyển Dark Mode / Light Mode */}
            <TouchableOpacity
              style={styles.iconCircleBtn}
              onPress={toggleTheme}
              accessibilityLabel="Chuyển giao diện Sáng hoặc Tối"
            >
              <Animated.View style={{ transform: [{ rotate: themeSpin }] }}>
                <Ionicons
                  name={isDark ? "sunny" : "moon"}
                  size={17}
                  color={isDark ? "#FBBF24" : theme.textBody}
                />
              </Animated.View>
            </TouchableOpacity>

            {/* Nút bật/tắt âm thanh */}
            <TouchableOpacity
              style={styles.iconCircleBtn}
              onPress={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playQuizSound("correct", true);
              }}
            >
              <Ionicons
                name={soundEnabled ? "volume-high" : "volume-mute"}
                size={17}
                color={soundEnabled ? theme.primary : theme.textMuted}
              />
            </TouchableOpacity>

            {/* Huy hiệu Streak */}
            <TouchableOpacity
              style={styles.streakPill}
              onPress={() => setStreakModalVisible(true)}
            >
              <Ionicons name="flame" size={15} color="#F59E0B" />
              <Text style={styles.streakText}>{stats.streak} ngày</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Nội dung Tab */}
        <Animated.View
          style={{
            flex: 1,
            opacity: tabFade,
            transform: [{ translateY: tabTranslateY }],
          }}
        >
          {activeTab === "study" && renderStudyTab()}
          {activeTab === "library" && renderLibraryTab()}
          {activeTab === "widget" && renderWidgetTab()}
        </Animated.View>

        {/* Bottom Tab Bar */}
        <View style={styles.bottomBar}>
          {[
            {
              key: "study",
              label: "Học tập",
              icon: "albums",
              iconOutline: "albums-outline",
            },
            {
              key: "library",
              label: `Kho từ (${words.length})`,
              icon: "library",
              iconOutline: "library-outline",
            },
            {
              key: "widget",
              label: "Widget",
              icon: "phone-portrait",
              iconOutline: "phone-portrait-outline",
            },
          ].map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.85}
                style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                onPress={() => switchTab(tab.key as TabKey)}
              >
                <Ionicons
                  name={(isActive ? tab.icon : tab.iconOutline) as any}
                  size={20}
                  color={isActive ? theme.primary : theme.textBody}
                />
                <Text
                  style={[
                    styles.tabBtnText,
                    isActive && styles.tabBtnTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ==================== MODAL THÊM TỪ ==================== */}
        <Modal visible={modalVisible} animationType="slide" transparent>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
          >
            <View style={styles.modalBox}>
              <View style={styles.modalHandle} />

              <View style={styles.segmentedControl}>
                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    addMode === "single" && styles.segmentBtnActive,
                  ]}
                  onPress={() => setAddMode("single")}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      addMode === "single" && styles.segmentTextActive,
                    ]}
                  >
                    Thêm từng từ
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.segmentBtn,
                    addMode === "bulk" && styles.segmentBtnActive,
                  ]}
                  onPress={() => setAddMode("bulk")}
                >
                  <Text
                    style={[
                      styles.segmentText,
                      addMode === "bulk" && styles.segmentTextActive,
                    ]}
                  >
                    Nhập hàng loạt
                  </Text>
                </TouchableOpacity>
              </View>

              {addMode === "single" ? (
                <>
                  <Text style={styles.inputLabel}>Từ tiếng Anh *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Ví dụ: resilient"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    value={newWord}
                    onChangeText={setNewWord}
                  />

                  <Text style={styles.inputLabel}>Nghĩa tiếng Việt *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Ví dụ: kiên cường"
                    placeholderTextColor={theme.textMuted}
                    value={newMeaning}
                    onChangeText={setNewMeaning}
                  />

                  <Text style={styles.inputLabel}>Câu ví dụ hoặc giải thích</Text>
                  <TextInput
                    style={[
                      styles.modalInput,
                      { height: 70, textAlignVertical: "top" },
                    ]}
                    placeholder="Ví dụ: (ex.) She remained resilient despite the setbacks."
                    placeholderTextColor={theme.textMuted}
                    multiline
                    value={newDetail}
                    onChangeText={setNewDetail}
                  />
                </>
              ) : (
                <>
                  <View style={styles.bulkHeaderRow}>
                    <Text style={styles.inputLabel}>
                      Dán danh sách (từ | nghĩa | ví dụ)
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setBulkText(
                          "ambitious | tham vọng | (ex.) She is an ambitious young founder.\n" +
                            "allocate | phân bổ | (ex.) Allocate time for daily review.\n" +
                            "breakthrough | bước đột phá | (ex.) AI is a major breakthrough."
                        )
                      }
                    >
                      <Text style={styles.sampleFillText}>Dán mẫu thử</Text>
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    style={[
                      styles.modalInput,
                      { height: 130, textAlignVertical: "top" },
                    ]}
                    placeholder={
                      "ambitious | tham vọng | (ex.) She is ambitious.\n" +
                      "revenue | doanh thu | (ex.) Monthly revenue grew fast."
                    }
                    placeholderTextColor={theme.textMuted}
                    multiline
                    value={bulkText}
                    onChangeText={setBulkText}
                  />

                  <Text style={styles.bulkCounterText}>
                    Đã nhận diện {parsedBulkItems.length} từ hợp lệ
                  </Text>
                </>
              )}

              <Text style={styles.inputLabel}>Chủ đề lưu trữ</Text>
              <View style={styles.modalCatRow}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.catChip,
                      newCategory === cat && styles.catChipActive,
                    ]}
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
                  style={styles.btnCancel}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.btnCancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.btnSave}
                  onPress={
                    addMode === "single" ? handleAddSingleWord : handleImportBulk
                  }
                >
                  <Text style={styles.btnSaveText}>
                    {addMode === "single"
                      ? "Lưu từ mới"
                      : `Nhập ${parsedBulkItems.length} từ`}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ==================== MODAL CHUỖI NGÀY HỌC ==================== */}
        <Modal visible={streakModalVisible} animationType="fade" transparent>
          <View style={styles.centerOverlay}>
            <View style={styles.dialogBox}>
              <View style={styles.streakDialogHeader}>
                <Ionicons name="flame" size={28} color="#F59E0B" />
                <Text style={styles.dialogTitle}>
                  Chuỗi học {stats.streak} ngày liên tiếp
                </Text>
              </View>

              <Text style={styles.dialogSub}>
                Hôm nay bạn đã ôn {todayReviewed} / {stats.dailyGoal} từ vựng.
              </Text>

              <View style={styles.chartRow}>
                {[-6, -5, -4, -3, -2, -1, 0].map((offset) => {
                  const key = getTodayKey(offset);
                  const count = stats.history[key] || 0;
                  const barHeight = Math.max(
                    8,
                    Math.min((count / Math.max(stats.dailyGoal, 1)) * 76, 76)
                  );
                  const reached = count >= stats.dailyGoal;
                  return (
                    <View key={key} style={styles.chartCol}>
                      <Text style={styles.chartVal}>{count}</Text>
                      <View style={styles.chartTrack}>
                        <View
                          style={[
                            styles.chartBar,
                            {
                              height: barHeight,
                              backgroundColor: reached
                                ? theme.green
                                : theme.primary,
                            },
                          ]}
                        />
                      </View>
                      <Text
                        style={[
                          styles.chartDay,
                          offset === 0 && {
                            color: theme.primary,
                            fontWeight: "800",
                          },
                        ]}
                      >
                        {getShortDayLabel(offset)}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <Text style={styles.inputLabel}>Chọn mục tiêu mỗi ngày</Text>
              <View style={{ flexDirection: "row", gap: 8, marginBottom: 16 }}>
                {[5, 10, 20, 30].map((goal) => (
                  <TouchableOpacity
                    key={goal}
                    style={[
                      styles.goalChip,
                      stats.dailyGoal === goal && styles.goalChipActive,
                    ]}
                    onPress={() => {
                      const next = { ...stats, dailyGoal: goal };
                      setStats(next);
                      AsyncStorage.setItem(
                        STORAGE_STATS_KEY,
                        JSON.stringify(next)
                      ).catch(() => {});
                    }}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        stats.dailyGoal === goal && { color: "#FFFFFF" },
                      ]}
                    >
                      {goal} từ
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => setStreakModalVisible(false)}
              >
                <Text style={styles.primaryBtnText}>Đóng</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ==================== MODAL PAYWALL PRO ==================== */}
        <Modal visible={paywallVisible} animationType="slide" transparent>
          <View style={styles.centerOverlay}>
            <View style={styles.dialogBox}>
              <View style={styles.proCrownLarge}>
                <Ionicons
                  name="diamond"
                  size={30}
                  color={isDark ? "#FBBF24" : "#D97706"}
                />
              </View>
              <Text style={[styles.dialogTitle, { textAlign: "center" }]}>
                Mở khóa VocabLock Pro
              </Text>
              <Text style={[styles.dialogSub, { textAlign: "center" }]}>
                Tối ưu tốc độ ghi nhớ ngay trên màn hình khóa iPhone
              </Text>

              {[
                "Thêm & nhập hàng loạt từ vựng không giới hạn",
                "Bật chế độ Ẩn nghĩa tiếng Việt trên Widget",
                "Ưu tiên từ sắp quên (SRS) tự động ra màn hình khóa",
                "Sẵn sàng đồng bộ iCloud & mở khóa toàn bộ bộ từ",
              ].map((benefit, idx) => (
                <View key={idx} style={styles.benefitRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={theme.green}
                  />
                  <Text style={styles.benefitText}>{benefit}</Text>
                </View>
              ))}

              <View style={styles.planRow}>
                <TouchableOpacity
                  style={[
                    styles.planCard,
                    paywallPlan === "monthly" && styles.planCardActive,
                  ]}
                  onPress={() => setPaywallPlan("monthly")}
                >
                  <Text style={styles.planName}>Gói Tháng</Text>
                  <Text style={styles.planPrice}>49.000đ</Text>
                  <Text style={styles.planNote}>Linh hoạt từng tháng</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.planCard,
                    paywallPlan === "lifetime" && styles.planCardActive,
                  ]}
                  onPress={() => setPaywallPlan("lifetime")}
                >
                  <Text style={styles.planName}>Trọn Đời</Text>
                  <Text style={styles.planPrice}>299.000đ</Text>
                  <Text style={styles.planNote}>Trả 1 lần dùng mãi mãi</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  const nextPro = !isPro;
                  setIsPro(nextPro);
                  setPaywallVisible(false);
                  Alert.alert(
                    nextPro
                      ? "Đã bật chế độ Pro (Test)"
                      : "Đã chuyển về bản Miễn phí",
                    nextPro
                      ? "Toàn bộ tính năng Pro đã được mở khóa để bạn trải nghiệm."
                      : "Đã khôi phục giới hạn bản miễn phí để kiểm thử."
                  );
                }}
              >
                <Text style={styles.primaryBtnText}>
                  {isPro
                    ? "Tắt chế độ Pro (Quay về bản Free để test)"
                    : "Kích hoạt Pro dùng thử (Chế độ Test)"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{ marginTop: 12, alignItems: "center" }}
                onPress={() => setPaywallVisible(false)}
              >
                <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                  Để sau
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaView>
  );
}

function createStyles(theme: ThemePalette, isDark: boolean) {
  return StyleSheet.create({
    outerShell: {
      flex: 1,
      backgroundColor: theme.outerBg,
      paddingTop: Platform.OS === "android" ? 28 : 0,
    },
    appFrame: {
      flex: 1,
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      backgroundColor: theme.bg,
      ...(Platform.OS === "web"
        ? { borderLeftWidth: 1, borderRightWidth: 1, borderColor: theme.border }
        : {}),
    },
    topHeader: {
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 10,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
    logoMark: {
      width: 34,
      height: 34,
      borderRadius: 11,
      backgroundColor: theme.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    appTitle: {
      color: theme.textDark,
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: -0.4,
    },
    iconCircleBtn: {
      width: 35,
      height: 35,
      borderRadius: 18,
      backgroundColor: theme.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    streakPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: theme.amberSoft,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.amberBorder,
    },
    streakText: { color: theme.textDark, fontSize: 12.5, fontWeight: "700" },
    tabContent: { flex: 1, paddingHorizontal: 16 },

    // Segmented Control
    segmentedControl: {
      flexDirection: "row",
      backgroundColor: theme.segmentBg,
      padding: 4,
      borderRadius: 20,
      marginBottom: 12,
    },
    segmentBtn: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      paddingVertical: 9,
      borderRadius: 16,
    },
    segmentBtnActive: {
      backgroundColor: theme.primary,
      shadowColor: theme.primary,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.22,
      shadowRadius: 4,
      elevation: 2,
    },
    segmentText: { color: theme.textBody, fontSize: 13.5, fontWeight: "700" },
    segmentTextActive: { color: "#FFFFFF" },

    // Card Mục tiêu hôm nay
    statsCard: {
      backgroundColor: theme.card,
      padding: 14,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 12,
    },
    statsTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
      gap: 8,
    },
    statsLeftGroup: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    targetIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.targetCircleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    statsLabel: { color: theme.textDark, fontSize: 12.5, fontWeight: "700" },
    statsValue: {
      color: theme.textDark,
      fontSize: 18,
      fontWeight: "800",
      marginTop: 1,
    },
    statsTotal: { color: theme.textBody, fontSize: 12, fontWeight: "500" },
    filterPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 11,
      paddingVertical: 7,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
    },
    filterPillText: { color: theme.primary, fontSize: 12, fontWeight: "700" },
    quizScorePill: {
      backgroundColor: theme.greenSoft,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 14,
    },
    quizScoreText: { color: theme.green, fontSize: 12, fontWeight: "700" },
    segmentedTrackRow: {
      flexDirection: "row",
      gap: 5,
    },
    trackSegment: {
      flex: 1,
      height: 5,
      borderRadius: 99,
      backgroundColor: theme.trackBg,
    },
    trackSegmentFilled: {
      backgroundColor: theme.primary,
    },

    // Flashcard 3D
    flashcardWrapper: {
      flex: 1,
      justifyContent: "space-between",
      paddingBottom: 12,
    },
    cardStage: { flex: 1, position: "relative" },
    flashcard: {
      flex: 1,
      backgroundColor: theme.card,
      borderRadius: 28,
      borderWidth: 1,
      borderColor: theme.border,
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.3 : 0.06,
      shadowRadius: 14,
      elevation: 3,
    },
    flashcardBack: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.cardElevated,
      borderColor: theme.primaryBorder,
    },
    cardInnerHit: { flex: 1, padding: 20, justifyContent: "space-between" },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    catBadgeSoft: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
    },
    catBadgeSoftText: {
      color: theme.primaryTagText,
      fontSize: 12.5,
      fontWeight: "700",
    },
    badgeGreenSoft: {
      backgroundColor: theme.greenSoft,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 12,
    },
    badgeGreenSoftText: {
      color: theme.green,
      fontSize: 12,
      fontWeight: "700",
    },
    speakBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: theme.primary,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 14,
    },
    speakBtnText: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
    cardCenter: { alignItems: "center", paddingHorizontal: 8 },
    flashWord: {
      color: theme.textDark,
      fontSize: 38,
      fontWeight: "800",
      textAlign: "center",
      letterSpacing: -0.6,
    },
    srsDotsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      marginTop: 12,
    },
    srsDotBar: {
      width: 18,
      height: 5,
      borderRadius: 3,
      backgroundColor: theme.trackBg,
    },
    srsDotBarActive: {
      backgroundColor: theme.primary,
    },
    srsLevelLabel: {
      color: theme.textBody,
      fontSize: 12,
      fontWeight: "700",
      marginLeft: 4,
    },
    flipHintDashed: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 16,
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderRadius: 20,
      borderWidth: 1.2,
      borderStyle: "dashed",
      borderColor: theme.dashedBorder,
      backgroundColor: theme.dashedBg,
    },
    flipHint: { color: theme.textBody, fontSize: 12.5, fontWeight: "600" },
    flashWordSmall: {
      color: theme.textMuted,
      fontSize: 18,
      fontWeight: "700",
      marginBottom: 4,
    },
    flashMeaning: {
      color: theme.primary,
      fontSize: 26,
      fontWeight: "800",
      textAlign: "center",
    },
    dividerLine: {
      width: 44,
      height: 3,
      borderRadius: 2,
      backgroundColor: theme.border,
      marginVertical: 14,
    },
    flashDetail: {
      color: theme.textBody,
      fontSize: 15,
      textAlign: "center",
      lineHeight: 22,
    },
    flashDetailBold: { color: theme.textDark, fontWeight: "800" },
    cardCounter: {
      color: theme.textMuted,
      fontSize: 12,
      fontWeight: "700",
      textAlign: "center",
    },

    // 3 Nút hành động dưới thẻ
    srsActionRow: { flexDirection: "row", gap: 10, marginTop: 12 },
    srsBtn: {
      paddingVertical: 13,
      borderRadius: 18,
      alignItems: "center",
      shadowColor: "#000000",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.14,
      shadowRadius: 6,
      elevation: 2,
    },
    srsBtnTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
    srsBtnSub: {
      color: "rgba(255,255,255,0.88)",
      fontSize: 11.5,
      marginTop: 2,
    },

    // Mini Quiz 30s
    quizWrapper: { flex: 1, justifyContent: "space-between", paddingBottom: 14 },
    quizQuestionCard: {
      backgroundColor: theme.card,
      borderRadius: 26,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
    },
    quizWord: {
      color: theme.textDark,
      fontSize: 34,
      fontWeight: "800",
      marginTop: 16,
      marginBottom: 8,
    },
    quizHint: { color: theme.textMuted, fontSize: 13.5 },
    quizOptionsList: { gap: 10, marginTop: 12 },
    quizOptionBtn: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      paddingVertical: 15,
      paddingHorizontal: 16,
      borderRadius: 18,
      borderWidth: 1.2,
      borderColor: theme.border,
    },
    quizOptionCorrect: {
      backgroundColor: theme.greenSoft,
      borderColor: theme.green,
    },
    quizOptionWrong: {
      backgroundColor: theme.redSoft,
      borderColor: theme.red,
    },
    quizOptionLetter: {
      color: theme.primary,
      fontSize: 15,
      fontWeight: "800",
      marginRight: 10,
    },
    quizOptionText: {
      color: theme.textDark,
      fontSize: 15,
      fontWeight: "600",
      flex: 1,
    },

    emptyBox: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 24,
    },
    emptyIconCircle: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: theme.greenSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    emptyTitle: { color: theme.textDark, fontSize: 20, fontWeight: "800" },
    emptySub: {
      color: theme.textMuted,
      fontSize: 14,
      textAlign: "center",
      marginTop: 6,
      marginBottom: 20,
    },

    // Tab 2: Kho từ
    searchRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
    searchBox: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: theme.card,
      paddingHorizontal: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    searchInput: {
      flex: 1,
      color: theme.textDark,
      paddingVertical: 11,
      fontSize: 14,
    },
    addBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: theme.green,
      paddingHorizontal: 16,
      borderRadius: 16,
    },
    addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14.5 },
    catChip: {
      backgroundColor: theme.card,
      paddingHorizontal: 14,
      borderRadius: 18,
      marginRight: 8,
      height: 35,
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    catChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    catChipText: { color: theme.textDark, fontSize: 13, fontWeight: "600" },
    catChipTextActive: { color: "#FFFFFF" },
    wordCard: {
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 20,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    wordCardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    wordTitleGroup: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flex: 1,
    },
    wordTitle: { color: theme.textDark, fontSize: 18.5, fontWeight: "800" },
    wordCatTag: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 9,
      paddingVertical: 3,
      borderRadius: 8,
    },
    wordCatTagText: {
      color: theme.primaryTagText,
      fontSize: 11,
      fontWeight: "700",
    },
    wordActionsRight: { flexDirection: "row", alignItems: "center", gap: 8 },
    statusBadge: {
      backgroundColor: theme.amberSoft,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    statusBadgeDone: { backgroundColor: theme.greenSoft },
    statusBadgeText: {
      color: theme.amberText,
      fontSize: 11.5,
      fontWeight: "700",
    },
    deleteBtn: { padding: 4 },
    wordMeaningRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 6,
    },
    wordMeaning: {
      color: theme.primary,
      fontSize: 15.5,
      fontWeight: "700",
    },
    lvBadgeRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    lvMiniTrack: {
      width: 34,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.trackBg,
      overflow: "hidden",
    },
    lvMiniFill: {
      height: "100%",
      backgroundColor: theme.primary,
    },
    lvText: {
      color: theme.textBody,
      fontSize: 11.5,
      fontWeight: "700",
    },
    wordDetail: {
      color: theme.textBody,
      fontSize: 13,
      marginTop: 6,
      lineHeight: 19,
    },
    wordDetailBold: { color: theme.textDark, fontWeight: "800" },

    // Tab 3: Widget Preview
    sectionTitle: {
      color: theme.textDark,
      fontSize: 15.5,
      fontWeight: "800",
      marginTop: 4,
      marginBottom: 10,
    },
    lockScreenMock: {
      backgroundColor: isDark ? "#1E266D" : "#2E358F",
      borderRadius: 28,
      paddingVertical: 18,
      paddingHorizontal: 14,
      alignItems: "center",
      marginBottom: 14,
      overflow: "hidden",
    },
    lockDecorBlob: {
      position: "absolute",
      top: -40,
      right: -30,
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: "rgba(255,255,255,0.06)",
    },
    lockDateRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
    },
    mockDate: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
    mockClock: {
      color: "#FFFFFF",
      fontSize: 54,
      fontWeight: "800",
      letterSpacing: -1,
      marginVertical: 2,
    },
    mockWidgetRow: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
      marginTop: 8,
    },
    mockWidgetBox: {
      flex: 1,
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      padding: 12,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.14,
      shadowRadius: 6,
      elevation: 2,
    },
    mockWWord: { color: "#0F172A", fontSize: 15, fontWeight: "800" },
    mockWMeaning: {
      color: "#1D4ED8",
      fontSize: 13,
      fontWeight: "700",
      marginTop: 2,
    },
    mockWDetail: {
      color: "#334155",
      fontSize: 10.5,
      marginTop: 4,
      lineHeight: 14,
    },
    mockWDetailBold: { color: "#0F172A", fontWeight: "800" },

    switchCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 20,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    proPillAmber: {
      backgroundColor: "#FDE68A",
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 8,
    },
    proPillAmberText: {
      color: "#78350F",
      fontSize: 10.5,
      fontWeight: "800",
    },
    sourceHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 4,
    },
    queueCountPill: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 11,
      paddingVertical: 5,
      borderRadius: 14,
    },
    queueCountText: {
      color: theme.primary,
      fontSize: 12,
      fontWeight: "700",
    },
    modeCard: {
      backgroundColor: theme.card,
      padding: 14,
      borderRadius: 20,
      marginBottom: 10,
      borderWidth: 1.2,
      borderColor: theme.border,
      position: "relative",
    },
    modeCardActive: {
      borderWidth: 2,
      borderColor: theme.primary,
    },
    recommendBadge: {
      position: "absolute",
      top: -10,
      right: 14,
      backgroundColor: theme.green,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 10,
    },
    recommendBadgeText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "700",
    },
    modeCardRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    modeIconBox: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
    },
    modeTitle: { color: theme.textDark, fontSize: 14.5, fontWeight: "700" },
    modeDesc: {
      color: theme.textBody,
      fontSize: 12,
      marginTop: 3,
      lineHeight: 17,
    },
    radioOuter: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: theme.textMuted,
      alignItems: "center",
      justifyContent: "center",
    },
    radioOuterActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primary,
    },
    radioInner: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: "#FFFFFF",
    },

    proBannerCard: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: theme.proBannerBg,
      padding: 15,
      borderRadius: 20,
      marginTop: 14,
      borderWidth: 1,
      borderColor: theme.proBannerBorder,
    },
    proBannerLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      flex: 1,
    },
    proCrownIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: theme.amberSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    proBannerTitle: {
      color: theme.proBannerTitle,
      fontSize: 15,
      fontWeight: "800",
    },
    proBannerSub: { color: theme.proBannerSub, fontSize: 12, marginTop: 2 },

    primaryBtn: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
      backgroundColor: theme.primary,
      paddingVertical: 15,
      paddingHorizontal: 20,
      borderRadius: 16,
    },
    primaryBtnText: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "700" },

    // Bottom Tab Bar
    bottomBar: {
      flexDirection: "row",
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderTopColor: theme.border,
      paddingVertical: 8,
      paddingHorizontal: 14,
      gap: 10,
    },
    tabBtn: {
      flex: 1,
      paddingVertical: 8,
      borderRadius: 16,
      alignItems: "center",
      gap: 3,
      borderWidth: 1,
      borderColor: "transparent",
    },
    tabBtnActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primaryBorder,
    },
    tabBtnText: { color: theme.textBody, fontSize: 12, fontWeight: "700" },
    tabBtnTextActive: { color: theme.primary },

    // Modals
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(15,23,42,0.62)",
      justifyContent: "flex-end",
    },
    modalBox: {
      width: "100%",
      maxWidth: 460,
      alignSelf: "center",
      backgroundColor: theme.card,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: 20,
      paddingBottom: 34,
      borderTopWidth: 1,
      borderColor: theme.border,
    },
    modalHandle: {
      width: 38,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.border,
      alignSelf: "center",
      marginBottom: 14,
    },
    inputLabel: {
      color: theme.textBody,
      fontSize: 12.5,
      fontWeight: "700",
      marginBottom: 6,
      marginTop: 10,
    },
    modalInput: {
      backgroundColor: theme.bg,
      color: theme.textDark,
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
      fontSize: 14,
    },
    bulkHeaderRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    sampleFillText: {
      color: theme.primary,
      fontSize: 12.5,
      fontWeight: "700",
      marginTop: 10,
    },
    bulkCounterText: {
      color: theme.green,
      fontSize: 12,
      fontWeight: "700",
      marginTop: 6,
    },
    modalCatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    modalActions: { flexDirection: "row", gap: 12, marginTop: 20 },
    btnCancel: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
      backgroundColor: theme.cancelBtnBg,
    },
    btnCancelText: { color: theme.textDark, fontSize: 15, fontWeight: "700" },
    btnSave: {
      flex: 1,
      paddingVertical: 14,
      borderRadius: 14,
      alignItems: "center",
      backgroundColor: theme.primary,
    },
    btnSaveText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },

    // Dialogs
    centerOverlay: {
      flex: 1,
      backgroundColor: "rgba(15,23,42,0.62)",
      justifyContent: "center",
      padding: 18,
    },
    dialogBox: {
      width: "100%",
      maxWidth: 420,
      alignSelf: "center",
      backgroundColor: theme.card,
      borderRadius: 26,
      padding: 22,
      borderWidth: 1,
      borderColor: theme.border,
    },
    streakDialogHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 6,
    },
    dialogTitle: { color: theme.textDark, fontSize: 19, fontWeight: "800" },
    dialogSub: { color: theme.textMuted, fontSize: 13.5, marginBottom: 16 },
    chartRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-end",
      backgroundColor: theme.bg,
      padding: 14,
      borderRadius: 18,
      marginBottom: 14,
    },
    chartCol: { alignItems: "center", flex: 1 },
    chartVal: { color: theme.textMuted, fontSize: 11, marginBottom: 5 },
    chartTrack: {
      width: 14,
      height: 76,
      backgroundColor: theme.trackBg,
      borderRadius: 7,
      justifyContent: "flex-end",
      overflow: "hidden",
    },
    chartBar: { width: "100%", borderRadius: 7 },
    chartDay: { color: theme.textMuted, fontSize: 11, marginTop: 6 },
    goalChip: {
      flex: 1,
      backgroundColor: theme.bg,
      paddingVertical: 9,
      borderRadius: 12,
      alignItems: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },
    goalChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    goalChipText: { color: theme.textDark, fontSize: 13, fontWeight: "700" },

    proCrownLarge: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: theme.amberSoft,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "center",
      marginBottom: 12,
    },
    benefitRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 10,
    },
    benefitText: { color: theme.textBody, fontSize: 13.5, flex: 1 },
    planRow: { flexDirection: "row", gap: 10, marginVertical: 14 },
    planCard: {
      flex: 1,
      backgroundColor: theme.bg,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1.5,
      borderColor: theme.border,
    },
    planCardActive: {
      borderColor: "#F59E0B",
      backgroundColor: theme.planActiveBg,
    },
    planName: { color: theme.textBody, fontSize: 13, fontWeight: "700" },
    planPrice: {
      color: theme.textDark,
      fontSize: 18,
      fontWeight: "800",
      marginVertical: 4,
    },
    planNote: { color: theme.textMuted, fontSize: 11 },
  });
}