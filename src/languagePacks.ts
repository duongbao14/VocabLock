export type AppLangCode = "vi" | "en";
export type LangCode = "en" | "ja" | "ko" | "zh";
export type StudyGoalCode = "communication" | "work" | "exam" | "academic";

export type LanguageMeta = {
  code: LangCode;
  nameVi: string;
  nameEn: string;
  shortVi: string;
  shortEn: string;
  flag: string;
  examSystem: string;
  speechLang: string;
  placeholderWord: string;
  placeholderPhonetic: string;
};

export type ProficiencyLevelOption = {
  id: string;
  lang: LangCode;
  code: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
  recommendedPackIds: string[];
};

export type StudyGoalOption = {
  code: StudyGoalCode;
  icon: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  descEn: string;
};

export type UserCurriculumProfile = {
  completedOnboarding: boolean;
  lang: LangCode;
  levelId: string;
  goal: StudyGoalCode;
  dailyGoal: number;
};

export type VocabItem = {
  id: string;
  lang: LangCode;
  levelId?: string;
  packId: string;
  word: string;
  phonetic: string;
  meaning: string;
  detail: string;
  category: string;
  learned: boolean;
  createdAt: number;
  srsLevel: number;
  nextReviewAt: number;
};

export type RemotePackItem = {
  word: string;
  phonetic?: string;
  meaning: string;
  detail?: string;
  category?: string;
};

export type LanguagePackMeta = {
  id: string;
  lang: LangCode;
  levelId: string;
  levelTag: string;
  goalTag: StudyGoalCode;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  wordCount?: number;
  sizeLabel: string;
  remoteUrl: string;
};

export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export const CATEGORIES = [
  "Cơ bản",
  "Giao tiếp",
  "Công việc",
  "Học thuật",
  "Từ của tôi",
];

export const REMOTE_CATALOG_URL =
  "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/catalog.json";

const LOCAL_PACK_FILES: Record<string, RemotePackItem[]> = {
  pack_en_a1_a2: require("../packs/en_a1_a2.json"),
  pack_en_b1_b2: require("../packs/en_b1_b2.json"),
  pack_en_c1_c2: require("../packs/en_c1_c2.json"),
  pack_ja_n5: require("../packs/ja_n5.json"),
  pack_ja_n4_n3: require("../packs/ja_n4_n3.json"),
  pack_ja_n2_n1: require("../packs/ja_n2_n1.json"),
  pack_ko_topik1: require("../packs/ko_topik1.json"),
  pack_ko_topik2_mid: require("../packs/ko_topik2_mid.json"),
  pack_ko_topik2_high: require("../packs/ko_topik2_high.json"),
  pack_zh_hsk1_2: require("../packs/zh_hsk1_2.json"),
  pack_zh_hsk3_4: require("../packs/zh_hsk3_4.json"),
  pack_zh_hsk5_6: require("../packs/zh_hsk5_6.json"),
};

export const LANGUAGES: LanguageMeta[] = [
  {
    code: "en",
    nameVi: "Tiếng Anh",
    nameEn: "English",
    shortVi: "Anh",
    shortEn: "EN",
    flag: "🇺🇸",
    examSystem: "CEFR · IELTS · TOEIC",
    speechLang: "en-US",
    placeholderWord: "Ví dụ: resilient",
    placeholderPhonetic: "Ví dụ: /rɪˈzɪliənt/",
  },
  {
    code: "ja",
    nameVi: "Tiếng Nhật",
    nameEn: "Japanese",
    shortVi: "Nhật",
    shortEn: "JA",
    flag: "🇯🇵",
    examSystem: "JLPT N5 – N1",
    speechLang: "ja-JP",
    placeholderWord: "Ví dụ: 勉強する",
    placeholderPhonetic: "Ví dụ: べんきょうする · benkyō suru",
  },
  {
    code: "ko",
    nameVi: "Tiếng Hàn",
    nameEn: "Korean",
    shortVi: "Hàn",
    shortEn: "KO",
    flag: "🇰🇷",
    examSystem: "TOPIK I – II (Cấp 1–6)",
    speechLang: "ko-KR",
    placeholderWord: "Ví dụ: 노력하다",
    placeholderPhonetic: "Ví dụ: noryeokhada",
  },
  {
    code: "zh",
    nameVi: "Tiếng Trung",
    nameEn: "Chinese",
    shortVi: "Trung",
    shortEn: "ZH",
    flag: "🇨🇳",
    examSystem: "HSK 1 – 6",
    speechLang: "zh-CN",
    placeholderWord: "Ví dụ: 坚持",
    placeholderPhonetic: "Ví dụ: jiānchí",
  },
];

