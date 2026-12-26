import {
  type ActivityStats,
  type HonorSummary,
  computeHonorSummary,
  loadActivityStats,
} from './achievements';
import { STICKER_CATALOG, loadStarBank } from './starBank';
import type { QuestionProgress, QuizAttempt } from '../types';

const SHOWCASE_PREFIX = 'alidrisi_student_showcase_v1_';
export const STUDENT_SHOWCASE_EVENT = 'alidrisi-student-showcase-updated';

export type AvatarMode = 'initial' | 'preset' | 'photo';
export type HaloFrameStyle = 'auto' | 'laurel' | 'orbit' | 'crown' | 'arc';
export type RankTierId = 'starter' | 'bronze' | 'silver' | 'gold' | 'royal';

export interface StudentShowcasePrefs {
  avatarMode: AvatarMode;
  presetId: string;
  photoDataUrl?: string;
  frameStyle: HaloFrameStyle;
  pinnedBadgeIds: string[];
  customTitle?: string;
  orbitAnimated: boolean;
}

export interface AvatarPreset {
  id: string;
  label: string;
  symbol: string;
  gradientClass: string;
  hexFrom: string;
  hexTo: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'hero', label: 'بطل المذاكرة', symbol: '🧑‍🎓', gradientClass: 'from-sky-500 to-indigo-600', hexFrom: '#0EA5E9', hexTo: '#4F46E5' },
  { id: 'heroine', label: 'بطلة التفوّق', symbol: '👩‍🎓', gradientClass: 'from-rose-500 to-purple-600', hexFrom: '#F43F5E', hexTo: '#9333EA' },
  { id: 'astronaut', label: 'رائد فضاء', symbol: '🧑‍🚀', gradientClass: 'from-indigo-600 to-slate-900', hexFrom: '#4F46E5', hexTo: '#0F172A' },
  { id: 'scientist', label: 'عالم صغير', symbol: '🧑‍🔬', gradientClass: 'from-emerald-500 to-teal-700', hexFrom: '#10B981', hexTo: '#0F766E' },
  { id: 'reader', label: 'فارس القراءة', symbol: '📚', gradientClass: 'from-teal-500 to-cyan-700', hexFrom: '#14B8A6', hexTo: '#0E7490' },
  { id: 'explorer', label: 'مستكشف', symbol: '🧭', gradientClass: 'from-amber-500 to-orange-600', hexFrom: '#F59E0B', hexTo: '#EA580C' },
  { id: 'lion', label: 'أسد الشجاعة', symbol: '🦁', gradientClass: 'from-amber-400 to-amber-700', hexFrom: '#FBBF24', hexTo: '#B45309' },
  { id: 'owl', label: 'بومة الحكمة', symbol: '🦉', gradientClass: 'from-violet-500 to-indigo-700', hexFrom: '#8B5CF6', hexTo: '#4338CA' },
  { id: 'eagle', label: 'صقر الذكاء', symbol: '🦅', gradientClass: 'from-slate-600 to-sky-800', hexFrom: '#475569', hexTo: '#075985' },
  { id: 'star_kid', label: 'نجم الإدريسي', symbol: '⭐', gradientClass: 'from-yellow-400 to-orange-500', hexFrom: '#FACC15', hexTo: '#F97316' },
  { id: 'champion', label: 'حامل الكأس', symbol: '🏆', gradientClass: 'from-amber-500 to-yellow-600', hexFrom: '#F59E0B', hexTo: '#CA8A04' },
  { id: 'rocket', label: 'صاروخ السرعة', symbol: '🚀', gradientClass: 'from-blue-500 to-rose-500', hexFrom: '#3B82F6', hexTo: '#F43F5E' },
];

export const FRAME_STYLE_OPTIONS: {
  id: HaloFrameStyle;
  label: string;
  subtitle: string;
}[] = [
  { id: 'auto', label: 'تلقائي حسب مستواك', subtitle: 'يتطور شكل الإطار تلقائياً مع كل وسام' },
  { id: 'orbit', label: 'هالة مدارية', subtitle: 'الأوسمة تحيط بصورتك في حلقة دائرية' },
  { id: 'laurel', label: 'إكليل الغار الذهبي', subtitle: 'أغصان شرف ذهبية تعانق الصورة' },
  { id: 'crown', label: 'التاج الملكي', subtitle: 'تاج فوق الصورة وقوس أوسمة أسفلها' },
  { id: 'arc', label: 'قوس الأوسمة', subtitle: 'نصف دائرة مرتب من الأوسمة حول الاسم' },
];

