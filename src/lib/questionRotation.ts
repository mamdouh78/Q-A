import type { StudyQuestion } from '../types';

const STORAGE_KEY = 'alidrisi_seen_questions_v1';
const MAX_STORED_IDS_PER_SCOPE = 2500;

type SeenStore = Record<string, Record<string, number>>;

function loadStore(): SeenStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as SeenStore;
  } catch {
    return {};
  }
}

function saveStore(store: SeenStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getRotationScopeKey(studentId?: string | null, bucket = 'global'): string {
  const cleanStudent = studentId && studentId.trim() ? studentId.trim() : 'default';
  return `${cleanStudent}::${bucket}`;
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Normalize Arabic/English question text to detect duplicate questions across banks.
 */
export function normalizeQuestionText(text: string): string {
  return (text || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Arabic diacritics & tatweel
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9]/g, '')
    .toLowerCase();
}

/**
 * Deduplicates questions while preserving priority order (earlier entries win).
 */
export function dedupeQuestions(questions: StudyQuestion[]): StudyQuestion[] {
  const seenIds = new Set<string>();
  const seenPrompts = new Set<string>();
  const result: StudyQuestion[] = [];

  for (const q of questions) {
    if (!q || typeof q.id !== 'string' || !q.prompt) continue;
    if (seenIds.has(q.id)) continue;
    const promptKey = `${q.gradeId}|${q.subjectId}|${normalizeQuestionText(q.prompt)}`;
    if (seenPrompts.has(promptKey)) continue;
    seenIds.add(q.id);
    seenPrompts.add(promptKey);
    result.push(q);
  }

  return result;
}

export function getSeenMap(scopeKey: string): Record<string, number> {
  const store = loadStore();
  const bucket = store[scopeKey];
  if (!bucket || typeof bucket !== 'object') return {};
  return bucket;
}

export function markQuestionsSeen(ids: string[], scopeKey: string): void {
  if (!ids.length) return;
  const store = loadStore();
  const now = Date.now();
  const existing = store[scopeKey] && typeof store[scopeKey] === 'object' ? { ...store[scopeKey] } : {};

  ids.forEach((id, idx) => {
    if (id) existing[id] = now + idx;
  });

  // Trim oldest entries if storage gets very large
  const entries = Object.entries(existing);
  if (entries.length > MAX_STORED_IDS_PER_SCOPE) {
    entries.sort((a, b) => b[1] - a[1]);
    store[scopeKey] = Object.fromEntries(entries.slice(0, MAX_STORED_IDS_PER_SCOPE));
  } else {
    store[scopeKey] = existing;
  }

  saveStore(store);
}

export function resetSeenHistory(scopeKey: string, matchingPrefix?: string): void {
  const store = loadStore();
  if (matchingPrefix) {
    Object.keys(store).forEach((k) => {
      if (k === scopeKey || k.startsWith(matchingPrefix)) {
        delete store[k];
      }
    });
  } else {
    delete store[scopeKey];
  }
  saveStore(store);
}

export function getFreshnessStats(
  pool: StudyQuestion[],
  scopeKey: string,
): { total: number; unseen: number; seen: number } {
  if (pool.length === 0) return { total: 0, unseen: 0, seen: 0 };
  const seenMap = getSeenMap(scopeKey);
  let unseen = 0;
  for (const q of pool) {
    if (!seenMap[q.id]) unseen += 1;
  }
  return { total: pool.length, unseen, seen: pool.length - unseen };
}

/**
 * Orders a question pool so UNSEEN questions always come first (shuffled),
 * followed by previously seen questions ordered from LEAST-RECENTLY seen to most-recently seen.
 * This prevents repeating the same batch on consecutive quizzes/exams.
 */
export function orderFreshFirst<T extends { id: string }>(pool: T[], scopeKey: string): T[] {
  if (pool.length <= 1) return [...pool];
  const seenMap = getSeenMap(scopeKey);
  const unseen: T[] = [];
  const seen: T[] = [];

  for (const item of pool) {
    if (seenMap[item.id]) seen.push(item);
    else unseen.push(item);
  }

  // Slight randomization within recency groups so repeated cycles feel different too
  const shuffledUnseen = shuffleArray(unseen);
  const sortedSeen = shuffleArray(seen).sort((a, b) => (seenMap[a.id] || 0) - (seenMap[b.id] || 0));

  return [...shuffledUnseen, ...sortedSeen];
}

/**
 * Picks up to `count` items prioritizing unseen items first, then least-recently seen.
 * Optionally marks the picked items as seen immediately.
 */
export function pickFreshQuestions<T extends { id: string }>(
  pool: T[],
  count: number,
  scopeKey: string,
  markAsSeen = true,
): T[] {
  const ordered = orderFreshFirst(pool, scopeKey);
  const picked = ordered.slice(0, Math.min(count, ordered.length));
  if (markAsSeen && picked.length > 0) {
    markQuestionsSeen(
      picked.map((item) => item.id),
      scopeKey,
    );
  }
  return picked;
}

const FIXED_OPTION_PATTERNS = /جميع ما سبق|كل ما سبق|كل مما سبق|لا شيء مما سبق|لا يوجد|أ\s*و\s*ب|ب\s*و\s*ج|الاثنان مع|كلاهما|all of the above|none of the above|both a and b/i;

/**
 * Returns a copy of an MCQ question with shuffled options so students can't memorize A/B/C/D positions.
 * Skips shuffling if any option references other choices ("جميع ما سبق", etc.).
 */
export function shuffleQuestionOptions(q: StudyQuestion): StudyQuestion {
  if (
    q.type !== 'mcq' ||
    !Array.isArray(q.options) ||
    q.options.length < 2 ||
    typeof q.correctOptionIndex !== 'number' ||
    q.correctOptionIndex < 0 ||
    q.correctOptionIndex >= q.options.length
  ) {
    return q;
  }

  if (q.options.some((opt) => FIXED_OPTION_PATTERNS.test(opt))) {
    return q;
  }

  const tagged = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctOptionIndex }));
  const mixed = shuffleArray(tagged);
  const newCorrectIdx = mixed.findIndex((item) => item.isCorrect);

  return {
    ...q,
    options: mixed.map((item) => item.text),
    correctOptionIndex: newCorrectIdx >= 0 ? newCorrectIdx : q.correctOptionIndex,
  };
}
