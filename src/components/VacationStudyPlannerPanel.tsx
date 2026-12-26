import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCorrectSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import type { StudentProfile } from '../types';

interface VacationStudyPlannerPanelProps {
  activeStudent: StudentProfile | null;
}

interface PlannerConfig {
  dailyMinutes: number;
  subjectA: string;
  subjectB: string;
  doneKeys: string[];
}

const SUBJECT_OPTIONS = [
  { id: 'arabic', label: 'اللغة العربية والنحو' },
  { id: 'english', label: 'اللغة الإنجليزية والقاموس' },
  { id: 'math', label: 'الرياضيات وجدول الضرب' },
  { id: 'science', label: 'العلوم والمفاهيم' },
  { id: 'social', label: 'الدراسات وخريطة مصر' },
];

const MINUTE_OPTIONS = [15, 20, 30, 45];

const DAY_NAMES = ['اليوم ١', 'اليوم ٢', 'اليوم ٣', 'اليوم ٤', 'اليوم ٥', 'اليوم ٦', 'اليوم ٧'];

function storageKey(studentId?: string | null): string {
  return `alidrisi_parent_planner_v1_${studentId || 'guest'}`;
}

function loadConfig(studentId?: string | null): PlannerConfig {
  const fallback: PlannerConfig = {
    dailyMinutes: 20,
    subjectA: 'arabic',
    subjectB: 'math',
    doneKeys: [],
  };
  try {
    const raw = window.localStorage.getItem(storageKey(studentId));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlannerConfig>;
    return {
      dailyMinutes: typeof parsed.dailyMinutes === 'number' ? parsed.dailyMinutes : 20,
      subjectA: typeof parsed.subjectA === 'string' ? parsed.subjectA : 'arabic',
      subjectB: typeof parsed.subjectB === 'string' ? parsed.subjectB : 'math',
      doneKeys: Array.isArray(parsed.doneKeys) ? parsed.doneKeys : [],
    };
  } catch {
    return fallback;
  }
}

function taskForSubject(subj: string, dayIdx: number): string {
  const map: Record<string, string[]> = {
    arabic: [
      'قراءة قصة قصيرة وسرد فكرتها',
      'إملاء ٥ كلمات يومية',
      'قاعدة نحوية واحدة + مثال',
      'كتابة ٣ جمل بخط جميل',
      'مراجعة أخطاء الإملاء السابقة',
      'قراءة فقرة واستخراج الأسماء والأفعال',
      'مراجعة سريعة لما تم حفظه هذا الأسبوع',
    ],
    english: [
      'حفظ ٥ كلمات بالقاموس الناطق ABC',
      'لعبة الحروف المبعثرة (٥ كلمات)',
      'قاعدة Grammar واحدة مع مثال',
      'إملاء إنجليزي يومي ببطء',
      'قراءة قصة إنجليزية/حوار قصير',
      'مراجعة كلمات الترم الثاني',
      'اختبار سريع في القاموس الناطق',
    ],
    math: [
      'مراجعة جدول الضرب بصرياً',
      'تحدي جدول الضرب في ٦٠ ثانية',
      'تمارين ساعة ذكية وتقدير الوقت',
      'محوّل الوحدات (٣ مسائل)',
      'مراجعة الجدول الذي أخطأت فيه',
      'مسائل حساب ذهني سريعة',
      'تحدي ختامي أسبوعي من ١٠ مسائل',
    ],
    science: [
      'مراجعة مفهوم واحد من الترم الأول',
      'تلخيص درس تمهيدي للترم الثاني',
      'سؤال وجواب في المصطلح العلمي',
      'ملاحظة ظاهرة طبيعية في المنزل',
      'مراجعة أسئلة صح وخطأ مع التعليل',
      'اختبار سريع من ٥ أسئلة',
      'تثبيت النقاط الصعبة في كراسة الأخطاء',
    ],
    social: [
      'تحديد ٣ مدن على خريطة مصر التفاعلية',
      'قراءة قصة تاريخية/معلم مصري',
      'مقارنة بين الصحراء الغربية والشرقية',
      'جولة استكشاف للبحرين ونهر النيل',
      'اختبار الخريطة (٨ معالم)',
      'مراجعة مفاهيم الترم الثاني الأساسية',
      'ملخص أسبوعي للمعالم المحفوظة',
    ],
  };
  const arr = map[subj] || map.arabic;
  return arr[dayIdx % arr.length];
}

