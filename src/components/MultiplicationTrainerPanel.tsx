import {
  CheckCircle2,
  Grid3X3,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Timer,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
} from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay } from './CelebrationOverlay';
import { speakText } from './InteractiveExamLab';

interface MultiplicationTrainerPanelProps {
  studentId?: string | null;
}

interface TableStats {
  attempts: Record<number, number>;
  wrongs: Record<number, number>;
  bestScore: number;
}

const DEFAULT_STATS: TableStats = { attempts: {}, wrongs: {}, bestScore: 0 };

function statsKey(studentId?: string | null): string {
  return `alidrisi_mult_stats_v1_${studentId || 'guest'}`;
}

function loadStats(studentId?: string | null): TableStats {
  try {
    const raw = window.localStorage.getItem(statsKey(studentId));
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<TableStats>;
    return {
      attempts: parsed.attempts && typeof parsed.attempts === 'object' ? parsed.attempts : {},
      wrongs: parsed.wrongs && typeof parsed.wrongs === 'object' ? parsed.wrongs : {},
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function saveStats(stats: TableStats, studentId?: string | null): void {
  try {
    window.localStorage.setItem(statsKey(studentId), JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

interface QuizQuestion {
  a: number;
  b: number;
  answer: number;
  options: number[];
}

function makeQuestion(stats: TableStats, focusTable: number | 'smart'): QuizQuestion {
  let a: number;
  if (focusTable !== 'smart') {
    a = focusTable;
  } else {
    // Weight tables with more mistakes higher
    const weights: { n: number; w: number }[] = [];
    for (let n = 2; n <= 12; n += 1) {
      const wrongCount = stats.wrongs[n] || 0;
      const attemptCount = stats.attempts[n] || 0;
      const weakBoost = attemptCount === 0 ? 1.5 : 1 + (wrongCount / Math.max(1, attemptCount)) * 4;
      weights.push({ n, w: weakBoost });
    }
    const totalW = weights.reduce((s, x) => s + x.w, 0);
    let r = Math.random() * totalW;
    a = 2;
    for (const item of weights) {
      r -= item.w;
      if (r <= 0) {
        a = item.n;
        break;
      }
    }
  }
  const b = Math.floor(Math.random() * 11) + 2; // 2..12
  const answer = a * b;
  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const delta = (Math.floor(Math.random() * 5) - 2) * (Math.random() < 0.5 ? a : 1);
    const candidate = answer + (delta === 0 ? a : delta);
    if (candidate > 0 && candidate !== answer) {
      opts.add(candidate);
    }
  }
  return {
    a,
    b,
    answer,
    options: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

export function MultiplicationTrainerPanel({ studentId }: MultiplicationTrainerPanelProps) {
  const [mode, setMode] = useState<'explore' | 'quiz'>('explore');
  const [selectedTable, setSelectedTable] = useState<number>(3);
  const [activeRow, setActiveRow] = useState<number>(4);
  const [stats, setStats] = useState<TableStats>(() => loadStats(studentId));

  // Quiz state
  const [focusMode, setFocusMode] = useState<'smart' | number>('smart');
  const [quizPhase, setQuizPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [currentQ, setCurrentQ] = useState<QuizQuestion | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [lastPicked, setLastPicked] = useState<number | null>(null);
  const [celKey, setCelKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setStats(loadStats(studentId));
  }, [studentId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const weakTables = useMemo(() => {
    return Array.from({ length: 11 }, (_, i) => i + 2)
      .map((n) => ({
        n,
        attempts: stats.attempts[n] || 0,
        wrongs: stats.wrongs[n] || 0,
        acc:
          (stats.attempts[n] || 0) > 0
            ? Math.round((((stats.attempts[n] || 0) - (stats.wrongs[n] || 0)) / (stats.attempts[n] || 1)) * 100)
            : null,
      }))
      .filter((t) => t.attempts > 0 && t.wrongs > 0)
      .sort((x, y) => (x.acc ?? 100) - (y.acc ?? 100))
      .slice(0, 3);
  }, [stats]);

  const finishQuiz = useCallback(
    (finalScore: number, currentStats: TableStats) => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setQuizPhase('done');
      const nextBest = Math.max(currentStats.bestScore, finalScore);
      const updated = { ...currentStats, bestScore: nextBest };
      setStats(updated);
      saveStats(updated, studentId);
      if (finalScore >= 5) {
        addBonusStars(Math.min(10, Math.floor(finalScore / 2)), studentId);
        playCelebrationSound();
        setCelKey((k) => k + 1);
      }
    },
    [studentId],
  );

  const startQuiz = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setScore(0);
    setWrongCount(0);
    setStreak(0);
    setSecondsLeft(60);
    setFeedback(null);
    setLastPicked(null);
    setQuizPhase('running');
    setCurrentQ(makeQuestion(stats, focusMode));

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (quizPhase === 'running' && secondsLeft === 0) {
      finishQuiz(score, stats);
    }
  }, [secondsLeft, quizPhase, score, stats, finishQuiz]);

  const handleAnswer = (val: number) => {
    if (!currentQ || feedback !== null || quizPhase !== 'running') return;
    setLastPicked(val);
    const isCorrect = val === currentQ.answer;
    const nextStats: TableStats = {
      ...stats,
      attempts: { ...stats.attempts, [currentQ.a]: (stats.attempts[currentQ.a] || 0) + 1 },
      wrongs: {
        ...stats.wrongs,
        [currentQ.a]: (stats.wrongs[currentQ.a] || 0) + (isCorrect ? 0 : 1),
      },
    };
    setStats(nextStats);
    saveStats(nextStats, studentId);

    if (isCorrect) {
      playCorrectSound();
      setFeedback('correct');
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      playWrongSound();
      setFeedback('wrong');
      setWrongCount((w) => w + 1);
      setStreak(0);
    }

    window.setTimeout(() => {
      setFeedback(null);
      setLastPicked(null);
      setCurrentQ(makeQuestion(nextStats, focusMode));
    }, isCorrect ? 380 : 850);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celKey}
        mode="big"
        message={`أحسنت! سجّلت ${toArabicDigits(score)} إجابة صحيحة`}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-amber-600" aria-hidden="true" />
            جدول الضرب التفاعلي باللعب
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            استكشف الجداول بصرياً بالمجموعات، ثم اختبر نفسك في تحدي ٦٠ ثانية يركّز على أخطائك.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => {
              setMode('explore');
              if (timerRef.current) window.clearInterval(timerRef.current);
              setQuizPhase('ready');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              mode === 'explore' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            استكشاف الجداول
          </button>
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              mode === 'quiz' ? 'bg-[#15489E] text-white shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            تحدي ٦٠ ثانية
          </button>
        </div>
      </div>

      {/* Weak tables banner */}
      {weakTables.length > 0 && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-amber-900 font-semibold">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>جداول تحتاج مراجعة إضافية:</span>
            {weakTables.map((t) => (
              <button
                key={t.n}
                type="button"
                onClick={() => {
                  setFocusMode(t.n);
                  setMode('quiz');
                }}
                className="px-2 py-0.5 rounded-md bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                جدول {toArabicDigits(t.n)} ({toArabicDigits(t.acc ?? 0)}٪)
              </button>
            ))}
          </div>
          <span className="text-amber-700 font-bold tabular-nums">
            أفضل رقم: {toArabicDigits(stats.bestScore)}
          </span>
        </div>
      )}

      {mode === 'explore' ? (
        <div className="space-y-4">
          {/* Table selector 1..12 */}
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setSelectedTable(n);
                  setActiveRow(Math.min(activeRow, 12));
                }}
                className={`w-10 h-10 rounded-xl text-sm font-extrabold border transition-colors cursor-pointer tabular-nums ${
                  selectedTable === n
                    ? 'bg-[#15489E] text-white border-[#15489E]'
                    : 'bg-canvas border-border-hairline text-ink hover:border-accent'
                }`}
              >
                {toArabicDigits(n)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Equations List */}
            <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((row) => {
                const isSelected = activeRow === row;
                return (
                  <button
                    key={row}
                    type="button"
                    onClick={() => {
                      setActiveRow(row);
                      speakText(`${selectedTable} في ${row} يساوي ${selectedTable * row}`, 'ar');
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-[#EEF4FF] border-[#15489E] text-[#15489E] font-extrabold shadow-xs'
                        : 'bg-canvas border-border-hairline text-ink hover:border-accent'
                    }`}
                  >
                    <span className="text-sm sm:text-base font-bold">
                      {toArabicDigits(selectedTable)} × {toArabicDigits(row)} = {toArabicDigits(selectedTable * row)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Visual Dot Array */}
            <div className="lg:col-span-6 rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm sm:text-base font-extrabold text-ink">
                  تصوّر بصري: {toArabicDigits(selectedTable)} مجموعات × {toArabicDigits(activeRow)} عناصر
                </p>
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      `${selectedTable} في ${activeRow} يساوي ${selectedTable * activeRow}`,
                      'ar',
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  اسمع
                </button>
              </div>

              <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto p-2 rounded-xl bg-surface border border-border-hairline">
                {Array.from({ length: selectedTable }, (_, gIdx) => (
                  <div
                    key={gIdx}
                    className="flex flex-wrap gap-1 p-1.5 rounded-lg bg-amber-50 border border-amber-200 max-w-[110px]"
                  >
                    {Array.from({ length: activeRow }, (_, dIdx) => (
                      <span
                        key={dIdx}
                        className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"
                      />
                    ))}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-ink-muted pt-1">
                <span>
                  المجموع الكلي:{' '}
                  <strong className="text-[#15489E] font-extrabold text-sm">
                    {toArabicDigits(selectedTable * activeRow)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setFocusMode(selectedTable);
                    setMode('quiz');
                    setQuizPhase('ready');
                  }}
                  className="font-bold text-accent hover:underline cursor-pointer"
                >
                  اختبر جدول {toArabicDigits(selectedTable)} ←
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : quizPhase === 'ready' ? (
        <div className="rounded-2xl border border-border-hairline bg-canvas p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
            <Timer className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-lg font-extrabold text-ink">
              تحدي جدول الضرب في ٦٠ ثانية
            </h3>
            <p className="text-xs sm:text-sm text-ink-muted">
              اختر الوضع الذكي للتركيز تلقائياً على الجداول التي تخطئ فيها، أو اختر جدولاً محدداً.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-xl mx-auto">
            <button
              type="button"
              onClick={() => setFocusMode('smart')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                focusMode === 'smart'
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-surface border-border-hairline text-ink hover:border-amber-400'
              }`}
            >
              ذكي (يركّز على أخطائك)
            </button>
            {Array.from({ length: 11 }, (_, i) => i + 2).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setFocusMode(n)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer tabular-nums ${
                  focusMode === n
                    ? 'bg-[#15489E] text-white border-[#15489E]'
                    : 'bg-surface border-border-hairline text-ink hover:border-accent'
                }`}
              >
                ×{toArabicDigits(n)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={startQuiz}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#15489E] text-white text-sm font-extrabold hover:opacity-95 cursor-pointer"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            ابدأ التحدي الآن
          </button>
        </div>
      ) : quizPhase === 'running' && currentQ ? (
        <div className="rounded-2xl border border-border-hairline bg-canvas p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full tabular-nums ${
                secondsLeft <= 10 ? 'bg-rose-100 text-rose-800' : 'bg-sky-100 text-sky-900'
              }`}
            >
              <Timer className="w-4 h-4" aria-hidden="true" />
              {toArabicDigits(secondsLeft)} ثانية
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 tabular-nums">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              صح: {toArabicDigits(score)}
            </span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                سلسلة: {toArabicDigits(streak)}
              </span>
            )}
          </div>

          <div className="text-center py-4">
            <p className="font-display text-4xl sm:text-5xl font-extrabold text-ink tabular-nums" dir="ltr">
              {currentQ.a} × {currentQ.b} = ?
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
            {currentQ.options.map((opt) => {
              const isPicked = lastPicked === opt;
              const isCorrectOpt = opt === currentQ.answer;
              let cls =
                'bg-surface border-border-hairline text-ink hover:border-[#15489E] hover:bg-[#EEF4FF]';
              if (feedback !== null) {
                if (isCorrectOpt) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                else cls = 'bg-surface border-border-hairline text-ink-muted opacity-60';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => handleAnswer(opt)}
                  disabled={feedback !== null}
                  className={`py-4 rounded-xl border-2 text-2xl font-extrabold transition-colors tabular-nums cursor-pointer ${cls}`}
                >
                  {toArabicDigits(opt)}
                </button>
              );
            })}
          </div>

          {feedback === 'wrong' && (
            <p className="text-center text-xs sm:text-sm font-bold text-rose-700 flex items-center justify-center gap-1">
              <XCircle className="w-4 h-4" aria-hidden="true" />
              الإجابة الصحيحة: {toArabicDigits(currentQ.answer)}
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 text-center space-y-4">
          <Trophy className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
          <div className="space-y-1">
            <h3 className="font-display text-xl font-extrabold text-ink">انتهى الوقت! نتيجة رائعة</h3>
            <p className="text-sm text-ink-muted tabular-nums">
              أجبت <strong className="text-emerald-700">{toArabicDigits(score)}</strong> صح و{' '}
              <strong className="text-rose-700">{toArabicDigits(wrongCount)}</strong> خطأ · أفضل رقم لك:{' '}
              <strong>{toArabicDigits(stats.bestScore)}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={startQuiz}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              العب جولة أخرى
            </button>
            <button
              type="button"
              onClick={() => setMode('explore')}
              className="px-4 py-2.5 rounded-xl bg-surface border border-border-hairline text-sm font-bold text-ink cursor-pointer"
            >
              راجع الجداول
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
