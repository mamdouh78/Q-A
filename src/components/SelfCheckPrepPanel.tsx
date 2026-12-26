import {
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import type { StudyQuestion } from '../types';
import { CelebrationOverlay } from './CelebrationOverlay';

interface SelfCheckPrepPanelProps {
  gradeId: string;
  questions: StudyQuestion[];
  studentId?: string | null;
  onRecordAnswer?: (q: StudyQuestion, isCorrect: boolean) => void;
}

const SUBJECT_TIPS: Record<string, { fullMark: string; trap: string }> = {
  arabic: {
    fullMark: 'اقرأ الجملة كاملة وحدّد نوعها (اسمية أم فعلية) قبل الإعراب، وتأكد من علامة الإعراب.',
    trap: 'لا تخلط بين خبر (كان) المنصوب وخبر (إنّ) المرفوع، ولا تنسَ علامة المثنى والجمع.',
  },
  english: {
    fullMark: 'ابحث عن الكلمة الدالة على الزمن (yesterday, every day, tomorrow) قبل اختيار الفعل.',
    trap: 'بعد did / didn’t / will / can يأتي الفعل في المصدر دائماً دون إضافات.',
  },
  math: {
    fullMark: 'اكتب القانون والخطوات بوضوح، ثم راجع الوحدة والإشارة السالبة والموجبة في النهاية.',
    trap: 'أشهر خطأ هو التسرع في أول خطوة أو نسيان تحويل الوحدات قبل الجمع أو المقارنة.',
  },
  science: {
    fullMark: 'اربط المصطلح العلمي بوظيفته ومثاله الواقعي، واستخدم الكلمات المفتاحية الدقيقة.',
    trap: 'انتبه للنفي في السؤال مثل (ما عدا / لا يُعدّ / خطأ) قبل اختيار الإجابة.',
  },
  social: {
    fullMark: 'استحضر الخريطة والترتيب الزمني للأحداث عند الإجابة عن «بم تفسّر» أو «ما النتائج».',
    trap: 'فرّق جيداً بين السبب (بم تفسّر) والنتيجة (ما النتائج المترتبة على).',
  },
};

const DEFAULT_TIP = {
  fullMark: 'اقرأ السؤال مرتين واستبعد الإجابتين غير المنطقيتين أولاً قبل الاختيار النهائي.',
  trap: 'تجنب التسرّع في اختيار أول كلمة مألوفة؛ دقّق في تفاصيل العبارة كلها.',
};

export function SelfCheckPrepPanel({
  gradeId,
  questions,
  studentId,
  onRecordAnswer,
}: SelfCheckPrepPanelProps) {
  const [seed, setSeed] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongSubjects, setWrongSubjects] = useState<Record<string, number>>({});
  const [celKey, setCelKey] = useState(0);

  const mcqPool = useMemo(() => {
    const valid = questions.filter(
      (q) =>
        q.type === 'mcq' &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        typeof q.correctOptionIndex === 'number' &&
        (q.gradeId === gradeId || (!gradeId && true)),
    );
    const filtered =
      subjectFilter === 'all' ? valid : valid.filter((q) => q.subjectId === subjectFilter);
    return filtered.length >= 5 ? filtered : valid;
  }, [questions, gradeId, subjectFilter]);

  const availableSubjects = useMemo(() => {
    const ids = new Set(
      questions
        .filter(
          (q) =>
            q.gradeId === gradeId &&
            q.type === 'mcq' &&
            Array.isArray(q.options) &&
            typeof q.correctOptionIndex === 'number',
        )
        .map((q) => q.subjectId),
    );
    return Array.from(ids);
  }, [questions, gradeId]);

  const roundQuestions = useMemo(() => {
    const copy = [...mcqPool];
    // Deterministic-ish shuffle tied to seed
    copy.sort((a, b) => {
      const ha = (a.id.charCodeAt(0) + seed * 31 + a.prompt.length) % 97;
      const hb = (b.id.charCodeAt(0) + seed * 31 + b.prompt.length) % 97;
      return ha - hb;
    });
    return copy.slice(0, Math.min(8, copy.length));
  }, [mcqPool, seed]);

  const finished = roundQuestions.length > 0 && idx >= roundQuestions.length;
  const current = roundQuestions[idx];
  const tip = (current && SUBJECT_TIPS[current.subjectId]) || DEFAULT_TIP;

  const handlePick = (optIdx: number) => {
    if (!current || picked !== null) return;
    setPicked(optIdx);
    const ok = optIdx === current.correctOptionIndex;
    onRecordAnswer?.(current, ok);
    if (ok) {
      playCorrectSound();
      setCorrectCount((c) => c + 1);
    } else {
      playWrongSound();
      setWrongSubjects((prev) => ({
        ...prev,
        [current.subjectId]: (prev[current.subjectId] || 0) + 1,
      }));
    }
  };

  const handleNext = () => {
    const nextIdx = idx + 1;
    setPicked(null);
    setIdx(nextIdx);
    if (nextIdx >= roundQuestions.length) {
      addBonusStars(Math.max(2, correctCount), studentId);
      if (correctCount >= Math.ceil(roundQuestions.length * 0.7)) {
        playCelebrationSound();
        setCelKey((k) => k + 1);
      }
    }
  };

  const restart = () => {
    setSeed((s) => s + 1);
    setIdx(0);
    setPicked(null);
    setCorrectCount(0);
    setWrongSubjects({});
  };

  if (roundQuestions.length === 0) {
    return (
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 text-center text-sm text-ink-muted">
        لا توجد أسئلة اختيار من متعدد كافية لهذا الصف حالياً.
      </section>
    );
  }

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celKey}
        mode="big"
        message={`ممتاز! نتيجة هادئة ودقيقة: ${toArabicDigits(correctCount)}/${toArabicDigits(roundQuestions.length)}`}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            تحدي «صحّح لنفسك» بالوقت الهادئ
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            مراجعة عميقة دون ضغط مؤقت: بعد كل سؤال تظهر نصيحة الدرجة النهائية والفخ الشائع.
          </p>
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value);
            setIdx(0);
            setPicked(null);
            setCorrectCount(0);
            setWrongSubjects({});
          }}
          aria-label="تصفية حسب المادة"
          className="px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
        >
          <option value="all">كل المواد</option>
          {availableSubjects.map((sid) => (
            <option key={sid} value={sid}>
              {SUBJECT_MAP[sid]?.name || sid}
            </option>
          ))}
        </select>
      </div>

      {finished ? (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-6 text-center space-y-4">
          <Trophy className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-display text-xl font-extrabold text-ink">انتهت جلسة المراجعة الهادئة</h3>
            <p className="text-sm text-ink-muted tabular-nums">
              أجبت <strong className="text-emerald-700">{toArabicDigits(correctCount)}</strong> من{' '}
              <strong>{toArabicDigits(roundQuestions.length)}</strong> إجابة صحيحة.
            </p>
          </div>

          {Object.keys(wrongSubjects).length > 0 && (
            <div className="rounded-xl bg-surface border border-border-hairline p-4 max-w-md mx-auto text-right space-y-1.5">
              <p className="text-xs font-extrabold text-ink flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-600" aria-hidden="true" />
                مواد ننصح بمراجعتها بهدوء قبل الترم الثاني:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(wrongSubjects).map(([sid, cnt]) => (
                  <span
                    key={sid}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold"
                  >
                    {SUBJECT_MAP[sid]?.name || sid} ({toArabicDigits(cnt)})
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={restart}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            جلسة جديدة
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-border-hairline bg-canvas p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-lg bg-[#EEF4FF] text-[#15489E]">
              {SUBJECT_MAP[current.subjectId]?.name || 'عام'}
            </span>
            <span className="text-ink-muted tabular-nums">
              سؤال {toArabicDigits(idx + 1)} من {toArabicDigits(roundQuestions.length)} · صح:{' '}
              {toArabicDigits(correctCount)}
            </span>
          </div>

          <p className="font-display text-base sm:text-lg font-extrabold text-ink leading-relaxed">
            {current.prompt}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(current.options || []).map((opt, i) => {
              const isPicked = picked === i;
              const isRight = i === current.correctOptionIndex;
              let cls =
                'bg-surface border-border-hairline text-ink hover:border-[#15489E] hover:bg-[#EEF4FF]';
              if (picked !== null) {
                if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                else cls = 'bg-surface border-border-hairline text-ink-muted opacity-70';
              }
              return (
                <button
                  key={`${current.id}-opt-${i}`}
                  type="button"
                  onClick={() => handlePick(i)}
                  disabled={picked !== null}
                  className={`text-right px-4 py-3 rounded-xl border-2 text-sm font-bold transition-colors cursor-pointer ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="space-y-3 pt-2 border-t border-border-hairline">
              <div
                className={`rounded-xl border p-3.5 text-xs sm:text-sm font-bold flex items-start gap-2 ${
                  picked === current.correctOptionIndex
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {picked === current.correctOptionIndex ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <p>
                    {picked === current.correctOptionIndex
                      ? 'إجابة دقيقة وممتازة!'
                      : `الإجابة الأدق: ${current.options?.[current.correctOptionIndex ?? 0] ?? ''}`}
                  </p>
                  {current.answer && (
                    <p className="font-medium opacity-90">{current.answer}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-sky-900 space-y-1">
                  <p className="font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    إزاي تجيب الدرجة النهائية؟
                  </p>
                  <p className="leading-relaxed">{tip.fullMark}</p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900 space-y-1">
                  <p className="font-extrabold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                    فخ شائع احذر منه
                  </p>
                  <p className="leading-relaxed">{tip.trap}</p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {idx + 1 >= roundQuestions.length ? 'عرض ملخص الجلسة' : 'السؤال التالي ←'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