export function VacationStudyPlannerPanel({ activeStudent }: VacationStudyPlannerPanelProps) {
  const [config, setConfig] = useState<PlannerConfig>(() => loadConfig(activeStudent?.id));

  useEffect(() => {
    setConfig(loadConfig(activeStudent?.id));
  }, [activeStudent?.id]);

  const updateConfig = (next: PlannerConfig) => {
    setConfig(next);
    try {
      window.localStorage.setItem(storageKey(activeStudent?.id), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const labelA = SUBJECT_OPTIONS.find((s) => s.id === config.subjectA)?.label || 'العربية';
  const labelB = SUBJECT_OPTIONS.find((s) => s.id === config.subjectB)?.label || 'الرياضيات';

  const days = useMemo(() => {
    const splitA = Math.ceil(config.dailyMinutes * 0.5);
    const splitB = Math.max(5, config.dailyMinutes - splitA);
    return DAY_NAMES.map((dayName, i) => ({
      id: `d-${i}`,
      dayName,
      tasks: [
        {
          key: `d-${i}-a-${config.subjectA}`,
          minutes: splitA,
          subject: labelA,
          text: taskForSubject(config.subjectA, i),
        },
        {
          key: `d-${i}-b-${config.subjectB}`,
          minutes: splitB,
          subject: labelB,
          text: taskForSubject(config.subjectB, i),
        },
      ],
    }));
  }, [config.dailyMinutes, config.subjectA, config.subjectB, labelA, labelB]);

  const totalTasks = days.length * 2;
  const completedTasks = days.reduce(
    (sum, d) => sum + d.tasks.filter((t) => config.doneKeys.includes(t.key)).length,
    0,
  );
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const toggleTask = (key: string) => {
    const exists = config.doneKeys.includes(key);
    const nextKeys = exists
      ? config.doneKeys.filter((k) => k !== key)
      : [...config.doneKeys, key];
    if (!exists) {
      playCorrectSound();
      addBonusStars(1, activeStudent?.id);
    }
    updateConfig({ ...config, doneKeys: nextKeys });
  };

  const resetWeek = () => {
    updateConfig({ ...config, doneKeys: [] });
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-[#15489E]" aria-hidden="true" />
            جدول مذاكرة الإجازة (لوحة ولي الأمر)
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            اختر الوقت اليومي ومادتين للتركيز عليهما، وسيُقسّم الجدول الأسبوعي تلقائياً باسم الطالب.
          </p>
        </div>

        <button
          type="button"
          onClick={resetWeek}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-muted text-xs font-bold text-ink-muted hover:text-ink cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          تصفير الأسبوع
        </button>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-canvas border border-border-hairline rounded-xl p-3.5">
        <label className="space-y-1">
          <span className="text-[11px] font-bold text-ink-muted flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            الوقت اليومي
          </span>
          <select
            value={config.dailyMinutes}
            onChange={(e) => updateConfig({ ...config, dailyMinutes: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
          >
            {MINUTE_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {toArabicDigits(m)} دقيقة يومياً
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-bold text-ink-muted">المادة الأولى</span>
          <select
            value={config.subjectA}
            onChange={(e) => updateConfig({ ...config, subjectA: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
          >
            {SUBJECT_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1">
          <span className="text-[11px] font-bold text-ink-muted">المادة الثانية</span>
          <select
            value={config.subjectB}
            onChange={(e) => updateConfig({ ...config, subjectB: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
          >
            {SUBJECT_OPTIONS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Weekly Summary Report */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-ink flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
            تقرير الأسبوع: أُنجز {toArabicDigits(completedTasks)} من {toArabicDigits(totalTasks)} مهمة (
            {toArabicDigits(completedTasks * Math.round(config.dailyMinutes / 2))} دقيقة مذاكرة تقريباً)
          </span>
          <span className="text-[#15489E] tabular-nums">{toArabicDigits(progressPct)}٪</span>
        </div>
        <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-[#15489E] to-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 7-Day Task Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {days.map((day) => {
          const allDone = day.tasks.every((t) => config.doneKeys.includes(t.key));
          return (
            <div
              key={day.id}
              className={`rounded-xl border p-3.5 space-y-2.5 ${
                allDone ? 'bg-emerald-50/60 border-emerald-200' : 'bg-canvas border-border-hairline'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-extrabold text-ink">{day.dayName}</h3>
                {allDone && <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />}
              </div>

              <div className="space-y-2">
                {day.tasks.map((task) => {
                  const done = config.doneKeys.includes(task.key);
                  return (
                    <button
                      key={task.key}
                      type="button"
                      onClick={() => toggleTask(task.key)}
                      className={`w-full text-right p-2 rounded-lg border text-xs transition-colors flex items-start gap-2 cursor-pointer ${
                        done
                          ? 'bg-white border-emerald-300 text-emerald-800 line-through opacity-85'
                          : 'bg-surface border-border-hairline text-ink hover:border-[#15489E]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          done ? 'text-emerald-600' : 'text-ink-muted/50'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 leading-snug">
                        <strong className="block text-[10px] font-extrabold text-[#15489E] no-underline">
                          {task.subject} · {toArabicDigits(task.minutes)} د
                        </strong>
                        {task.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
