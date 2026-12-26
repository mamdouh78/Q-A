import { Award, CheckCircle2, Crown, Flame, Gamepad2, Sparkles, Star, Trophy, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { speakSmart } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import type { StudentProfile, StudyQuestion } from '../types';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface VacationGrandChallengePanelProps {
  questions: StudyQuestion[];
  activeStudent: StudentProfile | null;
  onOpenExams: () => void;
}

export function VacationGrandChallengePanel({
  questions,
  activeStudent,
  onOpenExams,
}: VacationGrandChallengePanelProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'arabic' | 'math' | 'science' | 'social'>('all');
  const [activeQuizQuestions, setActiveQuizQuestions] = useState<StudyQuestion[]>([]);
  const [quizStarted, setQuizStarted] = useState(false);
  const [currIdx, setCurrIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [cel, setCel] = useState<{ key: number; mode: CelebrationMode; message: string }>({
    key: 0,
    mode: 'mini',
    message: '',
  });

  const startChallenge = (cat: typeof selectedCategory) => {
    setSelectedCategory(cat);
    const pool = questions.filter((q) => {
      if (!q.options || q.options.length < 2) return false;
      if (cat === 'all') return true;
      return q.subjectId === cat;
    });
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
    setActiveQuizQuestions(shuffled.length > 0 ? shuffled : questions.filter((q) => q.options && q.options.length >= 2).slice(0, 5));
    setQuizStarted(true);
    setCurrIdx(0);
    setSelectedOpt(null);
    setScore(0);
    setCompleted(false);
  };

  const q = activeQuizQuestions[currIdx];

  const handleAnswer = (optIdx: number) => {
    if (selectedOpt !== null || !q) return;
    setSelectedOpt(optIdx);
    const correctIdx = q.correctOptionIndex ?? 0;
    const isCorrect = optIdx === correctIdx;
    if (isCorrect) {
      playCorrectSound();
      setScore((s) => s + 1);
    } else {
      playWrongSound();
    }

    window.setTimeout(() => {
      if (currIdx + 1 < activeQuizQuestions.length) {
        setCurrIdx((i) => i + 1);
        setSelectedOpt(null);
      } else {
        setCompleted(true);
        const finalScore = score + (isCorrect ? 1 : 0);
        addBonusStars(finalScore * 2, activeStudent?.id);
        playCelebrationSound(true);
        setCel({
          key: Date.now(),
          mode: 'big',
          message: `أحسنت يا بطل! أنهيت مسابقة الإدريسي الكبرى بنتيجة ${toArabicDigits(finalScore)} من ${toArabicDigits(activeQuizQuestions.length)} (+${toArabicDigits(finalScore * 2)} نجوم)!`,
        });
      }
    }, 1200);
  };

  return (
    <section className="bg-gradient-to-br from-surface via-[#F8FBFF] to-amber-50/50 border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
      <CelebrationOverlay triggerKey={cel.key} mode={cel.mode} message={cel.message} />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Crown className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
              مسابقة الإدريسي الكبرى لإجازة نصف العام 🏆
            </h2>
            <p className="text-xs text-ink-muted">
              مسابقة تفاعلية سريعة وممتعة لجميع المواد لاختبار معلوماتك وربح نجوم إضافية.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-3 py-1.5 rounded-xl">
            {activeStudent ? `البطل: ${activeStudent.name}` : 'وضع الضيف'}
          </span>
        </div>
      </div>

      {!quizStarted ? (
        <div className="space-y-4">
          <p className="text-xs font-bold text-ink-muted">اختر المادة التي تفضل خوض التحدي فيها:</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { id: 'all' as const, label: 'جميع المواد (شامل)', icon: '🌟', color: 'bg-amber-600 text-white' },
              { id: 'arabic' as const, label: 'اللغة العربية', icon: '📖', color: 'bg-teal-700 text-white' },
              { id: 'math' as const, label: 'الرياضيات', icon: '📐', color: 'bg-[#15489E] text-white' },
              { id: 'science' as const, label: 'العلوم', icon: '🔬', color: 'bg-emerald-700 text-white' },
              { id: 'social' as const, label: 'الدراسات الاجتماعية', icon: '🗺️', color: 'bg-amber-700 text-white' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => startChallenge(cat.id)}
                className={`p-4 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 hover:scale-102 shadow-2xs ${cat.color}`}
              >
                <span className="text-2xl">{cat.icon}</span>
                <span className="font-display text-xs sm:text-sm font-extrabold">{cat.label}</span>
              </button>
            ))}
          </div>
        </div>
      ) : completed ? (
        <div className="text-center py-8 space-y-4 bg-canvas border border-border-hairline rounded-2xl p-6">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl font-extrabold text-ink">
            أحسنت يا بطل! أكملت مسابقة الإدريسي الكبرى بنجاح
          </h3>
          <p className="text-sm font-bold text-accent">
            النتيجة النهائية: {toArabicDigits(score)} من {toArabicDigits(activeQuizQuestions.length)} إجابات صحيحة
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setQuizStarted(false)}
              className="px-5 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
            >
              مسابقة أخرى
            </button>
            <button
              type="button"
              onClick={onOpenExams}
              className="px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-90 cursor-pointer"
            >
              الانتقال لمركز الاختبارات والألعاب
            </button>
          </div>
        </div>
      ) : q && q.options ? (
        <div className="space-y-4 bg-canvas border border-border-hairline rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
            <span>السؤال {toArabicDigits(currIdx + 1)} من {toArabicDigits(activeQuizQuestions.length)}</span>
            <span className="text-accent">النقاط: {toArabicDigits(score)}</span>
          </div>

          <p className="font-display text-base sm:text-lg font-extrabold text-ink leading-relaxed">
            {q.prompt}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            {q.options.map((opt, optIdx) => {
              const correctIdx = q.correctOptionIndex ?? 0;
              const isOk = optIdx === correctIdx;
              const isPick = selectedOpt === optIdx;
              let cls = 'bg-surface border-border-hairline text-ink hover:border-accent';
              if (selectedOpt !== null) {
                if (isOk) cls = 'bg-success-soft border-success text-success font-extrabold';
                else if (isPick) cls = 'bg-danger-soft border-danger text-danger font-extrabold';
                else cls = 'bg-surface border-border-hairline opacity-50';
              }
              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={selectedOpt !== null}
                  onClick={() => handleAnswer(optIdx)}
                  className={`p-3.5 rounded-xl border text-right text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span>{opt}</span>
                  {selectedOpt !== null && isOk && <CheckCircle2 className="w-4 h-4 shrink-0 text-success" />}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
