import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
  AppLangCode,
  CATEGORIES,
  DEFAULT_PACK_CATALOG,
  LANGUAGES,
  LangCode,
  LanguagePackMeta,
  STUDY_GOALS,
  StudyGoalCode,
  UI_TEXT,
  UserCurriculumProfile,
  VocabItem,
  fetchPackItemsFromRemote,
  fetchRemoteCatalog,
  getGoalOptionByCode,
  getLanguageMeta,
  getLevelOptionById,
  getLevelsForLanguage,
} from "./src/languagePacks";
import {
  deleteWordFromDb,
  getCustomWordCount,
  getInstalledPackIds,
  getLanguageCounts,
  getWordsByLang,
  initDatabase,
  insertVocabItems,
  installLanguagePack,
  removeLanguagePack,
  toggleWordLearnedInDb,
} from "./src/vocabDatabase";
import { playQuizSound } from "./src/soundEffects";
import {
  DEFAULT_REMINDER_CONFIG,
  REMINDER_FREQUENCY_OPTIONS,
  REMINDER_PRESETS,
  ReminderConfig,
  WIDGET_REFRESH_OPTIONS,
  WidgetRefreshMinutes,
  formatMinutesToHHMM,
  generateEvenSlots,
  sendTestNotificationNow,
  syncStudyReminders,
} from "./src/notificationsHelper";
import { MiniGamesArena } from "./src/MiniGamesArena";

const APP_GROUP = "group.com.baro.vocablock";
const STORAGE_PREFS_KEY = "@vocablock_prefs_v7";
const STORAGE_STATS_KEY = "@vocablock_stats_v7";
const STORAGE_CURRICULUM_KEY = "@vocablock_curriculum_v2";

const FREE_CUSTOM_WORD_LIMIT = 50;