export const HONOR_TITLE_OPTIONS: { id: string; label: string; minBadges: number }[] = [
  { id: 'auto', label: 'تلقائي حسب المستوى', minBadges: 0 },
  { id: 'بطل المذاكرة', label: 'بطل المذاكرة', minBadges: 0 },
  { id: 'نجم الفجر', label: 'نجم الفجر', minBadges: 1 },
  { id: 'فارس الإدريسي', label: 'فارس الإدريسي', minBadges: 2 },
  { id: 'عبقري الصف', label: 'عبقري الصف', minBadges: 3 },
  { id: 'صائد الأخطاء', label: 'صائد الأخطاء', minBadges: 4 },
  { id: 'قائد التحدي', label: 'قائد التحدي', minBadges: 5 },
  { id: 'أسطورة الإدريسي', label: 'أسطورة الإدريسي', minBadges: 8 },
];

export interface ShowcaseBadge {
  id: string;
  source: 'sticker' | 'honor';
  title: string;
  description: string;
  symbol: string;
  bgHex: string;
  ringHex: string;
  textHex: string;
  unlocked: boolean;
  progressLabel?: string;
}

export interface RankTierInfo {
  id: RankTierId;
  label: string;
  ringGradient: string;
  ringHex: string;
  glowHex: string;
  crownVisible: boolean;
  minBadges: number;
  resolvedFrame: Exclude<HaloFrameStyle, 'auto'>;
}

export const RANK_TIERS: RankTierInfo[] = [
  {
    id: 'starter',
    label: 'البداية المشرقة',
    ringGradient: 'from-teal-500 to-emerald-600',
    ringHex: '#0F6A5B',
    glowHex: 'rgba(15, 106, 91, 0.22)',
    crownVisible: false,
    minBadges: 0,
    resolvedFrame: 'arc',
  },
  {
    id: 'bronze',
    label: 'الرتبة البرونزية',
    ringGradient: 'from-amber-600 to-orange-700',
    ringHex: '#B45309',
    glowHex: 'rgba(180, 83, 9, 0.26)',
    crownVisible: false,
    minBadges: 1,
    resolvedFrame: 'arc',
  },
  {
    id: 'silver',
    label: 'الرتبة الفضية',
    ringGradient: 'from-slate-300 via-sky-200 to-slate-500',
    ringHex: '#64748B',
    glowHex: 'rgba(100, 116, 139, 0.3)',
    crownVisible: false,
    minBadges: 3,
    resolvedFrame: 'orbit',
  },
  {
    id: 'gold',
    label: 'الرتبة الذهبية',
    ringGradient: 'from-yellow-300 via-amber-400 to-amber-600',
    ringHex: '#D97706',
    glowHex: 'rgba(217, 119, 6, 0.35)',
    crownVisible: true,
    minBadges: 6,
    resolvedFrame: 'laurel',
  },
  {
    id: 'royal',
    label: 'الرتبة الملكية',
    ringGradient: 'from-amber-300 via-emerald-400 to-sky-500',
    ringHex: '#0284C7',
    glowHex: 'rgba(2, 132, 199, 0.38)',
    crownVisible: true,
    minBadges: 10,
    resolvedFrame: 'crown',
  },
];

export function computeRankTier(unlockedCount: number): RankTierInfo {
  let chosen = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (unlockedCount >= tier.minBadges) chosen = tier;
  }
  return chosen;
}

const DEFAULT_SHOWCASE_PREFS: StudentShowcasePrefs = {
  avatarMode: 'initial',
  presetId: 'hero',
  frameStyle: 'auto',
  pinnedBadgeIds: [],
  customTitle: '',
  orbitAnimated: true,
};

function getStorageKey(studentId?: string | null): string {
  return `${SHOWCASE_PREFIX}${studentId || 'guest'}`;
}

