import { ArrowLeft, CheckCircle2, Play, RotateCcw, Sparkles, Trophy, Volume2, VolumeX, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import {
  getFreshnessStats,
  getRotationScopeKey,
  pickFreshQuestions,
  resetSeenHistory,
  shuffleArray,
  shuffleQuestionOptions,
} from '../lib/questionRotation';
import {
  isSoundMuted,
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { readQuestionAloud, stopAllSpeech } from '../lib/speech';
import type { StudyQuestion } from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface QuizModeProps {
  questions: StudyQuestion[];
  onRecordAnswer: (question: StudyQuestion, isCorrect: boolean) => void;
  onFinishQuiz: (totalQuestions: number, correctAnswers: number) => void;
}

type QuizPhase = 'setup' | 'active' | 'result';

interface AnswerRecord {
  question: StudyQuestion;
  isCorrect: boolean;
  userAnswerText: string;
}

export function QuizMode({ questions, onRecordAnswer, onFinishQuiz }: QuizModeProps) {
  const [phase, setPhase] = useState<QuizPhase>('setup');
  const [desiredCount, setDesiredCount] = useState<number>(Math.min(10, questions.length));
  const [quizItems, setQuizItems] = useState<StudyQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | boolean | null>(null);
  const [qaRevealed, setQaRevealed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCurrentCorrect, setIsCurrentCorrect] = useState<boolean>(false);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [freshnessRev, setFreshnessRev] = useState(0);
  const isYoungGrade = ['grade-1p', 'grade-2p', 'grade-3p'].includes(questions[0]?.gradeId || '');
  const [autoRead, setAutoRead] = useState<boolean>(isYoungGrade);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'big', message: '' });

  useEffect(() => {
    setAutoRead(['grade-1p', 'grade-2p', 'grade-3p'].includes(questions[0]?.gradeId || ''));
  }, [questions]);

  useEffect(() => {
    if (phase !== 'active' || !autoRead || isSoundMuted()) return;
    const item = quizItems[currentIdx];
    if (!item) return;
    const t = window.setTimeout(() => {
      readQuestionAloud(item, 0.88);
    }, 240);
    return () => {
      window.clearTimeout(t);
      stopAllSpeech();
    };
  }, [phase, autoRead, currentIdx, quizItems]);

  useEffect(() => () => stopAllSpeech(), []);

  const triggerCelebration = useCallback(
    (mode: CelebrationMode, customMessage?: string, speak = false) => {
      const msg = customMessage || pickPraisePhrase(mode);
      setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
      if (speak) speakEncouragement(msg);
    },
    [],
  );

  const rotationKey = useMemo(
    () => getRotationScopeKey(null, `quiz-${questions[0]?.gradeId || 'all'}-${questions[0]?.subjectId || 'all'}`),
    [questions],
  );

  const freshness = useMemo(
    () => getFreshnessStats(questions, rotationKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [questions, rotationKey, freshnessRev],
  );

  const availableCounts = useMemo(() => {
    const opts: number[] = [];
    if (questions.length >= 5) opts.push(5);
    if (questions.length >= 10) opts.push(10);
    if (!opts.includes(questions.length)) opts.push(questions.length);
    return opts;
  }, [questions.length]);

  const startQuiz = (pool: StudyQuestion[]) => {
    setQuizItems(pool);
    setCurrentIdx(0);
    setSelectedChoice(null);
    setQaRevealed(false);
    setSubmitted(false);
    setIsCurrentCorrect(false);
    setRecords([]);
    setPhase('active');
  };

  const handleStartNew = () => {
    const count = Math.min(desiredCount, questions.length);
    const fresh = pickFreshQuestions(questions, count, rotationKey, true).map((q) =>
      shuffleQuestionOptions(q),
    );
    setFreshnessRev((n) => n + 1);
    startQuiz(fresh);
  };

  const handleRetryWrong = () => {
    const wrong = records.filter((r) => !r.isCorrect).map((r) => r.question);
    if (wrong.length > 0) {
      startQuiz(shuffleArray(wrong));
    } else {
      handleStartNew();
    }
  };

  const handleAnswerMcqOrBool = (choice: number | boolean) => {
    if (submitted) return;
    const current = quizItems[currentIdx];
    setSelectedChoice(choice);
    setSubmitted(true);

    let correct = false;
    let userText = '';
    if (current.type === 'mcq' && typeof choice === 'number') {
      correct = choice === current.correctOptionIndex;
      userText = current.options?.[choice] || '';
    } else if (current.type === 'true_false' && typeof choice === 'boolean') {
      correct = choice === current.booleanAnswer;
      userText = choice ? 'صح' : 'خطأ';
    }

    setIsCurrentCorrect(correct);
    if (correct) {
      playCorrectSound();
      triggerCelebration('mini');
    } else {
      playWrongSound();
    }
    setRecords((prev) => [...prev, { question: current, isCorrect: correct, userAnswerText: userText }]);
    onRecordAnswer(current, correct);
  };

  const handleSelfGradeQa = (correct: boolean) => {
    if (submitted) return;
    const current = quizItems[currentIdx];
    setSubmitted(true);
    setIsCurrentCorrect(correct);
    if (correct) {
      playCorrectSound();
      triggerCelebration('mini');
    } else {
      playWrongSound();
    }
    setRecords((prev) => [
      ...prev,
      {
        question: current,
        isCorrect: correct,
        userAnswerText: correct ? 'إجابة صحيحة (تقييم ذاتي)' : 'تحتاج مراجعة (تقييم ذاتي)',
      },
    ]);
    onRecordAnswer(current, correct);
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= quizItems.length) {
      const total = quizItems.length;
      const correctCount = records.filter((r) => r.isCorrect).length;
      const pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
      setPhase('result');
      if (pct >= 60) {
        playCelebrationSound(true);
        const msg =
          pct >= 85
            ? 'ممتاز يا بطل! أداء رائع يستحق التصفيق!'
            : pickPraisePhrase('big');
        triggerCelebration('big', msg, true);
      } else {
        playCorrectSound();
      }
      onFinishQuiz(total, correctCount);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedChoice(null);
      setQaRevealed(false);
      setSubmitted(false);
      setIsCurrentCorrect(false);
    }
  };

  if (phase === 'setup') {
    const effectiveCount = Math.min(desiredCount, questions.length);
    return (
      <div className="max-w-2xl mx-auto bg-surface border border-border-hairline rounded-2xl p-6 sm:p-10 text-center space-y-6">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-ink">اختبار تفاعلي سريع</h2>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed">
            سيتم سحب أسئلة جديدة غير مكررة أولاً ({toArabicDigits(freshness.unseen)} جديد من أصل{' '}
            {toArabicDigits(questions.length)} سؤال متاح) مع تصحيح فوري وشرح لكل إجابة.
          </p>
          {freshness.seen > 0 && (
            <button
              type="button"
              onClick={() => {
                resetSeenHistory(rotationKey);
                setFreshnessRev((n) => n + 1);
              }}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-border-hairline bg-canvas text-xs font-semibold text-ink-muted hover:text-ink hover:border-accent cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              تصفير سجل الأسئلة ({toArabicDigits(freshness.seen)})
            </button>
          )}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-semibold text-ink">اختر عدد الأسئلة:</p>
          <div className="inline-flex items-center gap-1.5 p-1 bg-surface-muted rounded-lg">
            {availableCounts.map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setDesiredCount(cnt)}
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                  effectiveCount === cnt
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {cnt === questions.length ? `الكل (${toArabicDigits(cnt)})` : `${toArabicDigits(cnt)} أسئلة`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-ink mb-4 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRead}
              onChange={(e) => setAutoRead(e.target.checked)}
              className="w-4 h-4 accent-[#0F6A5B] cursor-pointer"
            />
            <Volume2 className="w-4 h-4 text-accent" aria-hidden="true" />
            الوضع الصوتي للأطفال (اقرأ السؤال والاختيارات تلقائياً)
          </label>
          <div>
            <button
              type="button"
              onClick={handleStartNew}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-accent text-white text-sm sm:text-base font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              بدء الاختبار الآن
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    const total = records.length;
    const correctCount = records.filter((r) => r.isCorrect).length;
    const wrongRecords = records.filter((r) => !r.isCorrect);
    const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <CelebrationOverlay
          triggerKey={celebration.key}
          mode={celebration.mode}
          message={celebration.message}
        />
        <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              نتيجتك: {toArabicDigits(percent)}٪
            </h2>
            <p className="text-sm sm:text-base text-ink-muted tabular-nums">
              أجبت إجابة صحيحة على {toArabicDigits(correctCount)} من أصل {toArabicDigits(total)} سؤال
            </p>
          </div>
          <p className="text-sm text-ink font-medium">
            {percent >= 85
              ? 'أداء ممتاز ومتقن! استمر في هذا المستوى.'
              : percent >= 60
                ? 'نتيجة جيدة جداً — راجع الأسئلة التي أخطأت فيها لتتقنها بالكامل.'
                : 'بداية طيبة! أعد المحاولة بعد مراجعة الشرح والبطاقات التعليمية.'}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                playCelebrationSound(true);
                triggerCelebration('big', pickPraisePhrase('big'), true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gold-soft text-gold border border-gold/40 text-sm font-bold hover:bg-gold hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              تصفيق واحتفال
            </button>
            {wrongRecords.length > 0 && (
              <button
                type="button"
                onClick={handleRetryWrong}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                إعادة الأسئلة الخاطئة ({toArabicDigits(wrongRecords.length)})
              </button>
            )}
            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="px-5 py-2.5 rounded-lg bg-surface-muted text-ink text-sm font-semibold hover:bg-border-hairline transition-colors whitespace-nowrap cursor-pointer"
            >
              اختبار جديد
            </button>
          </div>
        </div>

        {wrongRecords.length > 0 && (
          <div className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-border-hairline">
              <h3 className="font-display text-lg font-bold text-ink">
                مراجعة الأسئلة التي تحتاج تركيزاً
              </h3>
            </div>
            <div className="divide-y divide-border-hairline">
              {wrongRecords.map(({ question, userAnswerText }) => (
                <div key={question.id} className="p-6 space-y-2">
                  <p className="text-base font-semibold text-ink">{question.prompt}</p>
                  <p className="text-sm text-danger">إجابتك: {userAnswerText}</p>
                  <p className="text-sm text-success font-semibold">الإجابة الصحيحة: {question.answer}</p>
                  {question.explanation && (
                    <p className="text-sm text-ink-muted leading-relaxed">{question.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const current = quizItems[currentIdx];
  const subject = SUBJECT_MAP[current.subjectId];
  const progressPercent = ((currentIdx + 1) / quizItems.length) * 100;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      <div className="flex items-center justify-between text-sm text-ink-muted">
        <span className="font-semibold text-ink tabular-nums">
          السؤال {toArabicDigits(currentIdx + 1)} من {toArabicDigits(quizItems.length)}
        </span>
        <span className="tabular-nums">
          الصحيح حتى الآن: {toArabicDigits(records.filter((r) => r.isCorrect).length)}
        </span>
      </div>
      <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-transform origin-right"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>

      <article className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
            <span className="font-semibold text-ink">{subject?.shortName || current.subjectId}</span>
            <span aria-hidden="true">·</span>
            <span>{TERM_LABELS[current.term]}</span>
            <span aria-hidden="true">·</span>
            <span>{TYPE_LABELS[current.type]}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => readQuestionAloud(current, 0.88)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-xs font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              اقرأ لي
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !autoRead;
                setAutoRead(next);
                if (!next) stopAllSpeech();
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                autoRead
                  ? 'border-accent/40 bg-accent-soft/60 text-accent'
                  : 'border-border-hairline bg-canvas text-ink-muted hover:text-ink'
              }`}
            >
              {autoRead ? <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> : <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />}
              {autoRead ? 'تلقائي' : 'يدوي'}
            </button>
          </div>
        </div>

        <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-relaxed">
          {current.prompt}
        </h3>

        {/* MCQ Choices */}
        {current.type === 'mcq' && current.options && (
          <div className="space-y-2.5">
            {current.options.map((opt, optIdx) => {
              const isSelected = selectedChoice === optIdx;
              const isCorrectChoice = optIdx === current.correctOptionIndex;

              let btnClass = 'bg-canvas border-border-hairline text-ink hover:border-accent';
              if (submitted) {
                if (isCorrectChoice) {
                  btnClass = 'bg-success-soft border-success text-success font-semibold';
                } else if (isSelected && !isCorrectChoice) {
                  btnClass = 'bg-danger-soft border-danger text-danger font-semibold';
                } else {
                  btnClass = 'bg-canvas border-border-hairline text-ink-muted opacity-75';
                }
              }

              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleAnswerMcqOrBool(optIdx)}
                  className={`w-full text-right px-4 py-3.5 rounded-xl border text-sm sm:text-base flex items-center justify-between gap-3 transition-colors ${btnClass} ${
                    submitted ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span>
                    {toArabicDigits(optIdx + 1)}. {opt}
                  </span>
                  {submitted && isCorrectChoice && <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />}
                  {submitted && isSelected && !isCorrectChoice && (
                    <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* True/False Choices */}
        {current.type === 'true_false' && (
          <div className="grid grid-cols-2 gap-4">
            {[
              { val: true, label: 'صح' },
              { val: false, label: 'خطأ' },
            ].map(({ val, label }) => {
              const isSelected = selectedChoice === val;
              const isCorrectChoice = val === current.booleanAnswer;
              let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent';
              if (submitted) {
                if (isCorrectChoice) cls = 'bg-success-soft border-success text-success';
                else if (isSelected) cls = 'bg-danger-soft border-danger text-danger';
                else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-70';
              }
              return (
                <button
                  key={String(val)}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleAnswerMcqOrBool(val)}
                  className={`py-4 px-5 rounded-xl border text-base font-bold flex items-center justify-center gap-2 transition-colors ${cls} ${
                    submitted ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span>{label}</span>
                  {submitted && isCorrectChoice && <CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
                  {submitted && isSelected && !isCorrectChoice && <XCircle className="w-5 h-5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Open Q&A Self-Grade */}
        {current.type === 'qa' && (
          <div className="space-y-4">
            {!qaRevealed ? (
              <button
                type="button"
                onClick={() => setQaRevealed(true)}
                className="w-full py-3.5 rounded-xl bg-surface-muted text-ink text-sm font-semibold hover:bg-border-hairline transition-colors cursor-pointer"
              >
                فكّر في الإجابة ثم اضغط لعرض الإجابة النموذجية
              </button>
            ) : (
              <div className="space-y-4">
                <div className="bg-accent-soft border border-accent/20 rounded-xl p-4 space-y-1.5">
                  <p className="text-sm font-bold text-accent">الإجابة النموذجية:</p>
                  <p className="text-base text-ink">{current.answer}</p>
                  {current.explanation && (
                    <p className="text-sm text-ink-muted leading-relaxed">{current.explanation}</p>
                  )}
                </div>
                {!submitted && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-ink">قيّم إجابتك:</p>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleSelfGradeQa(true)}
                        className="py-3 rounded-xl bg-success-soft text-success border border-success/30 text-sm font-semibold hover:bg-success hover:text-white transition-colors cursor-pointer"
                      >
                        كانت إجابتي صحيحة
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelfGradeQa(false)}
                        className="py-3 rounded-xl bg-danger-soft text-danger border border-danger/30 text-sm font-semibold hover:bg-danger hover:text-white transition-colors cursor-pointer"
                      >
                        أحتاج مراجعتها
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Instant feedback */}
        {submitted && (
          <div
            className={`rounded-xl p-4 border space-y-1.5 ${
              isCurrentCorrect
                ? 'bg-success-soft/70 border-success/30'
                : 'bg-danger-soft/70 border-danger/30'
            }`}
          >
            <div className="flex items-center gap-2">
              {isCurrentCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 text-danger shrink-0" aria-hidden="true" />
              )}
              <p className={`text-sm font-bold ${isCurrentCorrect ? 'text-success' : 'text-danger'}`}>
                {isCurrentCorrect ? 'إجابة صحيحة!' : 'إجابة غير صحيحة'}
              </p>
            </div>
            {current.type !== 'qa' && (
              <p className="text-sm text-ink font-medium">الإجابة الصحيحة: {current.answer}</p>
            )}
            {current.explanation && current.type !== 'qa' && (
              <p className="text-sm text-ink-muted leading-relaxed">{current.explanation}</p>
            )}
          </div>
        )}

        {submitted && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={handleNextQuestion}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              {currentIdx + 1 >= quizItems.length ? 'عرض النتيجة النهائية' : 'السؤال التالي'}
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        )}
      </article>
    </div>
  );
}
