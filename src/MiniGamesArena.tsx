import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Speech from "expo-speech";
import { Ionicons } from "@expo/vector-icons";
import {
  AppLangCode,
  LangCode,
  VocabItem,
  getLanguageMeta,
} from "./languagePacks";
import { playQuizSound } from "./soundEffects";

export type GameModeId =
  | "quiz30"
  | "match"
  | "truefalse"
  | "audio"
  | "cloze"
  | "scramble"
  | "survival";

export type GamePalette = {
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
  textDark: string;
  textBody: string;
  textMuted: string;
};

type GameCatalogItem = {
  id: GameModeId;
  icon: string;
  color: string;
  softBg: string;
  titleVi: string;
  titleEn: string;
  subVi: string;
  subEn: string;
  tag: string;
};

const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: "quiz30",
    icon: "flash",
    color: "#2563EB",
    softBg: "rgba(37, 99, 235, 0.14)",
    titleVi: "Mini Quiz 30s",
    titleEn: "30s Mini Quiz",
    subVi: "Chọn nhanh nghĩa đúng trong 30 giây",
    subEn: "Pick the right meaning in 30s",
    tag: "30s",
  },
  {
    id: "match",
    icon: "git-compare-outline",
    color: "#7C3AED",
    softBg: "rgba(124, 58, 237, 0.14)",
    titleVi: "Ghép Cặp Tốc Độ",
    titleEn: "Match Madness",
    subVi: "Nối 4 cặp từ & nghĩa liên tục",
    subEn: "Connect 4 word-meaning pairs fast",
    tag: "30s",
  },
  {
    id: "truefalse",
    icon: "checkmark-done-circle-outline",
    color: "#059669",
    softBg: "rgba(5, 150, 105, 0.14)",
    titleVi: "Đúng / Sai Siêu Tốc",
    titleEn: "True / False Blitz",
    subVi: "Phản xạ 1 chạm kiểm tra nghĩa thật - giả",
    subEn: "One-tap true or trap meaning check",
    tag: "30s",
  },
  {
    id: "audio",
    icon: "volume-high",
    color: "#D97706",
    softBg: "rgba(217, 119, 6, 0.14)",
    titleVi: "Nghe & Bắt Từ",
    titleEn: "Audio Blitz",
    subVi: "Ẩn mặt chữ, nghe phát âm bản xứ chọn nghĩa",
    subEn: "Listen to native voice & pick meaning",
    tag: "30s",
  },
  {
    id: "cloze",
    icon: "document-text-outline",
    color: "#0284C7",
    softBg: "rgba(2, 132, 199, 0.14)",
    titleVi: "Điền Khuyết Ngữ Cảnh",
    titleEn: "Context Cloze",
    subVi: "Chọn từ chuẩn điền vào câu ví dụ",
    subEn: "Fill missing word into example sentence",
    tag: "30s",
  },
  {
    id: "scramble",
    icon: "apps-outline",
    color: "#DB2777",
    softBg: "rgba(219, 39, 119, 0.14)",
    titleVi: "Xếp Chữ Thần Tốc",
    titleEn: "Tile Scramble",
    subVi: "Chạm ghép các ký tự / âm tiết thành từ",
    subEn: "Tap shuffled tiles to rebuild the word",
    tag: "30s",
  },
  {
    id: "survival",
    icon: "heart",
    color: "#DC2626",
    softBg: "rgba(220, 38, 38, 0.14)",
    titleVi: "Sinh Tồn 3 Mạng",
    titleEn: "3-Heart Survival",
    subVi: "4 giây/câu · Sai mất 1 tim, đua kỷ lục chuỗi",
    subEn: "4s per turn · 3 hearts, beat best streak",
    tag: "3 ❤️",
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildClozeSentence(item: VocabItem): string {
  const raw = (item.detail || "").replace(/^\(ex\.\)\s*/i, "").trim();
  if (raw.includes("**")) {
    return raw.replace(/\*\*.*?\*\*/g, "_______");
  }
  const escaped = item.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "gi");
  if (raw && regex.test(raw)) {
    return raw.replace(regex, "_______");
  }
  return `Nghĩa tiếng Việt: "${item.meaning}" → Chọn từ tương ứng:`;
}