export function loadStudentShowcasePrefs(studentId?: string | null): StudentShowcasePrefs {
  try {
    const raw = localStorage.getItem(getStorageKey(studentId));
    if (!raw) return { ...DEFAULT_SHOWCASE_PREFS };
    const parsed = JSON.parse(raw) as Partial<StudentShowcasePrefs>;
    const validMode: AvatarMode =
      parsed.avatarMode === 'preset' || parsed.avatarMode === 'photo' ? parsed.avatarMode : 'initial';
    const validFrame: HaloFrameStyle =
      parsed.frameStyle === 'laurel' ||
      parsed.frameStyle === 'orbit' ||
      parsed.frameStyle === 'crown' ||
      parsed.frameStyle === 'arc'
        ? parsed.frameStyle
        : 'auto';
    const photoDataUrl =
      typeof parsed.photoDataUrl === 'string' && parsed.photoDataUrl.startsWith('data:image/')
        ? parsed.photoDataUrl
        : undefined;
    return {
      avatarMode: validMode === 'photo' && !photoDataUrl ? 'initial' : validMode,
      presetId:
        typeof parsed.presetId === 'string' && AVATAR_PRESETS.some((p) => p.id === parsed.presetId)
          ? parsed.presetId
          : 'hero',
      photoDataUrl,
      frameStyle: validFrame,
      pinnedBadgeIds: Array.isArray(parsed.pinnedBadgeIds)
        ? parsed.pinnedBadgeIds.filter((id): id is string => typeof id === 'string').slice(0, 6)
        : [],
      customTitle: typeof parsed.customTitle === 'string' ? parsed.customTitle.slice(0, 40) : '',
      orbitAnimated: typeof parsed.orbitAnimated === 'boolean' ? parsed.orbitAnimated : true,
    };
  } catch {
    return { ...DEFAULT_SHOWCASE_PREFS };
  }
}

export function saveStudentShowcasePrefs(
  studentId: string | null | undefined,
  prefs: StudentShowcasePrefs,
): boolean {
  try {
    localStorage.setItem(getStorageKey(studentId), JSON.stringify(prefs));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(STUDENT_SHOWCASE_EVENT, { detail: { studentId } }));
    }
    return true;
  } catch {
    return false;
  }
}

const HONOR_ICON_SYMBOL: Record<string, { symbol: string; bgHex: string; ringHex: string; textHex: string }> = {
  star: { symbol: '⭐', bgHex: '#FEF3C7', ringHex: '#D97706', textHex: '#92400E' },
  trophy: { symbol: '🏆', bgHex: '#FEF9C3', ringHex: '#CA8A04', textHex: '#854D0E' },
  flame: { symbol: '🔥', bgHex: '#FFEDD5', ringHex: '#EA580C', textHex: '#9A3412' },
  map: { symbol: '🗺️', bgHex: '#DCFCE7', ringHex: '#15803D', textHex: '#166534' },
  book: { symbol: '📖', bgHex: '#E0F2FE', ringHex: '#0284C7', textHex: '#075985' },
  link: { symbol: '🔗', bgHex: '#EDE9FE', ringHex: '#7C3AED', textHex: '#5B21B6' },
  zap: { symbol: '⚡', bgHex: '#FEE2E2', ringHex: '#DC2626', textHex: '#991B1B' },
  shield: { symbol: '🛡️', bgHex: '#CCFBF1', ringHex: '#0F766E', textHex: '#115E59' },
};

const STICKER_COLORS: Record<string, { bgHex: string; ringHex: string; textHex: string }> = {
  crown: { bgHex: '#FEF3C7', ringHex: '#D97706', textHex: '#92400E' },
  math: { bgHex: '#DBEAFE', ringHex: '#2563EB', textHex: '#1E40AF' },
  science: { bgHex: '#D1FAE5', ringHex: '#059669', textHex: '#065F46' },
  english: { bgHex: '#E0E7FF', ringHex: '#4F46E5', textHex: '#3730A3' },
  reader: { bgHex: '#CCFBF1', ringHex: '#0D9488', textHex: '#115E59' },
  rocket: { bgHex: '#FFE4E6', ringHex: '#E11D48', textHex: '#9F1239' },
  brain: { bgHex: '#F3E8FF', ringHex: '#9333EA', textHex: '#6B21A8' },
  heart: { bgHex: '#FCE7F3', ringHex: '#DB2777', textHex: '#9D174D' },
  cup: { bgHex: '#FEF9C3', ringHex: '#CA8A04', textHex: '#854D0E' },
  legend: { bgHex: '#E0F2FE', ringHex: '#0284C7', textHex: '#075985' },
};

