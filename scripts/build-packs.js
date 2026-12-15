const fs = require("fs");
const path = require("path");

const PACK_DEFINITIONS = [
  { id: "pack_en_a1_a2", lang: "en", levelId: "en_a1_a2", levelTag: "A1 – A2", goalTag: "communication", titleVi: "Tiếng Anh Sơ cấp (A1–A2)", titleEn: "English Elementary (A1–A2)", subtitleVi: "Từ vựng giao tiếp nền tảng", subtitleEn: "Core elementary vocabulary" },
  { id: "pack_en_b1_b2", lang: "en", levelId: "en_b1_b2", levelTag: "B1 – B2", goalTag: "work", titleVi: "Tiếng Anh Trung cấp & Công việc (B1–B2)", titleEn: "English Intermediate & Work (B1–B2)", subtitleVi: "Từ vựng công sở, tài chính, công nghệ", subtitleEn: "Workplace, finance & tech vocabulary" },
  { id: "pack_en_c1_c2", lang: "en", levelId: "en_c1_c2", levelTag: "C1 – C2", goalTag: "exam", titleVi: "Tiếng Anh Cao cấp & IELTS (C1–C2)", titleEn: "English Advanced & IELTS (C1–C2)", subtitleVi: "Từ vựng học thuật band 7.0+", subtitleEn: "Band 7.0+ academic vocabulary" },
  { id: "pack_ja_n5", lang: "ja", levelId: "ja_n5", levelTag: "JLPT N5", goalTag: "communication", titleVi: "Tiếng Nhật Nhập môn (JLPT N5)", titleEn: "Japanese Beginner (JLPT N5)", subtitleVi: "Từ vựng Kanji + Hiragana + Romaji N5", subtitleEn: "JLPT N5 vocabulary" },
  { id: "pack_ja_n4_n3", lang: "ja", levelId: "ja_n4_n3", levelTag: "JLPT N4 – N3", goalTag: "work", titleVi: "Tiếng Nhật Trung cấp & Công sở (N4–N3)", titleEn: "Japanese Intermediate (JLPT N4–N3)", subtitleVi: "Từ vựng đời sống & văn phòng", subtitleEn: "Daily & office Japanese vocabulary" },
  { id: "pack_ja_n2_n1", lang: "ja", levelId: "ja_n2_n1", levelTag: "JLPT N2 – N1", goalTag: "academic", titleVi: "Tiếng Nhật Cao cấp (JLPT N2–N1)", titleEn: "Japanese Advanced (JLPT N2–N1)", subtitleVi: "Từ vựng thương mại, báo chí & kính ngữ", subtitleEn: "Advanced business & media Japanese" },
  { id: "pack_ko_topik1", lang: "ko", levelId: "ko_topik1", levelTag: "TOPIK I (1–2)", goalTag: "communication", titleVi: "Tiếng Hàn Sơ cấp (TOPIK I)", titleEn: "Korean Beginner (TOPIK I)", subtitleVi: "Từ vựng giao tiếp sinh hoạt TOPIK 1–2", subtitleEn: "TOPIK I vocabulary" },
  { id: "pack_ko_topik2_mid", lang: "ko", levelId: "ko_topik2_mid", levelTag: "TOPIK II (3–4)", goalTag: "work", titleVi: "Tiếng Hàn Trung cấp (TOPIK II 3–4)", titleEn: "Korean Intermediate (TOPIK II 3–4)", subtitleVi: "Từ vựng công sở, du học và xã hội", subtitleEn: "Workplace & social Korean" },
  { id: "pack_ko_topik2_high", lang: "ko", levelId: "ko_topik2_high", levelTag: "TOPIK II (5–6)", goalTag: "academic", titleVi: "Tiếng Hàn Cao cấp (TOPIK II 5–6)", titleEn: "Korean Advanced (TOPIK II 5–6)", subtitleVi: "Từ vựng chuyên ngành & học thuật", subtitleEn: "Specialized & academic Korean" },
  { id: "pack_zh_hsk1_2", lang: "zh", levelId: "zh_hsk1_2", levelTag: "HSK 1 – 2", goalTag: "communication", titleVi: "Tiếng Trung Nhập môn (HSK 1–2)", titleEn: "Chinese Beginner (HSK 1–2)", subtitleVi: "Chữ Hán giản thể + Pinyin HSK 1–2", subtitleEn: "HSK 1–2 vocabulary" },
  { id: "pack_zh_hsk3_4", lang: "zh", levelId: "zh_hsk3_4", levelTag: "HSK 3 – 4", goalTag: "work", titleVi: "Tiếng Trung Thương mại (HSK 3–4)", titleEn: "Chinese Intermediate (HSK 3–4)", subtitleVi: "Từ vựng giao tiếp, đặt hàng và công việc", subtitleEn: "Business & fluent Chinese" },
  { id: "pack_zh_hsk5_6", lang: "zh", levelId: "zh_hsk5_6", levelTag: "HSK 5 – 6", goalTag: "academic", titleVi: "Tiếng Trung Cao cấp (HSK 5–6)", titleEn: "Chinese Advanced (HSK 5–6)", subtitleVi: "Từ vựng chuyên sâu và thành ngữ", subtitleEn: "Advanced Chinese & idioms" },
];

const REPO_RAW_BASE = "https://raw.githubusercontent.com/duongbao14/VocabLock/main/packs";
const rawDir = path.join(__dirname, "..", "raw_vocab");
const outDir = path.join(__dirname, "..", "packs");

if (!fs.existsSync(rawDir)) fs.mkdirSync(rawDir, { recursive: true });
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const catalog = [];

for (const def of PACK_DEFINITIONS) {
  const txtFile = path.join(rawDir, `${def.levelId}.txt`);
  if (!fs.existsSync(txtFile)) {
    fs.writeFileSync(txtFile, "", "utf8");
  }

  const lines = fs
    .readFileSync(txtFile, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const words = lines
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length >= 4) {
        return {
          word: parts[0],
          phonetic: parts[1],
          meaning: parts[2],
          detail: parts[3],
          category: parts[4] || "Cơ bản",
        };
      }
      if (parts.length >= 2) {
        return {
          word: parts[0],
          phonetic: "",
          meaning: parts[1],
          detail: parts[2] || `(tv.) ${parts[1]}`,
          category: "Cơ bản",
        };
      }
      return null;
    })
    .filter(Boolean);

  const jsonFileName = `${def.levelId}.json`;
  fs.writeFileSync(
    path.join(outDir, jsonFileName),
    JSON.stringify(words, null, 2),
    "utf8"
  );

  catalog.push({
    ...def,
    wordCount: words.length,
    sizeLabel: `${words.length} từ`,
    remoteUrl: `${REPO_RAW_BASE}/${jsonFileName}`,
  });

  console.log(`✔ ${jsonFileName}: ${words.length} từ`);
}

fs.writeFileSync(
  path.join(outDir, "catalog.json"),
  JSON.stringify(catalog, null, 2),
  "utf8"
);
console.log("Hoàn tất xuất packs/catalog.json!");
