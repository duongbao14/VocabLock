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
  packId: string;
  word: string;
  phonetic: string;
  meaning: string;
  detail: string;
  category: string;
  learned: boolean;
  createdAt: number;
  srsLevel: number; // 0..5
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
  levelTag: string;
  goalTag: StudyGoalCode;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  sizeLabel: string;
  remoteUrl: string;
  fallbackWords: RemotePackItem[];
};

export const SRS_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export const CATEGORIES = [
  "Cơ bản",
  "Giao tiếp",
  "Công việc",
  "Học thuật",
  "Từ của tôi",
];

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

// Toàn bộ khung trình độ chuẩn của từng ngôn ngữ
export const PROFICIENCY_LEVELS: ProficiencyLevelOption[] = [
  // Tiếng Anh
  {
    id: "en_a1_a2",
    lang: "en",
    code: "A1 – A2",
    titleVi: "Sơ cấp · Nền tảng giao tiếp",
    titleEn: "Elementary · Core Foundation",
    descVi: "Tương đương TOEIC 250–450 / IELTS 3.0–4.0 (~1.000 từ thông dụng)",
    descEn: "Equivalent to TOEIC 250–450 / IELTS 3.0–4.0 (~1,000 core words)",
    recommendedPackIds: ["pack_en_basic"],
  },
  {
    id: "en_b1_b2",
    lang: "en",
    code: "B1 – B2",
    titleVi: "Trung cấp · Công việc & Phản xạ",
    titleEn: "Intermediate · Work & Fluency",
    descVi: "Tương đương TOEIC 500–780 / IELTS 5.0–6.5 (~3.000 từ chuyên dụng)",
    descEn: "Equivalent to TOEIC 500–780 / IELTS 5.0–6.5 (~3,000 workplace words)",
    recommendedPackIds: ["pack_en_finance"],
  },
  {
    id: "en_c1_c2",
    lang: "en",
    code: "C1 – C2",
    titleVi: "Cao cấp · Học thuật & Chuyên sâu",
    titleEn: "Advanced · Academic & Mastery",
    descVi: "Tương đương TOEIC 800+ / IELTS 7.0+ (Từ vựng học thuật & kinh tế)",
    descEn: "Equivalent to TOEIC 800+ / IELTS 7.0+ (Academic & executive lexicon)",
    recommendedPackIds: ["pack_en_ielts", "pack_en_finance"],
  },

  // Tiếng Nhật
  {
    id: "ja_n5",
    lang: "ja",
    code: "JLPT N5",
    titleVi: "Nhập môn · Hiragana, Katakana & Kanji cơ bản",
    titleEn: "Beginner · Basic Kanji & Daily Phrases",
    descVi: "Mục tiêu ~800 từ vựng và 100 chữ Kanji giao tiếp hàng ngày",
    descEn: "Target ~800 vocabulary words & 100 essential Kanji",
    recommendedPackIds: ["pack_ja_n5"],
  },
  {
    id: "ja_n4_n3",
    lang: "ja",
    code: "JLPT N4 – N3",
    titleVi: "Sơ trung cấp · Đời sống & Công sở",
    titleEn: "Intermediate · Daily Life & Office",
    descVi: "Mục tiêu 1.500 – 3.750 từ vựng, đọc hiểu hội thoại & công việc",
    descEn: "Target 1,500 – 3,750 words for workplace & everyday fluency",
    recommendedPackIds: ["pack_ja_n3_work", "pack_ja_n5"],
  },
  {
    id: "ja_n2_n1",
    lang: "ja",
    code: "JLPT N2 – N1",
    titleVi: "Cao cấp · Thương mại & Báo chí",
    titleEn: "Advanced · Business & Media",
    descVi: "Mục tiêu 6.000 – 10.000+ từ vựng chuyên sâu và kính ngữ",
    descEn: "Target 6,000 – 10,000+ advanced business & honorific terms",
    recommendedPackIds: ["pack_ja_n3_work"],
  },

  // Tiếng Hàn
  {
    id: "ko_topik1",
    lang: "ko",
    code: "TOPIK I (Cấp 1–2)",
    titleVi: "Nhập môn · Bảng chữ Hangul & Giao tiếp",
    titleEn: "Beginner · Hangul & Basic Conversation",
    descVi: "Mục tiêu ~800 – 1.500 từ vựng sinh hoạt, chào hỏi, mua sắm",
    descEn: "Target ~800 – 1,500 essential daily life vocabulary",
    recommendedPackIds: ["pack_ko_topik1"],
  },
  {
    id: "ko_topik2_mid",
    lang: "ko",
    code: "TOPIK II (Cấp 3–4)",
    titleVi: "Trung cấp · Làm việc & Du học",
    titleEn: "Intermediate · Work & Study Abroad",
    descVi: "Mục tiêu ~3.000 – 4.500 từ vựng công ty, xã hội, thuyết trình",
    descEn: "Target ~3,000 – 4,500 workplace & social vocabulary",
    recommendedPackIds: ["pack_ko_topik2", "pack_ko_topik1"],
  },
  {
    id: "ko_topik2_high",
    lang: "ko",
    code: "TOPIK II (Cấp 5–6)",
    titleVi: "Cao cấp · Chuyên ngành & Học thuật",
    titleEn: "Advanced · Professional & Academic",
    descVi: "Mục tiêu 6.000+ từ vựng kinh tế, chính trị, nghiên cứu",
    descEn: "Target 6,000+ specialized & academic vocabulary",
    recommendedPackIds: ["pack_ko_topik2"],
  },

  // Tiếng Trung
  {
    id: "zh_hsk1_2",
    lang: "zh",
    code: "HSK 1 – 2",
    titleVi: "Nhập môn · Pinyin & Chữ Hán cơ bản",
    titleEn: "Beginner · Pinyin & Core Hanzi",
    descVi: "Mục tiêu 300 – 500 từ vựng giao tiếp câu ngắn thông dụng",
    descEn: "Target 300 – 500 core words for basic daily sentences",
    recommendedPackIds: ["pack_zh_hsk1"],
  },
  {
    id: "zh_hsk3_4",
    lang: "zh",
    code: "HSK 3 – 4",
    titleVi: "Trung cấp · Giao tiếp lưu loát & Thương mại",
    titleEn: "Intermediate · Fluent & Commerce",
    descVi: "Mục tiêu 600 – 1.200 từ vựng đàm phán, đặt hàng, công sở",
    descEn: "Target 600 – 1,200 words for business & fluent dialogue",
    recommendedPackIds: ["pack_zh_hsk3_biz", "pack_zh_hsk1"],
  },
  {
    id: "zh_hsk5_6",
    lang: "zh",
    code: "HSK 5 – 6",
    titleVi: "Cao cấp · Thành ngữ & Đọc báo chuyên sâu",
    titleEn: "Advanced · Idioms & Media Reading",
    descVi: "Mục tiêu 2.500 – 5.000+ từ vựng và thành ngữ bốn chữ",
    descEn: "Target 2,500 – 5,000+ advanced words & Chengyu idioms",
    recommendedPackIds: ["pack_zh_hsk3_biz"],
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

// Từ điển song ngữ giao diện ứng dụng (Tiếng Việt / English)
export const UI_TEXT = {
  vi: {
    studyTab: "Học tập",
    libraryTab: "Kho từ",
    widgetTab: "Widget",
    flashcardMode: "Thẻ 3D (SRS)",
    quizMode: "Mini Quiz 30s",
    todayGoal: "Mục tiêu hôm nay",
    wordsUnit: "từ",
    duePrefix: "Đến hạn ôn",
    filterDue: "Đến hạn SRS",
    filterUnlearned: "Chưa thuộc",
    filterAll: "Tất cả",
    viewAllCards: "Xem toàn bộ kho thẻ",
    listen: "Nghe",
    listenWord: "Nghe từ",
    levelLabel: "Cấp",
    tapToFlip: "Chạm thẻ để lật & đánh giá SRS",
    reviewAfter: "Ôn lại sau",
    daysUnit: "ngày",
    rateBelow: "Chọn mức độ ghi nhớ bên dưới",
    forgot: "Quên",
    reviewToday: "Ôn hôm nay",
    remember: "Nhớ (+1)",
    veryEasy: "Rất thuộc",
    allDueDoneTitle: "Đã ôn xong từ đến hạn!",
    allDueDoneSub: "Hệ thống SRS sẽ tự động nhắc lại vào chu kỳ tiếp theo.",
    viewAllCards: "Xem toàn bộ kho thẻ",
    chooseCorrectMeaning: "Chọn nghĩa tiếng Việt đúng nhất:",
    searchPlaceholder: "Tìm từ, phiên âm...",
    packBtn: "Giáo trình",
    learnedBadge: "Đã thuộc",
    learningBadge: "Đang học",
    curriculumBannerPrefix: "Giáo trình",
    changeCurriculum: "Đổi lộ trình",
    // Settings Modal
    settingsTitle: "Cài đặt ứng dụng",
    settingsSub: "Tùy chỉnh ngôn ngữ, giao diện, Widget và nhắc học",
    appLangLabel: "Ngôn ngữ hiển thị App",
    learningLangLabel: "Ngôn ngữ đang học (SQLite)",
    themeModeLabel: "Giao diện Sáng / Tối",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    soundLabel: "Âm thanh & Rung phản hồi",
    soundDesc: "Phát âm hiệu ứng khi lật thẻ và trả lời Quiz",
    activeCurriculumLabel: "Giáo trình đang áp dụng",
    reRunOnboardingBtn: "Phân lại giáo trình (Khảo sát đầu vào)",
    openPackStoreBtn: "Tải thêm gói từ vựng vào SQLite",
    closeBtn: "Đóng",
    // Widget Refresh & Study Reminders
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
    // Onboarding
    obBadge: "THIẾT LẬP LỘ TRÌNH CÁ NHÂN HÓA",
    obStep1Title: "1. Bạn muốn học ngôn ngữ nào?",
    obStep1Sub: "Mỗi ngôn ngữ có hệ thống trình độ và kho SQLite riêng biệt.",
    obStep2Title: "2. Trình độ hiện tại & Trình độ hướng tới",
    obStep2Sub: "Chọn cấp độ phù hợp để app phân bổ giáo trình chuẩn xác.",
    obStep3Title: "3. Mục đích học & Tốc độ mỗi ngày",
    obStep3Sub: "Giúp tối ưu từ vựng hiển thị ngoài màn hình khóa iPhone.",
    obDailyLabel: "Số từ mục tiêu mỗi ngày:",
    obFinishBtn: "Hoàn tất & Nạp giáo trình vào SQLite",
    obSkipBtn: "Dùng cấu hình mặc định",
    streakDays: "ngày",
  },
  en: {
    studyTab: "Study",
    libraryTab: "Library",
    widgetTab: "Widget",
    flashcardMode: "3D Cards (SRS)",
    quizMode: "30s Mini Quiz",
    todayGoal: "Today's Goal",
    wordsUnit: "words",
    duePrefix: "Due",
    filterDue: "SRS Due",
    filterUnlearned: "Unlearned",
    filterAll: "All",
    viewAllCards: "Browse full deck",
    listen: "Listen",
    listenWord: "Pronounce",
    levelLabel: "Lv.",
    tapToFlip: "Tap card to flip & rate SRS",
    reviewAfter: "Next review in",
    daysUnit: "days",
    rateBelow: "Select recall rating below",
    forgot: "Forgot",
    reviewToday: "Review today",
    remember: "Good (+1)",
    veryEasy: "Easy",
    allDueDoneTitle: "All due cards reviewed!",
    allDueDoneSub: "SRS will schedule your next review cycle automatically.",
    viewAllCards: "Browse full deck",
    chooseCorrectMeaning: "Choose the correct Vietnamese meaning:",
    searchPlaceholder: "Search word, phonetic...",
    packBtn: "Courses",
    learnedBadge: "Mastered",
    learningBadge: "Learning",
    curriculumBannerPrefix: "Track",
    changeCurriculum: "Change",
    // Settings Modal
    settingsTitle: "App Settings",
    settingsSub: "Customize language, theme, Widget & reminders",
    appLangLabel: "App Display Language",
    learningLangLabel: "Target Learning Language (SQLite)",
    themeModeLabel: "Appearance Theme",
    lightMode: "Light Mode",
    darkMode: "Dark Mode",
    soundLabel: "Sound & Haptic Feedback",
    soundDesc: "Play sound cues when flipping cards and answering quizzes",
    activeCurriculumLabel: "Active Study Curriculum",
    reRunOnboardingBtn: "Re-assign Curriculum (Setup Wizard)",
    openPackStoreBtn: "Download More Packs to SQLite",
    closeBtn: "Done",
    // Widget Refresh & Study Reminders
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
    // Onboarding
    obBadge: "PERSONALIZED CURRICULUM SETUP",
    obStep1Title: "1. Which language do you want to learn?",
    obStep1Sub: "Each language maintains its own proficiency tiers & SQLite table.",
    obStep2Title: "2. Current & Target Proficiency Level",
    obStep2Sub: "Select your tier so we assign the right vocabulary pack.",
    obStep3Title: "3. Learning Purpose & Daily Pace",
    obStep3Sub: "Optimizes which words rotate on your iPhone Lock Screen.",
    obDailyLabel: "Daily target words:",
    obFinishBtn: "Finish & Load Curriculum into SQLite",
    obSkipBtn: "Use default setup",
    streakDays: "days",
  },
} as const;

// Gói khởi động siêu nhẹ đóng gói sẵn trong app (20 từ tiếng Anh cốt lõi)
export const BUILTIN_STARTER_WORDS: VocabItem[] = [
  ["accurate", "/ˈækjərət/", "chính xác", "(ex.) Please make sure the data is **accurate** before sending.", "Cơ bản"],
  ["afford", "/əˈfɔːrd/", "đủ khả năng chi trả", "(ex.) We cannot **afford** to waste any more time.", "Cơ bản"],
  ["appreciate", "/əˈpriːʃieɪt/", "trân trọng, cảm kích", "(ex.) I really **appreciate** your help today.", "Giao tiếp"],
  ["approach", "/əˈproʊtʃ/", "tiếp cận, phương pháp", "(ex.) We need a fresh **approach** to solve this.", "Công việc"],
  ["beneficial", "/ˌbenɪˈfɪʃl/", "có lợi, hữu ích", "(ex.) Daily exercise is **beneficial** to your health.", "Cơ bản"],
  ["capable", "/ˈkeɪpəbl/", "có khả năng, năng lực", "(ex.) He is **capable** of handling complex tasks.", "Công việc"],
  ["clarify", "/ˈklærəfaɪ/", "làm rõ", "(ex.) Could you **clarify** your last point for me?", "Giao tiếp"],
  ["confident", "/ˈkɑːnfɪdənt/", "tự tin", "(ex.) Practice makes you feel more **confident** speaking.", "Giao tiếp"],
  ["crucial", "/ˈkruːʃl/", "cốt yếu, cực kỳ quan trọng", "(ex.) Timing is **crucial** in any business deal.", "Công việc"],
  ["efficient", "/ɪˈfɪʃnt/", "hiệu quả, tiết kiệm sức", "(ex.) This new workflow is much more **efficient**.", "Công việc"],
  ["essential", "/ɪˈsenʃl/", "thiết yếu, cần thiết", "(ex.) Water is **essential** for all living things.", "Cơ bản"],
  ["collaborate", "/kəˈlæbəreɪt/", "hợp tác, cộng tác", "(ex.) Two teams will **collaborate** on this project.", "Công việc"],
  ["confidential", "/ˌkɑːnfɪˈdenʃl/", "bảo mật, tuyệt mật", "(ex.) All client records are strictly **confidential**.", "Công việc"],
  ["deadline", "/ˈdedlaɪn/", "hạn chót", "(ex.) We are working hard to meet Friday's **deadline**.", "Công việc"],
  ["negotiate", "/nɪˈɡoʊʃieɪt/", "đàm phán, thương lượng", "(ex.) We need to **negotiate** better payment terms.", "Công việc"],
  ["priority", "/praɪˈɔːrəti/", "sự ưu tiên", "(ex.) Customer security is always our top **priority**.", "Công việc"],
  ["comprehensive", "/ˌkɑːmprɪˈhensɪv/", "toàn diện, bao quát", "(ex.) The report offers a **comprehensive** market analysis.", "Học thuật"],
  ["enhance", "/ɪnˈhæns/", "nâng cao, cải thiện", "(ex.) Good lighting can **enhance** any workspace.", "Học thuật"],
  ["resilient", "/rɪˈzɪliənt/", "kiên cường, bền bỉ", "(ex.) Small businesses proved remarkably **resilient**.", "Học thuật"],
  ["scalable", "/ˈskeɪləbl/", "có thể mở rộng quy mô", "(ex.) Cloud hosting makes the app easily **scalable**.", "Công việc"],
].map(([word, phonetic, meaning, detail, category], index) => ({
  id: `builtin_en_${index + 1}`,
  lang: "en",
  packId: "builtin_en",
  word,
  phonetic,
  meaning,
  detail,
  category,
  learned: false,
  createdAt: index + 1,
  srsLevel: 0,
  nextReviewAt: Date.now(),
}));

// Kho giáo trình đa ngôn ngữ theo từng cấp độ & mục tiêu
export const LANGUAGE_PACK_CATALOG: LanguagePackMeta[] = [
  {
    id: "pack_en_basic",
    lang: "en",
    levelTag: "A1 – A2",
    goalTag: "communication",
    titleVi: "Giáo trình Anh Giao tiếp Cơ bản (A1–A2)",
    titleEn: "English Daily Communication (A1–A2)",
    subtitleVi: "Từ vựng sinh hoạt, hỏi đường, mua sắm và phản xạ câu ngắn",
    subtitleEn: "Everyday phrases, shopping, travel & basic reflexes",
    sizeLabel: "15 từ · 3 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_basic.json",
    fallbackWords: [
      { word: "schedule", phonetic: "/ˈskedʒuːl/", meaning: "lịch trình, thời khóa biểu", detail: "(ex.) Let me check my **schedule** for tomorrow.", category: "Giao tiếp" },
      { word: "recommend", phonetic: "/ˌrekəˈmend/", meaning: "gợi ý, đề xuất", detail: "(ex.) Can you **recommend** a good local restaurant?", category: "Giao tiếp" },
      { word: "available", phonetic: "/əˈveɪləbl/", meaning: "có sẵn, rảnh rỗi", detail: "(ex.) Are you **available** for a quick call?", category: "Giao tiếp" },
      { word: "convenient", phonetic: "/kənˈviːniənt/", meaning: "thuận tiện, tiện lợi", detail: "(ex.) Online banking is very **convenient**.", category: "Cơ bản" },
      { word: "receipt", phonetic: "/rɪˈsiːt/", meaning: "hóa đơn, biên lai", detail: "(ex.) Please keep your **receipt** for warranty.", category: "Cơ bản" },
      { word: "transfer", phonetic: "/trænsˈfɜːr/", meaning: "chuyển khoản, chuyển giao", detail: "(ex.) I will **transfer** the deposit right now.", category: "Công việc" },
      { word: "confirm", phonetic: "/kənˈfɜːrm/", meaning: "xác nhận", detail: "(ex.) Please **confirm** once you receive the package.", category: "Giao tiếp" },
      { word: "delay", phonetic: "/dɪˈleɪ/", meaning: "trì hoãn, chậm trễ", detail: "(ex.) Sorry for the **delay** in replying.", category: "Giao tiếp" },
      { word: "experience", phonetic: "/ɪkˈspɪriəns/", meaning: "kinh nghiệm, trải nghiệm", detail: "(ex.) Traveling abroad is a great **experience**.", category: "Cơ bản" },
      { word: "improve", phonetic: "/ɪmˈpruːv/", meaning: "cải thiện, tiến bộ", detail: "(ex.) Daily practice will **improve** your memory.", category: "Cơ bản" },
      { word: "prepare", phonetic: "/prɪˈper/", meaning: "chuẩn bị", detail: "(ex.) We need to **prepare** documents in advance.", category: "Cơ bản" },
      { word: "solution", phonetic: "/səˈluːʃn/", meaning: "giải pháp", detail: "(ex.) That is a simple and smart **solution**.", category: "Cơ bản" },
      { word: "support", phonetic: "/səˈpɔːrt/", meaning: "hỗ trợ, ủng hộ", detail: "(ex.) Our team offers 24/7 customer **support**.", category: "Giao tiếp" },
      { word: "request", phonetic: "/rɪˈkwest/", meaning: "yêu cầu, đề nghị", detail: "(ex.) We approved your **request** this morning.", category: "Công việc" },
      { word: "habit", phonetic: "/ˈhæbɪt/", meaning: "thói quen", detail: "(ex.) Reading every morning is a healthy **habit**.", category: "Cơ bản" },
    ],
  },
  {
    id: "pack_en_finance",
    lang: "en",
    levelTag: "B1 – B2",
    goalTag: "work",
    titleVi: "Giáo trình Anh Công việc & Tài chính (B1–B2)",
    titleEn: "Business, Finance & Tech English (B1–B2)",
    subtitleVi: "Thuật ngữ đầu tư, phần mềm, giao dịch và quản trị vận hành",
    subtitleEn: "Investment, software, transactions & operations",
    sizeLabel: "16 từ · 4 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_finance.json",
    fallbackWords: [
      { word: "algorithm", phonetic: "/ˈælɡərɪðəm/", meaning: "thuật toán", detail: "(ex.) The search **algorithm** ranks relevant results first.", category: "Công việc" },
      { word: "asset", phonetic: "/ˈæset/", meaning: "tài sản", detail: "(ex.) Skilled employees are a company's best **asset**.", category: "Công việc" },
      { word: "automate", phonetic: "/ˈɔːtəmeɪt/", meaning: "tự động hóa", detail: "(ex.) Scripts help **automate** daily backup tasks.", category: "Công việc" },
      { word: "collateral", phonetic: "/kəˈlætərəl/", meaning: "tài sản thế chấp", detail: "(ex.) The bank asked for property as **collateral**.", category: "Công việc" },
      { word: "compliance", phonetic: "/kəmˈplaɪəns/", meaning: "sự tuân thủ quy định", detail: "(ex.) Legal **compliance** is vital for financial apps.", category: "Công việc" },
      { word: "deploy", phonetic: "/dɪˈplɔɪ/", meaning: "triển khai lên máy chủ", detail: "(ex.) We will **deploy** the update tonight at midnight.", category: "Công việc" },
      { word: "encrypt", phonetic: "/ɪnˈkrɪpt/", meaning: "mã hóa", detail: "(ex.) Always **encrypt** sensitive user passwords.", category: "Công việc" },
      { word: "equity", phonetic: "/ˈekwəti/", meaning: "vốn chủ sở hữu, cổ phần", detail: "(ex.) Founders gave up 10% **equity** for seed funding.", category: "Học thuật" },
      { word: "installment", phonetic: "/ɪnˈstɔːlmənt/", meaning: "trả góp, kỳ thanh toán", detail: "(ex.) You can pay in twelve monthly **installment** plans.", category: "Công việc" },
      { word: "integrate", phonetic: "/ˈɪntɪɡreɪt/", meaning: "tích hợp", detail: "(ex.) We can **integrate** Telegram alerts into the server.", category: "Công việc" },
      { word: "leverage", phonetic: "/ˈlevərɪdʒ/", meaning: "đòn bẩy, tận dụng", detail: "(ex.) Smart founders **leverage** automation to scale.", category: "Học thuật" },
      { word: "liquidity", phonetic: "/lɪˈkwɪdəti/", meaning: "tính thanh khoản", detail: "(ex.) Cash reserves ensure strong **liquidity**.", category: "Học thuật" },
      { word: "margin", phonetic: "/ˈmɑːrdʒɪn/", meaning: "biên lợi nhuận / ký quỹ", detail: "(ex.) High volume compensates for a low profit **margin**.", category: "Công việc" },
      { word: "portfolio", phonetic: "/pɔːrtˈfoʊlioʊ/", meaning: "danh mục đầu tư / hồ sơ", detail: "(ex.) Diversify your **portfolio** to reduce risk.", category: "Công việc" },
      { word: "revenue", phonetic: "/ˈrevənuː/", meaning: "doanh thu", detail: "(ex.) Monthly **revenue** grew by twenty percent.", category: "Công việc" },
      { word: "transaction", phonetic: "/trænˈzækʃn/", meaning: "giao dịch", detail: "(ex.) Every **transaction** is logged with a timestamp.", category: "Công việc" },
    ],
  },
  {
    id: "pack_en_ielts",
    lang: "en",
    levelTag: "C1 – C2",
    goalTag: "exam",
    titleVi: "Giáo trình IELTS / Học thuật Chuyên sâu (C1–C2)",
    titleEn: "IELTS & Academic Mastery (C1–C2)",
    subtitleVi: "Từ vựng band 7.0+ dùng trong viết luận và đọc tài liệu",
    subtitleEn: "Band 7.0+ lexicon for essays and research papers",
    sizeLabel: "12 từ · 3 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/en_ielts.json",
    fallbackWords: [
      { word: "ambiguous", phonetic: "/æmˈbɪɡjuəs/", meaning: "mơ hồ, đa nghĩa", detail: "(ex.) Avoid **ambiguous** terms in legal contracts.", category: "Học thuật" },
      { word: "catalyst", phonetic: "/ˈkætəlɪst/", meaning: "chất xúc tác, động lực thúc đẩy", detail: "(ex.) AI acted as a **catalyst** for rapid innovation.", category: "Học thuật" },
      { word: "deteriorate", phonetic: "/dɪˈtɪriəreɪt/", meaning: "xấu đi, suy thoái", detail: "(ex.) Air quality can **deteriorate** without regulation.", category: "Học thuật" },
      { word: "fluctuate", phonetic: "/ˈflʌktʃueɪt/", meaning: "biến động, dao động", detail: "(ex.) Crypto prices **fluctuate** wildly every hour.", category: "Học thuật" },
      { word: "hypothesis", phonetic: "/haɪˈpɑːθəsɪs/", meaning: "giả thuyết", detail: "(ex.) Data analysis confirmed our initial **hypothesis**.", category: "Học thuật" },
      { word: "mitigate", phonetic: "/ˈmɪtɪɡeɪt/", meaning: "giảm thiểu, làm dịu bớt", detail: "(ex.) Risk controls help **mitigate** financial losses.", category: "Học thuật" },
      { word: "paradigm", phonetic: "/ˈpærədaɪm/", meaning: "mô hình, hệ tư tưởng chuẩn", detail: "(ex.) Cloud computing created a new **paradigm**.", category: "Học thuật" },
      { word: "predominant", phonetic: "/prɪˈdɑːmɪnənt/", meaning: "chiếm ưu thế, nổi trội", detail: "(ex.) Mobile traffic is now **predominant** globally.", category: "Học thuật" },
      { word: "scrutinize", phonetic: "/ˈskruːtənaɪz/", meaning: "xem xét kỹ lưỡng", detail: "(ex.) Auditors **scrutinize** every financial statement.", category: "Học thuật" },
      { word: "substantiate", phonetic: "/səbˈstænʃieɪt/", meaning: "chứng minh bằng bằng chứng", detail: "(ex.) Please **substantiate** your claim with real metrics.", category: "Học thuật" },
      { word: "ubiquitous", phonetic: "/juːˈbɪkwɪtəs/", meaning: "có mặt ở khắp nơi", detail: "(ex.) Smartphones have become **ubiquitous** worldwide.", category: "Học thuật" },
      { word: "viable", phonetic: "/ˈvaɪəbl/", meaning: "khả thi, có thể tồn tại", detail: "(ex.) Subscription is a **viable** revenue model.", category: "Học thuật" },
    ],
  },
  {
    id: "pack_ja_n5",
    lang: "ja",
    levelTag: "JLPT N5",
    goalTag: "communication",
    titleVi: "Giáo trình Tiếng Nhật JLPT N5 Cốt lõi",
    titleEn: "Japanese JLPT N5 Core Curriculum",
    subtitleVi: "Từ vựng Kanji + Hiragana + Romaji nhập môn giao tiếp",
    subtitleEn: "Essential beginner Kanji, Hiragana & Romaji",
    sizeLabel: "20 từ · 5 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ja_n5.json",
    fallbackWords: [
      { word: "勉強する", phonetic: "べんきょうする · benkyō suru", meaning: "học tập", detail: "(ex.) 毎日日本語を**勉強する**。(Tôi học tiếng Nhật mỗi ngày.)", category: "Học thuật" },
      { word: "食べる", phonetic: "たべる · taberu", meaning: "ăn", detail: "(ex.) 朝ごはんを**食べる**。(Ăn bữa sáng.)", category: "Cơ bản" },
      { word: "飲む", phonetic: "のむ · nomu", meaning: "uống", detail: "(ex.) コーヒーを**飲む**。(Uống cà phê.)", category: "Cơ bản" },
      { word: "行く", phonetic: "いく · iku", meaning: "đi", detail: "(ex.) 明日東京へ**行く**。(Ngày mai đi Tokyo.)", category: "Cơ bản" },
      { word: "来る", phonetic: "くる · kuru", meaning: "đến", detail: "(ex.) 友達が家に**来る**。(Bạn đến nhà chơi.)", category: "Cơ bản" },
      { word: "見る", phonetic: "みる · miru", meaning: "xem, nhìn", detail: "(ex.) 週末に映画を**見る**。(Cuối tuần xem phim.)", category: "Cơ bản" },
      { word: "聞く", phonetic: "きく · kiku", meaning: "nghe / hỏi", detail: "(ex.) 音楽を**聞く**のが好きです。(Tôi thích nghe nhạc.)", category: "Cơ bản" },
      { word: "話す", phonetic: "はなす · hanasu", meaning: "nói chuyện", detail: "(ex.) 日本語で**話す**。(Nói chuyện bằng tiếng Nhật.)", category: "Giao tiếp" },
      { word: "買う", phonetic: "かう · kau", meaning: "mua", detail: "(ex.) 新しいスマホを**買う**。(Mua điện thoại mới.)", category: "Cơ bản" },
      { word: "時間", phonetic: "じかん · jikan", meaning: "thời gian", detail: "(ex.) 今、**時間**がありますか。(Bây giờ bạn có thời gian không?)", category: "Cơ bản" },
      { word: "今日", phonetic: "きょう · kyō", meaning: "hôm nay", detail: "(ex.) **今日**はとてもいい天気です。(Hôm nay thời tiết rất đẹp.)", category: "Cơ bản" },
      { word: "明日", phonetic: "あした · ashita", meaning: "ngày mai", detail: "(ex.) また**明日**会いましょう。(Hẹn gặp lại ngày mai nhé.)", category: "Giao tiếp" },
      { word: "お金", phonetic: "おかね · okane", meaning: "tiền bạc", detail: "(ex.) **お金**を節約する。(Tiết kiệm tiền.)", category: "Cơ bản" },
      { word: "電車", phonetic: "でんしゃ · densha", meaning: "tàu điện", detail: "(ex.) **電車**で駅まで行きます。(Đi tàu điện tới nhà ga.)", category: "Cơ bản" },
      { word: "新しい", phonetic: "あたらしい · atarashii", meaning: "mới", detail: "(ex.) **新しい**アプリを使う。(Dùng ứng dụng mới.)", category: "Cơ bản" },
      { word: "美味しい", phonetic: "おいしい · oishii", meaning: "ngon", detail: "(ex.) このラーメンはとても**美味しい**。(Món ramen này rất ngon.)", category: "Giao tiếp" },
      { word: "大切", phonetic: "たいせつ · taisetsu", meaning: "quan trọng, quý giá", detail: "(ex.) 健康が一番**大切**です。(Sức khỏe là quan trọng nhất.)", category: "Cơ bản" },
      { word: "約束", phonetic: "やくそく · yakusoku", meaning: "lời hứa, cuộc hẹn", detail: "(ex.) **約束**の時間を守る。(Giữ đúng giờ hẹn.)", category: "Giao tiếp" },
      { word: "ありがとう", phonetic: "arigatō", meaning: "cảm ơn", detail: "(ex.) いつも手伝ってくれて**ありがとう**。(Cảm ơn vì luôn giúp đỡ.)", category: "Giao tiếp" },
      { word: "頑張る", phonetic: "がんばる · ganbaru", meaning: "cố gắng, nỗ lực", detail: "(ex.) 目標に向かって**頑張る**。(Cố gắng hướng tới mục tiêu.)", category: "Giao tiếp" },
    ],
  },
  {
    id: "pack_ja_n3_work",
    lang: "ja",
    levelTag: "JLPT N4 – N3",
    goalTag: "work",
    titleVi: "Giáo trình Tiếng Nhật Công sở & JLPT N4–N3",
    titleEn: "Japanese Workplace & JLPT N4–N3",
    subtitleVi: "Từ vựng công ty, họp hành, báo cáo và xử lý công việc",
    subtitleEn: "Office communication, meetings & reporting",
    sizeLabel: "12 từ · 4 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ja_n3_work.json",
    fallbackWords: [
      { word: "仕事", phonetic: "しごと · shigoto", meaning: "công việc", detail: "(ex.) **仕事**が忙しいです。(Công việc đang bận rộn.)", category: "Công việc" },
      { word: "会社", phonetic: "かいしゃ · kaisha", meaning: "công ty", detail: "(ex.) 朝八時に**会社**へ行きます。(8 giờ sáng đi đến công ty.)", category: "Công việc" },
      { word: "会議", phonetic: "かいぎ · kaigi", meaning: "cuộc họp", detail: "(ex.) 午後から重要な**会議**があります。(Từ chiều có cuộc họp quan trọng.)", category: "Công việc" },
      { word: "準備", phonetic: "じゅんび · junbi", meaning: "chuẩn bị", detail: "(ex.) 資料の**準備**をする。(Chuẩn bị tài liệu.)", category: "Công việc" },
      { word: "確認", phonetic: "かくにん · kakunin", meaning: "xác nhận, kiểm tra", detail: "(ex.) 内容をもう一度**確認**してください。(Vui lòng kiểm tra lại nội dung.)", category: "Công việc" },
      { word: "連絡", phonetic: "れんらく · renraku", meaning: "liên lạc, báo tin", detail: "(ex.) 後でメールで**連絡**します。(Tôi sẽ liên lạc qua email sau.)", category: "Công việc" },
      { word: "報告", phonetic: "ほうこく · hōkoku", meaning: "báo cáo", detail: "(ex.) 上司に結果を**報告**する。(Báo cáo kết quả cho cấp trên.)", category: "Công việc" },
      { word: "経験", phonetic: "けいけん · keiken", meaning: "kinh nghiệm", detail: "(ex.) いい**経験**になりました。(Đã trở thành một kinh nghiệm quý.)", category: "Học thuật" },
      { word: "必要", phonetic: "ひつよう · hitsuyō", meaning: "cần thiết", detail: "(ex.) パスポートが**必要**です。(Cần có hộ chiếu.)", category: "Cơ bản" },
      { word: "問題", phonetic: "もんだい · mondai", meaning: "vấn đề, câu hỏi", detail: "(ex.) 全く**問題**ありません。(Hoàn toàn không có vấn đề gì.)", category: "Công việc" },
      { word: "解決", phonetic: "かいけつ · kaiketsu", meaning: "giải quyết", detail: "(ex.) トラブルを早く**解決**する。(Giải quyết sự cố nhanh chóng.)", category: "Công việc" },
      { word: "成功", phonetic: "せいこう · seikō", meaning: "thành công", detail: "(ex.) プロジェクトが**成功**した。(Dự án đã thành công.)", category: "Công việc" },
    ],
  },
  {
    id: "pack_ko_topik1",
    lang: "ko",
    levelTag: "TOPIK I (Cấp 1–2)",
    goalTag: "communication",
    titleVi: "Giáo trình Tiếng Hàn TOPIK I & Giao tiếp",
    titleEn: "Korean TOPIK I & Everyday Speech",
    subtitleVi: "Từ vựng sinh hoạt, chào hỏi và mẫu câu thông dụng",
    subtitleEn: "Daily greetings, shopping & essential verbs",
    sizeLabel: "15 từ · 4 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ko_topik1.json",
    fallbackWords: [
      { word: "감사합니다", phonetic: "gamsahamnida", meaning: "cảm ơn (trang trọng)", detail: "(ex.) 도와주셔서 정말 **감사합니다**。(Chân thành cảm ơn vì đã giúp đỡ.)", category: "Giao tiếp" },
      { word: "죄송합니다", phonetic: "joesonghamnida", meaning: "xin lỗi (trang trọng)", detail: "(ex.) 늦어서 정말 **죄송합니다**。(Thành thật xin lỗi vì đã đến muộn.)", category: "Giao tiếp" },
      { word: "공부하다", phonetic: "gongbuhada", meaning: "học tập", detail: "(ex.) 매일 한국어를 **공부하다**。(Học tiếng Hàn mỗi ngày.)", category: "Học thuật" },
      { word: "노력하다", phonetic: "noryeokhada", meaning: "nỗ lực, cố gắng", detail: "(ex.) 꿈을 위해 열심히 **노력하다**。(Nỗ lực hết mình vì ước mơ.)", category: "Cơ bản" },
      { word: "약속", phonetic: "yaksok", meaning: "cuộc hẹn, lời hứa", detail: "(ex.) 오늘 저녁에 친구와 **약속**이 있어요。(Tối nay tôi có hẹn với bạn.)", category: "Giao tiếp" },
      { word: "시간", phonetic: "sigan", meaning: "thời gian", detail: "(ex.) 주말에 **시간**이 있을 때 만나요。(Cuối tuần khi có thời gian thì gặp nhau nhé.)", category: "Cơ bản" },
      { word: "중요하다", phonetic: "jungyohada", meaning: "quan trọng", detail: "(ex.) 안전이 가장 **중요하다**。(An toàn là quan trọng nhất.)", category: "Cơ bản" },
      { word: "필요하다", phonetic: "piryohada", meaning: "cần thiết", detail: "(ex.) 지금 도움이 **필요하다**。(Bây giờ tôi cần sự giúp đỡ.)", category: "Cơ bản" },
      { word: "이해하다", phonetic: "ihaehada", meaning: "hiểu, thông cảm", detail: "(ex.) 설명을 듣고 잘 **이해하다**。(Nghe giải thích và hiểu rõ.)", category: "Giao tiếp" },
      { word: "봉사 활동", phonetic: "bongsa hwaldong", meaning: "hoạt động tình nguyện", detail: "(ex.) 주말마다 **봉사 활동**에 참여해요。(Mỗi cuối tuần tôi tham gia hoạt động tình nguyện.)", category: "Giao tiếp" },
      { word: "행복하다", phonetic: "haengbokhada", meaning: "hạnh phúc", detail: "(ex.) 가족과 함께 있어서 **행복하다**。(Hạnh phúc vì được ở bên gia đình.)", category: "Giao tiếp" },
      { word: "건강", phonetic: "geongang", meaning: "sức khỏe", detail: "(ex.) 항상 **건강**을 잘 챙기세요。(Luôn chăm sóc tốt sức khỏe nhé.)", category: "Giao tiếp" },
      { word: "도착하다", phonetic: "dochakhada", meaning: "đến nơi", detail: "(ex.) 공항에 무사히 **도착하다**。(Đã đến sân bay an toàn.)", category: "Cơ bản" },
      { word: "시작하다", phonetic: "sijakhada", meaning: "bắt đầu", detail: "(ex.) 지금 바로 **시작하다**。(Bắt đầu ngay bây giờ.)", category: "Cơ bản" },
      { word: "기회", phonetic: "gihoe", meaning: "cơ hội", detail: "(ex.) 좋은 **기회**를 놓치지 마세요。(Đừng bỏ lỡ cơ hội tốt.)", category: "Cơ bản" },
    ],
  },
  {
    id: "pack_ko_topik2",
    lang: "ko",
    levelTag: "TOPIK II (Cấp 3–6)",
    goalTag: "work",
    titleVi: "Giáo trình Tiếng Hàn Công sở & TOPIK II",
    titleEn: "Korean Business & TOPIK II Track",
    subtitleVi: "Từ vựng họp hành, xác nhận giao dịch, kế hoạch và phát triển",
    subtitleEn: "Corporate meetings, verification & strategy",
    sizeLabel: "10 từ · 3 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/ko_topik2.json",
    fallbackWords: [
      { word: "회사", phonetic: "hoesa", meaning: "công ty", detail: "(ex.) 우리 **회사**는 서울에 있습니다。(Công ty chúng tôi ở Seoul.)", category: "Công việc" },
      { word: "회의", phonetic: "hoeui", meaning: "cuộc họp", detail: "(ex.) 오전 열 시에 중요한 **회의**가 있어요。(10 giờ sáng có cuộc họp quan trọng.)", category: "Công việc" },
      { word: "준비하다", phonetic: "junbihada", meaning: "chuẩn bị", detail: "(ex.) 내일 발표를 **준비하다**。(Chuẩn bị cho bài thuyết trình ngày mai.)", category: "Công việc" },
      { word: "결정하다", phonetic: "gyeoljeonghada", meaning: "quyết định", detail: "(ex.) 신중하게 생각하고 **결정하다**。(Suy nghĩ cẩn trọng rồi quyết định.)", category: "Công việc" },
      { word: "확인하다", phonetic: "hwaginhada", meaning: "xác nhận, kiểm tra", detail: "(ex.) 입금 내역을 다시 **확인하다**。(Kiểm tra lại lịch sử chuyển khoản.)", category: "Công việc" },
      { word: "성공하다", phonetic: "seonggonghada", meaning: "thành công", detail: "(ex.) 새로운 사업이 크게 **성공하다**。(Dự án mới thành công lớn.)", category: "Công việc" },
      { word: "경험", phonetic: "gyeongheom", meaning: "kinh nghiệm, trải nghiệm", detail: "(ex.) 아주 값진 **경험**을 했습니다。(Tôi đã có một trải nghiệm rất quý giá.)", category: "Học thuật" },
      { word: "목표", phonetic: "mokpyo", meaning: "mục tiêu", detail: "(ex.) 올해의 **목표**를 달성하다。(Đạt được mục tiêu của năm nay.)", category: "Công việc" },
      { word: "방법", phonetic: "bangbeop", meaning: "phương pháp, cách thức", detail: "(ex.) 더 효율적인 **방법**을 찾다。(Tìm phương pháp hiệu quả hơn.)", category: "Học thuật" },
      { word: "발전하다", phonetic: "baljeonhada", meaning: "phát triển", detail: "(ex.) 기술이 빠르게 **발전하다**。(Công nghệ phát triển nhanh chóng.)", category: "Học thuật" },
    ],
  },
  {
    id: "pack_zh_hsk1",
    lang: "zh",
    levelTag: "HSK 1 – 2",
    goalTag: "communication",
    titleVi: "Giáo trình Tiếng Trung HSK 1–2 Thiết yếu",
    titleEn: "Chinese HSK 1–2 Core Curriculum",
    subtitleVi: "Chữ Hán giản thể + Pinyin có thanh điệu giao tiếp cơ bản",
    subtitleEn: "Simplified Hanzi & Pinyin for everyday basics",
    sizeLabel: "15 từ · 4 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/zh_hsk1.json",
    fallbackWords: [
      { word: "学习", phonetic: "xuéxí", meaning: "học tập", detail: "(ex.) 我每天都在**学习**中文。(Ngày nào tôi cũng học tiếng Trung.)", category: "Học thuật" },
      { word: "坚持", phonetic: "jiānchí", meaning: "kiên trì", detail: "(ex.) **坚持**就是胜利。(Kiên trì chính là thắng lợi.)", category: "Cơ bản" },
      { word: "时间", phonetic: "shíjiān", meaning: "thời gian", detail: "(ex.) **时间**就是金钱。(Thời gian chính là tiền bạc.)", category: "Cơ bản" },
      { word: "重要", phonetic: "zhòngyào", meaning: "quan trọng", detail: "(ex.) 这个决定非常**重要**。(Quyết định này vô cùng quan trọng.)", category: "Cơ bản" },
      { word: "努力", phonetic: "nǔlì", meaning: "nỗ lực, chăm chỉ", detail: "(ex.) 只要**努力**，就一定能做到。(Chỉ cần nỗ lực thì nhất định làm được.)", category: "Cơ bản" },
      { word: "问题", phonetic: "wèntí", meaning: "vấn đề, câu hỏi", detail: "(ex.) 没**问题**，交给我吧。(Không thành vấn đề, cứ giao cho tôi.)", category: "Giao tiếp" },
      { word: "帮助", phonetic: "bāngzhù", meaning: "giúp đỡ", detail: "(ex.) 谢谢你的**帮助**。(Cảm ơn sự giúp đỡ của bạn.)", category: "Giao tiếp" },
      { word: "明白", phonetic: "míngbai", meaning: "hiểu rõ", detail: "(ex.) 我完全**明白**你的意思。(Tôi hoàn toàn hiểu ý của bạn.)", category: "Giao tiếp" },
      { word: "开始", phonetic: "kāishǐ", meaning: "bắt đầu", detail: "(ex.) 会议马上就要**开始**了。(Cuộc họp sắp sửa bắt đầu rồi.)", category: "Công việc" },
      { word: "安全", phonetic: "ānquán", meaning: "an toàn", detail: "(ex.) 注意**安全**是最重要的。(Chú ý an toàn là điều quan trọng nhất.)", category: "Cơ bản" },
      { word: "方便", phonetic: "fāngbiàn", meaning: "thuận tiện, tiện lợi", detail: "(ex.) 手机支付非常**方便**。(Thanh toán qua điện thoại rất tiện lợi.)", category: "Cơ bản" },
      { word: "相信", phonetic: "xiāngxìn", meaning: "tin tưởng", detail: "(ex.) 我**相信**你一定可以。(Tôi tin tưởng bạn nhất định làm được.)", category: "Giao tiếp" },
      { word: "选择", phonetic: "xuǎnzé", meaning: "lựa chọn", detail: "(ex.) 做出正确的**选择**。(Đưa ra sự lựa chọn đúng đắn.)", category: "Cơ bản" },
      { word: "谢谢", phonetic: "xièxie", meaning: "cảm ơn", detail: "(ex.) 非常**谢谢**你的支持。(Vô cùng cảm ơn sự ủng hộ của bạn.)", category: "Giao tiếp" },
      { word: "加油", phonetic: "jiāyóu", meaning: "cố lên", detail: "(ex.) 今天的任务也要**加油**哦！(Nhiệm vụ hôm nay cũng phải cố lên nhé!)", category: "Giao tiếp" },
    ],
  },
  {
    id: "pack_zh_hsk3_biz",
    lang: "zh",
    levelTag: "HSK 3 – 6",
    goalTag: "work",
    titleVi: "Giáo trình Tiếng Trung Thương mại & HSK 3–4",
    titleEn: "Chinese Business & HSK 3–4 Track",
    subtitleVi: "Từ vựng công việc, xác nhận đơn hàng, kinh tế và hiệu suất",
    subtitleEn: "Business operations, order confirmation & economics",
    sizeLabel: "10 từ · 3 KB",
    remoteUrl: "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs/zh_hsk3_biz.json",
    fallbackWords: [
      { word: "工作", phonetic: "gōngzuò", meaning: "công việc, làm việc", detail: "(ex.) 他在一家科技公司**工作**。(Anh ấy làm việc tại một công ty công nghệ.)", category: "Công việc" },
      { word: "准备", phonetic: "zhǔnbèi", meaning: "chuẩn bị", detail: "(ex.) 我们已经**准备**好了。(Chúng tôi đã chuẩn bị xong rồi.)", category: "Công việc" },
      { word: "成功", phonetic: "chénggōng", meaning: "thành công", detail: "(ex.) 祝你**成功**！(Chúc bạn thành công!)", category: "Giao tiếp" },
      { word: "机会", phonetic: "jīhuì", meaning: "cơ hội", detail: "(ex.) 这是一个很好的**机会**。(Đây là một cơ hội rất tốt.)", category: "Công việc" },
      { word: "完成", phonetic: "wánchéng", meaning: "hoàn thành", detail: "(ex.) 按时**完成**任务。(Hoàn thành nhiệm vụ đúng hạn.)", category: "Công việc" },
      { word: "确认", phonetic: "quèrèn", meaning: "xác nhận", detail: "(ex.) 请再次**确认**订单信息。(Vui lòng xác nhận lại thông tin đơn hàng.)", category: "Công việc" },
      { word: "经济", phonetic: "jīngjì", meaning: "kinh tế", detail: "(ex.) 近年来**经济**发展很快。(Những năm gần đây kinh tế phát triển rất nhanh.)", category: "Học thuật" },
      { word: "目标", phonetic: "mùbiāo", meaning: "mục tiêu", detail: "(ex.) 设定清晰的**目标**。(Đặt ra mục tiêu rõ ràng.)", category: "Công việc" },
      { word: "效率", phonetic: "xiàolǜ", meaning: "hiệu suất, hiệu quả", detail: "(ex.) 提高工作**效率**。(Nâng cao hiệu suất công việc.)", category: "Công việc" },
      { word: "经验", phonetic: "jīngyàn", meaning: "kinh nghiệm", detail: "(ex.) 积累宝贵的**经验**。(Tích lũy kinh nghiệm quý báu.)", category: "Học thuật" },
    ],
  },
];

// Tải dữ liệu gói từ xa (ưu tiên JSON từ GitHub, tự động fallback nếu offline/chưa đẩy file packs/)
export async function fetchPackItemsFromRemote(
  pack: LanguagePackMeta
): Promise<{ items: RemotePackItem[]; source: "remote" | "cached_bundle" }> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(pack.remoteUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const json = await res.json();
      const rawList = Array.isArray(json) ? json : json?.words;
      if (Array.isArray(rawList) && rawList.length > 0) {
        const cleaned: RemotePackItem[] = rawList
          .filter((x: any) => x && x.word && x.meaning)
          .map((x: any) => ({
            word: String(x.word).trim(),
            phonetic: String(x.phonetic || "").trim(),
            meaning: String(x.meaning).trim(),
            detail: String(x.detail || `(tv.) ${x.meaning}`).trim(),
            category: String(x.category || "Cơ bản").trim(),
          }));
        if (cleaned.length > 0) {
          return { items: cleaned, source: "remote" };
        }
      }
    }
  } catch {
    // Fallback sang dữ liệu tích hợp sẵn
  }
  return { items: pack.fallbackWords, source: "cached_bundle" };
}