export interface StudentShowcaseSnapshot {
  prefs: StudentShowcasePrefs;
  honor: HonorSummary;
  allBadges: ShowcaseBadge[];
  unlockedBadges: ShowcaseBadge[];
  featuredBadges: ShowcaseBadge[];
  rankTier: RankTierInfo;
  effectiveFrame: Exclude<HaloFrameStyle, 'auto'>;
  displayTitle: string;
}

export function resolveStudentShowcase(
  studentId: string | null | undefined,
  progressList: QuestionProgress[],
  attempts: QuizAttempt[],
  stats: ActivityStats = loadActivityStats(),
): StudentShowcaseSnapshot {
  const prefs = loadStudentShowcasePrefs(studentId);
  const starBank = loadStarBank(studentId);
  const honor = computeHonorSummary(progressList, attempts, stats);

  const stickerBadges: ShowcaseBadge[] = STICKER_CATALOG.map((item) => {
    const palette = STICKER_COLORS[item.id] || {
      bgHex: '#FEF3C7',
      ringHex: '#D97706',
      textHex: '#92400E',
    };
    return {
      id: `sticker:${item.id}`,
      source: 'sticker',
      title: item.title,
      description: item.subtitle,
      symbol: item.symbol,
      ...palette,
      unlocked: starBank.unlockedIds.includes(item.id),
      progressLabel: starBank.unlockedIds.includes(item.id) ? 'مملوك' : `${item.cost} ⭐`,
    };
  });

  const honorBadges: ShowcaseBadge[] = honor.badges.map((b) => {
    const palette = HONOR_ICON_SYMBOL[b.iconKey] || HONOR_ICON_SYMBOL.star;
    return {
      id: `honor:${b.id}`,
      source: 'honor',
      title: b.title,
      description: b.description,
      symbol: palette.symbol,
      bgHex: palette.bgHex,
      ringHex: palette.ringHex,
      textHex: palette.textHex,
      unlocked: b.unlocked,
      progressLabel: b.progressLabel,
    };
  });

  const allBadges = [...honorBadges, ...stickerBadges];
  const unlockedBadges = allBadges.filter((b) => b.unlocked);

  // Pick featured badges: prioritize user's pinned unlocked badges, then fill up to 6 with remaining unlocked badges
  const pinnedUnlocked = prefs.pinnedBadgeIds
    .map((id) => unlockedBadges.find((b) => b.id === id))
    .filter((b): b is ShowcaseBadge => Boolean(b));

  const remaining = unlockedBadges.filter((b) => !pinnedUnlocked.some((p) => p.id === b.id));
  const featuredBadges = [...pinnedUnlocked, ...remaining].slice(0, 6);

  const rankTier = computeRankTier(unlockedBadges.length);
  const effectiveFrame = prefs.frameStyle === 'auto' ? rankTier.resolvedFrame : prefs.frameStyle;
  const displayTitle = prefs.customTitle?.trim() || honor.levelTitle;

  return {
    prefs,
    honor,
    allBadges,
    unlockedBadges,
    featuredBadges,
    rankTier,
    effectiveFrame,
    displayTitle,
  };
}

/**
 * Compresses an uploaded image file to a centered square JPEG Data URL (~20-50KB)
 * so it works 100% offline inside localStorage without blowing up quota.
 */
export function compressStudentPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('invalid-type'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode-failed'));
      img.onload = () => {
        try {
          const target = 256;
          const canvas = document.createElement('canvas');
          canvas.width = target;
          canvas.height = target;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('canvas-failed'));
            return;
          }
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, target, target);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, target, target);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          resolve(dataUrl);
        } catch {
          reject(new Error('compress-failed'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function getAvatarPresetById(id: string): AvatarPreset {
  return AVATAR_PRESETS.find((p) => p.id === id) || AVATAR_PRESETS[0];
}