type TabKey = "study" | "library" | "widget";
type StudySubMode = "flashcard" | "games";
type StudyFilter = "unlearned" | "all";
type WidgetMode = "unlearned" | "my_words" | "all";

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
  wrapper: { alignItems: "center", marginBottom: 10 },
  shackle: {
    width: 42,
    height: 28,
    borderTopLeftRadius: 21,
    borderTopRightRadius: 21,
    borderWidth: 7,
    borderBottomWidth: 0,
    borderColor: "#94A3B8",
    marginBottom: -5,
  },
  body: {
    width: 68,
    height: 56,
    borderRadius: 16,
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
    height: 10,
    backgroundColor: "#EAB308",
  },
  eyesRow: { flexDirection: "row", gap: 9, marginTop: 2 },
  eyeWhite: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  eyePupil: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1E293B",
  },
  eyeGlint: {
    width: 2.5,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: "#FFFFFF",
    marginTop: 1.5,
    marginLeft: 1.5,
  },
  cheeksRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 },
  cheek: { width: 8, height: 4.5, borderRadius: 3, backgroundColor: "#FB7185" },
  smile: {
    width: 13,
    height: 6,
    borderBottomLeftRadius: 7,
    borderBottomRightRadius: 7,
    borderWidth: 2.2,
    borderTopWidth: 0,
    borderColor: "#1E293B",
  },
});

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>("study");
  const [appLang, setAppLang] = useState<AppLangCode>("vi");
  const [activeLang, setActiveLang] = useState<LangCode>("en");

  const [words, setWords] = useState<VocabItem[]>([]);
  const [langCounts, setLangCounts] = useState<Record<LangCode, number>>({
    en: 0,
    ja: 0,
    ko: 0,
    zh: 0,
  });
  const [packCatalog, setPackCatalog] =
    useState<LanguagePackMeta[]>(DEFAULT_PACK_CATALOG);
  const [installedPacks, setInstalledPacks] = useState<string[]>([]);
  const [customWordCount, setCustomWordCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  const [isDark, setIsDark] = useState(false);
  const [widgetMode, setWidgetMode] = useState<WidgetMode>("unlearned");
  const [widgetRefreshMinutes, setWidgetRefreshMinutes] =
    useState<WidgetRefreshMinutes>(15);
  const [hideWidgetMeaning, setHideWidgetMeaning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [reminderConfig, setReminderConfig] = useState<ReminderConfig>(
    DEFAULT_REMINDER_CONFIG
  );

  // Modals
  const [settingsModalVisible, setSettingsModalVisible] = useState(false);
  const [onboardingVisible, setOnboardingVisible] = useState(false);
  const [obLang, setObLang] = useState<LangCode>("en");
  const [obLevelId, setObLevelId] = useState<string>("en_a1_a2");
  const [obGoal, setObGoal] = useState<StudyGoalCode>("communication");
  const [obDailyGoal, setObDailyGoal] = useState<number>(10);
  const [isApplyingCurriculum, setIsApplyingCurriculum] = useState(false);

  const [curriculum, setCurriculum] = useState<UserCurriculumProfile>({
    completedOnboarding: false,
    lang: "en",
    levelId: "en_a1_a2",
    goal: "communication",
    dailyGoal: 10,
  });

  const [paywallVisible, setPaywallVisible] = useState(false);
  const [paywallPlan, setPaywallPlan] = useState<"monthly" | "lifetime">(
    "lifetime"
  );

  // Kho tải gói từ vựng từ xa
  const [packModalVisible, setPackModalVisible] = useState(false);
  const [packFilterLang, setPackFilterLang] = useState<"all" | LangCode>("all");
  const [downloadingPackId, setDownloadingPackId] = useState<string | null>(
    null
  );
  const [isRefreshingCatalog, setIsRefreshingCatalog] = useState(false);

  // Thống kê chuỗi ngày học
  const [stats, setStats] = useState<DailyStats>({
    dailyGoal: 10,
    streak: 1,
    lastActiveDate: getTodayKey(0),
    history: { [getTodayKey(0)]: 0 },
  });
  const [streakModalVisible, setStreakModalVisible] = useState(false);

  // Tab 1: Thẻ lật 3D & 7 Mini-Games
  const [studySubMode, setStudySubMode] = useState<StudySubMode>("flashcard");
  const [studyFilter, setStudyFilter] = useState<StudyFilter>("unlearned");
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Tab 2: Kho từ & Modal Thêm từ theo trình độ
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Tất cả");
  const [selectedLevelFilter, setSelectedLevelFilter] = useState<string>("all");
  const [modalVisible, setModalVisible] = useState(false);
  const [addMode, setAddMode] = useState<"single" | "bulk">("single");
  const [newWord, setNewWord] = useState("");
  const [newPhonetic, setNewPhonetic] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newDetail, setNewDetail] = useState("");
  const [newCategory, setNewCategory] = useState("Từ của tôi");
  const [targetLevelId, setTargetLevelId] = useState<string>("en_a1_a2");
  const [bulkText, setBulkText] = useState("");

  const t = UI_TEXT[appLang];
  const theme = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const langMeta = useMemo(() => getLanguageMeta(activeLang), [activeLang]);

  const flipAnim = useRef(new Animated.Value(0)).current;
  const cardSlideX = useRef(new Animated.Value(0)).current;
  const cardOpacity = useRef(new Animated.Value(1)).current;
  const tabFade = useRef(new Animated.Value(1)).current;
  const tabTranslateY = useRef(new Animated.Value(0)).current;
  const speakScale = useRef(new Animated.Value(1)).current;

  const refreshLanguageData = useCallback(async (targetLang: LangCode) => {
    const [langWords, counts, packs, customCnt] = await Promise.all([
      getWordsByLang(targetLang),
      getLanguageCounts(),
      getInstalledPackIds(),
      getCustomWordCount(),
    ]);
    setWords(langWords);
    setLangCounts(counts);
    setInstalledPacks(packs);
    setCustomWordCount(customCnt);
  }, []);

  const syncCatalogFromServer = useCallback(async () => {
    setIsRefreshingCatalog(true);
    try {
      const remoteList = await fetchRemoteCatalog();
      setPackCatalog(remoteList);
    } finally {
      setIsRefreshingCatalog(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        let initialLang: LangCode = "en";

        const [savedPrefs, savedStats, savedCurr] = await Promise.all([
          AsyncStorage.getItem(STORAGE_PREFS_KEY),
          AsyncStorage.getItem(STORAGE_STATS_KEY),
          AsyncStorage.getItem(STORAGE_CURRICULUM_KEY),
        ]);

        if (savedPrefs) {
          const prefs = JSON.parse(savedPrefs);
          if (prefs.appLang === "vi" || prefs.appLang === "en") {
            setAppLang(prefs.appLang);
          }
          if (prefs.activeLang) initialLang = prefs.activeLang;
          if (typeof prefs.isDark === "boolean") setIsDark(prefs.isDark);
          if (
            prefs.widgetMode === "unlearned" ||
            prefs.widgetMode === "my_words" ||
            prefs.widgetMode === "all"
          ) {
            setWidgetMode(prefs.widgetMode);
          }
          if (
            prefs.widgetRefreshMinutes === 5 ||
            prefs.widgetRefreshMinutes === 15 ||
            prefs.widgetRefreshMinutes === 30 ||
            prefs.widgetRefreshMinutes === 60
          ) {
            setWidgetRefreshMinutes(prefs.widgetRefreshMinutes);
          }
          if (typeof prefs.hideWidgetMeaning === "boolean") {
            setHideWidgetMeaning(prefs.hideWidgetMeaning);
          }
          if (typeof prefs.soundEnabled === "boolean") {
            setSoundEnabled(prefs.soundEnabled);
          }
          if (typeof prefs.isPro === "boolean") setIsPro(prefs.isPro);
          if (prefs.reminderConfig) {
            setReminderConfig({
              ...DEFAULT_REMINDER_CONFIG,
              ...prefs.reminderConfig,
            });
          }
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

        if (savedCurr) {
          const parsedCurr: UserCurriculumProfile = JSON.parse(savedCurr);
          setCurriculum(parsedCurr);
          setObLang(parsedCurr.lang);
          setObLevelId(parsedCurr.levelId);
          setObGoal(parsedCurr.goal);
          setObDailyGoal(parsedCurr.dailyGoal || 10);
          if (!parsedCurr.completedOnboarding) {
            setOnboardingVisible(true);
          }
        } else {
          setOnboardingVisible(true);
        }

        setActiveLang(initialLang);
        const defaultLv = getLevelsForLanguage(initialLang)[0];
        if (defaultLv) setTargetLevelId(defaultLv.id);

        await Promise.all([
          refreshLanguageData(initialLang),
          syncCatalogFromServer(),
        ]);
      } catch (e) {
        console.log("Lỗi khởi tạo:", e);
      } finally {
        setIsLoaded(true);
      }
    })();
  }, [refreshLanguageData, syncCatalogFromServer]);

  const handleSelectLanguage = async (nextLang: LangCode) => {
    if (nextLang === activeLang) return;
    playQuizSound("flip", soundEnabled);
    setActiveLang(nextLang);
    setSelectedLevelFilter("all");
    const firstLv = getLevelsForLanguage(nextLang)[0];
    if (firstLv) setTargetLevelId(firstLv.id);
    setCardIndex(0);
    flipAnim.setValue(0);
    setIsFlipped(false);
    await refreshLanguageData(nextLang);
  };

  const handleCompleteOnboarding = async () => {
    if (isApplyingCurriculum) return;
    setIsApplyingCurriculum(true);
    try {
      const levelOpt = getLevelOptionById(obLevelId);
      const targetPackIds = levelOpt.recommendedPackIds;
      let totalInserted = 0;
      let lastError = "";

      for (const pid of targetPackIds) {
        const packMeta = packCatalog.find((p) => p.id === pid);
        if (packMeta) {
          const { items, error } = await fetchPackItemsFromRemote(packMeta);
          if (error) lastError = error;
          if (items.length > 0) {
            const added = await installLanguagePack(
              packMeta.id,
              packMeta.lang,
              packMeta.levelId,
              items
            );
            totalInserted += added;
          }
        }
      }

      const nextCurriculum: UserCurriculumProfile = {
        completedOnboarding: true,
        lang: obLang,
        levelId: obLevelId,
        goal: obGoal,
        dailyGoal: obDailyGoal,
      };
      setCurriculum(nextCurriculum);
      await AsyncStorage.setItem(
        STORAGE_CURRICULUM_KEY,
        JSON.stringify(nextCurriculum)
      );

      setStats((prev) => {
        const nextStats = { ...prev, dailyGoal: obDailyGoal };
        AsyncStorage.setItem(
          STORAGE_STATS_KEY,
          JSON.stringify(nextStats)
        ).catch(() => {});
        return nextStats;
      });

      setActiveLang(obLang);
      setTargetLevelId(obLevelId);
      setStudyFilter("unlearned");
      setCardIndex(0);
      flipAnim.setValue(0);
      setIsFlipped(false);
      await refreshLanguageData(obLang);

      setOnboardingVisible(false);

      if (totalInserted > 0) {
        playQuizSound("celebrate", soundEnabled);
        Alert.alert(
          "Đã tải giáo trình vào SQLite",
          `Đã nạp ${totalInserted} từ trình độ ${levelOpt.code} từ máy chủ.`
        );
      } else {
        Alert.alert(
          "Chưa có dữ liệu từ xa cho trình độ này",
          lastError ||
            "Bạn có thể đẩy file JSON lên thư mục packs/ trên GitHub hoặc bấm dấu + trong Kho từ để nhập hàng loạt vào SQLite."
        );
      }
    } finally {
      setIsApplyingCurriculum(false);
    }
  };

  const handleInstallRemotePack = async (
    pack: LanguagePackMeta,
    isUpdate = false
  ) => {
    if (downloadingPackId) return;
    setDownloadingPackId(pack.id);
    try {
      const { items, error } = await fetchPackItemsFromRemote(pack);
      if (items.length === 0) {
        Alert.alert(
          "Không tải được gói từ vựng",
          error || "Tệp JSON trên máy chủ chưa có dữ liệu."
        );
        return;
      }

      const inserted = await installLanguagePack(
        pack.id,
        pack.lang,
        pack.levelId,
        items
      );

      if (isUpdate) {
        await refreshLanguageData(activeLang);
        if (inserted > 0) {
          playQuizSound("celebrate", soundEnabled);
          Alert.alert(
            "Đã cập nhật giáo trình",
            `Đã nạp thêm ${inserted} từ mới vào "${pack.titleVi}" và giữ nguyên tiến độ đã thuộc.`
          );
        } else {
          Alert.alert(
            "Đã là bản mới nhất",
            `Gói "${pack.titleVi}" hiện không có từ mới hơn trên máy chủ (đã giữ nguyên tiến độ học).`
          );
        }
        return;
      }

      playQuizSound("celebrate", soundEnabled);
      setActiveLang(pack.lang);
      setTargetLevelId(pack.levelId);
      setCardIndex(0);
      flipAnim.setValue(0);
      setIsFlipped(false);
      await refreshLanguageData(pack.lang);

      Alert.alert(
        "Đã nạp vào SQLite",
        `Đã thêm ${inserted} từ (${pack.titleVi}) vào cơ sở dữ liệu.`
      );
    } finally {
      setDownloadingPackId(null);
    }
  };

  const handleRemovePack = (pack: LanguagePackMeta) => {
    Alert.alert(
      "Gỡ gói giáo trình",
      `Xóa toàn bộ từ thuộc gói "${pack.titleVi}" khỏi SQLite?`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Gỡ gói",
          style: "destructive",
          onPress: async () => {
            await removeLanguagePack(pack.id);
            await refreshLanguageData(activeLang);
          },
        },
      ]
    );
  };

  const todayKey = getTodayKey(0);
  const todayReviewed = stats.history[todayKey] || 0;

  const recordStudyProgress = useCallback(
    (step = 1) => {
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
        AsyncStorage.setItem(
          STORAGE_STATS_KEY,
          JSON.stringify(nextStats)
        ).catch(() => {});
        return nextStats;
      });
    },
    [soundEnabled]
  );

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

  const unlearnedCount = useMemo(
    () => words.filter((w) => !w.learned).length,
    [words]
  );

  const widgetQueue = useMemo(() => {
    let list = [...words];
    if (widgetMode === "unlearned") {
      list = list.filter((w) => !w.learned);
    } else if (widgetMode === "my_words") {
      list = list.filter((w) => w.category === "Từ của tôi");
    }
    const finalList = list.length > 0 ? list : words;
    return finalList.slice(0, 24);
  }, [words, widgetMode]);

  const persistPrefsAndSyncWidget = useCallback(
    async (
      currentWords: VocabItem[],
      mode: WidgetMode,
      refreshMins: WidgetRefreshMinutes,
      hideMeaning: boolean,
      proStatus: boolean,
      sfxOn: boolean,
      darkTheme: boolean,
      currentLang: LangCode,
      currentAppLang: AppLangCode,
      currentReminder: ReminderConfig,
      currentStats: DailyStats,
      showAlert = false
    ) => {
      try {
        await AsyncStorage.setItem(
          STORAGE_PREFS_KEY,
          JSON.stringify({
            widgetMode: mode,
            widgetRefreshMinutes: refreshMins,
            hideWidgetMeaning: hideMeaning,
            isPro: proStatus,
            soundEnabled: sfxOn,
            isDark: darkTheme,
            activeLang: currentLang,
            appLang: currentAppLang,
            reminderConfig: currentReminder,
          })
        );
      } catch (e) {
        console.log("Lỗi lưu cấu hình:", e);
      }

      let queue = [...currentWords];
      if (mode === "unlearned") {
        queue = queue.filter((w) => !w.learned);
      } else if (mode === "my_words") {
        queue = queue.filter((w) => w.category === "Từ của tôi");
      }
      if (queue.length === 0) queue = currentWords;

      const todayCount = currentStats.history[getTodayKey(0)] || 0;
      const payload = queue
        .slice(0, 24)
        .map(({ id, word, phonetic, meaning, detail }) => ({
          id,
          word:
            phonetic && currentLang !== "en" ? `${word} (${phonetic})` : word,
          meaning: hideMeaning ? "•••" : meaning,
          detail,
          streak: currentStats.streak,
          todayProgress: `${todayCount}/${currentStats.dailyGoal}`,
        }));

      try {
        const { ExtensionStorage } = require("@bacons/apple-targets");
        const storage = new ExtensionStorage(APP_GROUP);
        storage.set("vocab_json", JSON.stringify(payload));
        storage.set("widget_refresh_minutes", String(refreshMins));
        storage.set("streak_days", String(currentStats.streak));
        storage.set(
          "today_progress",
          `${todayCount}/${currentStats.dailyGoal}`
        );
        ExtensionStorage.reloadWidget();
        if (showAlert) {
          Alert.alert(
            "Đã đồng bộ Widget",
            `Đã đẩy ${payload.length} từ & chuỗi 🔥 ${currentStats.streak} ngày ra màn hình khóa.`
          );
        }
      } catch {
        if (showAlert) {
          Alert.alert(
            "Đã lưu cấu hình Widget",
            `Đã chuẩn bị ${payload.length} từ kèm chuỗi 🔥 ${currentStats.streak} ngày (làm mới mỗi ${refreshMins}p).`
          );
        }
      }
    },
    []
  );

  useEffect(() => {
    if (isLoaded) {
      persistPrefsAndSyncWidget(
        words,
        widgetMode,
        widgetRefreshMinutes,
        hideWidgetMeaning,
        isPro,
        soundEnabled,
        isDark,
        activeLang,
        appLang,
        reminderConfig,
        stats,
        false
      );
    }
  }, [
    words,
    widgetMode,
    widgetRefreshMinutes,
    hideWidgetMeaning,
    isPro,
    soundEnabled,
    isDark,
    activeLang,
    appLang,
    reminderConfig,
    stats,
    isLoaded,
    persistPrefsAndSyncWidget,
  ]);

  const updateReminder = async (
    updater: (prev: ReminderConfig) => ReminderConfig,
    showConfirmation = false
  ) => {
    const next = updater(reminderConfig);
    setReminderConfig(next);
    const sample = widgetQueue[0] || words[0];
    const result = await syncStudyReminders(next, sample, unlearnedCount);
    if (!result.ok && result.error) {
      Alert.alert("Thông báo", result.error);
    } else if (showConfirmation) {
      Alert.alert(
        appLang === "vi" ? "Đã cập nhật lịch nhắc" : "Reminder Updated",
        next.enabled
          ? appLang === "vi"
            ? `Đã đặt ${result.scheduledCount} lần nhắc mỗi ngày (${next.customSlots
                .map(formatMinutesToHHMM)
                .join(", ")}).`
            : `Scheduled ${result.scheduledCount} daily reminders.`
          : appLang === "vi"
          ? "Đã tắt thông báo nhắc học hàng ngày."
          : "Daily study reminders turned off."
      );
    }
  };

  const studyDeck = useMemo(() => {
    if (studyFilter === "unlearned") {
      return words.filter((w) => !w.learned);
    }
    return words;
  }, [words, studyFilter]);

  const currentCard =
    studyDeck.length > 0 ? studyDeck[cardIndex % studyDeck.length] : null;

  const speakWord = (text: string, langOverride?: LangCode) => {
    const targetMeta = getLanguageMeta(langOverride || activeLang);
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
    Speech.speak(text, { language: targetMeta.speechLang, rate: 0.9 });
  };

  const handleMarkWordLearned = useCallback(
    async (wordId: string, nextLearned = true) => {
      await toggleWordLearnedInDb(wordId, nextLearned).catch(() => {});
      setWords((prev) =>
        prev.map((w) =>
          w.id === wordId ? { ...w, learned: nextLearned } : w
        )
      );
    },
    []
  );

  const handleCardAction = (item: VocabItem, markMastered: boolean) => {
    recordStudyProgress(1);
    animateCardTransition(markMastered ? "right" : "left", () => {
      if (markMastered) {
        playQuizSound("correct", soundEnabled);
        handleMarkWordLearned(item.id, true);
        if (studyFilter === "all") {
          setCardIndex((prev) => prev + 1);
        }
      } else {
        playQuizSound("flip", soundEnabled);
        setCardIndex((prev) => prev + 1);
      }
    });
  };

  const handleAddSingleWord = async () => {
    if (!isPro && customWordCount >= FREE_CUSTOM_WORD_LIMIT) {
      setModalVisible(false);
      setPaywallVisible(true);
      return;
    }
    const cleanWord = newWord.trim();
    const cleanMeaning = newMeaning.trim();
    if (!cleanWord || !cleanMeaning) {
      Alert.alert("Thiếu thông tin", "Nhập đầy đủ từ vựng và nghĩa tiếng Việt.");
      return;
    }

    const formattedDetail = newDetail.trim()
      ? formatDetailBold(cleanWord, newDetail)
      : `(tv.) ${cleanMeaning}`;

    const item: VocabItem = {
      id: `custom_${Date.now()}`,
      lang: activeLang,
      levelId: targetLevelId,
      packId: "custom",
      word: cleanWord,
      phonetic: newPhonetic.trim(),
      meaning: cleanMeaning,
      detail: formattedDetail,
      category: newCategory,
      learned: false,
      createdAt: Date.now(),
      srsLevel: 0,
      nextReviewAt: Date.now(),
    };

    await insertVocabItems([item]);
    await refreshLanguageData(activeLang);
    setNewWord("");
    setNewPhonetic("");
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
          ? line.split("|").map((p) => p.trim())
          : line.includes("\t")
          ? line.split("\t").map((p) => p.trim())
          : line.split(" - ").map((p) => p.trim());

        if (parts.length >= 4) {
          const [w, ph, m, d] = parts;
          if (!w || !m) return null;
          return {
            id: `bulk_${Date.now()}_${idx}`,
            lang: activeLang,
            levelId: targetLevelId,
            packId: "custom",
            word: w,
            phonetic: ph || "",
            meaning: m,
            detail: d ? formatDetailBold(w, d) : `(tv.) ${m}`,
            category: newCategory,
            learned: false,
            createdAt: Date.now() + idx,
            srsLevel: 0,
            nextReviewAt: Date.now(),
          } as VocabItem;
        }

        const [w, m, d] = parts;
        if (!w || !m) return null;
        return {
          id: `bulk_${Date.now()}_${idx}`,
          lang: activeLang,
          levelId: targetLevelId,
          packId: "custom",
          word: w,
          phonetic: "",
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
  }, [bulkText, newCategory, activeLang, targetLevelId]);

  const handleImportBulk = async () => {
    if (parsedBulkItems.length === 0) {
      Alert.alert(
        "Chưa đúng định dạng",
        "Mỗi dòng nhập theo mẫu: từ | phiên âm | nghĩa | ví dụ"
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

    await insertVocabItems(parsedBulkItems);
    await refreshLanguageData(activeLang);
    setBulkText("");
    setModalVisible(false);
    const lvMeta = getLevelOptionById(targetLevelId);
    Alert.alert(
      "Đã lưu vào SQLite",
      `Đã nhập ${parsedBulkItems.length} từ vào trình độ ${lvMeta.code}.`
    );
  };

  const handleDeleteWord = (item: VocabItem) => {
    Alert.alert("Xóa từ vựng", `Xóa từ "${item.word}" khỏi SQLite?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await deleteWordFromDb(item.id);
          await refreshLanguageData(activeLang);
        },
      },
    ]);
  };

  const filteredLibrary = useMemo(() => {
    return words.filter((item) => {
      const q = searchQuery.toLowerCase();
      const matchQuery =
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q);
      if (!matchQuery) return false;
      if (
        selectedLevelFilter !== "all" &&
        item.levelId !== selectedLevelFilter
      ) {
        return false;
      }
      if (selectedCategory === "Tất cả") return true;
      if (selectedCategory === "Chưa thuộc") return !item.learned;
      if (selectedCategory === "Đã thuộc") return item.learned;
      return item.category === selectedCategory;
    });
  }, [words, searchQuery, selectedCategory, selectedLevelFilter]);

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

  const goalSegments = Math.min(Math.max(stats.dailyGoal, 5), 12);
  const filledSegments = Math.round(
    (Math.min(todayReviewed, stats.dailyGoal) / Math.max(stats.dailyGoal, 1)) *
      goalSegments
  );

  const activeLevelInfo = getLevelOptionById(curriculum.levelId);
  const currLangMeta = getLanguageMeta(curriculum.lang);
  const currentLangLevels = useMemo(
    () => getLevelsForLanguage(activeLang),
    [activeLang]
  );

  const renderWidgetRefreshCard = () => (
    <View style={styles.featureCard}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View
          style={[
            styles.modeIconBox,
            { backgroundColor: theme.primarySoft, width: 34, height: 34 },
          ]}
        >
          <Ionicons name="timer-outline" size={18} color={theme.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.modeTitle}>{t.widgetRefreshTitle}</Text>
          <Text style={styles.modeDesc}>{t.widgetRefreshDesc}</Text>
        </View>
      </View>

      <View style={styles.refreshChipsRow}>
        {WIDGET_REFRESH_OPTIONS.map((mins) => {
          const active = widgetRefreshMinutes === mins;
          return (
            <TouchableOpacity
              key={mins}
              activeOpacity={0.85}
              style={[styles.refreshChip, active && styles.refreshChipActive]}
              onPress={() => {
                playQuizSound("flip", soundEnabled);
                setWidgetRefreshMinutes(mins);
              }}
            >
              <Text
                style={[
                  styles.refreshChipText,
                  active && styles.refreshChipTextActive,
                ]}
              >
                {mins}p
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderReminderSettingsCard = () => (
    <View style={styles.featureCard}>
      <View style={styles.reminderHeaderRow}>
        <View
          style={[
            styles.modeIconBox,
            { backgroundColor: theme.amberSoft, marginRight: 10 },
          ]}
        >
          <Ionicons
            name={
              reminderConfig.enabled ? "notifications" : "notifications-off"
            }
            size={20}
            color="#D97706"
          />
        </View>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.modeTitle}>{t.reminderEnableLabel}</Text>
          <Text style={styles.modeDesc}>{t.reminderEnableDesc}</Text>
        </View>
        <Switch
          value={reminderConfig.enabled}
          onValueChange={(val) =>
            updateReminder((prev) => ({ ...prev, enabled: val }), true)
          }
          trackColor={{
            false: isDark ? "#334155" : "#CBD5E1",
            true: theme.primary,
          }}
          thumbColor="#FFFFFF"
        />
      </View>

      <Text style={styles.inputLabel}>{t.reminderFreqLabel}</Text>
      <View style={styles.freqRow}>
        {REMINDER_FREQUENCY_OPTIONS.map((freq) => {
          const active = reminderConfig.timesPerDay === freq;
          return (
            <TouchableOpacity
              key={freq}
              activeOpacity={0.85}
              style={[styles.freqChip, active && styles.freqChipActive]}
              onPress={() => {
                playQuizSound("flip", soundEnabled);
                const nextSlots = generateEvenSlots(
                  freq,
                  reminderConfig.startMinutes,
                  reminderConfig.endMinutes
                );
                updateReminder((prev) => ({
                  ...prev,
                  timesPerDay: freq,
                  customSlots: nextSlots,
                }));
              }}
            >
              <Text
                style={[
                  styles.freqChipText,
                  active && styles.freqChipTextActive,
                ]}
              >
                {freq} lần
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={styles.inputLabel}>{t.reminderWindowLabel}</Text>
      <View style={styles.windowRow}>
        <View style={styles.timeStepperBox}>
          <Text style={styles.timeStepperLabel}>Từ</Text>
          <View style={styles.timeStepperControls}>
            <TouchableOpacity
              style={styles.stepMiniBtn}
              onPress={() => {
                const nextStart = Math.max(0, reminderConfig.startMinutes - 30);
                updateReminder((prev) => ({
                  ...prev,
                  startMinutes: nextStart,
                  customSlots: generateEvenSlots(
                    prev.timesPerDay,
                    nextStart,
                    prev.endMinutes
                  ),
                }));
              }}
            >
              <Text style={styles.stepMiniBtnText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.timeValueText}>
              {formatMinutesToHHMM(reminderConfig.startMinutes)}
            </Text>
            <TouchableOpacity
              style={styles.stepMiniBtn}
              onPress={() => {
                const nextStart = Math.min(
                  reminderConfig.endMinutes,
                  reminderConfig.startMinutes + 30
                );
                updateReminder((prev) => ({
                  ...prev,
                  startMinutes: nextStart,
                  customSlots: generateEvenSlots(
                    prev.timesPerDay,
                    nextStart,
                    prev.endMinutes
                  ),
                }));
              }}
            >
              <Text style={styles.stepMiniBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.timeStepperBox}>
          <Text style={styles.timeStepperLabel}>Đến</Text>
          <View style={styles.timeStepperControls}>
            <TouchableOpacity
              style={styles.stepMiniBtn}
              onPress={() => {
                const nextEnd = Math.max(
                  reminderConfig.startMinutes,
                  reminderConfig.endMinutes - 30
                );
                updateReminder((prev) => ({
                  ...prev,
                  endMinutes: nextEnd,
                  customSlots: generateEvenSlots(
                    prev.timesPerDay,
                    prev.startMinutes,
                    nextEnd
                  ),
                }));
              }}
            >
              <Text style={styles.stepMiniBtnText}>-</Text>
            </TouchableOpacity>
            <Text style={styles.timeValueText}>
              {formatMinutesToHHMM(reminderConfig.endMinutes)}
            </Text>
            <TouchableOpacity
              style={styles.stepMiniBtn}
              onPress={() => {
                const nextEnd = Math.min(1435, reminderConfig.endMinutes + 30);
                updateReminder((prev) => ({
                  ...prev,
                  endMinutes: nextEnd,
                  customSlots: generateEvenSlots(
                    prev.timesPerDay,
                    prev.startMinutes,
                    nextEnd
                  ),
                }));
              }}
            >
              <Text style={styles.stepMiniBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <Text style={styles.refreshFootnote}>{t.reminderSlotsHint}</Text>
      <View style={styles.slotsWrap}>
        {reminderConfig.customSlots.map((slot, idx) => (
          <View key={idx} style={styles.slotPill}>
            <TouchableOpacity
              onPress={() => {
                const nextSlots = [...reminderConfig.customSlots];
                nextSlots[idx] = Math.max(0, slot - 15);
                updateReminder((prev) => ({ ...prev, customSlots: nextSlots }));
              }}
            >
              <Text style={styles.slotAdjustText}>-15</Text>
            </TouchableOpacity>
            <Text style={styles.slotTimeText}>
              {formatMinutesToHHMM(slot)}
            </Text>
            <TouchableOpacity
              onPress={() => {
                const nextSlots = [...reminderConfig.customSlots];
                nextSlots[idx] = Math.min(1439, slot + 15);
                updateReminder((prev) => ({ ...prev, customSlots: nextSlots }));
              }}
            >
              <Text style={styles.slotAdjustText}>+15</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      <Text style={styles.inputLabel}>{t.reminderTitleLabel}</Text>
      <TextInput
        style={styles.modalInput}
        value={reminderConfig.title}
        placeholder="Nhập tiêu đề thông báo..."
        placeholderTextColor={theme.textMuted}
        onChangeText={(txt) =>
          setReminderConfig((prev) => ({ ...prev, title: txt }))
        }
      />

      <View style={styles.bulkHeaderRow}>
        <Text style={styles.inputLabel}>{t.reminderBodyLabel}</Text>
        <View style={{ flexDirection: "row", gap: 6, marginTop: 9 }}>
          {["{word}", "{meaning}", "{due}"].map((token) => (
            <TouchableOpacity
              key={token}
              style={styles.varTagBtn}
              onPress={() =>
                setReminderConfig((prev) => ({
                  ...prev,
                  body: `${prev.body} ${token}`.trim(),
                }))
              }
            >
              <Text style={styles.varTagText}>{token}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TextInput
        style={[
          styles.modalInput,
          { height: 62, textAlignVertical: "top", marginBottom: 8 },
        ]}
        multiline
        value={reminderConfig.body}
        placeholder="Nhập nội dung lời nhắc..."
        placeholderTextColor={theme.textMuted}
        onChangeText={(txt) =>
          setReminderConfig((prev) => ({ ...prev, body: txt }))
        }
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 12 }}
      >
        {REMINDER_PRESETS.map((preset) => (
          <TouchableOpacity
            key={preset.label}
            style={styles.presetPill}
            onPress={() =>
              setReminderConfig((prev) => ({
                ...prev,
                title: preset.title,
                body: preset.body,
              }))
            }
          >
            <Text style={styles.presetPillText}>Mẫu: {preset.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TouchableOpacity
          style={[styles.secondaryActionBtn, { flex: 1 }]}
          onPress={async () => {
            const sample = widgetQueue[0] || words[0];
            const res = await sendTestNotificationNow(
              reminderConfig,
              sample,
              unlearnedCount
            );
            if (!res.sentNative) {
              Alert.alert(res.title, res.body);
            }
          }}
        >
          <Ionicons
            name="paper-plane-outline"
            size={15}
            color={theme.primary}
          />
          <Text style={styles.secondaryActionText}>{t.reminderTestBtn}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.primaryBtn, { flex: 1.2, paddingVertical: 11 }]}
          onPress={() =>
            updateReminder((prev) => ({ ...prev, enabled: true }), true)
          }
        >
          <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
          <Text style={[styles.primaryBtnText, { fontSize: 13.5 }]}>
            {t.reminderSaveBtn}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  // ==================== TAB 1: HỌC TẬP ====================
  const renderStudyTab = () => (
    <View style={styles.tabContent}>
      <TouchableOpacity
        activeOpacity={0.85}
        style={styles.curriculumStrip}
        onPress={() => setOnboardingVisible(true)}
      >
        <View
          style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}
        >
          <Ionicons name="school" size={14} color={theme.primary} />
          <Text style={styles.curriculumStripText} numberOfLines={1}>
            {t.curriculumBannerPrefix}: {currLangMeta.flag}{" "}
            {appLang === "vi" ? currLangMeta.nameVi : currLangMeta.nameEn} ·{" "}
            {activeLevelInfo.code}
          </Text>
        </View>
        <Text style={styles.curriculumStripAction}>{t.changeCurriculum}</Text>
      </TouchableOpacity>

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
            {appLang === "vi" ? "Thẻ lật 3D" : "3D Flashcards"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.segmentBtn,
            studySubMode === "games" && styles.segmentBtnActive,
          ]}
          onPress={() => setStudySubMode("games")}
        >
          <Ionicons
            name="game-controller-outline"
            size={16}
            color={studySubMode === "games" ? "#FFFFFF" : theme.textBody}
          />
          <Text
            style={[
              styles.segmentText,
              studySubMode === "games" && styles.segmentTextActive,
            ]}
          >
            Mini-Games (7)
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
              <Text style={styles.statsLabel}>
                {t.todayGoal} · {langMeta.flag}{" "}
                {appLang === "vi" ? langMeta.nameVi : langMeta.nameEn}
              </Text>
              <Text style={styles.statsValue}>
                {todayReviewed}{" "}
                <Text style={styles.statsTotal}>
                  / {stats.dailyGoal} {t.wordsUnit} · Chưa thuộc:{" "}
                  {unlearnedCount}
                </Text>
              </Text>
            </View>
          </TouchableOpacity>

          {studySubMode === "flashcard" && words.length > 0 && (
            <TouchableOpacity
              style={styles.filterPill}
              onPress={() => {
                const next: StudyFilter =
                  studyFilter === "unlearned" ? "all" : "unlearned";
                setStudyFilter(next);
                setCardIndex(0);
                flipAnim.setValue(0);
                setIsFlipped(false);
              }}
            >
              <Ionicons name="funnel" size={12} color={theme.primary} />
              <Text style={styles.filterPillText}>
                {studyFilter === "unlearned" ? t.filterUnlearned : t.filterAll}
              </Text>
            </TouchableOpacity>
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

      {words.length === 0 ? (
        <View style={styles.emptyBox}>
          <View style={styles.emptyIconCircle}>
            <Ionicons
              name="cloud-download-outline"
              size={34}
              color={theme.primary}
            />
          </View>
          <Text style={styles.emptyTitle}>
            SQLite chưa có từ vựng {langMeta.nameVi}
          </Text>
          <Text style={styles.emptySub}>
            Tải gói giáo trình từ máy chủ GitHub hoặc bấm Nhập hàng loạt để nạp
            từ vựng vào SQLite.
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ScaleButton
              style={styles.primaryBtn}
              onPress={() => {
                setPackFilterLang(activeLang);
                setPackModalVisible(true);
              }}
            >
              <Ionicons name="cloud-download" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Tải từ máy chủ</Text>
            </ScaleButton>

            <ScaleButton
              style={[styles.primaryBtn, { backgroundColor: theme.green }]}
              onPress={() => {
                setAddMode("bulk");
                setModalVisible(true);
              }}
            >
              <Ionicons name="add-circle" size={18} color="#FFFFFF" />
              <Text style={styles.primaryBtnText}>Nhập hàng loạt</Text>
            </ScaleButton>
          </View>
        </View>
      ) : studySubMode === "flashcard" ? (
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
                        {currentCard.levelId
                          ? getLevelOptionById(currentCard.levelId).code
                          : currentCard.category}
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
                        <Text style={styles.speakBtnText}>{t.listen}</Text>
                      </TouchableOpacity>
                    </Animated.View>
                  </View>

                  <View style={styles.cardCenter}>
                    <LockMascot />
                    <Text style={styles.flashWord}>{currentCard.word}</Text>
                    {currentCard.phonetic ? (
                      <Text style={styles.flashPhonetic}>
                        {currentCard.phonetic}
                      </Text>
                    ) : null}

                    <View style={styles.flipHintDashed}>
                      <Ionicons
                        name="refresh"
                        size={14}
                        color={theme.textBody}
                      />
                      <Text style={styles.flipHint}>
                        Chạm thẻ để lật xem nghĩa & ví dụ
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardCounter}>
                    {(cardIndex % studyDeck.length) + 1} / {studyDeck.length}
                  </Text>
                </Pressable>
              </Animated.View>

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
                    <View
                      style={
                        currentCard.learned
                          ? styles.badgeGreenSoft
                          : styles.catBadgeSoft
                      }
                    >
                      <Text
                        style={
                          currentCard.learned
                            ? styles.badgeGreenSoftText
                            : styles.catBadgeSoftText
                        }
                      >
                        {currentCard.learned
                          ? t.learnedBadge
                          : t.learningBadge}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.speakBtn}
                      onPress={() => speakWord(currentCard.word)}
                    >
                      <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                      <Text style={styles.speakBtnText}>{t.listen}</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.cardCenter}>
                    <Text style={styles.flashWordSmall}>
                      {currentCard.word}
                    </Text>
                    {currentCard.phonetic ? (
                      <Text style={styles.flashPhoneticSmall}>
                        {currentCard.phonetic}
                      </Text>
                    ) : null}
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
                    {(cardIndex % studyDeck.length) + 1} / {studyDeck.length}
                  </Text>
                </Pressable>
              </Animated.View>
            </Animated.View>

            <View style={styles.srsActionRow}>
              <View style={{ flex: 1 }}>
                <ScaleButton
                  style={[styles.srsBtn, { backgroundColor: theme.amberText }]}
                  onPress={() => handleCardAction(currentCard, false)}
                >
                  <Text style={styles.srsBtnTitle}>Học tiếp →</Text>
                  <Text style={styles.srsBtnSub}>Giữ lại để ôn sau</Text>
                </ScaleButton>
              </View>

              <View style={{ flex: 1 }}>
                <ScaleButton
                  style={[styles.srsBtn, { backgroundColor: theme.green }]}
                  onPress={() => handleCardAction(currentCard, true)}
                >
                  <Text style={styles.srsBtnTitle}>Đã thuộc ✓</Text>
                  <Text style={styles.srsBtnSub}>Đánh dấu hoàn thành</Text>
                </ScaleButton>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="checkmark-done" size={34} color={theme.green} />
            </View>
            <Text style={styles.emptyTitle}>
              Bạn đã thuộc hết từ trong mục này!
            </Text>
            <Text style={styles.emptySub}>
              Chuyển sang Mini-Games (7) để luyện phản xạ hoặc tải thêm giáo
              trình mới.
            </Text>
            <ScaleButton
              style={styles.primaryBtn}
              onPress={() => setStudyFilter("all")}
            >
              <Text style={styles.primaryBtnText}>{t.viewAllCards}</Text>
            </ScaleButton>
          </View>
        )
      ) : (
        <MiniGamesArena
          words={words}
          activeLang={activeLang}
          appLang={appLang}
          soundEnabled={soundEnabled}
          theme={theme}
          onRecordProgress={recordStudyProgress}
          onMarkLearned={(wordId) => handleMarkWordLearned(wordId, true)}
        />
      )}
    </View>
  );

  // ==================== TAB 2: KHO TỪ THEO TRÌNH ĐỘ ====================
  const renderLibraryTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder={t.searchPlaceholder}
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
          style={styles.packStoreBtn}
          onPress={() => {
            setPackFilterLang("all");
            setPackModalVisible(true);
            syncCatalogFromServer();
          }}
        >
          <Ionicons name="cloud-download-outline" size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>{t.packBtn}</Text>
        </ScaleButton>

        <ScaleButton
          style={styles.addBtn}
          onPress={() => {
            setAddMode("bulk");
            setModalVisible(true);
          }}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </ScaleButton>
      </View>

      <View style={{ height: 42 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[
              styles.catChip,
              selectedLevelFilter === "all" && styles.catChipActive,
            ]}
            onPress={() => setSelectedLevelFilter("all")}
          >
            <Text
              style={[
                styles.catChipText,
                selectedLevelFilter === "all" && styles.catChipTextActive,
              ]}
            >
              Mọi trình độ
            </Text>
          </TouchableOpacity>

          {currentLangLevels.map((lv) => (
            <TouchableOpacity
              key={lv.id}
              style={[
                styles.catChip,
                selectedLevelFilter === lv.id && styles.catChipActive,
              ]}
              onPress={() => setSelectedLevelFilter(lv.id)}
            >
              <Text
                style={[
                  styles.catChipText,
                  selectedLevelFilter === lv.id && styles.catChipTextActive,
                ]}
              >
                {lv.code}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={{ height: 40 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {["Tất cả", "Chưa thuộc", "Đã thuộc", ...CATEGORIES].map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.catChip,
                { height: 32 },
                selectedCategory === cat && styles.catChipActive,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.catChipText,
                  { fontSize: 12 },
                  selectedCategory === cat && styles.catChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {filteredLibrary.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyTitle}>Chưa có từ nào ở mục này</Text>
          <Text style={styles.emptySub}>
            Bấm nút Giáo trình để tải từ máy chủ hoặc bấm dấu + để nhập hàng
            loạt từ vựng vào trình độ này.
          </Text>
          <ScaleButton
            style={styles.primaryBtn}
            onPress={() => {
              setAddMode("bulk");
              setModalVisible(true);
            }}
          >
            <Ionicons name="add-circle" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>Nhập hàng loạt ngay</Text>
          </ScaleButton>
        </View>
      ) : (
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
                  {item.levelId ? (
                    <View style={styles.wordCatTag}>
                      <Text style={styles.wordCatTagText}>
                        {getLevelOptionById(item.levelId).code}
                      </Text>
                    </View>
                  ) : null}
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
                      handleMarkWordLearned(item.id, !item.learned)
                    }
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        item.learned && { color: theme.green },
                      ]}
                    >
                      {item.learned ? t.learnedBadge : t.learningBadge}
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

              {item.phonetic ? (
                <Text style={styles.wordPhonetic}>{item.phonetic}</Text>
              ) : null}

              <View style={styles.wordMeaningRow}>
                <Text style={styles.wordMeaning}>{item.meaning}</Text>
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
      )}
    </View>
  );

  // ==================== TAB 3: WIDGET & NHẮC HỌC ====================
  const renderWidgetTab = () => {
    const leftPreview = widgetQueue[0] || {
      id: "empty_1",
      lang: activeLang,
      packId: "",
      word: "VocabLock",
      phonetic: "",
      meaning: "Tải gói giáo trình để hiển thị từ",
      detail: "(ex.) Mở tab Kho từ -> Giáo trình",
      category: "Cơ bản",
      learned: false,
      createdAt: 0,
      srsLevel: 0,
      nextReviewAt: 0,
    };
    const rightPreview = widgetQueue[1] || leftPreview;

    return (
      <ScrollView
        style={styles.tabContent}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <Text style={styles.sectionTitle}>
          Lock Screen Preview ({langMeta.flag}{" "}
          {appLang === "vi" ? langMeta.nameVi : langMeta.nameEn})
        </Text>

        <View style={styles.lockScreenMock}>
          <View style={styles.lockDecorBlob} />
          <View style={styles.lockDateRow}>
            <Ionicons name="lock-closed" size={13} color="#FFFFFF" />
            <Text style={styles.mockDate}>Thứ Ba, 15 thg 12</Text>
          </View>
          <Text style={styles.mockClock}>23:45</Text>

          <View style={styles.lockStreakWidgetBar}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Ionicons name="flame" size={14} color="#FBBF24" />
              <Text style={styles.lockStreakText}>
                Chuỗi {stats.streak} {t.streakDays}
              </Text>
            </View>
            <Text style={styles.lockStreakDivider}>•</Text>
            <Text style={styles.lockStreakSub}>
              Hôm nay: {todayReviewed}/{stats.dailyGoal} {t.wordsUnit}
            </Text>
          </View>

          <View style={styles.mockWidgetRow}>
            {[leftPreview, rightPreview].map((item, idx) => (
              <View key={idx} style={styles.mockWidgetBox}>
                <View style={styles.mockWTopRow}>
                  <Text style={styles.mockWWord} numberOfLines={1}>
                    {item.word}
                  </Text>
                  <Text style={styles.mockWStreakTiny}>
                    🔥{stats.streak}
                  </Text>
                </View>
                {item.phonetic ? (
                  <Text style={styles.mockWPhonetic} numberOfLines={1}>
                    {item.phonetic}
                  </Text>
                ) : null}
                <Text
                  style={[
                    styles.mockWMeaning,
                    hideWidgetMeaning && { fontStyle: "italic", opacity: 0.7 },
                  ]}
                  numberOfLines={1}
                >
                  {hideWidgetMeaning ? "•••" : item.meaning}
                </Text>
                <Text style={styles.mockWDetail} numberOfLines={2}>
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

        {renderWidgetRefreshCard()}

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
              {widgetQueue.length} {t.wordsUnit}
            </Text>
          </View>
        </View>

        {[
          {
            key: "unlearned",
            icon: "sparkles",
            iconBg: theme.primary,
            iconColor: "#FFFFFF",
            recommended: true,
            title: "Chỉ từ chưa thuộc",
            desc: "Tập trung luân phiên các từ bạn chưa đánh dấu thuộc.",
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
            title: "Toàn bộ kho từ ngôn ngữ này",
            desc: "Hiển thị luân phiên toàn bộ từ của ngôn ngữ đang chọn.",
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
          style={[styles.primaryBtn, { marginTop: 6, marginBottom: 16 }]}
          onPress={() =>
            persistPrefsAndSyncWidget(
              words,
              widgetMode,
              widgetRefreshMinutes,
              hideWidgetMeaning,
              isPro,
              soundEnabled,
              isDark,
              activeLang,
              appLang,
              reminderConfig,
              stats,
              true
            )
          }
        >
          <Ionicons name="sync" size={18} color="#FFFFFF" />
          <Text style={styles.primaryBtnText}>
            Đẩy từ & chuỗi ra Widget ngay
          </Text>
        </ScaleButton>

        <Text style={styles.sectionTitle}>{t.reminderSectionTitle}</Text>
        {renderReminderSettingsCard()}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.outerShell}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View style={styles.appFrame}>
        <View style={styles.topHeader}>
          <View style={styles.brandRow}>
            <View style={styles.logoMark}>
              <Ionicons name="book-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={styles.appTitle}>VocabLock</Text>
          </View>

          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <TouchableOpacity
              style={styles.streakPill}
              onPress={() => setStreakModalVisible(true)}
            >
              <Ionicons name="flame" size={15} color="#F59E0B" />
              <Text style={styles.streakText}>
                {stats.streak} {t.streakDays}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.settingsHeaderBtn}
              onPress={() => setSettingsModalVisible(true)}
            >
              <Ionicons
                name="settings-outline"
                size={19}
                color={theme.textDark}
              />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.langBar}>
          {LANGUAGES.map((lang) => {
            const active = activeLang === lang.code;
            const count = langCounts[lang.code] || 0;
            return (
              <TouchableOpacity
                key={lang.code}
                activeOpacity={0.85}
                style={[styles.langPill, active && styles.langPillActive]}
                onPress={() => handleSelectLanguage(lang.code)}
              >
                <Text style={styles.langFlag}>{lang.flag}</Text>
                <Text
                  style={[
                    styles.langPillText,
                    active && styles.langPillTextActive,
                  ]}
                >
                  {appLang === "vi" ? lang.shortVi : lang.shortEn}
                </Text>
                <View
                  style={[
                    styles.langCountBadge,
                    active && styles.langCountBadgeActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.langCountText,
                      active && styles.langCountTextActive,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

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

        <View style={styles.bottomBar}>
          {[
            {
              key: "study",
              label: t.studyTab,
              icon: "albums",
              iconOutline: "albums-outline",
            },
            {
              key: "library",
              label: `${t.libraryTab} (${words.length})`,
              icon: "library",
              iconOutline: "library-outline",
            },
            {
              key: "widget",
              label: t.widgetTab,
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

        {/* ==================== MODAL CÀI ĐẶT ==================== */}
        <Modal
          visible={settingsModalVisible}
          animationType="slide"
          transparent
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalBox, { maxHeight: "90%" }]}>
              <View style={styles.modalHandle} />
              <View style={styles.packModalHeader}>
                <View>
                  <Text style={styles.dialogTitle}>{t.settingsTitle}</Text>
                  <Text style={styles.modeDesc}>{t.settingsSub}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSettingsModalVisible(false)}
                >
                  <Ionicons
                    name="close-circle"
                    size={26}
                    color={theme.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ marginTop: 10 }}
              >
                <Text style={styles.settingSectionTitle}>{t.appLangLabel}</Text>
                <View style={styles.segmentedControl}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      appLang === "vi" && styles.segmentBtnActive,
                    ]}
                    onPress={() => setAppLang("vi")}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        appLang === "vi" && styles.segmentTextActive,
                      ]}
                    >
                      🇻🇳 Tiếng Việt
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      appLang === "en" && styles.segmentBtnActive,
                    ]}
                    onPress={() => setAppLang("en")}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        appLang === "en" && styles.segmentTextActive,
                      ]}
                    >
                      🇬🇧 English
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.settingSectionTitle}>
                  {t.learningLangLabel}
                </Text>
                <View style={styles.settingLangGrid}>
                  {LANGUAGES.map((lang) => {
                    const selected = activeLang === lang.code;
                    return (
                      <TouchableOpacity
                        key={lang.code}
                        style={[
                          styles.settingLangCard,
                          selected && styles.settingLangCardActive,
                        ]}
                        onPress={() => handleSelectLanguage(lang.code)}
                      >
                        <Text style={{ fontSize: 20 }}>{lang.flag}</Text>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modeTitle,
                              selected && { color: theme.primary },
                            ]}
                          >
                            {appLang === "vi" ? lang.nameVi : lang.nameEn}
                          </Text>
                          <Text style={styles.packSizeText}>
                            {langCounts[lang.code] || 0} {t.wordsUnit}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.settingSectionTitle}>
                  {t.themeModeLabel}
                </Text>
                <View style={styles.segmentedControl}>
                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      !isDark && styles.segmentBtnActive,
                    ]}
                    onPress={() => setIsDark(false)}
                  >
                    <Ionicons
                      name="sunny"
                      size={16}
                      color={!isDark ? "#FFFFFF" : theme.textBody}
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        !isDark && styles.segmentTextActive,
                      ]}
                    >
                      {t.lightMode}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.segmentBtn,
                      isDark && styles.segmentBtnActive,
                    ]}
                    onPress={() => setIsDark(true)}
                  >
                    <Ionicons
                      name="moon"
                      size={16}
                      color={isDark ? "#FFFFFF" : theme.textBody}
                    />
                    <Text
                      style={[
                        styles.segmentText,
                        isDark && styles.segmentTextActive,
                      ]}
                    >
                      {t.darkMode}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.switchCard, { marginTop: 4 }]}>
                  <View
                    style={[
                      styles.modeIconBox,
                      { backgroundColor: theme.primarySoft, marginRight: 12 },
                    ]}
                  >
                    <Ionicons
                      name={soundEnabled ? "volume-high" : "volume-mute"}
                      size={20}
                      color={theme.primary}
                    />
                  </View>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.modeTitle}>{t.soundLabel}</Text>
                    <Text style={styles.modeDesc}>{t.soundDesc}</Text>
                  </View>
                  <Switch
                    value={soundEnabled}
                    onValueChange={(val) => {
                      setSoundEnabled(val);
                      if (val) playQuizSound("correct", true);
                    }}
                    trackColor={{
                      false: isDark ? "#334155" : "#CBD5E1",
                      true: theme.primary,
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                {renderWidgetRefreshCard()}

                <Text style={styles.settingSectionTitle}>
                  {t.reminderSectionTitle}
                </Text>
                {renderReminderSettingsCard()}

                <Text style={styles.settingSectionTitle}>
                  {t.activeCurriculumLabel}
                </Text>
                <View style={styles.activeCurrCard}>
                  <Text style={styles.modeTitle}>
                    {currLangMeta.flag}{" "}
                    {appLang === "vi"
                      ? currLangMeta.nameVi
                      : currLangMeta.nameEn}{" "}
                    · {activeLevelInfo.code}
                  </Text>
                  <Text style={styles.modeDesc}>
                    {appLang === "vi"
                      ? activeLevelInfo.titleVi
                      : activeLevelInfo.titleEn}
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.downloadPackBtn,
                      { backgroundColor: theme.primary, marginTop: 12 },
                    ]}
                    onPress={() => {
                      setSettingsModalVisible(false);
                      setOnboardingVisible(true);
                    }}
                  >
                    <Ionicons name="compass" size={16} color="#FFFFFF" />
                    <Text style={styles.downloadPackText}>
                      {t.reRunOnboardingBtn}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* ==================== PHẦN MỞ ĐẦU PHÂN GIÁO TRÌNH ==================== */}
        <Modal
          visible={onboardingVisible}
          animationType="slide"
          transparent={false}
        >
          <SafeAreaView style={styles.outerShell}>
            <View style={[styles.appFrame, { paddingHorizontal: 18 }]}>
              <View style={styles.obTopRow}>
                <View style={styles.obBadgePill}>
                  <Ionicons name="sparkles" size={13} color={theme.primary} />
                  <Text style={styles.obBadgeText}>{t.obBadge}</Text>
                </View>

                <TouchableOpacity
                  style={styles.filterPill}
                  onPress={() => setAppLang(appLang === "vi" ? "en" : "vi")}
                >
                  <Text style={styles.filterPillText}>
                    {appLang === "vi" ? "🇻🇳 VI" : "🇬🇧 EN"}
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 28 }}
              >
                <Text style={styles.obStepHeading}>{t.obStep1Title}</Text>
                <Text style={styles.obStepSub}>{t.obStep1Sub}</Text>

                <View style={styles.obLangGrid}>
                  {LANGUAGES.map((lang) => {
                    const selected = obLang === lang.code;
                    return (
                      <TouchableOpacity
                        key={lang.code}
                        activeOpacity={0.88}
                        style={[
                          styles.obLangCard,
                          selected && styles.obLangCardActive,
                        ]}
                        onPress={() => {
                          setObLang(lang.code);
                          const firstLevel = getLevelsForLanguage(lang.code)[0];
                          if (firstLevel) setObLevelId(firstLevel.id);
                        }}
                      >
                        <View style={styles.obLangTop}>
                          <Text style={{ fontSize: 26 }}>{lang.flag}</Text>
                          <View
                            style={[
                              styles.radioOuter,
                              selected && styles.radioOuterActive,
                            ]}
                          >
                            {selected && <View style={styles.radioInner} />}
                          </View>
                        </View>
                        <Text style={styles.obLangName}>
                          {appLang === "vi" ? lang.nameVi : lang.nameEn}
                        </Text>
                        <Text style={styles.obExamTag}>{lang.examSystem}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={[styles.obStepHeading, { marginTop: 18 }]}>
                  {t.obStep2Title}
                </Text>
                <Text style={styles.obStepSub}>{t.obStep2Sub}</Text>

                {getLevelsForLanguage(obLang).map((lv) => {
                  const selected = obLevelId === lv.id;
                  return (
                    <TouchableOpacity
                      key={lv.id}
                      activeOpacity={0.88}
                      style={[
                        styles.obLevelCard,
                        selected && styles.obLevelCardActive,
                      ]}
                      onPress={() => setObLevelId(lv.id)}
                    >
                      <View style={styles.obLevelHeader}>
                        <View
                          style={[
                            styles.obLevelCodeBadge,
                            selected && { backgroundColor: theme.primary },
                          ]}
                        >
                          <Text
                            style={[
                              styles.obLevelCodeText,
                              selected && { color: "#FFFFFF" },
                            ]}
                          >
                            {lv.code}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.radioOuter,
                            selected && styles.radioOuterActive,
                          ]}
                        >
                          {selected && <View style={styles.radioInner} />}
                        </View>
                      </View>
                      <Text style={styles.modeTitle}>
                        {appLang === "vi" ? lv.titleVi : lv.titleEn}
                      </Text>
                      <Text style={styles.modeDesc}>
                        {appLang === "vi" ? lv.descVi : lv.descEn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                <Text style={[styles.obStepHeading, { marginTop: 18 }]}>
                  {t.obStep3Title}
                </Text>
                <Text style={styles.obStepSub}>{t.obStep3Sub}</Text>

                {STUDY_GOALS.map((g) => {
                  const selected = obGoal === g.code;
                  return (
                    <TouchableOpacity
                      key={g.code}
                      activeOpacity={0.88}
                      style={[
                        styles.obGoalRow,
                        selected && styles.obLevelCardActive,
                      ]}
                      onPress={() => setObGoal(g.code)}
                    >
                      <View
                        style={[
                          styles.modeIconBox,
                          {
                            backgroundColor: selected
                              ? theme.primary
                              : theme.primarySoft,
                          },
                        ]}
                      >
                        <Ionicons
                          name={g.icon as any}
                          size={19}
                          color={selected ? "#FFFFFF" : theme.primary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.modeTitle}>
                          {appLang === "vi" ? g.titleVi : g.titleEn}
                        </Text>
                        <Text style={styles.modeDesc}>
                          {appLang === "vi" ? g.descVi : g.descEn}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}

                <Text style={[styles.inputLabel, { marginTop: 12 }]}>
                  {t.obDailyLabel}
                </Text>
                <View style={{ flexDirection: "row", gap: 8, marginBottom: 18 }}>
                  {[5, 10, 20].map((num) => (
                    <TouchableOpacity
                      key={num}
                      style={[
                        styles.goalChip,
                        obDailyGoal === num && styles.goalChipActive,
                      ]}
                      onPress={() => setObDailyGoal(num)}
                    >
                      <Text
                        style={[
                          styles.goalChipText,
                          obDailyGoal === num && { color: "#FFFFFF" },
                        ]}
                      >
                        {num} {t.wordsUnit}/ngày
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <ScaleButton
                  style={styles.primaryBtn}
                  onPress={handleCompleteOnboarding}
                >
                  {isApplyingCurriculum ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons
                        name="checkmark-circle"
                        size={19}
                        color="#FFFFFF"
                      />
                      <Text style={styles.primaryBtnText}>{t.obFinishBtn}</Text>
                    </>
                  )}
                </ScaleButton>

                {curriculum.completedOnboarding && (
                  <TouchableOpacity
                    style={{ marginTop: 12, alignItems: "center" }}
                    onPress={() => setOnboardingVisible(false)}
                  >
                    <Text style={{ color: theme.textMuted, fontSize: 13 }}>
                      {t.closeBtn}
                    </Text>
                  </TouchableOpacity>
                )}
              </ScrollView>
            </View>
          </SafeAreaView>
        </Modal>

        {/* ==================== MODAL KHO GIÁO TRÌNH TỪ XA ==================== */}
        <Modal visible={packModalVisible} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalBox, { maxHeight: "86%" }]}>
              <View style={styles.modalHandle} />
              <View style={styles.packModalHeader}>
                <View>
                  <Text style={styles.dialogTitle}>
                    Kho giáo trình từ xa (SQLite)
                  </Text>
                  <Text style={styles.modeDesc}>
                    Tải dữ liệu từ GitHub packs/ trực tiếp vào SQLite
                  </Text>
                </View>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <TouchableOpacity onPress={syncCatalogFromServer}>
                    {isRefreshingCatalog ? (
                      <ActivityIndicator size="small" color={theme.primary} />
                    ) : (
                      <Ionicons
                        name="refresh-circle"
                        size={26}
                        color={theme.primary}
                      />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setPackModalVisible(false)}>
                    <Ionicons
                      name="close-circle"
                      size={26}
                      color={theme.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ height: 42, marginTop: 10 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {[
                    { code: "all", label: "Tất cả" },
                    ...LANGUAGES.map((l) => ({
                      code: l.code,
                      label: `${l.flag} ${l.shortVi}`,
                    })),
                  ].map((item) => (
                    <TouchableOpacity
                      key={item.code}
                      style={[
                        styles.catChip,
                        packFilterLang === item.code && styles.catChipActive,
                      ]}
                      onPress={() => setPackFilterLang(item.code as any)}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          packFilterLang === item.code &&
                            styles.catChipTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ marginTop: 8 }}
              >
                {packCatalog
                  .filter(
                    (p) => packFilterLang === "all" || p.lang === packFilterLang
                  )
                  .map((pack) => {
                    const meta = getLanguageMeta(pack.lang);
                    const isInstalled = installedPacks.includes(pack.id);
                    const isDownloading = downloadingPackId === pack.id;

                    return (
                      <View key={pack.id} style={styles.packCard}>
                        <View style={styles.packCardTop}>
                          <Text style={styles.packFlag}>{meta.flag}</Text>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.modeTitle}>
                              {appLang === "vi" ? pack.titleVi : pack.titleEn}
                            </Text>
                            <Text style={styles.modeDesc}>
                              {appLang === "vi"
                                ? pack.subtitleVi
                                : pack.subtitleEn}
                            </Text>
                            <View style={styles.packMetaRow}>
                              <View style={styles.wordCatTag}>
                                <Text style={styles.wordCatTagText}>
                                  {pack.levelTag}
                                </Text>
                              </View>
                              <Text style={styles.packSizeText}>
                                {pack.wordCount
                                  ? `${pack.wordCount} từ`
                                  : pack.sizeLabel}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View style={styles.packBtnRow}>
                          {isInstalled ? (
                            <>
                              <View style={styles.installedBadge}>
                                <Ionicons
                                  name="checkmark-circle"
                                  size={16}
                                  color={theme.green}
                                />
                                <Text style={styles.installedText}>
                                  Đã lưu SQLite
                                </Text>
                              </View>

                              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                                <TouchableOpacity
                                  style={styles.updatePackBtn}
                                  disabled={isDownloading}
                                  onPress={() => handleInstallRemotePack(pack, true)}
                                >
                                  {isDownloading ? (
                                    <ActivityIndicator size="small" color={theme.primary} />
                                  ) : (
                                    <>
                                      <Ionicons
                                        name="sync-outline"
                                        size={14}
                                        color={theme.primary}
                                      />
                                      <Text style={styles.updatePackText}>
                                        Cập nhật
                                      </Text>
                                    </>
                                  )}
                                </TouchableOpacity>

                                <TouchableOpacity
                                  style={styles.removePackBtn}
                                  disabled={isDownloading}
                                  onPress={() => handleRemovePack(pack)}
                                >
                                  <Text style={styles.removePackText}>
                                    Gỡ gói
                                  </Text>
                                </TouchableOpacity>
                              </View>
                            </>
                          ) : (
                            <TouchableOpacity
                              style={styles.downloadPackBtn}
                              disabled={isDownloading}
                              onPress={() => handleInstallRemotePack(pack)}
                            >
                              {isDownloading ? (
                                <ActivityIndicator
                                  size="small"
                                  color="#FFFFFF"
                                />
                              ) : (
                                <>
                                  <Ionicons
                                    name="cloud-download-outline"
                                    size={16}
                                    color="#FFFFFF"
                                  />
                                  <Text style={styles.downloadPackText}>
                                    Tải từ máy chủ vào SQLite
                                  </Text>
                                </>
                              )}
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* ==================== MODAL THÊM TỪ THEO TRÌNH ĐỘ ==================== */}
        <Modal visible={modalVisible} animationType="slide" transparent>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalOverlay}
          >
            <View style={[styles.modalBox, { maxHeight: "90%" }]}>
              <View style={styles.modalHandle} />

              <View style={styles.segmentedControl}>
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
                    Nhập hàng loạt ({langMeta.flag})
                  </Text>
                </TouchableOpacity>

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
              </View>

              <Text style={styles.inputLabel}>
                Lưu vào Trình độ ({langMeta.nameVi}) *
              </Text>
              <View style={styles.modalCatRow}>
                {currentLangLevels.map((lv) => (
                  <TouchableOpacity
                    key={lv.id}
                    style={[
                      styles.catChip,
                      targetLevelId === lv.id && styles.catChipActive,
                    ]}
                    onPress={() => setTargetLevelId(lv.id)}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        targetLevelId === lv.id && styles.catChipTextActive,
                      ]}
                    >
                      {lv.code}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {addMode === "single" ? (
                <>
                  <Text style={styles.inputLabel}>
                    Từ vựng ({langMeta.nameVi}) *
                  </Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder={langMeta.placeholderWord}
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    value={newWord}
                    onChangeText={setNewWord}
                  />

                  <Text style={styles.inputLabel}>
                    Phiên âm (IPA / Romaji / Pinyin)
                  </Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder={langMeta.placeholderPhonetic}
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    value={newPhonetic}
                    onChangeText={setNewPhonetic}
                  />

                  <Text style={styles.inputLabel}>Nghĩa tiếng Việt *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Ví dụ: kiên cường / nỗ lực"
                    placeholderTextColor={theme.textMuted}
                    value={newMeaning}
                    onChangeText={setNewMeaning}
                  />

                  <Text style={styles.inputLabel}>Câu ví dụ</Text>
                  <TextInput
                    style={[
                      styles.modalInput,
                      { height: 60, textAlignVertical: "top" },
                    ]}
                    placeholder="Nhập câu ví dụ minh họa..."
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
                      Mẫu: từ | phiên âm | nghĩa | ví dụ
                    </Text>
                    <TouchableOpacity
                      onPress={() =>
                        setBulkText(
                          activeLang === "ja"
                            ? "走る | はしる · hashiru | chạy | (ex.) 朝公園を走る。\n読む | よむ · yomu | đọc | (ex.) 本を読む。"
                            : activeLang === "ko"
                            ? "사랑하다 | saranghada | yêu thương | (ex.) 가족을 사랑하다.\n만나다 | mannada | gặp gỡ | (ex.) 친구를 만나다."
                            : activeLang === "zh"
                            ? "喜欢 | xǐhuan | thích | (ex.) 我很喜欢学习。\n朋友 | péngyou | bạn bè | (ex.) 他是我的好朋友。"
                            : "ambitious | /æmˈbɪʃəs/ | tham vọng | (ex.) She is an ambitious founder.\nbreakthrough | /ˈbreɪkθruː/ | bước đột phá | (ex.) AI is a major breakthrough."
                        )
                      }
                    >
                      <Text style={styles.sampleFillText}>Dán mẫu thử</Text>
                    </TouchableOpacity>
                  </View>

                  <TextInput
                    style={[
                      styles.modalInput,
                      { height: 120, textAlignVertical: "top" },
                    ]}
                    placeholder="Dán danh sách hàng trăm từ (mỗi từ 1 dòng)..."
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

              <Text style={styles.inputLabel}>Chủ đề</Text>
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
                      ? "Lưu vào SQLite"
                      : `Nạp ${parsedBulkItems.length} từ`}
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
                  Chuỗi học {stats.streak} {t.streakDays}
                </Text>
              </View>

              <Text style={styles.dialogSub}>
                {t.todayGoal}: {todayReviewed} / {stats.dailyGoal} {t.wordsUnit}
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

              <Text style={styles.inputLabel}>{t.obDailyLabel}</Text>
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
                      {goal} {t.wordsUnit}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => setStreakModalVisible(false)}
              >
                <Text style={styles.primaryBtnText}>{t.closeBtn}</Text>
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
                Nạp không giới hạn từ vựng vào SQLite & ẩn nghĩa Widget
              </Text>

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
      paddingTop: 10,
      paddingBottom: 8,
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
    settingsHeaderBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: theme.border,
    },

    langBar: {
      flexDirection: "row",
      paddingHorizontal: 16,
      paddingBottom: 8,
      gap: 7,
    },
    langPill: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      backgroundColor: theme.card,
      paddingVertical: 7,
      paddingHorizontal: 6,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    langPillActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    langFlag: { fontSize: 13 },
    langPillText: { color: theme.textBody, fontSize: 12, fontWeight: "700" },
    langPillTextActive: { color: theme.primary },
    langCountBadge: {
      backgroundColor: theme.segmentBg,
      paddingHorizontal: 5,
      paddingVertical: 1,
      borderRadius: 7,
    },
    langCountBadgeActive: { backgroundColor: theme.primary },
    langCountText: { color: theme.textMuted, fontSize: 10, fontWeight: "800" },
    langCountTextActive: { color: "#FFFFFF" },

    tabContent: { flex: 1, paddingHorizontal: 16 },

    curriculumStrip: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
      marginBottom: 8,
      gap: 8,
    },
    curriculumStripText: {
      color: theme.primaryTagText,
      fontSize: 11.5,
      fontWeight: "700",
      flex: 1,
    },
    curriculumStripAction: {
      color: theme.primary,
      fontSize: 11.5,
      fontWeight: "800",
    },

    segmentedControl: {
      flexDirection: "row",
      backgroundColor: theme.segmentBg,
      padding: 4,
      borderRadius: 20,
      marginBottom: 10,
    },
    segmentBtn: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      paddingVertical: 8,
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

    statsCard: {
      backgroundColor: theme.card,
      padding: 13,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 10,
    },
    statsTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
      gap: 8,
    },
    statsLeftGroup: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    targetIconCircle: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: theme.targetCircleBg,
      alignItems: "center",
      justifyContent: "center",
    },
    statsLabel: { color: theme.textDark, fontSize: 12, fontWeight: "700" },
    statsValue: {
      color: theme.textDark,
      fontSize: 17,
      fontWeight: "800",
      marginTop: 1,
    },
    statsTotal: { color: theme.textBody, fontSize: 12, fontWeight: "500" },
    filterPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
    },
    filterPillText: { color: theme.primary, fontSize: 11.5, fontWeight: "700" },
    segmentedTrackRow: { flexDirection: "row", gap: 5 },
    trackSegment: {
      flex: 1,
      height: 5,
      borderRadius: 99,
      backgroundColor: theme.trackBg,
    },
    trackSegmentFilled: { backgroundColor: theme.primary },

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
    cardInnerHit: { flex: 1, padding: 18, justifyContent: "space-between" },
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
      fontSize: 36,
      fontWeight: "800",
      textAlign: "center",
      letterSpacing: -0.5,
    },
    flashPhonetic: {
      color: theme.primary,
      fontSize: 14.5,
      fontWeight: "600",
      marginTop: 4,
      textAlign: "center",
    },
    flashPhoneticSmall: {
      color: theme.textMuted,
      fontSize: 13,
      fontWeight: "600",
      marginBottom: 4,
    },
    flipHintDashed: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      marginTop: 16,
      paddingHorizontal: 16,
      paddingVertical: 8,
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
      marginBottom: 2,
    },
    flashMeaning: {
      color: theme.primary,
      fontSize: 25,
      fontWeight: "800",
      textAlign: "center",
    },
    dividerLine: {
      width: 44,
      height: 3,
      borderRadius: 2,
      backgroundColor: theme.border,
      marginVertical: 12,
    },
    flashDetail: {
      color: theme.textBody,
      fontSize: 14.5,
      textAlign: "center",
      lineHeight: 21,
    },
    flashDetailBold: { color: theme.textDark, fontWeight: "800" },
    cardCounter: {
      color: theme.textMuted,
      fontSize: 12,
      fontWeight: "700",
      textAlign: "center",
    },

    srsActionRow: { flexDirection: "row", gap: 10, marginTop: 10 },
    srsBtn: {
      paddingVertical: 12,
      borderRadius: 18,
      alignItems: "center",
    },
    srsBtnTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },
    srsBtnSub: {
      color: "rgba(255,255,255,0.88)",
      fontSize: 11.5,
      marginTop: 2,
    },

    emptyBox: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      paddingHorizontal: 16,
    },
    emptyIconCircle: {
      width: 68,
      height: 68,
      borderRadius: 34,
      backgroundColor: theme.primarySoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 14,
    },
    emptyTitle: {
      color: theme.textDark,
      fontSize: 18.5,
      fontWeight: "800",
      textAlign: "center",
    },
    emptySub: {
      color: theme.textMuted,
      fontSize: 13.5,
      textAlign: "center",
      marginTop: 6,
      marginBottom: 20,
      lineHeight: 20,
    },

    searchRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
    searchBox: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: theme.card,
      paddingHorizontal: 12,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
    },
    searchInput: {
      flex: 1,
      color: theme.textDark,
      paddingVertical: 10,
      fontSize: 13.5,
    },
    packStoreBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      backgroundColor: theme.primary,
      paddingHorizontal: 12,
      borderRadius: 16,
    },
    addBtn: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.green,
      paddingHorizontal: 13,
      borderRadius: 16,
    },
    addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13.5 },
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
      gap: 6,
      flex: 1,
      flexWrap: "wrap",
    },
    wordTitle: { color: theme.textDark, fontSize: 18, fontWeight: "800" },
    wordPhonetic: {
      color: theme.textMuted,
      fontSize: 12.5,
      fontWeight: "600",
      marginTop: 2,
    },
    wordCatTag: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 8,
    },
    wordCatTagText: {
      color: theme.primaryTagText,
      fontSize: 10.5,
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
      marginTop: 5,
    },
    wordMeaning: {
      color: theme.primary,
      fontSize: 15.5,
      fontWeight: "700",
    },
    wordDetail: {
      color: theme.textBody,
      fontSize: 13,
      marginTop: 6,
      lineHeight: 19,
    },
    wordDetailBold: { color: theme.textDark, fontWeight: "800" },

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
    lockDateRow: { flexDirection: "row", alignItems: "center", gap: 5 },
    mockDate: { color: "#FFFFFF", fontSize: 13.5, fontWeight: "700" },
    mockClock: {
      color: "#FFFFFF",
      fontSize: 52,
      fontWeight: "800",
      letterSpacing: -1,
      marginVertical: 2,
    },
    lockStreakWidgetBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: "rgba(255, 255, 255, 0.16)",
      paddingHorizontal: 14,
      paddingVertical: 5,
      borderRadius: 14,
      marginBottom: 8,
    },
    lockStreakText: {
      color: "#FDE68A",
      fontSize: 12.5,
      fontWeight: "800",
    },
    lockStreakDivider: { color: "rgba(255,255,255,0.5)", fontSize: 12 },
    lockStreakSub: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "600",
    },
    mockWidgetRow: {
      flexDirection: "row",
      gap: 10,
      width: "100%",
    },
    mockWidgetBox: {
      flex: 1,
      backgroundColor: "#FFFFFF",
      borderRadius: 18,
      padding: 12,
    },
    mockWTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 4,
    },
    mockWWord: {
      color: "#0F172A",
      fontSize: 14.5,
      fontWeight: "800",
      flex: 1,
    },
    mockWStreakTiny: {
      color: "#D97706",
      fontSize: 10.5,
      fontWeight: "800",
    },
    mockWPhonetic: { color: "#64748B", fontSize: 10.5, fontWeight: "600" },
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

    featureCard: {
      backgroundColor: theme.card,
      padding: 15,
      borderRadius: 20,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    refreshChipsRow: {
      flexDirection: "row",
      gap: 8,
      marginTop: 12,
    },
    refreshChip: {
      flex: 1,
      paddingVertical: 10,
      borderRadius: 14,
      backgroundColor: theme.bg,
      borderWidth: 1.4,
      borderColor: theme.border,
      alignItems: "center",
    },
    refreshChipActive: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    refreshChipText: {
      color: theme.textDark,
      fontSize: 14,
      fontWeight: "800",
    },
    refreshChipTextActive: {
      color: "#FFFFFF",
    },
    refreshFootnote: {
      color: theme.textMuted,
      fontSize: 11.5,
      marginTop: 9,
      lineHeight: 16,
    },

    reminderHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 6,
    },
    freqRow: {
      flexDirection: "row",
      gap: 7,
      marginTop: 4,
    },
    freqChip: {
      flex: 1,
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: theme.bg,
      borderWidth: 1.2,
      borderColor: theme.border,
      alignItems: "center",
    },
    freqChipActive: {
      backgroundColor: theme.primarySoft,
      borderColor: theme.primary,
    },
    freqChipText: {
      color: theme.textBody,
      fontSize: 12.5,
      fontWeight: "700",
    },
    freqChipTextActive: {
      color: theme.primary,
      fontWeight: "800",
    },
    windowRow: {
      flexDirection: "row",
      gap: 10,
      marginTop: 4,
    },
    timeStepperBox: {
      flex: 1,
      backgroundColor: theme.bg,
      padding: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
    },
    timeStepperLabel: {
      color: theme.textMuted,
      fontSize: 11,
      fontWeight: "700",
      marginBottom: 6,
    },
    timeStepperControls: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    stepMiniBtn: {
      width: 28,
      height: 28,
      borderRadius: 10,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: "center",
      justifyContent: "center",
    },
    stepMiniBtnText: {
      color: theme.textDark,
      fontSize: 16,
      fontWeight: "800",
    },
    timeValueText: {
      color: theme.textDark,
      fontSize: 15,
      fontWeight: "800",
    },
    slotsWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginTop: 8,
      marginBottom: 4,
    },
    slotPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
    },
    slotAdjustText: {
      color: theme.primary,
      fontSize: 11,
      fontWeight: "800",
    },
    slotTimeText: {
      color: theme.textDark,
      fontSize: 13,
      fontWeight: "800",
    },
    varTagBtn: {
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 7,
    },
    varTagText: {
      color: theme.primary,
      fontSize: 11,
      fontWeight: "700",
    },
    presetPill: {
      backgroundColor: theme.bg,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.border,
      marginRight: 7,
    },
    presetPillText: {
      color: theme.textBody,
      fontSize: 11.5,
      fontWeight: "600",
    },
    secondaryActionBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: theme.primarySoft,
      paddingVertical: 11,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
    },
    secondaryActionText: {
      color: theme.primary,
      fontSize: 13,
      fontWeight: "700",
    },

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
    modeCardActive: { borderWidth: 2, borderColor: theme.primary },
    recommendBadge: {
      position: "absolute",
      top: -10,
      right: 14,
      backgroundColor: theme.green,
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: 10,
    },
    recommendBadgeText: { color: "#FFFFFF", fontSize: 11, fontWeight: "700" },
    modeCardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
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
      marginTop: 2,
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

    primaryBtn: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 8,
      backgroundColor: theme.primary,
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 16,
    },
    primaryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },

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

    settingSectionTitle: {
      color: theme.textDark,
      fontSize: 13.5,
      fontWeight: "800",
      marginTop: 10,
      marginBottom: 8,
    },
    settingLangGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 8,
    },
    settingLangCard: {
      width: "48.5%",
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: theme.bg,
      padding: 11,
      borderRadius: 14,
      borderWidth: 1.2,
      borderColor: theme.border,
    },
    settingLangCardActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primarySoft,
    },
    activeCurrCard: {
      backgroundColor: theme.bg,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.border,
      marginBottom: 14,
    },

    obTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 12,
      paddingBottom: 10,
    },
    obBadgePill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 14,
    },
    obBadgeText: {
      color: theme.primary,
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 0.4,
    },
    obStepHeading: {
      color: theme.textDark,
      fontSize: 17,
      fontWeight: "800",
      marginTop: 6,
    },
    obStepSub: {
      color: theme.textMuted,
      fontSize: 12.5,
      marginTop: 3,
      marginBottom: 10,
    },
    obLangGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 10,
    },
    obLangCard: {
      width: "48.3%",
      backgroundColor: theme.card,
      padding: 13,
      borderRadius: 18,
      borderWidth: 1.4,
      borderColor: theme.border,
    },
    obLangCardActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primarySoft,
    },
    obLangTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    obLangName: {
      color: theme.textDark,
      fontSize: 15.5,
      fontWeight: "800",
    },
    obExamTag: {
      color: theme.primary,
      fontSize: 11,
      fontWeight: "700",
      marginTop: 3,
    },
    obLevelCard: {
      backgroundColor: theme.card,
      padding: 14,
      borderRadius: 18,
      borderWidth: 1.4,
      borderColor: theme.border,
      marginBottom: 9,
    },
    obLevelCardActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primarySoft,
    },
    obLevelHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    obLevelCodeBadge: {
      backgroundColor: theme.segmentBg,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 10,
    },
    obLevelCodeText: {
      color: theme.textDark,
      fontSize: 12,
      fontWeight: "800",
    },
    obGoalRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      backgroundColor: theme.card,
      padding: 12,
      borderRadius: 16,
      borderWidth: 1.4,
      borderColor: theme.border,
      marginBottom: 8,
    },

    packModalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    packCard: {
      backgroundColor: theme.bg,
      padding: 14,
      borderRadius: 18,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: theme.border,
    },
    packCardTop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
    packFlag: { fontSize: 28, marginTop: 2 },
    packMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginTop: 6,
    },
    packSizeText: { color: theme.textMuted, fontSize: 11.5, fontWeight: "600" },
    packBtnRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: theme.border,
    },
    installedBadge: { flexDirection: "row", alignItems: "center", gap: 6 },
    installedText: { color: theme.green, fontSize: 12.5, fontWeight: "700" },
    removePackBtn: {
      backgroundColor: theme.redSoft,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 10,
    },
    updatePackBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: theme.primarySoft,
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.primaryBorder,
    },
    updatePackText: { color: theme.primary, fontSize: 12, fontWeight: "700" },
    removePackText: { color: theme.red, fontSize: 12, fontWeight: "700" },
    downloadPackBtn: {
      flex: 1,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      gap: 6,
      backgroundColor: theme.primary,
      paddingVertical: 10,
      borderRadius: 12,
    },
    downloadPackText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },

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
      paddingBottom: 30,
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
      fontSize: 12,
      fontWeight: "700",
      marginBottom: 5,
      marginTop: 9,
    },
    modalInput: {
      backgroundColor: theme.bg,
      color: theme.textDark,
      paddingHorizontal: 14,
      paddingVertical: 10,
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
      marginTop: 9,
    },
    bulkCounterText: {
      color: theme.green,
      fontSize: 12,
      fontWeight: "700",
      marginTop: 6,
    },
    modalCatRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
    modalActions: { flexDirection: "row", gap: 12, marginTop: 18 },
    btnCancel: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 14,
      alignItems: "center",
      backgroundColor: theme.cancelBtnBg,
    },
    btnCancelText: { color: theme.textDark, fontSize: 15, fontWeight: "700" },
    btnSave: {
      flex: 1,
      paddingVertical: 13,
      borderRadius: 14,
      alignItems: "center",
      backgroundColor: theme.primary,
    },
    btnSaveText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },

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