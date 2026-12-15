import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  LangCode,
  RemotePackItem,
  VocabItem,
} from "./languagePacks";

const DB_NAME = "vocablock_v2.db";
const WEB_FALLBACK_KEY = "@vocablock_sqlite_web_v2";

let sqliteDb: any = null;
let webMemoryCache: VocabItem[] | null = null;

function mapRowToVocab(row: any): VocabItem {
  return {
    id: String(row.id),
    lang: (row.lang || "en") as LangCode,
    levelId: String(row.level_id || row.levelId || ""),
    packId: String(row.pack_id || row.packId || "custom"),
    word: String(row.word || ""),
    phonetic: String(row.phonetic || ""),
    meaning: String(row.meaning || ""),
    detail: String(row.detail || ""),
    category: String(row.category || "Cơ bản"),
    learned: Boolean(row.learned),
    createdAt: Number(row.created_at ?? row.createdAt ?? Date.now()),
    srsLevel: Number(row.srs_level ?? row.srsLevel ?? 0),
    nextReviewAt: Number(row.next_review_at ?? row.nextReviewAt ?? Date.now()),
  };
}

async function saveWebCache(items: VocabItem[]) {
  webMemoryCache = items;
  await AsyncStorage.setItem(WEB_FALLBACK_KEY, JSON.stringify(items));
}

export async function initDatabase(): Promise<void> {
  if (Platform.OS === "web") {
    if (webMemoryCache) return;
    const raw = await AsyncStorage.getItem(WEB_FALLBACK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        webMemoryCache = parsed.map(mapRowToVocab);
        return;
      }
    }
    webMemoryCache = [];
    return;
  }

  if (sqliteDb) return;
  const SQLite = require("expo-sqlite");
  sqliteDb = await SQLite.openDatabaseAsync(DB_NAME);

  await sqliteDb.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS vocab (
      id TEXT PRIMARY KEY NOT NULL,
      lang TEXT NOT NULL DEFAULT 'en',
      level_id TEXT NOT NULL DEFAULT '',
      pack_id TEXT NOT NULL DEFAULT 'custom',
      word TEXT NOT NULL,
      phonetic TEXT NOT NULL DEFAULT '',
      meaning TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Cơ bản',
      learned INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      srs_level INTEGER NOT NULL DEFAULT 0,
      next_review_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_vocab_lang ON vocab(lang);
    CREATE INDEX IF NOT EXISTS idx_vocab_level ON vocab(level_id);
    CREATE INDEX IF NOT EXISTS idx_vocab_pack ON vocab(pack_id);
  `);

  // Bổ sung cột level_id nếu nâng cấp từ bản cũ
  try {
    await sqliteDb.execAsync(
      "ALTER TABLE vocab ADD COLUMN level_id TEXT NOT NULL DEFAULT '';"
    );
  } catch {}
}

export async function getWordsByLang(lang: LangCode): Promise<VocabItem[]> {
  await initDatabase();
  if (Platform.OS === "web") {
    return (webMemoryCache || [])
      .filter((w) => w.lang === lang)
      .sort((a, b) => b.createdAt - a.createdAt);
  }

  const rows = await sqliteDb.getAllAsync(
    "SELECT * FROM vocab WHERE lang = ? ORDER BY created_at DESC;",
    [lang]
  );
  return rows.map(mapRowToVocab);
}

export async function getLanguageCounts(): Promise<Record<LangCode, number>> {
  await initDatabase();
  const base: Record<LangCode, number> = { en: 0, ja: 0, ko: 0, zh: 0 };

  if (Platform.OS === "web") {
    for (const item of webMemoryCache || []) {
      if (base[item.lang] !== undefined) base[item.lang] += 1;
    }
    return base;
  }

  const rows = await sqliteDb.getAllAsync(
    "SELECT lang, COUNT(*) as cnt FROM vocab GROUP BY lang;"
  );
  for (const r of rows) {
    const code = r.lang as LangCode;
    if (base[code] !== undefined) base[code] = Number(r.cnt);
  }
  return base;
}

export async function getInstalledPackIds(): Promise<string[]> {
  await initDatabase();
  if (Platform.OS === "web") {
    const set = new Set<string>();
    for (const item of webMemoryCache || []) {
      set.add(item.packId);
    }
    return Array.from(set);
  }

  const rows = await sqliteDb.getAllAsync(
    "SELECT DISTINCT pack_id FROM vocab;"
  );
  return rows.map((r: any) => String(r.pack_id));
}

export async function getCustomWordCount(): Promise<number> {
  await initDatabase();
  if (Platform.OS === "web") {
    return (webMemoryCache || []).filter((w) => w.packId === "custom").length;
  }
  const row = await sqliteDb.getFirstAsync(
    "SELECT COUNT(*) as cnt FROM vocab WHERE pack_id = 'custom';"
  );
  return Number(row?.cnt || 0);
}

export async function insertVocabItems(items: VocabItem[]): Promise<void> {
  if (items.length === 0) return;
  await initDatabase();

  if (Platform.OS === "web") {
    const map = new Map<string, VocabItem>();
    for (const existing of webMemoryCache || []) map.set(existing.id, existing);
    for (const item of items) map.set(item.id, item);
    await saveWebCache(Array.from(map.values()));
    return;
  }

  await sqliteDb.withTransactionAsync(async () => {
    for (const item of items) {
      await sqliteDb.runAsync(
        `INSERT OR REPLACE INTO vocab
         (id, lang, level_id, pack_id, word, phonetic, meaning, detail, category, learned, created_at, srs_level, next_review_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          item.id,
          item.lang,
          item.levelId || "",
          item.packId,
          item.word,
          item.phonetic,
          item.meaning,
          item.detail,
          item.category,
          item.learned ? 1 : 0,
          item.createdAt,
          item.srsLevel,
          item.nextReviewAt,
        ]
      );
    }
  });
}

