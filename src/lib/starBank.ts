const STAR_BANK_PREFIX = 'alidrisi_star_bank_v1_';

export interface StarBankState {
  bonusStars: number;
  spentRewardStars?: number;
  unlockedIds: string[];
  solvedRiddleDates: string[];
  lastRiddleDate: string;
}

export interface StickerDef {
  id: string;
  title: string;
  subtitle: string;
  cost: number;
  colorClass: string;
  bgClass: string;
  symbol: string;
}

export const STICKER_CATALOG: StickerDef[] = [
  { id: 'crown', title: 'تاج التفوّق', subtitle: 'للمجتهد المتألّق', cost: 10, colorClass: 'text-amber-600', bgClass: 'bg-amber-50 border-amber-200', symbol: '👑' },
  { id: 'math', title: 'عبقري الحساب', subtitle: 'ملك الأرقام والضرب', cost: 15, colorClass: 'text-blue-600', bgClass: 'bg-blue-50 border-blue-200', symbol: '🧮' },
  { id: 'science', title: 'صقر العلوم', subtitle: 'مكتشف أسرار الطبيعة', cost: 20, colorClass: 'text-emerald-600', bgClass: 'bg-emerald-50 border-emerald-200', symbol: '🔬' },
  { id: 'english', title: 'نجم الإنجليزي', subtitle: 'بطل الكلمات والنطق', cost: 25, colorClass: 'text-indigo-600', bgClass: 'bg-indigo-50 border-indigo-200', symbol: '🌍' },
  { id: 'reader', title: 'فارس القراءة', subtitle: 'عاشق الكتب والحكايات', cost: 30, colorClass: 'text-teal-600', bgClass: 'bg-teal-50 border-teal-200', symbol: '📚' },
  { id: 'rocket', title: 'صاروخ السرعة', subtitle: 'الأسرع في التحديات', cost: 40, colorClass: 'text-rose-600', bgClass: 'bg-rose-50 border-rose-200', symbol: '🚀' },
  { id: 'brain', title: 'بطل الألغاز', subtitle: 'صاحب الذكاء اللامع', cost: 50, colorClass: 'text-purple-600', bgClass: 'bg-purple-50 border-purple-200', symbol: '💡' },
  { id: 'heart', title: 'وسام المواظبة', subtitle: 'يذاكر كل يوم بحماس', cost: 60, colorClass: 'text-pink-600', bgClass: 'bg-pink-50 border-pink-200', symbol: '💖' },
  { id: 'cup', title: 'كأس البطولة', subtitle: 'الأول في الاختبارات', cost: 80, colorClass: 'text-yellow-600', bgClass: 'bg-yellow-50 border-yellow-200', symbol: '🏆' },
  { id: 'legend', title: 'أسطورة الإدريسي', subtitle: 'أعلى وسام شرف في المنصة', cost: 120, colorClass: 'text-sky-700', bgClass: 'bg-sky-50 border-sky-200', symbol: '🌟' },
];

export const STAR_BANK_EVENT = 'alidrisi-star-bank-updated';

function getKey(studentId?: string | null): string {
  return `${STAR_BANK_PREFIX}${studentId || 'guest'}`;
}

export function loadStarBank(studentId?: string | null): StarBankState {
  const empty: StarBankState = {
    bonusStars: 0,
    unlockedIds: [],
    solvedRiddleDates: [],
    lastRiddleDate: '',
  };
  try {
    const raw = localStorage.getItem(getKey(studentId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<StarBankState>;
    return {
      bonusStars: Math.max(0, Number(parsed.bonusStars) || 0),
      spentRewardStars: Math.max(0, Number(parsed.spentRewardStars) || 0),
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      solvedRiddleDates: Array.isArray(parsed.solvedRiddleDates) ? parsed.solvedRiddleDates : [],
      lastRiddleDate: typeof parsed.lastRiddleDate === 'string' ? parsed.lastRiddleDate : '',
    };
  } catch {
    return empty;
  }
}

function saveStarBank(studentId: string | null | undefined, state: StarBankState): void {
  try {
    localStorage.setItem(getKey(studentId), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STAR_BANK_EVENT));
  }
}

export function addBonusStars(amount: number, studentId?: string | null): number {
  if (amount <= 0) return loadStarBank(studentId).bonusStars;
  const cur = loadStarBank(studentId);
  const next = { ...cur, bonusStars: cur.bonusStars + Math.round(amount) };
  saveStarBank(studentId, next);
  return next.bonusStars;
}

export function getTotalAvailableStars(masteredCount: number, studentId?: string | null): number {
  const cur = loadStarBank(studentId);
  const earned = cur.bonusStars + Math.max(0, masteredCount) * 2;
  const stickerSpent = cur.unlockedIds.reduce((sum, id) => {
    const def = STICKER_CATALOG.find((s) => s.id === id);
    return sum + (def?.cost || 0);
  }, 0);
  const rewardSpent = Math.max(0, cur.spentRewardStars || 0);
  return Math.max(0, earned - stickerSpent - rewardSpent);
}

export function spendRewardStars(
  cost: number,
  masteredCount: number,
  studentId?: string | null,
): boolean {
  if (cost <= 0) return false;
  const avail = getTotalAvailableStars(masteredCount, studentId);
  if (avail < cost) return false;
  const cur = loadStarBank(studentId);
  saveStarBank(studentId, {
    ...cur,
    spentRewardStars: Math.max(0, cur.spentRewardStars || 0) + Math.round(cost),
  });
  return true;
}

export function unlockSticker(
  stickerId: string,
  masteredCount: number,
  studentId?: string | null,
): boolean {
  const def = STICKER_CATALOG.find((s) => s.id === stickerId);
  if (!def) return false;
  const cur = loadStarBank(studentId);
  if (cur.unlockedIds.includes(stickerId)) return false;
  const avail = getTotalAvailableStars(masteredCount, studentId);
  if (avail < def.cost) return false;
  saveStarBank(studentId, {
    ...cur,
    unlockedIds: [...cur.unlockedIds, stickerId],
  });
  return true;
}

export function markRiddleSolvedToday(dateKey: string, studentId?: string | null): boolean {
  const cur = loadStarBank(studentId);
  if (cur.solvedRiddleDates.includes(dateKey)) return false;
  saveStarBank(studentId, {
    ...cur,
    bonusStars: cur.bonusStars + 5,
    lastRiddleDate: dateKey,
    solvedRiddleDates: [...cur.solvedRiddleDates.slice(-40), dateKey],
  });
  return true;
}
