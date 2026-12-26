import { CheckCircle2, Heart, Moon, Sparkles, Star, Sun } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay } from './CelebrationOverlay';

interface DailyHabitsTrackerPanelProps {
  studentId?: string | null;
}

interface HabitDef {
  id: string;
  label: string;
  group: 'prayer' | 'daily';
  stars: number;
}

const HABITS: HabitDef[] = [
  { id: 'fajr', label: 'صلاة الفجر', group: 'prayer', stars: 2 },
  { id: 'dhuhr', label: 'صلاة الظهر', group: 'prayer', stars: 1 },
  { id: 'asr', label: 'صلاة العصر', group: 'prayer', stars: 1 },
  { id: 'maghrib', label: 'صلاة المغرب', group: 'prayer', stars: 1 },
  { id: 'isha', label: 'صلاة العشاء', group: 'prayer', stars: 1 },
  { id: 'adhkar_am', label: 'أذكار الصباح', group: 'daily', stars: 1 },
  { id: 'adhkar_pm', label: 'أذكار المساء', group: 'daily', stars: 1 },
  { id: 'quran', label: 'قراءة صفحة من القرآن', group: 'daily', stars: 2 },
  { id: 'parents', label: 'بر الوالدين ومساعدة البيت', group: 'daily', stars: 2 },
  { id: 'study', label: 'مذاكرة / قراءة مفيدة', group: 'daily', stars: 2 },
];

type HabitLog = Record<string, string[]>;

function getDateKey(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function getShortDayName(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  try {
    return new Intl.DateTimeFormat('ar-EG', { weekday: 'short' }).format(d);
  } catch {
    return toArabicDigits(d.getDate());
  }
}

function storageKey(studentId?: string | null): string {
  return `alidrisi_habits_v1_${studentId || 'guest'}`;
}

function loadLog(studentId?: string | null): HabitLog {
  try {
    const raw = localStorage.getItem(storageKey(studentId));
    const parsed = raw ? (JSON.parse(raw) as HabitLog) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLog(log: HabitLog, studentId?: string | null): void {
  try {
    localStorage.setItem(storageKey(studentId), JSON.stringify(log));
  } catch {
    // ignore storage quota errors
  }
}

export function DailyHabitsTrackerPanel({ studentId }: DailyHabitsTrackerPanelProps) {
  const todayKey = getDateKey(0);
  const [log, setLog] = useState<HabitLog>(() => loadLog(studentId));
  const [celKey, setCelKey] = useState(0);
  const [celMsg, setCelMsg] = useState('');

  useEffect(() => {
    setLog(loadLog(studentId));
  }, [studentId]);

  const doneToday = log[todayKey] || [];
  const pctToday = Math.round((doneToday.length / HABITS.length) * 100);

  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const offset = 6 - i;
      const key = getDateKey(offset);
      const count = (log[key] || []).length;
      return {
        key,
        label: offset === 0 ? 'اليوم' : getShortDayName(offset),
        count,
        pct: Math.round((count / HABITS.length) * 100),
      };
    });
  }, [log]);

  const weeklyTotal = last7Days.reduce((s, d) => s + d.count, 0);
  const weeklyPossible = 7 * HABITS.length;

  const toggleHabit = (habit: HabitDef) => {
    const currentlyDone = doneToday.includes(habit.id);
    const nextDay = currentlyDone
      ? doneToday.filter((id) => id !== habit.id)
      : [...doneToday, habit.id];
    const nextLog = { ...log, [todayKey]: nextDay };
    setLog(nextLog);
    saveLog(nextLog, studentId);

    if (!currentlyDone) {
      addBonusStars(habit.stars, studentId);
      if (nextDay.length === HABITS.length) {
        addBonusStars(5, studentId);
        playCelebrationSound(true);
        setCelMsg('ما شاء الله! أكملت كل الصلوات والأذكار والعادات اليوم (+٥ نجوم إضافية)!');
        setCelKey((k) => k + 1);
      } else {
        playCorrectSound();
      }
    }
  };

  const prayers = HABITS.filter((h) => h.group === 'prayer');
  const dailies = HABITS.filter((h) => h.group === 'daily');

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <CelebrationOverlay triggerKey={celKey} mode="big" message={celMsg} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Moon className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            متتبع العادات والصلاة والأذكار اليومية
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            مناسب للإجازة وشهر رمضان — علّم كل عادة تُنجزها واجمع نجوم التشجيع!
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold tabular-nums shrink-0">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          إنجاز اليوم: {toArabicDigits(doneToday.length)} / {toArabicDigits(HABITS.length)} ({toArabicDigits(pctToday)}٪)
        </span>
      </div>

      {/* Progress Bar */}
      <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-l from-emerald-500 to-teal-400 transition-all duration-300"
          style={{ width: `${pctToday}%` }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 5 Daily Prayers */}
        <div className="rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-ink flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-amber-500" aria-hidden="true" />
            الصلوات الخمس اليومية
          </h3>
          <div className="space-y-2">
            {prayers.map((h) => {
              const done = doneToday.includes(h.id);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => toggleHabit(h)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : 'bg-surface border-border-hairline text-ink hover:border-emerald-300'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 ${done ? 'text-emerald-600' : 'text-ink-muted/40'}`}
                      aria-hidden="true"
                    />
                    {h.label}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-amber-600 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    +{toArabicDigits(h.stars)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Adhkar, Quran, Parents, Reading */}
        <div className="rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-ink flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-rose-500" aria-hidden="true" />
            الأذكار والقرآن والعادات الطيبة
          </h3>
          <div className="space-y-2">
            {dailies.map((h) => {
              const done = doneToday.includes(h.id);
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => toggleHabit(h)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 text-right transition-colors cursor-pointer ${
                    done
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                      : 'bg-surface border-border-hairline text-ink hover:border-emerald-300'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 ${done ? 'text-emerald-600' : 'text-ink-muted/40'}`}
                      aria-hidden="true"
                    />
                    {h.label}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-extrabold text-amber-600 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    +{toArabicDigits(h.stars)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 7-Day Parent Summary */}
      <div className="rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-extrabold text-ink">
            تقرير آخر ٧ أيام لولي الأمر
          </h3>
          <span className="text-xs font-bold text-ink-muted tabular-nums">
            {toArabicDigits(weeklyTotal)} من {toArabicDigits(weeklyPossible)} عادة مكتملة
          </span>
        </div>
        <div className="grid grid-cols-7 gap-2 items-end h-24">
          {last7Days.map((day) => (
            <div key={day.key} className="flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[10px] font-bold text-ink-muted tabular-nums">
                {toArabicDigits(day.count)}
              </span>
              <div className="w-full max-w-[34px] flex-1 bg-surface-muted rounded-md overflow-hidden flex items-end">
                <div
                  className="w-full bg-emerald-500 rounded-md transition-all duration-300"
                  style={{ height: `${Math.max(day.count > 0 ? 12 : 0, day.pct)}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold text-ink-muted truncate max-w-full">
                {day.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