export const PROFICIENCY_LEVELS: ProficiencyLevelOption[] = [
  {
    id: "en_a1_a2",
    lang: "en",
    code: "A1 – A2",
    titleVi: "Sơ cấp · Nền tảng giao tiếp",
    titleEn: "Elementary · Core Foundation",
    descVi: "Tương đương TOEIC 250–450 / IELTS 3.0–4.0",
    descEn: "Equivalent to TOEIC 250–450 / IELTS 3.0–4.0",
    recommendedPackIds: ["pack_en_a1_a2"],
  },
  {
    id: "en_b1_b2",
    lang: "en",
    code: "B1 – B2",
    titleVi: "Trung cấp · Công việc & Phản xạ",
    titleEn: "Intermediate · Work & Fluency",
    descVi: "Tương đương TOEIC 500–780 / IELTS 5.0–6.5",
    descEn: "Equivalent to TOEIC 500–780 / IELTS 5.0–6.5",
    recommendedPackIds: ["pack_en_b1_b2"],
  },
  {
    id: "en_c1_c2",
    lang: "en",
    code: "C1 – C2",
    titleVi: "Cao cấp · Học thuật & Chuyên sâu",
    titleEn: "Advanced · Academic & Mastery",
    descVi: "Tương đương TOEIC 800+ / IELTS 7.0+",
    descEn: "Equivalent to TOEIC 800+ / IELTS 7.0+",
    recommendedPackIds: ["pack_en_c1_c2"],
  },
  {
    id: "ja_n5",
    lang: "ja",
    code: "JLPT N5",
    titleVi: "Nhập môn · Hiragana, Katakana & Kanji cơ bản",
    titleEn: "Beginner · Basic Kanji & Daily Phrases",
    descVi: "Mục tiêu ~800 từ vựng và 100 chữ Kanji giao tiếp",
    descEn: "Target ~800 vocabulary words & 100 essential Kanji",
    recommendedPackIds: ["pack_ja_n5"],
  },
  {
    id: "ja_n4_n3",
    lang: "ja",
    code: "JLPT N4 – N3",
    titleVi: "Sơ trung cấp · Đời sống & Công sở",
    titleEn: "Intermediate · Daily Life & Office",
    descVi: "Mục tiêu 1.500 – 3.750 từ vựng hội thoại & công việc",
    descEn: "Target 1,500 – 3,750 words for workplace & daily life",
    recommendedPackIds: ["pack_ja_n4_n3"],
  },
  {
    id: "ja_n2_n1",
    lang: "ja",
    code: "JLPT N2 – N1",
    titleVi: "Cao cấp · Thương mại & Báo chí",
    titleEn: "Advanced · Business & Media",
    descVi: "Mục tiêu 6.000 – 10.000+ từ vựng chuyên sâu & kính ngữ",
    descEn: "Target 6,000 – 10,000+ advanced business & honorific terms",
    recommendedPackIds: ["pack_ja_n2_n1"],
  },
  {
    id: "ko_topik1",
    lang: "ko",
    code: "TOPIK I (Cấp 1–2)",
    titleVi: "Nhập môn · Hangul & Giao tiếp sinh hoạt",
    titleEn: "Beginner · Hangul & Basic Conversation",
    descVi: "Mục tiêu ~800 – 1.500 từ vựng đời sống",
    descEn: "Target ~800 – 1,500 essential daily life vocabulary",
    recommendedPackIds: ["pack_ko_topik1"],
  },
  {
    id: "ko_topik2_mid",
    lang: "ko",
    code: "TOPIK II (Cấp 3–4)",
    titleVi: "Trung cấp · Làm việc & Du học",
    titleEn: "Intermediate · Work & Study Abroad",
    descVi: "Mục tiêu ~3.000 – 4.500 từ vựng công ty, xã hội",
    descEn: "Target ~3,000 – 4,500 workplace & social vocabulary",
    recommendedPackIds: ["pack_ko_topik2_mid"],
  },
  {
    id: "ko_topik2_high",
    lang: "ko",
    code: "TOPIK II (Cấp 5–6)",
    titleVi: "Cao cấp · Chuyên ngành & Học thuật",
    titleEn: "Advanced · Professional & Academic",
    descVi: "Mục tiêu 6.000+ từ vựng kinh tế, nghiên cứu",
    descEn: "Target 6,000+ specialized & academic vocabulary",
    recommendedPackIds: ["pack_ko_topik2_high"],
  },
  {
    id: "zh_hsk1_2",
    lang: "zh",
    code: "HSK 1 – 2",
    titleVi: "Nhập môn · Pinyin & Chữ Hán cơ bản",
    titleEn: "Beginner · Pinyin & Core Hanzi",
    descVi: "Mục tiêu 300 – 500 từ vựng câu ngắn thông dụng",
    descEn: "Target 300 – 500 core words for basic daily sentences",
    recommendedPackIds: ["pack_zh_hsk1_2"],
  },
  {
    id: "zh_hsk3_4",
    lang: "zh",
    code: "HSK 3 – 4",
    titleVi: "Trung cấp · Giao tiếp lưu loát & Thương mại",
    titleEn: "Intermediate · Fluent & Commerce",
    descVi: "Mục tiêu 600 – 1.200 từ vựng đàm phán, đặt hàng",
    descEn: "Target 600 – 1,200 words for business & fluent dialogue",
    recommendedPackIds: ["pack_zh_hsk3_4"],
  },
  {
    id: "zh_hsk5_6",
    lang: "zh",
    code: "HSK 5 – 6",
    titleVi: "Cao cấp · Thành ngữ & Đọc báo chuyên sâu",
    titleEn: "Advanced · Idioms & Media Reading",
    descVi: "Mục tiêu 2.500 – 5.000+ từ vựng và thành ngữ",
    descEn: "Target 2,500 – 5,000+ advanced words & Chengyu idioms",
    recommendedPackIds: ["pack_zh_hsk5_6"],
  },
];

