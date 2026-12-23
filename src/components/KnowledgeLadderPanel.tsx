import {
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Scissors,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import { recordLabCompletion } from '../lib/achievements';
import {
  getRotationScopeKey,
  markQuestionsSeen,
  orderFreshFirst,
  shuffleArray,
  shuffleQuestionOptions,
} from '../lib/questionRotation';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import type { GradeDefinition, StudyQuestion } from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';
import { speakText } from './InteractiveExamLab';

interface KnowledgeLadderPanelProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  gradeId: string;
  studentId?: string;
  onRecordAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
}

const STEP_POINTS = [50, 100, 150, 200, 300, 450, 600, 800, 1000, 1500];
const SAFE_CHECKPOINT_IDX = 4; // Step 5 (300 pts) is safe checkpoint

const shuffle = shuffleArray;

type LadderPhase = 'intro' | 'playing' | 'won' | 'lost';

export function KnowledgeLadderPanel({
  grades,
  questions,
  gradeId,
  studentId,
  onRecordAnswer,
}: KnowledgeLadderPanelProps) {
  const [phase, setPhase] = useState<LadderPhase>('intro');
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [ladderQs, setLadderQs] = useState<StudyQuestion[]>([]);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [removedOptions, setRemovedOptions] = useState<number[]>([]);
  const [usedFifty, setUsedFifty] = useState<boolean>(false);
  const [usedHint, setUsedHint] = useState<boolean>(false);
  const [hintShown, setHintShown] = useState<boolean>(false);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'big', message: '' });

  const triggerCelebration = (mode: CelebrationMode, customMessage?: string, speak = false) => {
    const msg = customMessage || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const activeGrade = grades.find((g) => g.id === gradeId) || grades[0];

  const mcqPool = useMemo(() => {
    return questions.filter(
      (q) =>
        q.gradeId === gradeId &&
        q.type === 'mcq' &&
        Array.isArray(q.options) &&
        q.options.length >= 3 &&
        typeof q.correctOptionIndex === 'number' &&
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
          (q) => q.gradeId === gradeId && q.subjectId === sid && q.type === 'mcq' && (q.options?.length || 0) >= 3,
        ).length,
      }))
      .filter((s) => s.count > 0);
  }, [activeGrade, questions, gradeId]);

  const startLadder = () => {
    if (mcqPool.length === 0) return;
    const rotationKey = getRotationScopeKey(studentId, `ladder-${gradeId}-${subjectScope}`);
    // Order progressively: easy -> medium -> hard, always prioritizing unseen questions first
    const easy = orderFreshFirst(mcqPool.filter((q) => q.difficulty === 'easy'), rotationKey);
    const medium = orderFreshFirst(mcqPool.filter((q) => q.difficulty === 'medium'), rotationKey);
    const hard = orderFreshFirst(mcqPool.filter((q) => q.difficulty === 'hard'), rotationKey);
    const totalSteps = Math.min(10, mcqPool.length);
    const ordered = [...easy.slice(0, 4), ...medium.slice(0, 4), ...hard.slice(0, 4)];
    const picked: StudyQuestion[] = ordered.slice(0, totalSteps);
    if (picked.length < totalSteps) {
      const seen = new Set(picked.map((x) => x.id));
      for (const extra of orderFreshFirst(mcqPool, rotationKey)) {
        if (picked.length >= totalSteps) break;
        if (!seen.has(extra.id)) {
          picked.push(extra);
          seen.add(extra.id);
        }
      }
    }
    markQuestionsSeen(
      picked.map((x) => x.id),
      rotationKey,
    );
    setLadderQs(picked.map((q) => shuffleQuestionOptions(q)));
    setStepIdx(0);
    setRemovedOptions([]);
    setUsedFifty(false);
    setUsedHint(false);
    setHintShown(false);
    setPickedIdx(null);
    setPhase('playing');
  };

  const currentQ = ladderQs[stepIdx];
  const currentPoints = STEP_POINTS[stepIdx] || (stepIdx + 1) * 100;
  const earnedScore =
    phase === 'won'
      ? STEP_POINTS[ladderQs.length - 1] || 1000
      : stepIdx > SAFE_CHECKPOINT_IDX
        ? STEP_POINTS[SAFE_CHECKPOINT_IDX]
        : 0;

  const useFiftyFifty = () => {
    if (!currentQ || usedFifty || !currentQ.options || pickedIdx !== null) return;
    const wrongIndices = currentQ.options
      .map((_, i) => i)
      .filter((i) => i !== currentQ.correctOptionIndex);
    const toRemove = shuffle(wrongIndices).slice(0, Math.min(2, wrongIndices.length - 1));
    setRemovedOptions(toRemove);
    setUsedFifty(true);
  };

  const handlePickOption = (optIdx: number) => {
    if (!currentQ || pickedIdx !== null) return;
    setPickedIdx(optIdx);
    const isOk = optIdx === currentQ.correctOptionIndex;
    onRecordAnswer(currentQ, isOk);

    if (isOk) {
      if (stepIdx + 1 >= ladderQs.length) {
        playCelebrationSound(true);
        triggerCelebration('big', 'مبروك! وصلت إلى قمة سلّم المعرفة!', true);
        recordLabCompletion('ladder');
        window.setTimeout(() => setPhase('won'), 850);
      } else {
        playCorrectSound();
        triggerCelebration('mini');
        window.setTimeout(() => {
          setStepIdx((i) => i + 1);
          setRemovedOptions([]);
          setHintShown(false);
          setPickedIdx(null);
        }, 850);
      }
    } else {
      playWrongSound();
      window.setTimeout(() => setPhase('lost'), 1100);
    }
  };

  if (phase === 'intro') {
    return (
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4 border-b border-border-hairline pb-5">
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
              لعبة سلّم المعرفة — مراجعة ليلة الامتحان
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed max-w-2xl">
              اصعد درجات السلّم خطوة بخطوة من الأسهل إلى الأصعب حتى تصل للقمة! معك وسيلتا مساعدة:
              حذف إجابتين (٥٠/٥٠) وتلميح سريع، ومحطة أمان عند الدرجة الخامسة.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <label className="block space-y-1.5 flex-1">
            <span className="text-xs font-semibold text-ink">اختر نطاق المسابقة</span>
            <select
              value={subjectScope}
              onChange={(e) => setSubjectScope(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="all">جميع المواد — {activeGrade?.shortName}</option>
              {gradeSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({toArabicDigits(s.count)})
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            disabled={mcqPool.length === 0}
            onClick={startLadder}
            className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-xl bg-[#15489E] text-white text-sm sm:text-base font-bold hover:bg-[#103980] disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            ابدأ الصعود للسلّم
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'won' || phase === 'lost') {
    const won = phase === 'won';
    return (
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-10 text-center space-y-5">
        <CelebrationOverlay
          triggerKey={celebration.key}
          mode={celebration.mode}
          message={celebration.message}
        />
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
            won ? 'bg-gold-soft text-gold' : 'bg-danger-soft text-danger'
          }`}
        >
          {won ? <Trophy className="w-8 h-8" /> : <XCircle className="w-8 h-8" />}
        </div>
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
            {won ? 'مبروك! وصلت إلى قمة سلّم المعرفة' : 'محاولة رائعة! انتهت الجولة'}
          </h2>
          <p className="text-sm text-ink-muted tabular-nums">
            رصيدك المضمون: <strong className="text-ink">{toArabicDigits(earnedScore)} نقطة</strong> ·
            وصلت للدرجة {toArabicDigits(won ? ladderQs.length : stepIdx + 1)} من{' '}
            {toArabicDigits(ladderQs.length)}
          </p>
          {!won && currentQ && (
            <p className="text-sm text-accent font-semibold pt-2">
              الإجابة الصحيحة كانت: {currentQ.answer}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={startLadder}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            العب مرة أخرى
          </button>
          <button
            type="button"
            onClick={() => setPhase('intro')}
            className="px-5 py-2.5 rounded-xl border border-border-hairline text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
          >
            تغيير المادة
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      {/* Main Question Stage */}
      <section className="lg:col-span-8 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#15489E] tabular-nums">
              الدرجة {toArabicDigits(stepIdx + 1)} من {toArabicDigits(ladderQs.length)} · بقيمة{' '}
              {toArabicDigits(currentPoints)} نقطة
            </p>
            <p className="text-xs text-ink-muted">
              {SUBJECT_MAP[currentQ.subjectId]?.name || currentQ.subjectId}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={usedFifty || pickedIdx !== null}
              onClick={useFiftyFifty}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-hairline text-xs font-bold text-ink hover:border-accent disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
              حذف إجابتين
            </button>
            <button
              type="button"
              disabled={usedHint || pickedIdx !== null}
              onClick={() => {
                setUsedHint(true);
                setHintShown(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-hairline text-xs font-bold text-gold hover:border-gold disabled:opacity-40 cursor-pointer disabled:cursor-default"
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              تلميح سريع
            </button>
            <button
              type="button"
              onClick={() => speakText(currentQ.prompt, 'ar')}
              aria-label="استمع للسؤال"
              className="p-2 rounded-lg bg-surface-muted text-ink hover:text-accent cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <h3 className="font-display text-lg sm:text-2xl font-extrabold text-ink leading-relaxed">
          {currentQ.prompt}
        </h3>

        {hintShown && (
          <div className="rounded-xl bg-gold-soft/70 border border-gold/30 px-4 py-3 text-xs sm:text-sm text-ink">
            <strong>تلميح:</strong>{' '}
            {currentQ.hint ||
              currentQ.explanation ||
              `الإجابة تبدأ بحرف «${(currentQ.answer || '').trim().slice(0, 2)}...»`}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {currentQ.options?.map((opt, i) => {
            const removed = removedOptions.includes(i);
            const isCorrect = i === currentQ.correctOptionIndex;
            const isPicked = pickedIdx === i;

            let cls = 'bg-canvas border-border-hairline text-ink hover:border-[#15489E] hover:bg-[#F0F5FC]';
            if (removed) cls = 'opacity-25 pointer-events-none bg-surface-muted border-border-hairline';
            else if (pickedIdx !== null) {
              if (isCorrect) cls = 'bg-success-soft border-success text-success font-bold';
              else if (isPicked) cls = 'bg-danger-soft border-danger text-danger font-bold';
              else cls = 'opacity-55 bg-canvas border-border-hairline text-ink-muted';
            }

            return (
              <button
                key={i}
                type="button"
                disabled={removed || pickedIdx !== null}
                onClick={() => handlePickOption(i)}
                className={`px-4 py-4 rounded-xl border text-right text-sm sm:text-base font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span>{opt}</span>
                {pickedIdx !== null && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                {pickedIdx !== null && isPicked && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Visual Score Ladder */}
      <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-2xl p-5 space-y-2">
        <h3 className="font-display text-base font-bold text-ink pb-2 border-b border-border-hairline">
          درجات السلّم
        </h3>
        <div className="flex flex-col-reverse gap-1.5">
          {ladderQs.map((_, i) => {
            const pts = STEP_POINTS[i] || (i + 1) * 100;
            const isCurrent = i === stepIdx;
            const passed = i < stepIdx;
            const isSafe = i === SAFE_CHECKPOINT_IDX;

            let cls = 'bg-canvas text-ink-muted border-transparent';
            if (isCurrent) cls = 'bg-[#15489E] text-white font-extrabold border-[#15489E]';
            else if (passed) cls = 'bg-success-soft text-success font-bold border-success/25';
            else if (isSafe) cls = 'bg-gold-soft text-ink font-bold border-gold/40';

            return (
              <div
                key={i}
                className={`px-3.5 py-2 rounded-lg border text-xs sm:text-sm flex items-center justify-between tabular-nums ${cls}`}
              >
                <span>
                  {toArabicDigits(i + 1)}) {isSafe ? 'محطة أمان' : `الدرجة ${toArabicDigits(i + 1)}`}
                </span>
                <span className="font-mono font-bold">{toArabicDigits(pts)} نقطة</span>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
