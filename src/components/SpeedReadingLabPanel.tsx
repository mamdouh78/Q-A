import { BookOpen, CheckCircle2, Play, RotateCcw, Square, Timer, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';

interface SpeedReadingLabPanelProps {
  gradeId: string;
  studentId?: string | null;
}

interface ReadingPassage {
  id: string;
  stage: 'lower' | 'upper' | 'prep';
  title: string;
  text: string;
  questions: {
    q: string;
    options: string[];
    correct: number;
  }[];
}

const PASSAGES: ReadingPassage[] = [
  {
    id: 'r-low-1',
    stage: 'lower',
    title: 'النحلة النشيطة',
    text: 'في صباح يوم مشمس خرجت النحلة الصغيرة من خليتها لتجمع رحيق الأزهار الملونة. حلّقت فوق الحديقة الواسعة وتعاونت مع أخواتها النحلات حتى امتلأت الخلية بالعسل اللذيذ المفيد للناس.',
    questions: [
      { q: 'متى خرجت النحلة من خليتها؟', options: ['في صباح يوم مشمس', 'في المساء', 'في ليلة ممطرة'], correct: 0 },
      { q: 'ماذا كانت تجمع النحلة؟', options: ['رحيق الأزهار', 'أوراق الشجر', 'حبات الرمل'], correct: 0 },
      { q: 'ما الدرس الذي نتعلمه من النحلة؟', options: ['التعاون والنشاط', 'الكسل والنوم', 'الغضب'], correct: 0 },
    ],
  },
  {
    id: 'r-up-1',
    stage: 'upper',
    title: 'طريق النجاح والتخطيط',
    text: 'ليس النجاح وليد الصدفة أبداً، بل هو ثمرة تنظيم الوقت والاجتهاد المستمر. الطالب الذكي يقسّم دروسه إلى مهام صغيرة كل يوم، ويراجع أخطاءه بهدوء قبل أن تتراكم، فيصل إلى الامتحان وهو واثق ومستعد تماماً.',
    questions: [
      { q: 'ما ثمرة النجاح حسب الفقرة؟', options: ['تنظيم الوقت والاجتهاد', 'الحظ فقط', 'السهر الطويل'], correct: 0 },
      { q: 'كيف يتعامل الطالب الذكي مع دروسه؟', options: ['يقسّمها إلى مهام صغيرة', 'يتركها لآخر يوم', 'يهمل المراجعة'], correct: 0 },
      { q: 'مضاد كلمة «واثق» هو:', options: ['متردد', 'سعيد', 'مجتهد'], correct: 0 },
    ],
  },
  {
    id: 'r-prep-1',
    stage: 'prep',
    title: 'مصر والطاقة النظيفة',
    text: 'اتجهت مصر في السنوات الأخيرة نحو التوسع في مشروعات الطاقة المتجددة كطاقة الشمس والرياح، وأنشأت مجمع بنبان في أسوان ليكون من أكبر محطات الطاقة الشمسية عالمياً، مما يسهم في حماية البيئة وتقليل الانبعاثات الضارة وتحقيق التنمية المستدامة للأجيال القادمة.',
    questions: [
      { q: 'أين يقع مجمع بنبان للطاقة الشمسية؟', options: ['في أسوان', 'في الإسكندرية', 'في مطروح'], correct: 0 },
      { q: 'ما الهدف الرئيسي من مشروعات الطاقة النظيفة؟', options: ['حماية البيئة والتنمية المستدامة', 'زيادة التلوث', 'استهلاك الفحم'], correct: 0 },
      { q: 'مفرد كلمة «الانبعاثات» هو:', options: ['الانبعاث', 'الباعث', 'المبعوث'], correct: 0 },
    ],
  },
];

function inferStage(gradeId: string): 'lower' | 'upper' | 'prep' {
  if (['grade-1p', 'grade-2p', 'grade-3p'].includes(gradeId)) return 'lower';
  if (['grade-4p', 'grade-5p', 'grade-6p'].includes(gradeId)) return 'upper';
  return 'prep';
}

function bestKey(studentId?: string | null): string {
  return `alidrisi_speed_reading_best_v1_${studentId || 'guest'}`;
}

export function SpeedReadingLabPanel({ gradeId, studentId }: SpeedReadingLabPanelProps) {
  const [stage, setStage] = useState<'lower' | 'upper' | 'prep'>(() => inferStage(gradeId));
  const [phase, setPhase] = useState<'ready' | 'reading' | 'quiz' | 'done'>('ready');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [bestWpm, setBestWpm] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(bestKey(studentId)) || '0');
    } catch {
      return 0;
    }
  });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setStage(inferStage(gradeId));
    setPhase('ready');
    setElapsedSec(0);
    setAnswers({});
  }, [gradeId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const passage = useMemo(
    () => PASSAGES.find((p) => p.stage === stage) || PASSAGES[0],
    [stage],
  );
  const wordCount = useMemo(
    () => passage.text.trim().split(/\s+/).filter(Boolean).length,
    [passage],
  );
  const wpm = elapsedSec > 0 ? Math.round((wordCount / elapsedSec) * 60) : 0;

  const startReading = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setElapsedSec(0);
    setAnswers({});
    setPhase('reading');
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
  };

  const stopReading = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setPhase('quiz');
  };

  const pickAnswer = (qIdx: number, optIdx: number) => {
    if (answers[qIdx] !== undefined) return;
    const next = { ...answers, [qIdx]: optIdx };
    setAnswers(next);
    const ok = optIdx === passage.questions[qIdx].correct;
    if (ok) playCorrectSound();
    else playWrongSound();

    if (Object.keys(next).length === passage.questions.length) {
      const correctCount = passage.questions.filter((q, i) => next[i] === q.correct).length;
      setPhase('done');
      if (correctCount >= 2 && wpm > bestWpm) {
        setBestWpm(wpm);
        try {
          localStorage.setItem(bestKey(studentId), String(wpm));
        } catch {
          // ignore
        }
      }
      addBonusStars(Math.max(1, correctCount * 2), studentId);
      if (correctCount === passage.questions.length) playCelebrationSound();
    }
  };

  const correctTotal = passage.questions.filter((q, i) => answers[i] === q.correct).length;

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-sky-600" aria-hidden="true" />
            مختبر القراءة السريعة والطلاقة
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            اقرأ الفقرة بتركيز لقياس سرعتك (كلمة في الدقيقة)، ثم أجب عن ٣ أسئلة لقياس الفهم!
          </p>
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1 shrink-0">
          {[
            { id: 'lower' as const, label: '١–٣ ب' },
            { id: 'upper' as const, label: '٤–٦ ب' },
            { id: 'prep' as const, label: 'الإعدادي' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (timerRef.current) window.clearInterval(timerRef.current);
                setStage(s.id);
                setPhase('ready');
                setElapsedSec(0);
                setAnswers({});
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                stage === s.id ? 'bg-[#15489E] text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {phase === 'ready' && (
        <div className="rounded-2xl border border-border-hairline bg-canvas p-6 text-center space-y-4">
          <h3 className="font-display text-lg font-extrabold text-ink">{passage.title}</h3>
          <p className="text-xs sm:text-sm text-ink-muted">
            عدد الكلمات: <strong>{toArabicDigits(wordCount)} كلمة</strong>
            {bestWpm > 0 ? ` · أفضل سرعة لك: ${toArabicDigits(bestWpm)} كلمة/دقيقة` : ''}
          </p>
          <button
            type="button"
            onClick={startReading}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#15489E] text-white text-sm font-extrabold cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            ابدأ القراءة الآن
          </button>
        </div>
      )}

      {phase === 'reading' && (
        <div className="rounded-2xl border-2 border-[#15489E]/40 bg-canvas p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between text-xs sm:text-sm font-extrabold">
            <span className="text-[#15489E]">{passage.title}</span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sky-100 text-sky-900 tabular-nums">
              <Timer className="w-4 h-4" aria-hidden="true" />
              {toArabicDigits(elapsedSec)} ث
            </span>
          </div>

          <p className="text-lg sm:text-xl leading-[2] font-semibold text-ink">{passage.text}</p>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={stopReading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-extrabold hover:bg-emerald-700 cursor-pointer"
            >
              <Square className="w-4 h-4" aria-hidden="true" />
              أنهيت القراءة — ابدأ الأسئلة
            </button>
          </div>
        </div>
      )}

      {(phase === 'quiz' || phase === 'done') && (
        <div className="space-y-4">
          <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-sky-900 tabular-nums">
            <span>الزمن: {toArabicDigits(elapsedSec)} ثانية</span>
            <span>سرعتك: {toArabicDigits(wpm)} كلمة/دقيقة</span>
            {phase === 'done' && (
              <span className="text-emerald-700">
                الفهم: {toArabicDigits(correctTotal)} / {toArabicDigits(passage.questions.length)}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {passage.questions.map((item, qIdx) => {
              const picked = answers[qIdx];
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-border-hairline bg-canvas p-4 space-y-2.5"
                >
                  <p className="text-sm font-extrabold text-ink">
                    {toArabicDigits(qIdx + 1)}. {item.q}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {item.options.map((opt, optIdx) => {
                      let cls = 'bg-surface border-border-hairline text-ink hover:border-[#15489E]';
                      if (picked !== undefined) {
                        if (optIdx === item.correct) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                        else if (optIdx === picked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                        else cls = 'bg-surface border-border-hairline text-ink-muted opacity-60';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => pickAnswer(qIdx, optIdx)}
                          className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {picked !== undefined && (
                    <p
                      className={`text-xs font-bold inline-flex items-center gap-1 ${
                        picked === item.correct ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {picked === item.correct ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          إجابة صحيحة!
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          الصحيح: {item.options[item.correct]}
                        </>
                      )}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {phase === 'done' && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={startReading}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                اقرأ مرة ثانية وحسّن سرعتك
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