export const STUDY_GOALS: StudyGoalOption[] = [
  {
    code: "communication",
    icon: "chatbubbles-outline",
    titleVi: "Giao tiếp hàng ngày & Du lịch",
    titleEn: "Daily Conversation & Travel",
    descVi: "Phản xạ nghe nói nhanh các tình huống đời sống",
    descEn: "Quick speaking & listening reflexes in daily life",
  },
  {
    code: "work",
    icon: "briefcase-outline",
    titleVi: "Công việc, Văn phòng & Kinh doanh",
    titleEn: "Work, Office & Business",
    descVi: "Từ vựng họp hành, email, tài chính, công nghệ",
    descEn: "Meetings, emails, finance & tech terminology",
  },
  {
    code: "exam",
    icon: "ribbon-outline",
    titleVi: "Luyện thi chứng chỉ quốc tế",
    titleEn: "Certification Exam Prep",
    descVi: "Tập trung từ vựng trọng tâm IELTS/TOEIC, JLPT, TOPIK, HSK",
    descEn: "High-frequency words for IELTS/TOEIC, JLPT, TOPIK, HSK",
  },
  {
    code: "academic",
    icon: "school-outline",
    titleVi: "Đọc tài liệu & Nghiên cứu học thuật",
    titleEn: "Academic & Technical Reading",
    descVi: "Mở rộng vốn từ chuyên sâu để đọc sách và tài liệu gốc",
    descEn: "Deep vocabulary for reading books and documentation",
  },
];

