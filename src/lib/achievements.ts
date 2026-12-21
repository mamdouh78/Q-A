import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import type { QuestionProgress, QuizAttempt } from '../types';

const ACTIVITY_STATS_KEY = 'alidrisi_activity_stats_v1';

export interface ActivityStats {
  activeDates: string[]; // YYYY-MM-DD strings
  matchingCompleted: number;
  passagesCompleted: number;
  mapsCompleted: number;
  speedChallengesCompleted: number;
  bestSpeedScore: number;
  mistakesCleared: number;
  ladderCompleted: number;
  dictationCompleted: number;
}

const DEFAULT_ACTIVITY_STATS: ActivityStats = {
  activeDates: [],
  matchingCompleted: 0,
  passagesCompleted: 0,
  mapsCompleted: 0,
  speedChallengesCompleted: 0,
  bestSpeedScore: 0,
  mistakesCleared: 0,
  ladderCompleted: 0,
  dictationCompleted: 0,
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadActivityStats(): ActivityStats {
  try {
    const raw = localStorage.getItem(ACTIVITY_STATS_KEY);
    if (!raw) return { ...DEFAULT_ACTIVITY_STATS };
    const parsed = JSON.parse(raw) as Partial<ActivityStats>;
    return {
      activeDates: Array.isArray(parsed.activeDates)
        ? parsed.activeDates.filter((x): x is string => typeof x === 'string')
        : [],
      matchingCompleted: Number(parsed.matchingCompleted) || 0,
      passagesCompleted: Number(parsed.passagesCompleted) || 0,
      mapsCompleted: Number(parsed.mapsCompleted) || 0,
      speedChallengesCompleted: Number(parsed.speedChallengesCompleted) || 0,
      bestSpeedScore: Number(parsed.bestSpeedScore) || 0,
      mistakesCleared: Number(parsed.mistakesCleared) || 0,
      ladderCompleted: Number(parsed.ladderCompleted) || 0,
      dictationCompleted: Number(parsed.dictationCompleted) || 0,
    };
  } catch {
    return { ...DEFAULT_ACTIVITY_STATS };
  }
}

function saveActivityStats(stats: ActivityStats): void {
  try {
    localStorage.setItem(ACTIVITY_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function recordDailyActivity(): ActivityStats {
  const stats = loadActivityStats();
  const today = getTodayIso();
  if (!stats.activeDates.includes(today)) {
    stats.activeDates = [...stats.activeDates.slice(-60), today];
    saveActivityStats(stats);
  }
  return stats;
}

export function recordLabCompletion(
  kind: 'matching' | 'passage' | 'map' | 'speed' | 'mistake_cleared' | 'ladder' | 'dictation',
  speedScore?: number,
): ActivityStats {
  const stats = recordDailyActivity();
  if (kind === 'matching') stats.matchingCompleted += 1;
  if (kind === 'passage') stats.passagesCompleted += 1;
  if (kind === 'map') stats.mapsCompleted += 1;
  if (kind === 'mistake_cleared') stats.mistakesCleared += 1;
  if (kind === 'ladder') stats.ladderCompleted += 1;
  if (kind === 'dictation') stats.dictationCompleted += 1;
  if (kind === 'speed') {
    stats.speedChallengesCompleted += 1;
    if (typeof speedScore === 'number' && speedScore > stats.bestSpeedScore) {
      stats.bestSpeedScore = speedScore;
    }
  }
  saveActivityStats(stats);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('alidrisi:stats-updated'));
  }
  return stats;
}

export function computeStreakDays(activeDates: string[]): number {
  if (activeDates.length === 0) return 0;
  const dateSet = new Set(activeDates);
  let streak = 0;
  const cursor = new Date();
  // If user hasn't recorded today yet, check starting from yesterday so streak isn't prematurely broken
  const todayStr = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
  if (!dateSet.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 65; i += 1) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (dateSet.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export interface StudentBadge {
  id: string;
  title: string;
  description: string;
  iconKey: 'star' | 'trophy' | 'flame' | 'map' | 'book' | 'link' | 'zap' | 'shield';
  unlocked: boolean;
  progressLabel: string;
}

export interface HonorSummary {
  xp: number;
  level: number;
  levelTitle: string;
  nextLevelXp: number;
  levelProgressPercent: number;
  streakDays: number;
  unlockedCount: number;
  badges: StudentBadge[];
}

const LEVEL_TITLES = [
  'مستكشف المعرفة',
  'نجم المذاكرة',
  'متفوق الصف',
  'فارس الاختبارات',
  'بطل الإدريسي',
  'عالم المستقبل',
];

export function computeHonorSummary(
  progressList: QuestionProgress[],
  attempts: QuizAttempt[],
  stats: ActivityStats = loadActivityStats(),
): HonorSummary {
  const mastered = progressList.filter((p) => p.mastery === 'mastered').length;
  const examsDone = attempts.length;
  const highScoreExams = attempts.filter((a) => a.scorePercent >= 85).length;
  const streakDays = computeStreakDays(stats.activeDates);

  const xp =
    mastered * 15 +
    examsDone * 35 +
    highScoreExams * 25 +
    stats.matchingCompleted * 20 +
    stats.passagesCompleted * 25 +
    stats.mapsCompleted * 25 +
    stats.speedChallengesCompleted * 30 +
    stats.mistakesCleared * 15 +
    stats.ladderCompleted * 40 +
    stats.dictationCompleted * 25 +
    streakDays * 10;

  const xpPerLevel = 200;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentLevelBase = (level - 1) * xpPerLevel;
  const nextLevelXp = level * xpPerLevel;
  const levelProgressPercent = Math.min(
    100,
    Math.round(((xp - currentLevelBase) / xpPerLevel) * 100),
  );
  const levelTitle = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  const badges: StudentBadge[] = [
    {
      id: 'first-mastery',
      title: 'نجمة البداية',
      description: 'إتقان ٥ أسئلة في أي مادة',
      iconKey: 'star',
      unlocked: mastered >= 5,
      progressLabel: `${toArabicDigits(Math.min(mastered, 5))} / ٥`,
    },
    {
      id: 'exam-champion',
      title: 'بطل الامتحانات',
      description: 'إتمام اختبار بتقدير ممتاز (٨٥٪ فأكثر)',
      iconKey: 'trophy',
      unlocked: highScoreExams >= 1,
      progressLabel: `${toArabicDigits(Math.min(highScoreExams, 1))} / ١`,
    },
    {
      id: 'streak-3',
      title: 'المثابرة اليومية',
      description: 'المذاكرة ٣ أيام متتالية أو أكثر',
      iconKey: 'flame',
      unlocked: streakDays >= 3,
      progressLabel: `${toArabicDigits(Math.min(streakDays, 3))} / ٣ أيام`,
    },
    {
      id: 'map-hero',
      title: 'بطل الخريطة',
      description: 'إتمام تدريب الخريطة الصماء التفاعلية',
      iconKey: 'map',
      unlocked: stats.mapsCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.mapsCompleted, 1))} / ١`,
    },
    {
      id: 'reading-star',
      title: 'نجمة القراءة',
      description: 'تصحيح قطعة قراءة متحررة أو نحو',
      iconKey: 'book',
      unlocked: stats.passagesCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.passagesCompleted, 1))} / ١`,
    },
    {
      id: 'matching-pro',
      title: 'خبير التوصيل',
      description: 'إتمام تدريب توصيل العمودين (أ) و(ب)',
      iconKey: 'link',
      unlocked: stats.matchingCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.matchingCompleted, 1))} / ١`,
    },
    {
      id: 'speed-bolt',
      title: 'صقر السرعة',
      description: 'خوض تحدي السرعة (١٠ أسئلة في دقيقتين)',
      iconKey: 'zap',
      unlocked: stats.speedChallengesCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.speedChallengesCompleted, 1))} / ١`,
    },
    {
      id: 'mistake-hunter',
      title: 'صائد الأخطاء',
      description: 'مراجعة ٣ أسئلة من كراسة الأخطاء وإتقانها',
      iconKey: 'shield',
      unlocked: stats.mistakesCleared >= 3,
      progressLabel: `${toArabicDigits(Math.min(stats.mistakesCleared, 3))} / ٣`,
    },
    {
      id: 'ladder-winner',
      title: 'بطل سلّم المعرفة',
      description: 'الوصول لقمة لعبة سلّم المعرفة',
      iconKey: 'trophy',
      unlocked: stats.ladderCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.ladderCompleted, 1))} / ١`,
    },
    {
      id: 'dictation-pro',
      title: 'نجم الإملاء الصوتي',
      description: 'إتمام جولة كاملة في اختبار الإملاء الصوتي',
      iconKey: 'book',
      unlocked: stats.dictationCompleted >= 1,
      progressLabel: `${toArabicDigits(Math.min(stats.dictationCompleted, 1))} / ١`,
    },
  ];

  return {
    xp,
    level,
    levelTitle,
    nextLevelXp,
    levelProgressPercent,
    streakDays,
    unlockedCount: badges.filter((b) => b.unlocked).length,
    badges,
  };
}

export function buildExamWhatsAppText(params: {
  studentName: string;
  gradeName: string;
  examTitle: string;
  earnedMarks: number;
  totalMarks: number;
  correctCount: number;
  totalQuestions: number;
  percent: number;
  ratingLabel: string;
}): string {
  const lines = [
    `تقرير نتيجة اختبار — سؤال وجواب الإدريسي (${ACADEMIC_YEAR})`,
    `اسم الطالب: ${params.studentName}`,
    `الصف: ${params.gradeName}`,
    `الاختبار: ${params.examTitle}`,
    `الدرجة: ${toArabicDigits(params.earnedMarks)} / ${toArabicDigits(params.totalMarks)} (${toArabicDigits(params.percent)}٪)`,
    `الإجابات الصحيحة: ${toArabicDigits(params.correctCount)} من ${toArabicDigits(params.totalQuestions)}`,
    `التقدير: ${params.ratingLabel}`,
  ];
  return lines.join('\n');
}

export function buildParentOverviewWhatsAppText(params: {
  scopeName: string;
  masteredCount: number;
  reviewCount: number;
  totalAttempts: number;
  avgScore: number;
  levelTitle: string;
  streakDays: number;
  unlockedBadges: number;
  totalBadges: number;
}): string {
  const lines = [
    `ملخص متابعة الطالب — سؤال وجواب الإدريسي (${ACADEMIC_YEAR})`,
    `النطاق: ${params.scopeName}`,
    `الأسئلة المُتقَنة: ${toArabicDigits(params.masteredCount)}`,
    `أسئلة كراسة الأخطاء (للمراجعة): ${toArabicDigits(params.reviewCount)}`,
    `عدد الاختبارات: ${toArabicDigits(params.totalAttempts)}${params.totalAttempts > 0 ? ` — المتوسط: ${toArabicDigits(params.avgScore)}٪` : ''}`,
    `المستوى: ${params.levelTitle} · الشارات: ${toArabicDigits(params.unlockedBadges)}/${toArabicDigits(params.totalBadges)}`,
    `سلسلة المذاكرة: ${toArabicDigits(params.streakDays)} يوم`,
  ];
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