export function MiniGamesArena({
  words,
  activeLang,
  appLang,
  soundEnabled,
  theme,
  onRecordProgress,
  onMarkLearned,
}: {
  words: VocabItem[];
  activeLang: LangCode;
  appLang: AppLangCode;
  soundEnabled: boolean;
  theme: GamePalette;
  onRecordProgress: (step?: number) => void;
  onMarkLearned: (wordId: string) => void;
}) {
  const [selectedGame, setSelectedGame] = useState<GameModeId | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // Trạng thái chung của phiên chơi
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [survivalTurnTime, setSurvivalTurnTime] = useState(4.0);
  const [bonusBanner, setBonusBanner] = useState<string | null>(null);

  // Con trỏ câu hỏi & lựa chọn
  const [qIndex, setQIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState<string | null>(null);

  // State riêng cho Ghép cặp tốc độ (Match Madness)
  const [matchBatch, setMatchBatch] = useState<VocabItem[]>([]);
  const [matchRightOrder, setMatchRightOrder] = useState<VocabItem[]>([]);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongPairIds, setWrongPairIds] = useState<string[]>([]);

  // State riêng cho Đúng / Sai siêu tốc
  const [tfCandidateMeaning, setTfCandidateMeaning] = useState("");
  const [tfIsTrue, setTfIsTrue] = useState(true);

  // State riêng cho Xếp chữ thần tốc (Tile Scramble)
  const [scramblePool, setScramblePool] = useState<
    { idx: number; char: string; used: boolean }[]
  >([]);
  const [scramblePicked, setScramblePicked] = useState<
    { idx: number; char: string }[]
  >([]);

  const shakeX = useRef(new Animated.Value(0)).current;
  const langMeta = useMemo(() => getLanguageMeta(activeLang), [activeLang]);

  // Ưu tiên trộn 70% từ chưa thuộc + 30% từ ngẫu nhiên
  const deck = useMemo(() => {
    if (words.length === 0) return [];
    const unlearned = shuffleArray(words.filter((w) => !w.learned));
    const learned = shuffleArray(words.filter((w) => w.learned));
    return [...unlearned, ...learned];
  }, [words, selectedGame, isPlaying]);

  const currentItem =
    deck.length > 0 ? deck[qIndex % deck.length] : words[0];

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeX, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -7, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const speakNative = (text: string, rate = 0.9) => {
    Speech.stop();
    Speech.speak(text, { language: langMeta.speechLang, rate });
  };

  // Chuẩn bị vòng mới cho Ghép cặp
  const setupMatchBoard = (sourceWords: VocabItem[], offset: number) => {
    if (sourceWords.length === 0) return;
    const size = Math.min(4, sourceWords.length);
    const batch: VocabItem[] = [];
    for (let i = 0; i < size; i++) {
      batch.push(sourceWords[(offset + i) % sourceWords.length]);
    }
    setMatchBatch(batch);
    setMatchRightOrder(shuffleArray(batch));
    setSelectedLeftId(null);
    setMatchedIds([]);
    setWrongPairIds([]);
  };

  // Chuẩn bị vòng mới cho Đúng / Sai
  const setupTrueFalseTurn = (item: VocabItem, allWords: VocabItem[]) => {
    const makeTrue = Math.random() < 0.5 || allWords.length < 2;
    if (makeTrue) {
      setTfIsTrue(true);
      setTfCandidateMeaning(item.meaning);
    } else {
      const others = allWords.filter(
        (w) => w.id !== item.id && w.meaning !== item.meaning
      );
      if (others.length === 0) {
        setTfIsTrue(true);
        setTfCandidateMeaning(item.meaning);
      } else {
        const fake = others[Math.floor(Math.random() * others.length)];
        setTfIsTrue(false);
        setTfCandidateMeaning(fake.meaning);
      }
    }
  };

  // Chuẩn bị vòng mới cho Xếp chữ
  const setupScrambleTurn = (item: VocabItem) => {
    const chars = Array.from(item.word.replace(/\s+/g, ""));
    const tiles = chars.map((char, idx) => ({ idx, char, used: false }));
    setScramblePool(shuffleArray(tiles));
    setScramblePicked([]);
  };

  const startGame = (mode: GameModeId) => {
    if (words.length < 2) return;
    playQuizSound("flip", soundEnabled);
    setSelectedGame(mode);
    setIsPlaying(true);
    setIsGameOver(false);
    setTimeLeft(30);
    setScore(0);
    setCorrectCount(0);
    setCombo(0);
    setHearts(3);
    setSurvivalTurnTime(4.0);
    setPickedOption(null);
    setBonusBanner(null);

    const startIdx = Math.floor(Math.random() * words.length);
    setQIndex(startIdx);
    const firstWord = words[startIdx % words.length];

    if (mode === "match") {
      setupMatchBoard(words, startIdx);
    } else if (mode === "truefalse" && firstWord) {
      setupTrueFalseTurn(firstWord, words);
    } else if (mode === "scramble" && firstWord) {
      setupScrambleTurn(firstWord);
    } else if (mode === "audio" && firstWord) {
      setTimeout(() => speakNative(firstWord.word), 200);
    }
  };

  // Đồng hồ đếm ngược 30s cho 6 game đầu
  useEffect(() => {
    if (!isPlaying || isGameOver || !selectedGame || selectedGame === "survival") {
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsPlaying(false);
          setIsGameOver(true);
          playQuizSound("celebrate", soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, selectedGame, soundEnabled]);

  // Đồng hồ đếm ngược 4s/câu cho Sinh Tồn 3 Mạng
  useEffect(() => {
    if (!isPlaying || isGameOver || selectedGame !== "survival") return;
    const timer = setInterval(() => {
      setSurvivalTurnTime((prev) => {
        if (prev <= 0.1) {
          handleSurvivalMistake();
          return 4.0;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, selectedGame, qIndex, hearts, combo]);

  const registerCorrectAnswer = (wordItem?: VocabItem) => {
    playQuizSound("correct", soundEnabled);
    const nextCombo = combo + 1;
    const multiplier = nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
    setCombo(nextCombo);
    setBestStreak((prev) => Math.max(prev, nextCombo));
    setCorrectCount((prev) => prev + 1);
    setScore((prev) => prev + 10 * multiplier);
    onRecordProgress(1);

    if (wordItem && !wordItem.learned) {
      onMarkLearned(wordItem.id);
    }

    // Thưởng +2 giây mỗi khi đạt chuỗi 5 câu đúng liên tiếp
    if (
      selectedGame !== "survival" &&
      nextCombo > 0 &&
      nextCombo % 5 === 0
    ) {
      setTimeLeft((t) => Math.min(t + 2, 45));
      setBonusBanner("+2s Combo!");
      setTimeout(() => setBonusBanner(null), 1100);
    }
  };

  const registerWrongAnswer = () => {
    playQuizSound("wrong", soundEnabled);
    triggerShake();
    setCombo(0);
  };

  const advanceNextTurn = (nextIdx: number) => {
    const nextWord = deck[nextIdx % deck.length];
    setPickedOption(null);
    setQIndex(nextIdx);
    if (!nextWord) return;

    if (selectedGame === "truefalse") {
      setupTrueFalseTurn(nextWord, deck);
    } else if (selectedGame === "scramble") {
      setupScrambleTurn(nextWord);
    } else if (selectedGame === "audio") {
      setTimeout(() => speakNative(nextWord.word), 180);
    } else if (selectedGame === "survival") {
      const speedLimit = combo >= 10 ? 2.5 : combo >= 5 ? 3.2 : 4.0;
      setSurvivalTurnTime(speedLimit);
    }
  };

  const handleSurvivalMistake = () => {
    registerWrongAnswer();
    setHearts((prev) => {
      const remaining = prev - 1;
      if (remaining <= 0) {
        setIsPlaying(false);
        setIsGameOver(true);
        return 0;
      }
      advanceNextTurn(qIndex + 1);
      return remaining;
    });
  };

  // 4 đáp án cho Quiz 30s / Audio / Cloze / Survival
  const fourOptions = useMemo(() => {
    if (!currentItem || deck.length === 0) return [];
    const isCloze = selectedGame === "cloze";
    const correctVal = isCloze ? currentItem.word : currentItem.meaning;

    const distractors = shuffleArray(
      deck
        .filter((w) => w.id !== currentItem.id)
        .map((w) => (isCloze ? w.word : w.meaning))
        .filter((val) => val !== correctVal)
    ).slice(0, 3);

    return shuffleArray([correctVal, ...distractors]);
  }, [currentItem?.id, qIndex, selectedGame, deck]);

  // Xử lý chọn đáp án 4 lựa chọn
  const handlePickFourOption = (opt: string) => {
    if (pickedOption !== null || !currentItem) return;
    setPickedOption(opt);
    const correctVal =
      selectedGame === "cloze" ? currentItem.word : currentItem.meaning;
    const isRight = opt === correctVal;

    if (isRight) {
      registerCorrectAnswer(currentItem);
      if (selectedGame !== "audio") {
        setTimeout(() => speakNative(currentItem.word), 160);
      }
      setTimeout(() => advanceNextTurn(qIndex + 1), 520);
    } else if (selectedGame === "survival") {
      setTimeout(() => handleSurvivalMistake(), 480);
    } else {
      registerWrongAnswer();
      setTimeout(() => advanceNextTurn(qIndex + 1), 650);
    }
  };

  // Xử lý Ghép cặp tốc độ (Match Madness)
  const handleTapMatchRight = (rightItem: VocabItem) => {
    if (!selectedLeftId || matchedIds.includes(rightItem.id)) return;
    if (selectedLeftId === rightItem.id) {
      registerCorrectAnswer(rightItem);
      const nextMatched = [...matchedIds, rightItem.id];
      setMatchedIds(nextMatched);
      setSelectedLeftId(null);

      if (nextMatched.length >= matchBatch.length) {
        const nextOffset = qIndex + matchBatch.length;
        setQIndex(nextOffset);
        setTimeout(() => setupMatchBoard(deck, nextOffset), 260);
      }
    } else {
      registerWrongAnswer();
      setWrongPairIds([selectedLeftId, rightItem.id]);
      setTimeout(() => {
        setWrongPairIds([]);
        setSelectedLeftId(null);
      }, 360);
    }
  };

  // Xử lý Đúng / Sai siêu tốc
  const handleAnswerTrueFalse = (userSaysTrue: boolean) => {
    if (pickedOption !== null || !currentItem) return;
    setPickedOption(userSaysTrue ? "true" : "false");
    const isRight = userSaysTrue === tfIsTrue;
    if (isRight) {
      registerCorrectAnswer(currentItem);
      setTimeout(() => speakNative(currentItem.word), 150);
    } else {
      registerWrongAnswer();
    }
    setTimeout(() => advanceNextTurn(qIndex + 1), 450);
  };

  // Xử lý Xếp chữ thần tốc (Tile Scramble)
  const handlePickScrambleTile = (tile: {
    idx: number;
    char: string;
    used: boolean;
  }) => {
    if (tile.used || !currentItem) return;
    playQuizSound("flip", soundEnabled);
    const nextPool = scramblePool.map((t) =>
      t.idx === tile.idx ? { ...t, used: true } : t
    );
    const nextPicked = [...scramblePicked, { idx: tile.idx, char: tile.char }];
    setScramblePool(nextPool);
    setScramblePicked(nextPicked);

    const targetClean = currentItem.word.replace(/\s+/g, "");
    if (nextPicked.length === targetClean.length) {
      const assembled = nextPicked.map((p) => p.char).join("");
      if (assembled.toLowerCase() === targetClean.toLowerCase()) {
        registerCorrectAnswer(currentItem);
        speakNative(currentItem.word);
        setTimeout(() => advanceNextTurn(qIndex + 1), 550);
      } else {
        registerWrongAnswer();
        setTimeout(() => {
          setScramblePool((prev) => prev.map((t) => ({ ...t, used: false })));
          setScramblePicked([]);
        }, 420);
      }
    }
  };

  // ==================== MÀN HÌNH CHỌN MINI-GAME ====================
  if (!isPlaying && !isGameOver) {
    return (
      <View style={{ flex: 1 }}>
        <View style={styles.lobbyHeader}>
          <Text style={[styles.lobbyTitle, { color: theme.textDark }]}>
            {appLang === "vi"
              ? `Chọn Mini-Game (${langMeta.flag} ${langMeta.nameVi})`
              : `Choose Mini-Game (${langMeta.flag} ${langMeta.nameEn})`}
          </Text>
          {bestStreak > 0 && (
            <View
              style={[
                styles.bestBadge,
                { backgroundColor: theme.amberSoft, borderColor: theme.amberBorder },
              ]}
            >
              <Ionicons name="trophy" size={13} color="#D97706" />
              <Text style={[styles.bestBadgeText, { color: theme.amberText }]}>
                Combo max: {bestStreak}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.gridContainer}>
          {GAME_CATALOG.map((g) => (
            <TouchableOpacity
              key={g.id}
              activeOpacity={0.86}
              style={[
                styles.gameCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
              onPress={() => startGame(g.id)}
            >
              <View style={styles.gameCardTop}>
                <View style={[styles.gameIconBox, { backgroundColor: g.softBg }]}>
                  <Ionicons name={g.icon as any} size={20} color={g.color} />
                </View>
                <View
                  style={[
                    styles.gameTagPill,
                    { backgroundColor: theme.segmentBg },
                  ]}
                >
                  <Text
                    style={[styles.gameTagText, { color: theme.textBody }]}
                  >
                    {g.tag}
                  </Text>
                </View>
              </View>

              <Text
                style={[styles.gameCardTitle, { color: theme.textDark }]}
                numberOfLines={1}
              >
                {appLang === "vi" ? g.titleVi : g.titleEn}
              </Text>
              <Text
                style={[styles.gameCardSub, { color: theme.textMuted }]}
                numberOfLines={2}
              >
                {appLang === "vi" ? g.subVi : g.subEn}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  // ==================== MÀN HÌNH KẾT QUẢ SAU KHI HẾT GIỜ / HẾT MẠNG ====================
  if (isGameOver && selectedGame) {
    const activeMeta = GAME_CATALOG.find((g) => g.id === selectedGame);
    return (
      <View
        style={[
          styles.resultCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View
          style={[
            styles.resultIconCircle,
            { backgroundColor: theme.primarySoft },
          ]}
        >
          <Ionicons name="trophy" size={38} color={theme.primary} />
        </View>

        <Text style={[styles.resultTitle, { color: theme.textDark }]}>
          {appLang === "vi" ? "Hoàn thành lượt chơi!" : "Round Complete!"}
        </Text>
        <Text style={[styles.resultSub, { color: theme.textMuted }]}>
          {appLang === "vi" ? activeMeta?.titleVi : activeMeta?.titleEn}
        </Text>

        <View style={styles.resultStatsRow}>
          <View
            style={[styles.resultStatBox, { backgroundColor: theme.bg }]}
          >
            <Text style={[styles.resultStatVal, { color: theme.primary }]}>
              {score}
            </Text>
            <Text style={[styles.resultStatLbl, { color: theme.textMuted }]}>
              {appLang === "vi" ? "Điểm số" : "Score"}
            </Text>
          </View>

          <View
            style={[styles.resultStatBox, { backgroundColor: theme.bg }]}
          >
            <Text style={[styles.resultStatVal, { color: theme.green }]}>
              {correctCount}
            </Text>
            <Text style={[styles.resultStatLbl, { color: theme.textMuted }]}>
              {appLang === "vi" ? "Câu đúng" : "Correct"}
            </Text>
          </View>

          <View
            style={[styles.resultStatBox, { backgroundColor: theme.bg }]}
          >
            <Text style={[styles.resultStatVal, { color: "#D97706" }]}>
              {bestStreak}
            </Text>
            <Text style={[styles.resultStatLbl, { color: theme.textMuted }]}>
              Combo Max
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 10, width: "100%" }}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                flex: 1,
                backgroundColor: theme.segmentBg,
              },
            ]}
            onPress={() => {
              setIsGameOver(false);
              setSelectedGame(null);
            }}
          >
            <Text style={[styles.secondaryBtnText, { color: theme.textDark }]}>
              {appLang === "vi" ? "Đổi game khác" : "All Games"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { flex: 1.3, backgroundColor: theme.primary },
            ]}
            onPress={() => startGame(selectedGame)}
          >
            <Ionicons name="refresh" size={18} color="#FFFFFF" />
            <Text style={styles.primaryBtnText}>
              {appLang === "vi" ? "Chơi lại" : "Play Again"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ==================== GIAO DIỆN ĐANG CHƠI GAME ====================
  const multiplier = combo >= 6 ? 3 : combo >= 3 ? 2 : 1;

  return (
    <Animated.View
      style={[styles.playContainer, { transform: [{ translateX: shakeX }] }]}
    >
      {/* Thanh HUD trên cùng: Thoát | Đồng hồ / Trái tim | Điểm & Combo */}
      <View
        style={[
          styles.hudBar,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <TouchableOpacity
          style={[styles.exitMiniBtn, { backgroundColor: theme.segmentBg }]}
          onPress={() => {
            Speech.stop();
            setIsPlaying(false);
            setSelectedGame(null);
          }}
        >
          <Ionicons name="close" size={18} color={theme.textDark} />
        </TouchableOpacity>

        {selectedGame === "survival" ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            {[1, 2, 3].map((h) => (
              <Ionicons
                key={h}
                name={h <= hearts ? "heart" : "heart-outline"}
                size={20}
                color={h <= hearts ? theme.red : theme.textMuted}
              />
            ))}
            <Text
              style={[
                styles.timerText,
                { color: theme.textDark, marginLeft: 6 },
              ]}
            >
              {survivalTurnTime.toFixed(1)}s
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Ionicons
              name="timer-outline"
              size={18}
              color={timeLeft <= 7 ? theme.red : theme.primary}
            />
            <Text
              style={[
                styles.timerText,
                { color: timeLeft <= 7 ? theme.red : theme.textDark },
              ]}
            >
              {timeLeft}s
            </Text>
            {bonusBanner && (
              <Text style={[styles.bonusText, { color: theme.green }]}>
                {bonusBanner}
              </Text>
            )}
          </View>
        )}

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          {multiplier > 1 && (
            <View
              style={[styles.comboPill, { backgroundColor: theme.amberSoft }]}
            >
              <Text style={[styles.comboText, { color: theme.amberText }]}>
                x{multiplier}
              </Text>
            </View>
          )}
          <View
            style={[styles.scorePill, { backgroundColor: theme.primarySoft }]}
          >
            <Text style={[styles.scoreText, { color: theme.primary }]}>
              {score} đ
            </Text>
          </View>
        </View>
      </View>

      {/* 1. GAME GHÉP CẶP TỐC ĐỘ (MATCH MADNESS) */}
      {selectedGame === "match" && (
        <View style={styles.matchBoard}>
          <Text style={[styles.instructionText, { color: theme.textMuted }]}>
            {appLang === "vi"
              ? "Chạm 1 từ bên trái rồi chạm nghĩa tương ứng bên phải:"
              : "Tap a word on the left, then its matching meaning on the right:"}
          </Text>

          <View style={styles.matchColumns}>
            {/* Cột trái: Từ vựng */}
            <View style={{ flex: 1, gap: 9 }}>
              {matchBatch.map((item) => {
                const isDone = matchedIds.includes(item.id);
                const isSelected = selectedLeftId === item.id;
                const isWrong = wrongPairIds.includes(item.id);
                return (
                  <TouchableOpacity
                    key={`L_${item.id}`}
                    disabled={isDone}
                    activeOpacity={0.85}
                    style={[
                      styles.matchTile,
                      {
                        backgroundColor: isDone
                          ? theme.greenSoft
                          : isWrong
                          ? theme.redSoft
                          : isSelected
                          ? theme.primarySoft
                          : theme.card,
                        borderColor: isDone
                          ? theme.green
                          : isWrong
                          ? theme.red
                          : isSelected
                          ? theme.primary
                          : theme.border,
                        opacity: isDone ? 0.45 : 1,
                      },
                    ]}
                    onPress={() => {
                      playQuizSound("flip", soundEnabled);
                      setSelectedLeftId(item.id);
                      speakNative(item.word);
                    }}
                  >
                    <Text
                      style={[
                        styles.matchWordText,
                        { color: theme.textDark },
                      ]}
                      numberOfLines={1}
                    >
                      {item.word}
                    </Text>
                    {item.phonetic ? (
                      <Text
                        style={[
                          styles.matchPhoneticText,
                          { color: theme.textMuted },
                        ]}
                        numberOfLines={1}
                      >
                        {item.phonetic}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Cột phải: Nghĩa tiếng Việt */}
            <View style={{ flex: 1, gap: 9 }}>
              {matchRightOrder.map((item) => {
                const isDone = matchedIds.includes(item.id);
                const isWrong = wrongPairIds.includes(item.id);
                return (
                  <TouchableOpacity
                    key={`R_${item.id}`}
                    disabled={isDone}
                    activeOpacity={0.85}
                    style={[
                      styles.matchTile,
                      {
                        backgroundColor: isDone
                          ? theme.greenSoft
                          : isWrong
                          ? theme.redSoft
                          : theme.card,
                        borderColor: isDone
                          ? theme.green
                          : isWrong
                          ? theme.red
                          : theme.border,
                        opacity: isDone ? 0.45 : 1,
                      },
                    ]}
                    onPress={() => handleTapMatchRight(item)}
                  >
                    <Text
                      style={[
                        styles.matchMeaningText,
                        { color: theme.textBody },
                      ]}
                      numberOfLines={2}
                    >
                      {item.meaning}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* 2. GAME ĐÚNG / SAI SIÊU TỐC */}
      {selectedGame === "truefalse" && currentItem && (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <View
            style={[
              styles.promptCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <TouchableOpacity
              style={[styles.speakMiniBtn, { backgroundColor: theme.primary }]}
              onPress={() => speakNative(currentItem.word)}
            >
              <Ionicons name="volume-high" size={16} color="#FFFFFF" />
              <Text style={styles.speakMiniText}>Nghe</Text>
            </TouchableOpacity>

            <Text style={[styles.bigWord, { color: theme.textDark }]}>
              {currentItem.word}
            </Text>
            {currentItem.phonetic ? (
              <Text style={[styles.phoneticText, { color: theme.primary }]}>
                {currentItem.phonetic}
              </Text>
            ) : null}

            <View
              style={[styles.tfDivider, { backgroundColor: theme.border }]}
            />

            <Text style={[styles.tfMeaningText, { color: theme.textBody }]}>
              "{tfCandidateMeaning}"
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.tfBtn, { backgroundColor: theme.red }]}
              onPress={() => handleAnswerTrueFalse(false)}
            >
              <Ionicons name="close-circle" size={26} color="#FFFFFF" />
              <Text style={styles.tfBtnLabel}>SAI (✕)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.tfBtn, { backgroundColor: theme.green }]}
              onPress={() => handleAnswerTrueFalse(true)}
            >
              <Ionicons name="checkmark-circle" size={26} color="#FFFFFF" />
              <Text style={styles.tfBtnLabel}>ĐÚNG (✓)</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 3. GAME XẾP CHỮ THẦN TỐC (TILE SCRAMBLE) */}
      {selectedGame === "scramble" && currentItem && (
        <View style={{ flex: 1, justifyContent: "space-between" }}>
          <View
            style={[
              styles.promptCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.instructionText, { color: theme.textMuted }]}>
              {appLang === "vi"
                ? "Ghép các ký tự bên dưới thành từ có nghĩa:"
                : "Assemble the tiles into the matching word:"}
            </Text>
            <Text style={[styles.tfMeaningText, { color: theme.primary }]}>
              {currentItem.meaning}
            </Text>
            {currentItem.phonetic ? (
              <Text
                style={[styles.phoneticText, { color: theme.textMuted }]}
              >
                {currentItem.phonetic}
              </Text>
            ) : null}

            {/* Ô kết quả đang ghép */}
            <View
              style={[
                styles.scrambleAnswerBox,
                {
                  backgroundColor: theme.bg,
                  borderColor: theme.primaryBorder,
                },
              ]}
            >
              <Text
                style={[styles.scrambleAnswerText, { color: theme.textDark }]}
              >
                {scramblePicked.map((p) => p.char).join("") || "___"}
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.clearTilesBtn,
                { backgroundColor: theme.segmentBg },
              ]}
              onPress={() => {
                setScramblePool((prev) =>
                  prev.map((t) => ({ ...t, used: false }))
                );
                setScramblePicked([]);
              }}
            >
              <Ionicons
                name="backspace-outline"
                size={15}
                color={theme.textBody}
              />
              <Text
                style={[styles.clearTilesText, { color: theme.textBody }]}
              >
                Xếp lại
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tilesWrap}>
            {scramblePool.map((tile) => (
              <TouchableOpacity
                key={tile.idx}
                disabled={tile.used}
                style={[
                  styles.letterTile,
                  {
                    backgroundColor: tile.used
                      ? theme.segmentBg
                      : theme.card,
                    borderColor: tile.used ? theme.border : theme.primary,
                    opacity: tile.used ? 0.3 : 1,
                  },
                ]}
                onPress={() => handlePickScrambleTile(tile)}
              >
                <Text
                  style={[styles.letterTileText, { color: theme.textDark }]}
                >
                  {tile.char}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* 4. CÁC GAME 4 ĐÁP ÁN: QUIZ 30S / NGHE & BẮT TỪ / ĐIỀN KHUYẾT / SINH TỒN 3 MẠNG */}
      {(selectedGame === "quiz30" ||
        selectedGame === "audio" ||
        selectedGame === "cloze" ||
        selectedGame === "survival") &&
        currentItem && (
          <View style={{ flex: 1, justifyContent: "space-between" }}>
            <View
              style={[
                styles.promptCard,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              {selectedGame === "audio" ? (
                <>
                  <TouchableOpacity
                    style={[
                      styles.audioBigCircle,
                      { backgroundColor: theme.primary },
                    ]}
                    onPress={() => speakNative(currentItem.word, 0.9)}
                  >
                    <Ionicons name="volume-high" size={34} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.slowAudioPill,
                      { backgroundColor: theme.primarySoft },
                    ]}
                    onPress={() => speakNative(currentItem.word, 0.65)}
                  >
                    <Text
                      style={[
                        styles.slowAudioText,
                        { color: theme.primary },
                      ]}
                    >
                      🐢 Nghe chậm (0.65x)
                    </Text>
                  </TouchableOpacity>
                </>
              ) : selectedGame === "cloze" ? (
                <>
                  <Text
                    style={[
                      styles.clozeSentenceText,
                      { color: theme.textDark },
                    ]}
                  >
                    {buildClozeSentence(currentItem)}
                  </Text>
                  <Text
                    style={[
                      styles.phoneticText,
                      { color: theme.primary, marginTop: 8 },
                    ]}
                  >
                    Gợi ý: {currentItem.meaning}
                  </Text>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={[
                      styles.speakMiniBtn,
                      { backgroundColor: theme.primary },
                    ]}
                    onPress={() => speakNative(currentItem.word)}
                  >
                    <Ionicons name="volume-high" size={16} color="#FFFFFF" />
                    <Text style={styles.speakMiniText}>Nghe</Text>
                  </TouchableOpacity>

                  <Text style={[styles.bigWord, { color: theme.textDark }]}>
                    {currentItem.word}
                  </Text>
                  {currentItem.phonetic ? (
                    <Text
                      style={[styles.phoneticText, { color: theme.primary }]}
                    >
                      {currentItem.phonetic}
                    </Text>
                  ) : null}
                </>
              )}
            </View>

            <View style={{ gap: 8 }}>
              {fourOptions.map((opt, idx) => {
                const correctVal =
                  selectedGame === "cloze"
                    ? currentItem.word
                    : currentItem.meaning;
                const isSelected = pickedOption === opt;
                const isRight = opt === correctVal;
                const showState = pickedOption !== null;

                let bg = theme.card;
                let border = theme.border;
                if (showState && isRight) {
                  bg = theme.greenSoft;
                  border = theme.green;
                } else if (showState && isSelected && !isRight) {
                  bg = theme.redSoft;
                  border = theme.red;
                }

                return (
                  <TouchableOpacity
                    key={`${idx}_${opt}`}
                    activeOpacity={0.85}
                    style={[
                      styles.optionRow,
                      { backgroundColor: bg, borderColor: border },
                    ]}
                    onPress={() => handlePickFourOption(opt)}
                  >
                    <Text
                      style={[styles.optionLetter, { color: theme.primary }]}
                    >
                      {String.fromCharCode(65 + idx)}.
                    </Text>
                    <Text
                      style={[styles.optionText, { color: theme.textDark }]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lobbyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  lobbyTitle: { fontSize: 14.5, fontWeight: "800" },
  bestBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  bestBadgeText: { fontSize: 11.5, fontWeight: "800" },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    paddingBottom: 12,
  },
  gameCard: {
    width: "48.4%",
    padding: 12,
    borderRadius: 18,
    borderWidth: 1.2,
  },
  gameCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  gameIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  gameTagPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  gameTagText: { fontSize: 11, fontWeight: "800" },
  gameCardTitle: { fontSize: 14, fontWeight: "800", marginBottom: 3 },
  gameCardSub: { fontSize: 11.5, lineHeight: 15.5 },

  playContainer: { flex: 1, paddingBottom: 12 },
  hudBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  exitMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  timerText: { fontSize: 16, fontWeight: "800" },
  bonusText: { fontSize: 12, fontWeight: "800", marginLeft: 4 },
  comboPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
  },
  comboText: { fontSize: 12, fontWeight: "800" },
  scorePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  scoreText: { fontSize: 13, fontWeight: "800" },

  promptCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 175,
  },
  speakMiniBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 10,
  },
  speakMiniText: { color: "#FFFFFF", fontSize: 12.5, fontWeight: "700" },
  bigWord: { fontSize: 30, fontWeight: "800", textAlign: "center" },
  phoneticText: { fontSize: 14, fontWeight: "600", marginTop: 4 },
  instructionText: { fontSize: 12.5, textAlign: "center", marginBottom: 6 },

  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 15,
    borderRadius: 16,
    borderWidth: 1.2,
  },
  optionLetter: { fontSize: 14.5, fontWeight: "800", marginRight: 10 },
  optionText: { fontSize: 14.5, fontWeight: "600", flex: 1 },

  // Match Madness
  matchBoard: { flex: 1 },
  matchColumns: { flex: 1, flexDirection: "row", gap: 10, marginTop: 4 },
  matchTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  matchWordText: { fontSize: 15, fontWeight: "800", textAlign: "center" },
  matchPhoneticText: { fontSize: 11, marginTop: 2, textAlign: "center" },
  matchMeaningText: { fontSize: 13.5, fontWeight: "700", textAlign: "center" },

  // True/False
  tfDivider: { width: 48, height: 3, borderRadius: 2, marginVertical: 12 },
  tfMeaningText: { fontSize: 20, fontWeight: "800", textAlign: "center" },
  tfBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 18,
  },
  tfBtnLabel: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },

  // Audio & Cloze
  audioBigCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  slowAudioPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
  },
  slowAudioText: { fontSize: 13, fontWeight: "700" },
  clozeSentenceText: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 25,
  },

  // Scramble
  scrambleAnswerBox: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    minWidth: 160,
    alignItems: "center",
  },
  scrambleAnswerText: { fontSize: 22, fontWeight: "800", letterSpacing: 2 },
  clearTilesBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 10,
  },
  clearTilesText: { fontSize: 12, fontWeight: "700" },
  tilesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 9,
    paddingBottom: 10,
  },
  letterTile: {
    minWidth: 44,
    height: 46,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  letterTileText: { fontSize: 18, fontWeight: "800" },

  // Game Over Result
  resultCard: {
    flex: 1,
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  resultIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  resultTitle: { fontSize: 21, fontWeight: "800" },
  resultSub: { fontSize: 13.5, marginTop: 3, marginBottom: 18 },
  resultStatsRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
    marginBottom: 20,
  },
  resultStatBox: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: "center",
  },
  resultStatVal: { fontSize: 22, fontWeight: "800" },
  resultStatLbl: { fontSize: 11.5, fontWeight: "600", marginTop: 3 },
  primaryBtn: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 7,
    paddingVertical: 14,
    borderRadius: 16,
  },
  primaryBtnText: { color: "#FFFFFF", fontSize: 14.5, fontWeight: "800" },
  secondaryBtn: {
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 16,
  },
  secondaryBtnText: { fontSize: 14.5, fontWeight: "700" },
});