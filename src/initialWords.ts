export type VocabItem = {
  id: string;
  word: string;
  meaning: string;
  detail: string;
  category: string;
  learned: boolean;
  createdAt: number;
};

export const CATEGORIES = ["Cơ bản", "Công việc", "IELTS", "Từ của tôi"];

export const INITIAL_WORDS: VocabItem[] = [
  {
    id: "1",
    word: "close",
    meaning: "đóng",
    detail: "(đg.) Ngừng mở hoặc sử dụng chương trình, cửa sổ hay tập tin.",
    category: "Cơ bản",
    learned: false,
    createdAt: 1,
  },
  {
    id: "2",
    word: "kind",
    meaning: "tử tế",
    detail: "(ex.) It was **kind** of you to help your neighbor.",
    category: "Cơ bản",
    learned: false,
    createdAt: 2,
  },
  {
    id: "3",
    word: "resilient",
    meaning: "kiên cường",
    detail: "(ex.) She remained **resilient** despite the setbacks.",
    category: "IELTS",
    learned: false,
    createdAt: 3,
  },
  {
    id: "4",
    word: "pragmatic",
    meaning: "thực tế",
    detail: "(tt.) Giải quyết vấn đề dựa trên tình huống thực tiễn.",
    category: "IELTS",
    learned: false,
    createdAt: 4,
  },
  {
    id: "5",
    word: "negotiate",
    meaning: "đàm phán",
    detail: "(ex.) We need to **negotiate** better terms with the supplier.",
    category: "Công việc",
    learned: false,
    createdAt: 5,
  },
  {
    id: "6",
    word: "deadline",
    meaning: "hạn chót",
    detail: "(dt.) Thời điểm cuối cùng phải hoàn thành một công việc.",
    category: "Công việc",
    learned: false,
    createdAt: 6,
  },
  {
    id: "7",
    word: "consistent",
    meaning: "nhất quán, kiên trì",
    detail: "(ex.) **Consistent** effort leads to long-term success.",
    category: "IELTS",
    learned: false,
    createdAt: 7,
  },
  {
    id: "8",
    word: "priority",
    meaning: "sự ưu tiên",
    detail: "(ex.) Customer safety is always our top **priority**.",
    category: "Công việc",
    learned: false,
    createdAt: 8,
  },
];