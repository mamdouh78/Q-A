import {
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import {
  getRotationScopeKey,
  pickFreshQuestions,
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
import { addBonusStars } from '../lib/starBank';
import type { GradeDefinition, StudentProfile, StudyQuestion } from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

const DAILY_STORAGE_PREFIX = 'alidrisi_daily_challenge_v1_';

interface DailyChallengeState {
  lastCompletedDate: string;
  streak: number;
  lastScore: number;
  lastTotal: number;
  questionIds: string[];
  questionDate: string;
}

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyChallengeStorageKey(gradeId: string, studentId?: string | null): string {
  return `${DAILY_STORAGE_PREFIX}${studentId || 'guest'}_${gradeId}`;
}

export function loadDailyChallengeState(
  gradeId: string,
  studentId?: string | null,
): DailyChallengeState {
  const empty: DailyChallengeState = {
    lastCompletedDate: '',
    streak: 0,
    lastScore: 0,
    lastTotal: 5,
    questionIds: [],
    questionDate: '',
  };
  try {
    const raw = localStorage.getItem(getDailyChallengeStorageKey(gradeId, studentId));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<DailyChallengeState>;
    const today = getTodayKey();
    const yesterday = getYesterdayKey();
    const storedStreak = Number(parsed.streak) || 0;
    const isAlive =
      parsed.lastCompletedDate === today || parsed.lastCompletedDate === yesterday;
    return {
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : '',
      streak: isAlive ? storedStreak : 0,
      lastScore: Number(parsed.lastScore) || 0,
      lastTotal: Number(parsed.lastTotal) || 5,
      questionIds: Array.isArray(parsed.questionIds) ? parsed.questionIds : [],
      questionDate: typeof parsed.questionDate === 'string' ? parsed.questionDate : '',
    };
  } catch {
    return empty;
  }
}

function saveDailyChallengeState(
  gradeId: string,
  studentId: string | null | undefined,
  state: DailyChallengeState,
): void {
  try {
    localStorage.setItem(getDailyChallengeStorageKey(gradeId, studentId), JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function isDailyChallengeDoneToday(
  gradeId: string,
  studentId?: string | null,
): boolean {
  return loadDailyChallengeState(gradeId, studentId).lastCompletedDate === getTodayKey();
}

interface DailyChallengeModalProps {
  open: boolean;
  onClose: () => void;
  grade: GradeDefinition;
  questions: StudyQuestion[];
  activeStudent: StudentProfile | null;
  onRecordAnswer?: (q: StudyQuestion, isCorrect: boolean) => void;
  onCompleted?: () => void;
}

export function DailyChallengeModal({
  open,
  onClose,
  grade,
  questions,
  activeStudent,
  onRecordAnswer,
  onCompleted,
}: DailyChallengeModalProps) {
  const [dailyItems, setDailyItems] = useState<StudyQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | boolean | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [streak, setStreak] = useState(0);
  const [alreadyDone, setAlreadyDone] = useState(false);
  const [autoRead, setAutoRead] = useState<boolean>(() =>
    ['grade-1p', 'grade-2p', 'grade-3p'].includes(grade.id),
  );
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  useEffect(() => {
    setAutoRead(['grade-1p', 'grade-2p', 'grade-3p'].includes(grade.id));
  }, [grade.id]);

  const eligible = useMemo(() => {
    const obj = questions.filter(
      (q) => q.gradeId === grade.id && (q.type === 'mcq' || q.type === 'true_false'),
    );
    const term1Obj = obj.filter((q) => q.term === 'term1');
    return term1Obj.length >= 5 ? term1Obj : obj;
  }, [questions, grade.id]);

  const triggerCelebration = (mode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  useEffect(() => {
    if (!open) return;
    const today = getTodayKey();
    const state = loadDailyChallengeState(grade.id, activeStudent?.id);
    setStreak(state.streak);

    let chosen: StudyQuestion[] = [];
    if (state.questionDate === today && state.questionIds.length > 0) {
      const byId = new Map(eligible.map((q) => [q.id, q]));
      chosen = state.questionIds
        .map((id) => byId.get(id))
        .filter((q): q is StudyQuestion => Boolean(q));
    }
    if (chosen.length < Math.min(5, eligible.length)) {
      const scopeKey = getRotationScopeKey(activeStudent?.id, `daily-${grade.id}`);
      chosen = pickFreshQuestions(eligible, Math.min(5, eligible.length), scopeKey, true);
      saveDailyChallengeState(grade.id, activeStudent?.id, {
        ...state,
        questionDate: today,
        questionIds: chosen.map((q) => q.id),
      });
    }

    setDailyItems(chosen.map((q) => shuffleQuestionOptions(q)));
    setIdx(0);
    setPicked(null);
    setScore(state.lastCompletedDate === today ? state.lastScore : 0);
    setAlreadyDone(state.lastCompletedDate === today);
    setFinished(state.lastCompletedDate === today);
  }, [open, grade.id, activeStudent?.id, eligible]);

  useEffect(() => {
    if (!open || finished || !autoRead || isSoundMuted()) return;
    const item = dailyItems[idx];
    if (!item) return;
    const t = window.setTimeout(() => readQuestionAloud(item, 0.88), 260);
    return () => {
      window.clearTimeout(t);
      stopAllSpeech();
    };
  }, [open, finished, autoRead, idx, dailyItems]);

  useEffect(() => () => stopAllSpeech(), []);

  if (!open) return null;

  const current = dailyItems[idx];

  const handleAnswer = (val: number | boolean) => {
    if (!current || picked !== null) return;
    setPicked(val);
    const ok =
      current.type === 'mcq' ? val === current.correctOptionIndex : val === current.booleanAnswer;
    const nextScore = ok ? score + 1 : score;
    setScore(nextScore);
    onRecordAnswer?.(current, ok);

    if (ok) {
      playCorrectSound();
      triggerCelebration('mini');
    } else {
      playWrongSound();
    }

    window.setTimeout(() => {
      if (idx + 1 >= dailyItems.length) {
        const today = getTodayKey();
        const yesterday = getYesterdayKey();
        const prev = loadDailyChallengeState(grade.id, activeStudent?.id);
        const wasAlreadyDone = prev.lastCompletedDate === today;
        const nextStreak = wasAlreadyDone
          ? Math.max(1, prev.streak)
          : prev.lastCompletedDate === yesterday
            ? prev.streak + 1
            : 1;
        if (!wasAlreadyDone) {
          addBonusStars(5, activeStudent?.id);
        }
        saveDailyChallengeState(grade.id, activeStudent?.id, {
          lastCompletedDate: today,
          streak: nextStreak,
          lastScore: nextScore,
          lastTotal: dailyItems.length,
          questionDate: today,
          questionIds: prev.questionIds,
        });
        setStreak(nextStreak);
        setAlreadyDone(true);
        setFinished(true);
        playCelebrationSound(true);
        triggerCelebration(
          'big',
          wasAlreadyDone
            ? `أحسنت يا بطل! جولة رائعة (${toArabicDigits(nextScore)}/${toArabicDigits(dailyItems.length)})`
            : `مبروك! أكملت تحدي اليوم (+٥ نجوم · ${toArabicDigits(nextStreak)} ${nextStreak === 1 ? 'يوم' : 'أيام'})`,
          true,
        );
        onCompleted?.();
      } else {
        setIdx((i) => i + 1);
        setPicked(null);
      }
    }, 780);
  };

  const handlePlayExtraRound = () => {
    const scopeKey = getRotationScopeKey(activeStudent?.id, `daily-${grade.id}`);
    const fresh = pickFreshQuestions(eligible, Math.min(5, eligible.length), scopeKey, true).map(
      (q) => shuffleQuestionOptions(q),
    );
    setDailyItems(fresh);
    setIdx(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تحدي اليوم"
    >
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />

      <div className="bg-surface border border-border-hairline rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-border-hairline pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
                تحدي اليوم — {grade.shortName}
              </h2>
              <p className="text-xs text-ink-muted tabular-nums">
                ٥ أسئلة سريعة كل يوم · سلسلة التزامك:{' '}
                <strong className="text-gold">{toArabicDigits(streak)}</strong>{' '}
                {streak === 1 ? 'يوم' : 'أيام'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق تحدي اليوم"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {eligible.length === 0 ? (
          <p className="text-center py-6 text-sm text-ink-muted">
            لا توجد أسئلة موضوعية كافية لهذا الصف حالياً.
          </p>
        ) : finished ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 rounded-full bg-gold-soft text-gold mx-auto flex items-center justify-center">
              <Trophy className="w-8 h-8" aria-hidden="true" />
            </div>

            <div className="flex items-center justify-center gap-1" aria-label="نجوم الإنجاز">
              {[1, 2, 3].map((s) => {
                const pct = dailyItems.length > 0 ? Math.round((score / dailyItems.length) * 100) : 0;
                const filled = s === 1 || (s === 2 && pct >= 60) || (s === 3 && pct >= 85);
                return (
                  <Star
                    key={s}
                    className={`w-7 h-7 ${filled ? 'text-gold fill-gold' : 'text-border-hairline'}`}
                    aria-hidden="true"
                  />
                );
              })}
            </div>

            <div className="space-y-1">
              <h3 className="font-display text-2xl font-extrabold text-ink">
                {alreadyDone ? 'أنجزت تحدي اليوم بنجاح!' : 'جولة رائعة!'}
              </h3>
              <p className="text-sm text-ink-muted tabular-nums">
                نتيجتك: <strong className="text-ink">{toArabicDigits(score)} / {toArabicDigits(dailyItems.length)}</strong> · سلسلتك الحالية:{' '}
                <strong className="text-gold">{toArabicDigits(streak)} {streak === 1 ? 'يوم' : 'أيام'}</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  playCelebrationSound(true);
                  triggerCelebration('big', pickPraisePhrase('big'), true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-soft text-gold border border-gold/40 text-xs sm:text-sm font-bold hover:bg-gold hover:text-white cursor-pointer"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                تصفيق واحتفال
              </button>
              <button
                type="button"
                onClick={handlePlayExtraRound}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                جولة إضافية جديدة
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-border-hairline text-xs sm:text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
              >
                حسناً
              </button>
            </div>
          </div>
        ) : (
          current && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
                <span className="font-bold text-ink">
                  السؤال {toArabicDigits(idx + 1)} من {toArabicDigits(dailyItems.length)} ·{' '}
                  <span className="font-normal text-ink-muted">
                    {SUBJECT_MAP[current.subjectId]?.shortName || current.subjectId}
                  </span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => readQuestionAloud(current, 0.88)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-[11px] font-bold hover:bg-accent hover:text-white cursor-pointer"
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
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                      autoRead
                        ? 'border-accent/40 bg-accent-soft/60 text-accent'
                        : 'border-border-hairline bg-canvas text-ink-muted'
                    }`}
                  >
                    {autoRead ? <Volume2 className="w-3 h-3" /> : <VolumeX className="w-3 h-3" />}
                    {autoRead ? 'تلقائي' : 'يدوي'}
                  </button>
                </div>
              </div>

              <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gold rounded-full transition-transform origin-right duration-300"
                  style={{ transform: `scaleX(${(idx + 1) / dailyItems.length})` }}
                />
              </div>

              <h3 className="font-display text-lg font-extrabold text-ink leading-relaxed">
                {current.prompt}
              </h3>

              {current.type === 'mcq' && current.options ? (
                <div className="space-y-2.5">
                  {current.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === current.correctOptionIndex;
                    const isPicked = picked === optIdx;
                    let cls =
                      'bg-canvas border-border-hairline text-ink hover:border-accent hover:bg-accent-soft/30';
                    if (picked !== null) {
                      if (isCorrect) cls = 'bg-success-soft border-success text-success font-bold';
                      else if (isPicked) cls = 'bg-danger-soft border-danger text-danger font-bold';
                      else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-55';
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => handleAnswer(optIdx)}
                        className={`w-full px-4 py-3 rounded-xl border text-right text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span>{opt}</span>
                        {picked !== null && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                        {picked !== null && isPicked && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { v: true, label: '( ✓ ) صح' },
                    { v: false, label: '( ✗ ) خطأ' },
                  ].map(({ v, label }) => {
                    const isCorrect = v === current.booleanAnswer;
                    const isPicked = picked === v;
                    let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent';
                    if (picked !== null) {
                      if (isCorrect) cls = 'bg-success-soft border-success text-success font-bold';
                      else if (isPicked) cls = 'bg-danger-soft border-danger text-danger font-bold';
                      else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-55';
                    }
                    return (
                      <button
                        key={String(v)}
                        type="button"
                        disabled={picked !== null}
                        onClick={() => handleAnswer(v)}
                        className={`py-3.5 px-4 rounded-xl border text-sm sm:text-base font-bold cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
}