export function getLanguageMeta(code: LangCode): LanguageMeta {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export function getLevelsForLanguage(code: LangCode): ProficiencyLevelOption[] {
  return PROFICIENCY_LEVELS.filter((lv) => lv.lang === code);
}

export function getLevelOptionById(id: string): ProficiencyLevelOption {
  return (
    PROFICIENCY_LEVELS.find((lv) => lv.id === id) || PROFICIENCY_LEVELS[0]
  );
}

export function getGoalOptionByCode(code: StudyGoalCode): StudyGoalOption {
  return STUDY_GOALS.find((g) => g.code === code) || STUDY_GOALS[0];
}

export const DEFAULT_PACK_CATALOG: LanguagePackMeta[] = [
  {
    id: "pack_en_a1_a2",
    lang: "en",
    levelId: "en_a1_a2",
    levelTag: "A1 – A2",
    goalTag: "communication",
    titleVi: "Tiếng Anh Sơ cấp (A1–A2)",
    titleEn: "English Elementary (A1–A2)",
    subtitleVi: "Từ vựng giao tiếp nền tảng",
    subtitleEn: "Core elementary vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_en_a1_a2 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_en_a1_a2 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_a1_a2.json",
  },
  {
    id: "pack_en_b1_b2",
    lang: "en",
    levelId: "en_b1_b2",
    levelTag: "B1 – B2",
    goalTag: "work",
    titleVi: "Tiếng Anh Trung cấp & Công việc (B1–B2)",
    titleEn: "English Intermediate & Work (B1–B2)",
    subtitleVi: "Từ vựng công sở, tài chính, công nghệ",
    subtitleEn: "Workplace, finance & tech vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_en_b1_b2 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_en_b1_b2 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_b1_b2.json",
  },
  {
    id: "pack_en_c1_c2",
    lang: "en",
    levelId: "en_c1_c2",
    levelTag: "C1 – C2",
    goalTag: "exam",
    titleVi: "Tiếng Anh Cao cấp & IELTS (C1–C2)",
    titleEn: "English Advanced & IELTS (C1–C2)",
    subtitleVi: "Từ vựng học thuật band 7.0+",
    subtitleEn: "Band 7.0+ academic vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_en_c1_c2 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_en_c1_c2 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_c1_c2.json",
  },
  {
    id: "pack_ja_n5",
    lang: "ja",
    levelId: "ja_n5",
    levelTag: "JLPT N5",
    goalTag: "communication",
    titleVi: "Tiếng Nhật Nhập môn (JLPT N5)",
    titleEn: "Japanese Beginner (JLPT N5)",
    subtitleVi: "Từ vựng Kanji + Hiragana + Romaji N5",
    subtitleEn: "JLPT N5 vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_ja_n5 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ja_n5 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ja_n5.json",
  },
  {
    id: "pack_ja_n4_n3",
    lang: "ja",
    levelId: "ja_n4_n3",
    levelTag: "JLPT N4 – N3",
    goalTag: "work",
    titleVi: "Tiếng Nhật Trung cấp & Công sở (N4–N3)",
    titleEn: "Japanese Intermediate (JLPT N4–N3)",
    subtitleVi: "Từ vựng hội thoại đời sống & văn phòng",
    subtitleEn: "Daily & office Japanese vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_ja_n4_n3 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ja_n4_n3 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ja_n4_n3.json",
  },
  {
    id: "pack_ja_n2_n1",
    lang: "ja",
    levelId: "ja_n2_n1",
    levelTag: "JLPT N2 – N1",
    goalTag: "academic",
    titleVi: "Tiếng Nhật Cao cấp (JLPT N2–N1)",
    titleEn: "Japanese Advanced (JLPT N2–N1)",
    subtitleVi: "Từ vựng thương mại, báo chí & kính ngữ",
    subtitleEn: "Advanced business & media Japanese",
    wordCount: (LOCAL_PACK_FILES.pack_ja_n2_n1 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ja_n2_n1 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ja_n2_n1.json",
  },
  {
    id: "pack_ko_topik1",
    lang: "ko",
    levelId: "ko_topik1",
    levelTag: "TOPIK I (1–2)",
    goalTag: "communication",
    titleVi: "Tiếng Hàn Sơ cấp (TOPIK I)",
    titleEn: "Korean Beginner (TOPIK I)",
    subtitleVi: "Từ vựng giao tiếp sinh hoạt TOPIK 1–2",
    subtitleEn: "TOPIK I vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_ko_topik1 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ko_topik1 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ko_topik1.json",
  },
  {
    id: "pack_ko_topik2_mid",
    lang: "ko",
    levelId: "ko_topik2_mid",
    levelTag: "TOPIK II (3–4)",
    goalTag: "work",
    titleVi: "Tiếng Hàn Trung cấp (TOPIK II 3–4)",
    titleEn: "Korean Intermediate (TOPIK II 3–4)",
    subtitleVi: "Từ vựng công sở, du học và xã hội",
    subtitleEn: "Workplace & social Korean",
    wordCount: (LOCAL_PACK_FILES.pack_ko_topik2_mid || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ko_topik2_mid || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ko_topik2_mid.json",
  },
  {
    id: "pack_ko_topik2_high",
    lang: "ko",
    levelId: "ko_topik2_high",
    levelTag: "TOPIK II (5–6)",
    goalTag: "academic",
    titleVi: "Tiếng Hàn Cao cấp (TOPIK II 5–6)",
    titleEn: "Korean Advanced (TOPIK II 5–6)",
    subtitleVi: "Từ vựng chuyên ngành & học thuật",
    subtitleEn: "Specialized & academic Korean",
    wordCount: (LOCAL_PACK_FILES.pack_ko_topik2_high || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_ko_topik2_high || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ko_topik2_high.json",
  },
  {
    id: "pack_zh_hsk1_2",
    lang: "zh",
    levelId: "zh_hsk1_2",
    levelTag: "HSK 1 – 2",
    goalTag: "communication",
    titleVi: "Tiếng Trung Nhập môn (HSK 1–2)",
    titleEn: "Chinese Beginner (HSK 1–2)",
    subtitleVi: "Chữ Hán giản thể + Pinyin HSK 1–2",
    subtitleEn: "HSK 1–2 vocabulary",
    wordCount: (LOCAL_PACK_FILES.pack_zh_hsk1_2 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_zh_hsk1_2 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/zh_hsk1_2.json",
  },
  {
    id: "pack_zh_hsk3_4",
    lang: "zh",
    levelId: "zh_hsk3_4",
    levelTag: "HSK 3 – 4",
    goalTag: "work",
    titleVi: "Tiếng Trung Thương mại (HSK 3–4)",
    titleEn: "Chinese Intermediate (HSK 3–4)",
    subtitleVi: "Từ vựng giao tiếp, đặt hàng và công việc",
    subtitleEn: "Business & fluent Chinese",
    wordCount: (LOCAL_PACK_FILES.pack_zh_hsk3_4 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_zh_hsk3_4 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/zh_hsk3_4.json",
  },
  {
    id: "pack_zh_hsk5_6",
    lang: "zh",
    levelId: "zh_hsk5_6",
    levelTag: "HSK 5 – 6",
    goalTag: "academic",
    titleVi: "Tiếng Trung Cao cấp (HSK 5–6)",
    titleEn: "Chinese Advanced (HSK 5–6)",
    subtitleVi: "Từ vựng chuyên sâu và thành ngữ",
    subtitleEn: "Advanced Chinese & idioms",
    wordCount: (LOCAL_PACK_FILES.pack_zh_hsk5_6 || []).length,
    sizeLabel: `${(LOCAL_PACK_FILES.pack_zh_hsk5_6 || []).length} từ`,
    remoteUrl:
      "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/zh_hsk5_6.json",
  },
];

function sanitizePackItems(rawList: any[]): RemotePackItem[] {
  return rawList
    .filter((x: any) => x && x.word && x.meaning)
    .map((x: any) => ({
      word: String(x.word).trim(),
      phonetic: String(x.phonetic || "").trim(),
      meaning: String(x.meaning).trim(),
      detail: String(x.detail || `(tv.) ${x.meaning}`).trim(),
      category: String(x.category || "Cơ bản").trim(),
    }));
}

export async function fetchRemoteCatalog(): Promise<LanguagePackMeta[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${REMOTE_CATALOG_URL}?t=${Date.now()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return data;
      }
    }
  } catch {}
  return DEFAULT_PACK_CATALOG;
}

export async function fetchPackItemsFromRemote(
  pack: LanguagePackMeta
): Promise<{ items: RemotePackItem[]; error?: string }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${pack.remoteUrl}?t=${Date.now()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const rawList = Array.isArray(json) ? json : json?.words;
      if (Array.isArray(rawList) && rawList.length > 0) {
        return { items: sanitizePackItems(rawList) };
      }
    }
  } catch {}

  const localFallback = LOCAL_PACK_FILES[pack.id];
  if (Array.isArray(localFallback) && localFallback.length > 0) {
    return { items: sanitizePackItems(localFallback) };
  }

  return {
    items: [],
    error: `Chưa có dữ liệu cho gói ${pack.titleVi}. Hãy kiểm tra tệp packs/${pack.levelId}.json.`,
  };
}

export const UI_TEXT = {
  vi: {
    studyTab: "Học tập",
    libraryTab: "Kho từ",
    widgetTab: "Widget",
    todayGoal: "Mục tiêu hôm nay",
    wordsUnit: "từ",
    filterUnlearned: "Chưa thuộc",
    filterAll: "Tất cả",
    viewAllCards: "Xem toàn bộ kho thẻ",
    listen: "Nghe",
    listenWord: "Nghe từ",
    searchPlaceholder: "Tìm từ, phiên âm...",
    packBtn: "Giáo trình",
    learnedBadge: "Đã thuộc",
    learningBadge: "Đang học",
    curriculumBannerPrefix: "Giáo trình",
    changeCurriculum: "Đổi lộ trình",
    settingsTitle: "Cài đặt ứng dụng",
    settingsSub: "Tùy chỉnh ngôn ngữ, giao diện, Widget và nhắc học",
    appLangLabel: "Ngôn ngữ hiển thị App",
    learningLangLabel: "Ngôn ngữ đang học (SQLite)",
    themeModeLabel: "Giao diện Sáng / Tối",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    soundLabel: "Âm thanh & Rung phản hồi",
    soundDesc: "Phát âm hiệu ứng khi lật thẻ và chơi Mini-Game",
    activeCurriculumLabel: "Giáo trình đang áp dụng",
    reRunOnboardingBtn: "Phân lại giáo trình (Khảo sát đầu vào)",
    openPackStoreBtn: "Tải giáo trình vào SQLite",
    closeBtn: "Đóng",
    widgetRefreshTitle: "Thời gian làm mới từ trong Widget",
    widgetRefreshDesc: "Tự động đổi sang từ mới ngoài màn hình khóa sau mỗi chu kỳ:",
    reminderSectionTitle: "Thông báo nhắc học hàng ngày",
    reminderEnableLabel: "Bật thông báo nhắc học",
    reminderEnableDesc: "Tự động đổ chuông nhắc ôn từ vựng theo lịch đặt sẵn",
    reminderFreqLabel: "Số lần nhắc trong ngày",
    reminderWindowLabel: "Khung giờ nhắc (Bắt đầu → Kết thúc)",
    reminderSlotsHint: "Chạm nút - / + ở từng mốc giờ để tinh chỉnh ±15 phút:",
    reminderTitleLabel: "Tiêu đề thông báo",
    reminderBodyLabel: "Nội dung text nhắc học tùy chỉnh",
    reminderTestBtn: "Gửi thử ngay",
    reminderSaveBtn: "Áp dụng lịch nhắc",
    obBadge: "THIẾT LẬP LỘ TRÌNH CÁ NHÂN HÓA",
    obStep1Title: "1. Bạn muốn học ngôn ngữ nào?",
    obStep1Sub: "Chọn ngôn ngữ để nạp dữ liệu từ vựng trực tiếp vào SQLite.",
    obStep2Title: "2. Trình độ hiện tại & Trình độ hướng tới",
    obStep2Sub: "Chọn cấp độ để app tải đúng bộ từ vựng tương ứng.",
    obStep3Title: "3. Mục đích học & Tốc độ mỗi ngày",
    obStep3Sub: "Giúp tối ưu từ vựng hiển thị ngoài màn hình khóa iPhone.",
    obDailyLabel: "Số từ mục tiêu mỗi ngày:",
    obFinishBtn: "Hoàn tất & Tải giáo trình vào SQLite",
    streakDays: "ngày",
  },
  en: {
    studyTab: "Study",
    libraryTab: "Library",
    widgetTab: "Widget",
    todayGoal: "Today's Goal",
    wordsUnit: "words",
    filterUnlearned: "Unlearned",
    filterAll: "All",
    viewAllCards: "Browse full deck",
    listen: "Listen",
    listenWord: "Pronounce",
    searchPlaceholder: "Search word, phonetic...",
    packBtn: "Courses",
    learnedBadge: "Mastered",
    learningBadge: "Learning",
    curriculumBannerPrefix: "Track",
    changeCurriculum: "Change",
    settingsTitle: "App Settings",
    settingsSub: "Customize language, theme, Widget & reminders",
    appLangLabel: "App Display Language",
    learningLangLabel: "Target Learning Language (SQLite)",
    themeModeLabel: "Appearance Theme",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    soundLabel: "Sound & Haptic Feedback",
    soundDesc: "Play sound cues when flipping cards and playing Mini-Games",
    activeCurriculumLabel: "Active Study Curriculum",
    reRunOnboardingBtn: "Re-assign Curriculum (Setup Wizard)",
    openPackStoreBtn: "Load Packs into SQLite",
    closeBtn: "Done",
    widgetRefreshTitle: "Widget Word Refresh Interval",
    widgetRefreshDesc: "Rotate to the next word on your Lock Screen every:",
    reminderSectionTitle: "Daily Study Reminders",
    reminderEnableLabel: "Enable Study Reminders",
    reminderEnableDesc: "Send scheduled vocabulary notifications throughout the day",
    reminderFreqLabel: "Reminders per day",
    reminderWindowLabel: "Reminder Window (Start → End)",
    reminderSlotsHint: "Use - / + on each time slot to fine-tune ±15 mins:",
    reminderTitleLabel: "Notification Title",
    reminderBodyLabel: "Custom Reminder Text",
    reminderTestBtn: "Test Now",
    reminderSaveBtn: "Apply Schedule",
    obBadge: "PERSONALIZED CURRICULUM SETUP",
    obStep1Title: "1. Which language do you want to learn?",
    obStep1Sub: "Select a language to load vocabulary directly into SQLite.",
    obStep2Title: "2. Current & Target Proficiency Level",
    obStep2Sub: "Select your tier so we load the matching curriculum pack.",
    obStep3Title: "3. Learning Purpose & Daily Pace",
    obStep3Sub: "Optimizes which words rotate on your iPhone Lock Screen.",
    obDailyLabel: "Daily target words:",
    obFinishBtn: "Finish & Load Curriculum into SQLite",
    streakDays: "days",
  },
} as const;