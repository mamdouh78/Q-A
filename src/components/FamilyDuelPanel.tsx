import { CheckCircle2, Play, RotateCcw, Trophy, Users, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { shuffleQuestionOptions } from '../lib/questionRotation';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import type { StudyQuestion } from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface FamilyDuelPanelProps {
  questions: StudyQuestion[];
  gradeId: string;
  defaultPlayerOneName?: string;
  studentId?: string | null;
}

const TOTAL_ROUNDS = 8; // 4 turns per player

function pickDuelQuestions(pool: StudyQuestion[], count: number): StudyQuestion[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count).map((q) => shuffleQuestionOptions(q));
}

export function FamilyDuelPanel({
  questions,
  gradeId,
  defaultPlayerOneName,
  studentId,
}: FamilyDuelPanelProps) {
  const [p1Name, setP1Name] = useState(defaultPlayerOneName || 'البطل ١');
  const [p2Name, setP2Name] = useState('ولي الأمر / الأخ');
  const [phase, setPhase] = useState<'setup' | 'play' | 'done'>('setup');
  const [deck, setDeck] = useState<StudyQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [picked, setPicked] = useState<number | boolean | null>(null);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const eligiblePool = useMemo(() => {
    const gradeMatch = questions.filter(
      (q) => q.gradeId === gradeId && (q.type === 'mcq' || q.type === 'true_false'),
    );
    if (gradeMatch.length >= 6) return gradeMatch;
    return questions.filter((q) => q.type === 'mcq' || q.type === 'true_false');
  }, [questions, gradeId]);

  const currentPlayer: 0 | 1 = (idx % 2) as 0 | 1;
  const currentQ = deck[idx];

  const triggerCelebration = (cMode: CelebrationMode, msg: string, speak = false) => {
    setCelebration((prev) => ({ key: prev.key + 1, mode: cMode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const startDuel = () => {
    const chosen = pickDuelQuestions(eligiblePool, Math.min(TOTAL_ROUNDS, eligiblePool.length));
    if (chosen.length === 0) return;
    setDeck(chosen);
    setIdx(0);
    setScores([0, 0]);
    setPicked(null);
    setPhase('play');
  };

  const handleAnswer = (val: number | boolean) => {
    if (picked !== null || !currentQ) return;
    setPicked(val);
    const ok =
      currentQ.type === 'mcq'
        ? val === currentQ.correctOptionIndex
        : val === currentQ.booleanAnswer;

    const nextScores: [number, number] = [scores[0], scores[1]];
    if (ok) {
      nextScores[currentPlayer] += 1;
      setScores(nextScores);
      playCorrectSound();
      triggerCelebration(
        'mini',
        `نقطة لـ ${currentPlayer === 0 ? p1Name : p2Name}!`,
      );
    } else {
      playWrongSound();
    }

    window.setTimeout(() => {
      if (idx + 1 >= deck.length) {
        setPhase('done');
        addBonusStars(4, studentId);
        playCelebrationSound(true);
        const winnerMsg =
          nextScores[0] === nextScores[1]
            ? 'تعادل رائع بين البطلين (+٤ نجوم)!'
            : `ألف مبروك الفوز لـ ${nextScores[0] > nextScores[1] ? p1Name : p2Name} (+٤ نجوم)!`;
        triggerCelebration('big', winnerMsg, true);
      } else {
        setIdx((n) => n + 1);
        setPicked(null);
      }
    }, 950);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              تحدّي العائلة (لاعبان على نفس الجهاز)
            </h2>
            <p className="text-xs text-ink-muted">
              تنافس مع أخيك أو ولي أمرك في {toArabicDigits(TOTAL_ROUNDS)} جولات متبادلة بالتصفيق والنجوم.
            </p>
          </div>
        </div>
      </div>

      {phase === 'setup' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-[#15489E]">اسم اللاعب الأول (أزرق)</span>
              <input
                type="text"
                value={p1Name}
                onChange={(e) => setP1Name(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm font-bold text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-rose-700">اسم اللاعب الثاني (وردي)</span>
              <input
                type="text"
                value={p2Name}
                onChange={(e) => setP2Name(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm font-bold text-ink focus:border-rose-500 focus:outline-none"
              />
            </label>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
              disabled={eligiblePool.length === 0}
              onClick={startDuel}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover disabled:opacity-40 cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              ابدأ المنافسة الآن!
            </button>
          </div>
        </div>
      )}

      {phase === 'play' && currentQ && (
        <div className="space-y-5">
          {/* Scoreboard */}
          <div className="grid grid-cols-2 gap-3">
            <div
              className={`rounded-2xl p-3.5 border-2 transition-all flex items-center justify-between ${
                currentPlayer === 0
                  ? 'bg-blue-50 border-[#15489E] shadow-xs'
                  : 'bg-canvas border-border-hairline opacity-75'
              }`}
            >
              <div>
                <p className="text-[11px] font-bold text-[#15489E]">
                  {currentPlayer === 0 ? 'دورك الآن!' : 'في الانتظار'}
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-ink truncate">
                  {p1Name}
                </p>
              </div>
              <span className="font-display text-2xl font-extrabold text-[#15489E] tabular-nums">
                {toArabicDigits(scores[0])}
              </span>
            </div>

            <div
              className={`rounded-2xl p-3.5 border-2 transition-all flex items-center justify-between ${
                currentPlayer === 1
                  ? 'bg-rose-50 border-rose-600 shadow-xs'
                  : 'bg-canvas border-border-hairline opacity-75'
              }`}
            >
              <div>
                <p className="text-[11px] font-bold text-rose-700">
                  {currentPlayer === 1 ? 'دورك الآن!' : 'في الانتظار'}
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-ink truncate">
                  {p2Name}
                </p>
              </div>
              <span className="font-display text-2xl font-extrabold text-rose-700 tabular-nums">
                {toArabicDigits(scores[1])}
              </span>
            </div>
          </div>

          <div className="rounded-2xl bg-canvas border border-border-hairline p-5 space-y-4">
            <p className="text-xs font-bold text-ink-muted tabular-nums">
              الجولة {toArabicDigits(idx + 1)} من {toArabicDigits(deck.length)}
            </p>
            <h3 className="font-display text-base sm:text-xl font-extrabold text-ink leading-relaxed">
              {currentQ.prompt}
            </h3>

            {currentQ.type === 'mcq' && currentQ.options ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQ.options.map((opt, optIdx) => {
                  const isOk = optIdx === currentQ.correctOptionIndex;
                  const isPick = picked === optIdx;
                  let cls =
                    'bg-surface border-border-hairline text-ink hover:border-accent';
                  if (picked !== null) {
                    if (isOk) cls = 'bg-success-soft border-success text-success';
                    else if (isPick) cls = 'bg-danger-soft border-danger text-danger';
                    else cls = 'bg-surface border-border-hairline opacity-50';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => handleAnswer(optIdx)}
                      className={`p-3.5 rounded-xl border-2 text-right text-sm font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span>{opt}</span>
                      {picked !== null && isOk && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {picked !== null && isPick && !isOk && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v: true, label: '✓ عبارة صحيحة' },
                  { v: false, label: '✗ عبارة خاطئة' },
                ].map((b) => {
                  const isOk = b.v === currentQ.booleanAnswer;
                  const isPick = picked === b.v;
                  let cls = 'bg-surface border-border-hairline text-ink hover:border-accent';
                  if (picked !== null) {
                    if (isOk) cls = 'bg-success-soft border-success text-success';
                    else if (isPick) cls = 'bg-danger-soft border-danger text-danger';
                    else cls = 'bg-surface border-border-hairline opacity-50';
                  }
                  return (
                    <button
                      key={String(b.v)}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => handleAnswer(b.v)}
                      className={`p-4 rounded-xl border-2 text-sm font-bold cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="rounded-2xl bg-gradient-to-l from-gold-soft/80 via-surface to-surface border border-gold/40 p-6 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gold text-white flex items-center justify-center">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
            {scores[0] === scores[1]
              ? 'تعادل مشرّف بين البطلين!'
              : `الفائز هو: ${scores[0] > scores[1] ? p1Name : p2Name} 🎉`}
          </h3>
          <p className="text-sm font-bold text-ink-muted tabular-nums">
            {p1Name}: {toArabicDigits(scores[0])} نقطة · {p2Name}: {toArabicDigits(scores[1])} نقطة
          </p>
          <p className="text-xs font-bold text-gold">مكافأة المشاركة: +٤ نجوم في صندوق الكنز!</p>
          <button
            type="button"
            onClick={startDuel}
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            جولة تحدّي جديدة
          </button>
        </div>
      )}
    </section>
  );
}