export async function installLanguagePack(
  packId: string,
  lang: LangCode,
  levelId: string,
  rawItems: RemotePackItem[]
): Promise<number> {
  await initDatabase();
  const existingWords = await getWordsByLang(lang);
  const existingSet = new Set(
    existingWords.map((w) => w.word.trim().toLowerCase())
  );

  const now = Date.now();
  const toInsert: VocabItem[] = [];

  rawItems.forEach((raw, idx) => {
    const cleanWord = raw.word.trim();
    if (!cleanWord || existingSet.has(cleanWord.toLowerCase())) return;
    existingSet.add(cleanWord.toLowerCase());

    toInsert.push({
      id: `${packId}_${now}_${idx}`,
      lang,
      levelId,
      packId,
      word: cleanWord,
      phonetic: (raw.phonetic || "").trim(),
      meaning: raw.meaning.trim(),
      detail: (raw.detail || `(tv.) ${raw.meaning}`).trim(),
      category: (raw.category || "Cơ bản").trim(),
      learned: false,
      createdAt: now + idx,
      srsLevel: 0,
      nextReviewAt: now,
    });
  });

  if (toInsert.length > 0) {
    await insertVocabItems(toInsert);
  }
  return toInsert.length;
}

export async function removeLanguagePack(packId: string): Promise<void> {
  await initDatabase();
  if (Platform.OS === "web") {
    const filtered = (webMemoryCache || []).filter((w) => w.packId !== packId);
    await saveWebCache(filtered);
    return;
  }
  await sqliteDb.runAsync("DELETE FROM vocab WHERE pack_id = ?;", [packId]);
}

export async function toggleWordLearnedInDb(
  id: string,
  nextLearned: boolean
): Promise<void> {
  await initDatabase();
  if (Platform.OS === "web") {
    const next = (webMemoryCache || []).map((w) =>
      w.id === id ? { ...w, learned: nextLearned } : w
    );
    await saveWebCache(next);
    return;
  }

  await sqliteDb.runAsync("UPDATE vocab SET learned = ? WHERE id = ?;", [
    nextLearned ? 1 : 0,
    id,
  ]);
}

export async function deleteWordFromDb(id: string): Promise<void> {
  await initDatabase();
  if (Platform.OS === "web") {
    const next = (webMemoryCache || []).filter((w) => w.id !== id);
    await saveWebCache(next);
    return;
  }
  await sqliteDb.runAsync("DELETE FROM vocab WHERE id = ?;", [id]);
}