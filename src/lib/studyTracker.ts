import { computeStreakDays, recordDailyActivity } from './achievements';

const STUDY_TRACKER_PREFIX = 'alidrisi_unit_tracker_v1_';

export interface StudentStudyTracker {
  activeDates: string[]; // YYYY-MM-DD strings when student studied/read in «ذاكرلي»
  masteredBookIds: string[]; // Books manually marked mastered in checklist
  dailyMinutes: Record<string, number>; // YYYY-MM-DD -> reading minutes logged
  lastUpdated: number;
}

const DEFAULT_TRACKER: StudentStudyTracker = {
  activeDates: [],
  masteredBookIds: [],
  dailyMinutes: {},
  lastUpdated: 0,
};

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getStorageKey(studentId?: string): string {
  return `${STUDY_TRACKER_PREFIX}${studentId || 'guest'}`;
}

function emitTrackerUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('alidrisi:study-tracker-updated'));
  }
}

export function loadStudentStudyTracker(studentId?: string): StudentStudyTracker {
  try {
    const raw = localStorage.getItem(getStorageKey(studentId));
    if (!raw) return { ...DEFAULT_TRACKER, activeDates: [], masteredBookIds: [], dailyMinutes: {} };
    const parsed = JSON.parse(raw) as Partial<StudentStudyTracker>;
    return {
      activeDates: Array.isArray(parsed.activeDates)
        ? parsed.activeDates.filter((x): x is string => typeof x === 'string')
        : [],
      masteredBookIds: Array.isArray(parsed.masteredBookIds)
        ? parsed.masteredBookIds.filter((x): x is string => typeof x === 'string')
        : [],
      dailyMinutes:
        parsed.dailyMinutes && typeof parsed.dailyMinutes === 'object'
          ? (parsed.dailyMinutes as Record<string, number>)
          : {},
      lastUpdated: typeof parsed.lastUpdated === 'number' ? parsed.lastUpdated : 0,
    };
  } catch {
    return { ...DEFAULT_TRACKER, activeDates: [], masteredBookIds: [], dailyMinutes: {} };
  }
}

function saveStudentStudyTracker(tracker: StudentStudyTracker, studentId?: string): void {
  try {
    localStorage.setItem(getStorageKey(studentId), JSON.stringify(tracker));
    emitTrackerUpdated();
  } catch {
    // ignore storage errors
  }
}

export function recordStudentReadingActivity(
  studentId?: string,
  addMinutes = 1,
): StudentStudyTracker {
  const tracker = loadStudentStudyTracker(studentId);
  const today = getTodayIso();
  if (!tracker.activeDates.includes(today)) {
    tracker.activeDates = [...tracker.activeDates.slice(-90), today];
  }
  const prevMin = Number(tracker.dailyMinutes[today]) || 0;
  tracker.dailyMinutes = {
    ...tracker.dailyMinutes,
    [today]: Math.min(240, prevMin + Math.max(0, addMinutes)),
  };
  tracker.lastUpdated = Date.now();
  saveStudentStudyTracker(tracker, studentId);
  recordDailyActivity();
  return tracker;
}

export function toggleBookMasteredManual(
  bookId: string,
  studentId?: string,
): { tracker: StudentStudyTracker; isMastered: boolean } {
  const tracker = loadStudentStudyTracker(studentId);
  const exists = tracker.masteredBookIds.includes(bookId);
  const nextIds = exists
    ? tracker.masteredBookIds.filter((id) => id !== bookId)
    : [...tracker.masteredBookIds, bookId];

  const today = getTodayIso();
  const nextDates = !exists && !tracker.activeDates.includes(today)
    ? [...tracker.activeDates.slice(-90), today]
    : tracker.activeDates;

  const updated: StudentStudyTracker = {
    ...tracker,
    activeDates: nextDates,
    masteredBookIds: nextIds,
    lastUpdated: Date.now(),
  };
  saveStudentStudyTracker(updated, studentId);
  if (!exists) {
    recordDailyActivity();
  }
  return { tracker: updated, isMastered: !exists };
}

export function computeStudentStreakDays(tracker: StudentStudyTracker): number {
  return computeStreakDays(tracker.activeDates);
}

export interface DayStripItem {
  iso: string;
  label: string;
  active: boolean;
  isToday: boolean;
  minutes: number;
}

const SHORT_AR_DAYS = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'] as const; // Sun=0 .. Sat=6

export function getLast7DaysStrip(tracker: StudentStudyTracker): {
  days: DayStripItem[];
  activeDaysCount: number;
  totalMinutes: number;
} {
  const activeSet = new Set(tracker.activeDates);
  const todayIso = getTodayIso();
  const days: DayStripItem[] = [];
  let activeDaysCount = 0;
  let totalMinutes = 0;

  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date();
    dt.setDate(dt.getDate() - offset);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${d}`;
    const active = activeSet.has(iso);
    const minutes = Number(tracker.dailyMinutes[iso]) || 0;
    if (active) activeDaysCount += 1;
    totalMinutes += minutes;
    days.push({
      iso,
      label: SHORT_AR_DAYS[dt.getDay()],
      active,
      isToday: iso === todayIso,
      minutes,
    });
  }

  return { days, activeDaysCount, totalMinutes };
}
