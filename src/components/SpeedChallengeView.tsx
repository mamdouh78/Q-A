import {
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  MessageCircle,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import {
  buildExamWhatsAppText,
  buildWhatsAppShareUrl,
  recordLabCompletion,
} from '../lib/achievements';
import {
  getFreshnessStats,
  getRotationScopeKey,
  pickFreshQuestions,
  resetSeenHistory,
  shuffleQuestionOptions,
} from '../lib/questionRotation';
import {
  SOUND_MUTE_EVENT,
  isSoundMuted,
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playTickSound,
  playWrongSound,
  setSoundMuted,
  speakEncouragement,
} from '../lib/soundEffects';
import type {
  ExamCategory,
  GradeDefinition,
  StudentProfile,
  StudyQuestion,
  TermFilter,
} from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';
import { speakText } from './InteractiveExamLab';

interface SpeedChallengePanelProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  gradeId: string;
  activeStudent: StudentProfile | null;
  onRecordAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
  onFinishExam: (
    gradeId: string,
    subjectId: string,
    term: TermFilter,
    total: number,
    correct: number,
    meta: { examTitle: string; examCategory: ExamCategory },
  ) => void;
}

type ChallengePhase = 'ready' | 'running' | 'done';

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function SpeedChallengePanel({
  grades,
  questions,
  gradeId,
  activeStudent,
  onRecordAnswer,
  onFinishExam,
}: SpeedChallengePanelProps) {
  const [phase, setPhase] = useState<ChallengePhase>('ready');
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [durationSec, setDurationSec] = useState<number>(120);
  const [targetCount, setTargetCount] = useState<number>(10);
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  const [items, setItems] = useState<StudyQuestion[]>([]);
  const [idx, setIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(120);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [pickedState, setPickedState] = useState<{ val: number | boolean; ok: boolean } | null>(null);
  const [copied, setCopied] = useState(false);
  const [freshnessRev, setFreshnessRev] = useState(0);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'big', message: '' });

  const triggerCelebration = useCallback(
    (mode: CelebrationMode, customMessage?: string, speak = false) => {
      const msg = customMessage || pickPraisePhrase(mode);
      setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
      if (speak) speakEncouragement(msg);
    },
    [],
  );

  const finishRef = useRef<(finalCorrect: number, finalTotal: number) => void>(() => {});
  const advanceTimerRef = useRef<number | null>(null);

  const activeGrade = grades.find((g) => g.id === gradeId) || grades[0];

  // Only quick objective questions (MCQ / T-F) fit a fast 2-minute challenge
  const eligiblePool = useMemo(() => {
    return questions.filter(
      (q) =>
        q.gradeId === gradeId &&
        (q.type === 'mcq' || q.type === 'true_false') &&
        (subjectScope === 'all' || q.subjectId === subjectScope),
    );
  }, [questions, gradeId, subjectScope]);

  const gradeSubjects = useMemo(() => {
    const ids = activeGrade?.subjectIds || [];
    return ids
      .map((sid) => ({
        id: sid,
        name: SUBJECT_MAP[sid]?.shortName || sid,
        count: questions.filter(
          (q) => q.gradeId === gradeId && q.subjectId === sid && (q.type === 'mcq' || q.type === 'true_false'),
        ).length,
      }))
      .filter((s) => s.count > 0);
  }, [activeGrade, questions, gradeId]);

  const finalizeChallenge = useCallback(
    (finalCorrect: number, finalTotal: number) => {
      if (advanceTimerRef.current) {
        window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = null;
      }
      setPhase('done');
      const pct = finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0;
      recordLabCompletion('speed', pct);
      if (pct >= 50) {
        playCelebrationSound(true);
        const msg =
          pct >= 85
            ? 'سرعة خارقة ونتيجة ممتازة! برافو!'
            : pickPraisePhrase('big');
        triggerCelebration('big', msg, true);
      } else {
        playCorrectSound();
      }
      if (finalTotal > 0) {
        onFinishExam(gradeId, subjectScope, 'all', finalTotal, finalCorrect, {
          examTitle: `تحدي السرعة (${toArabicDigits(finalTotal)} سؤال) — ${activeGrade?.shortName || ''}`,
          examCategory: 'custom',
        });
      }
    },
    [activeGrade, gradeId, onFinishExam, subjectScope, triggerCelebration],
  );

  useEffect(() => {
    finishRef.current = finalizeChallenge;
  }, [finalizeChallenge]);

  useEffect(() => {
    if (phase !== 'running') return;
    const timerId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerId);
          finishRef.current(correctCount, items.length);
          return 0;
        }
        if (prev <= 11) {
          playTickSound();
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [phase, correctCount, items.length]);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onMuteChange = (e: Event) => {
      const detail = (e as CustomEvent<boolean>).detail;
      setMuted(typeof detail === 'boolean' ? detail : isSoundMuted());
    };
    window.addEventListener(SOUND_MUTE_EVENT, onMuteChange);
    return () => window.removeEventListener(SOUND_MUTE_EVENT, onMuteChange);
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const rotationKey = useMemo(
    () => getRotationScopeKey(activeStudent?.id, `speed-${gradeId}-${subjectScope}`),
    [activeStudent?.id, gradeId, subjectScope],
  );

  const freshness = useMemo(
    () => getFreshnessStats(eligiblePool, rotationKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eligiblePool, rotationKey, freshnessRev],
  );

  const startChallenge = () => {
    if (eligiblePool.length === 0) return;
    const picked = pickFreshQuestions(eligiblePool, targetCount, rotationKey, true).map((q) =>
      shuffleQuestionOptions(q),
    );
    setFreshnessRev((n) => n + 1);
    setItems(picked);
    setIdx(0);
    setSecondsLeft(durationSec);
    setCorrectCount(0);
    setWrongCount(0);
    setStreak(0);
    setBestStreak(0);
    setPickedState(null);
    setCopied(false);
    setPhase('running');
  };

  const handleAnswer = (q: StudyQuestion, val: number | boolean) => {
    if (pickedState !== null) return;
    const isOk =
      q.type === 'mcq' ? val === q.correctOptionIndex : val === q.booleanAnswer;

    setPickedState({ val, ok: isOk });
    onRecordAnswer(q, isOk);

    const nextCorrect = isOk ? correctCount + 1 : correctCount;
    const nextWrong = isOk ? wrongCount : wrongCount + 1;
    const nextStreak = isOk ? streak + 1 : 0;

    setCorrectCount(nextCorrect);
    setWrongCount(nextWrong);
    setStreak(nextStreak);
    if (nextStreak > bestStreak) setBestStreak(nextStreak);

    if (isOk) {
      if (nextStreak >= 3) {
        playCelebrationSound(true);
        triggerCelebration('mini', `سلسلة رائعة (${toArabicDigits(nextStreak)})! برافو عليك!`);
      } else {
        playCorrectSound();
        triggerCelebration('mini');
      }
    } else {
      playWrongSound();
    }

    advanceTimerRef.current = window.setTimeout(() => {
      setPickedState(null);
      if (idx + 1 >= items.length) {
        finalizeChallenge(nextCorrect, items.length);
      } else {
        setIdx((i) => i + 1);
      }
    }, 680);
  };

  // ================= READY VIEW =================
  if (phase === 'ready') {
    return (
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-5">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
              <Zap className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
                تحدي السرعة — {activeGrade?.shortName}
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed max-w-xl">
                اختبر سرعة البديهة! أجب عن أسئلة اختياري وصح أو خطأ قبل انتهاء المؤقّت مع عدّاد
                السلسلة المتتالية ومؤثرات صوتية تشجيعية لطيفة.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-hairline text-xs font-semibold text-ink hover:border-accent transition-colors whitespace-nowrap cursor-pointer"
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                الصوت مكتوم
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-accent" aria-hidden="true" />
                المؤثرات مفعّلة
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">المادة</span>
            <select
              value={subjectScope}
              onChange={(e) => setSubjectScope(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="all">جميع المواد (كوكتيل سريع)</option>
              {gradeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({toArabicDigits(s.count)})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">عدد الأسئلة</span>
            <select
              value={targetCount}
              onChange={(e) => setTargetCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value={10}>١٠ أسئلة سريعة</option>
              <option value={15}>١٥ سؤالاً</option>
              <option value={20}>٢٠ سؤالاً (ماراثون)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">الزمن</span>
            <select
              value={durationSec}
              onChange={(e) => setDurationSec(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value={60}>دقيقة واحدة (صعب)</option>
              <option value={120}>دقيقتان (المتوازن)</option>
              <option value={180}>٣ دقائق (مريح)</option>
            </select>
          </label>
        </div>

        <div className="pt-3 border-t border-border-hairline flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted tabular-nums">
            <span>
              متاح: <strong className="text-ink">{toArabicDigits(eligiblePool.length)}</strong> · جديد لم يظهر:{' '}
              <strong className="text-accent">{toArabicDigits(freshness.unseen)}</strong>
            </span>
            {freshness.seen > 0 && (
              <button
                type="button"
                onClick={() => {
                  resetSeenHistory(rotationKey);
                  setFreshnessRev((n) => n + 1);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-border-hairline bg-canvas text-[11px] font-semibold text-ink-muted hover:text-ink hover:border-accent cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                تصفير
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={eligiblePool.length === 0}
            onClick={startChallenge}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-accent text-white text-sm sm:text-base font-bold hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            ابدأ تحدي السرعة الآن
          </button>
        </div>
      </section>
    );
  }

  // ================= RUNNING VIEW =================
  if (phase === 'running') {
    const q = items[idx];
    const progressPct = items.length > 0 ? Math.round(((idx + 1) / items.length) * 100) : 0;
    const isUrgent = secondsLeft <= 15;

    return (
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
        <CelebrationOverlay
          triggerKey={celebration.key}
          mode={celebration.mode}
          message={celebration.message}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-ink tabular-nums">
              {toArabicDigits(idx + 1)} / {toArabicDigits(items.length)}
            </span>
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold-soft text-gold text-xs font-extrabold tabular-nums">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                سلسلة ×{toArabicDigits(streak)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'تشغيل المؤثرات' : 'كتم المؤثرات'}
              className="p-2 rounded-lg border border-border-hairline text-ink-muted hover:text-ink cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-base font-extrabold tabular-nums px-3.5 py-1.5 rounded-lg ${
                isUrgent ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink'
              }`}
            >
              <Clock className="w-4 h-4" aria-hidden="true" />
              {formatTimer(secondsLeft)}
            </span>
          </div>
        </div>

        {/* Thin progress track */}
        <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-transform origin-right duration-300"
            style={{ transform: `scaleX(${progressPct / 100})` }}
          />
        </div>

        {q && (
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1 flex-1">
                <p className="text-xs font-semibold text-accent">
                  {SUBJECT_MAP[q.subjectId]?.name || q.subjectId}
                </p>
                <h3 className="font-display text-lg sm:text-2xl font-bold text-ink leading-relaxed">
                  {q.prompt}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => speakText(q.prompt, 'ar')}
                aria-label="استمع للسؤال"
                className="p-2 rounded-lg bg-surface-muted text-ink hover:text-accent shrink-0 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {q.type === 'mcq' && q.options ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, optIdx) => {
                  const isCorrect = optIdx === q.correctOptionIndex;
                  const isPicked = pickedState?.val === optIdx;
                  let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent hover:bg-accent-soft/40';
                  if (pickedState) {
                    if (isCorrect) cls = 'bg-success-soft border-success text-success font-bold';
                    else if (isPicked) cls = 'bg-danger-soft border-danger text-danger font-bold';
                    else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-55';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={pickedState !== null}
                      onClick={() => handleAnswer(q, optIdx)}
                      className={`px-4 py-3.5 rounded-xl border text-right text-sm sm:text-base font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span>{opt}</span>
                      {pickedState && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {pickedState && isPicked && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v: true, label: '( ✓ ) صحيح' },
                  { v: false, label: '( ✗ ) خطأ' },
                ].map(({ v, label }) => {
                  const isCorrect = v === q.booleanAnswer;
                  const isPicked = pickedState?.val === v;
                  let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent';
                  if (pickedState) {
                    if (isCorrect) cls = 'bg-success-soft border-success text-success font-bold';
                    else if (isPicked) cls = 'bg-danger-soft border-danger text-danger font-bold';
                    else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-55';
                  }
                  return (
                    <button
                      key={String(v)}
                      type="button"
                      disabled={pickedState !== null}
                      onClick={() => handleAnswer(q, v)}
                      className={`px-4 py-4 rounded-xl border text-center text-base font-bold transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-border-hairline flex items-center justify-between text-xs text-ink-muted">
          <span className="tabular-nums">
            صحيح: <strong className="text-success">{toArabicDigits(correctCount)}</strong> · خطأ:{' '}
            <strong className="text-danger">{toArabicDigits(wrongCount)}</strong>
          </span>
          <button
            type="button"
            onClick={() => finalizeChallenge(correctCount, items.length)}
            className="text-ink-muted hover:text-danger font-semibold cursor-pointer"
          >
            إنهاء التحدي
          </button>
        </div>
      </section>
    );
  }

  // ================= DONE VIEW =================
  const total = items.length || 1;
  const percent = Math.round((correctCount / total) * 100);
  const ratingLabel =
    percent >= 85 ? 'ممتاز' : percent >= 70 ? 'جيد جداً' : percent >= 50 ? 'جيد' : 'واصل التدريب';
  const shareText = buildExamWhatsAppText({
    studentName: activeStudent?.name || 'بطل الإدريسي',
    gradeName: activeGrade?.shortName || '',
    examTitle: `تحدي السرعة (${toArabicDigits(total)} سؤال)`,
    earnedMarks: correctCount,
    totalMarks: total,
    correctCount,
    totalQuestions: total,
    percent,
    ratingLabel,
  });

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-10 text-center space-y-6">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      <div className="w-16 h-16 rounded-full bg-gold-soft text-gold flex items-center justify-center mx-auto">
        <Trophy className="w-8 h-8" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-accent">نتيجة تحدي السرعة</p>
        <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tabular-nums">
          {toArabicDigits(correctCount)} / {toArabicDigits(total)} ({toArabicDigits(percent)}٪)
        </h2>
        <p className="text-sm text-ink-muted">
          التقدير: <strong className="text-ink">{ratingLabel}</strong> · أطول سلسلة متتالية:{' '}
          <strong className="text-gold">{toArabicDigits(bestStreak)}</strong> إجابات
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={startChallenge}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          تحدٍّ جديد
        </button>

        <a
          href={buildWhatsAppShareUrl(shareText)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] transition-colors whitespace-nowrap"
        >
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          مشاركة عبر واتساب
        </a>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(shareText).catch(() => {});
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-border-hairline text-ink text-sm font-semibold hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
          {copied ? 'تم النسخ!' : 'نسخ التقرير'}
        </button>

        <button
          type="button"
          onClick={() => setPhase('ready')}
          className="px-4 py-2.5 rounded-xl text-sm font-semibold text-ink-muted hover:text-ink cursor-pointer"
        >
          تغيير الإعدادات
        </button>
      </div>
    </section>
  );
}
