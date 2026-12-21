import { CalendarClock, CheckCircle2, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';
import type { GradeDefinition } from '../types';

const PLANNER_STORAGE_KEY = 'alidrisi_study_plan_v1';

interface SavedPlanState {
  gradeId: string;
  daysCount: number;
  completedDays: number[];
}

function loadSavedPlan(fallbackGradeId: string): SavedPlanState {
  try {
    const raw = localStorage.getItem(PLANNER_STORAGE_KEY);
    if (!raw) return { gradeId: fallbackGradeId, daysCount: 7, completedDays: [] };
    const parsed = JSON.parse(raw) as Partial<SavedPlanState>;
    return {
      gradeId: typeof parsed.gradeId === 'string' ? parsed.gradeId : fallbackGradeId,
      daysCount:
        typeof parsed.daysCount === 'number' && parsed.daysCount >= 3 && parsed.daysCount <= 30
          ? parsed.daysCount
          : 7,
      completedDays: Array.isArray(parsed.completedDays)
        ? parsed.completedDays.filter((n): n is number => typeof n === 'number')
        : [],
    };
  } catch {
    return { gradeId: fallbackGradeId, daysCount: 7, completedDays: [] };
  }
}

export function StudyPlannerPanel({
  grades,
  defaultGradeId,
  onStartStudyGrade,
}: {
  grades: GradeDefinition[];
  defaultGradeId: string;
  onStartStudyGrade: (gradeId: string) => void;
}) {
  const [plan, setPlan] = useState<SavedPlanState>(() => loadSavedPlan(defaultGradeId));

  useEffect(() => {
    try {
      localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // ignore storage errors
    }
  }, [plan]);

  const activeGrade = grades.find((g) => g.id === plan.gradeId) || grades[0];

  const scheduleDays = useMemo(() => {
    const subIds = activeGrade?.subjectIds || ['arabic', 'math', 'english'];
    const days: { dayNum: number; title: string; subtitle: string; isFinalReview: boolean }[] = [];

    for (let d = 1; d <= plan.daysCount; d += 1) {
      if (d === plan.daysCount) {
        days.push({
          dayNum: d,
          title: 'بروفة نهائية ومراجعة كراسة الأخطاء',
          subtitle: 'حل نموذج شامل + مراجعة الأسئلة التي أخطأت فيها سابقاً',
          isFinalReview: true,
        });
      } else {
        const subA = SUBJECT_MAP[subIds[(d - 1) % subIds.length]]?.name || subIds[0];
        const pairSecond =
          subIds.length > 1 && plan.daysCount <= 10
            ? SUBJECT_MAP[subIds[d % subIds.length]]?.name
            : null;
        days.push({
          dayNum: d,
          title: pairSecond && pairSecond !== subA ? `${subA} + ${pairSecond}` : subA,
          subtitle:
            d % 2 === 0
              ? 'مذاكرة البطاقات + اختبار قصير ١٠ أسئلة'
              : 'قراءة بنك الأسئلة + تدريب كتابي من الورقة',
          isFinalReview: false,
        });
      }
    }
    return days;
  }, [activeGrade, plan.daysCount]);

  const doneCount = plan.completedDays.filter((d) => d >= 1 && d <= plan.daysCount).length;
  const pct = plan.daysCount > 0 ? Math.round((doneCount / plan.daysCount) * 100) : 0;

  const toggleDay = (dayNum: number) => {
    setPlan((prev) => {
      const exists = prev.completedDays.includes(dayNum);
      const nextCompleted = exists
        ? prev.completedDays.filter((d) => d !== dayNum)
        : [...prev.completedDays, dayNum];
      if (!exists) {
        if (nextCompleted.length >= prev.daysCount) playCelebrationSound();
        else playCorrectSound();
      }
      return { ...prev, completedDays: nextCompleted };
    });
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-hairline pb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <CalendarClock className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              خطة المذاكرة اليومية (العدّ التنازلي للامتحان)
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
              وزّع مواد الصف تلقائياً على الأيام المتبقية وأشّر على كل يوم تُنجزه.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={plan.gradeId}
            onChange={(e) =>
              setPlan((prev) => ({ ...prev, gradeId: e.target.value, completedDays: [] }))
            }
            className="px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-xs sm:text-sm font-semibold text-ink cursor-pointer"
          >
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName}
              </option>
            ))}
          </select>

          <select
            value={plan.daysCount}
            onChange={(e) =>
              setPlan((prev) => ({
                ...prev,
                daysCount: Number(e.target.value),
                completedDays: prev.completedDays.filter((d) => d <= Number(e.target.value)),
              }))
            }
            className="px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-xs sm:text-sm font-semibold text-ink cursor-pointer"
          >
            {[5, 7, 10, 14, 21].map((n) => (
              <option key={n} value={n}>
                خلال {toArabicDigits(n)} أيام
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPlan((prev) => ({ ...prev, completedDays: [] }))}
            aria-label="إعادة تعيين الخطة"
            className="p-2 rounded-lg border border-border-hairline text-ink-muted hover:text-ink cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Progress strip */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
          <span>
            أنجزت {toArabicDigits(doneCount)} من {toArabicDigits(plan.daysCount)} أيام
          </span>
          <span className="font-bold text-accent">{toArabicDigits(pct)}٪</span>
        </div>
        <div className="w-full h-2.5 bg-surface-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-transform origin-right duration-300"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
      </div>

      {/* Day cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {scheduleDays.map((day) => {
          const done = plan.completedDays.includes(day.dayNum);
          return (
            <button
              key={day.dayNum}
              type="button"
              onClick={() => toggleDay(day.dayNum)}
              className={`text-right rounded-xl border p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                done
                  ? 'bg-success-soft/60 border-success/40'
                  : day.isFinalReview
                    ? 'bg-gold-soft/50 border-gold/40 hover:border-gold'
                    : 'bg-canvas border-border-hairline hover:border-accent/50'
              }`}
            >
              <CheckCircle2
                className={`w-5 h-5 mt-0.5 shrink-0 ${
                  done ? 'text-success' : 'text-ink-muted/40'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[11px] font-bold text-accent tabular-nums">
                  اليوم {toArabicDigits(day.dayNum)}
                  {done ? ' · مكتمل' : ''}
                </p>
                <p
                  className={`text-sm font-bold leading-snug ${
                    done ? 'line-through text-ink-muted' : 'text-ink'
                  }`}
                >
                  {day.title}
                </p>
                <p className="text-[11px] text-ink-muted leading-relaxed">{day.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onStartStudyGrade(plan.gradeId)}
          className="px-5 py-2.5 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
        >
          ابدأ مذاكرة {activeGrade?.shortName} الآن
        </button>
      </div>
    </section>
  );
}
