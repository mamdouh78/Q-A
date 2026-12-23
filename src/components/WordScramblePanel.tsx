import { ArrowLeft, CheckCircle2, Lightbulb, Puzzle, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { speakSmart } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface ScrambleWord {
  word: string;
  clue: string;
  lang: 'en' | 'ar';
  level: 'primary' | 'prep';
}

const SCRAMBLE_WORDS: ScrambleWord[] = [
  // English Primary
  { word: 'SCHOOL', clue: 'مكان نتعلم فيه كل يوم (مدرسة)', lang: 'en', level: 'primary' },
  { word: 'FRIEND', clue: 'شخص نحبه ونلعب معه (صديق)', lang: 'en', level: 'primary' },
  { word: 'WATER', clue: 'سر الحياة ونشربه كل يوم (ماء)', lang: 'en', level: 'primary' },
  { word: 'TEACHER', clue: 'يشرح لنا الدروس في الفصل (معلم)', lang: 'en', level: 'primary' },
  { word: 'FAMILY', clue: 'الأب والأم والإخوة (أسرة)', lang: 'en', level: 'primary' },
  { word: 'GARDEN', clue: 'مكان جميل فيه أزهار وأشجار (حديقة)', lang: 'en', level: 'primary' },
  // English Prep
  { word: 'SCIENCE', clue: 'مادة التجارب والطبيعة (علوم)', lang: 'en', level: 'prep' },
  { word: 'MUSEUM', clue: 'مكان حفظ الآثار القديمة (متحف)', lang: 'en', level: 'prep' },
  { word: 'ENERGY', clue: 'القدرة على بذل شغل (طاقة)', lang: 'en', level: 'prep' },
  { word: 'COURAGE', clue: 'مواجهة التحدي بدون خوف (شجاعة)', lang: 'en', level: 'prep' },
  { word: 'DISCOVER', clue: 'يجد شيئاً جديداً لأول مرة (يكتشف)', lang: 'en', level: 'prep' },
  // Arabic Primary
  { word: 'المدرسة', clue: 'بيت العلم الثاني للتلميذ', lang: 'ar', level: 'primary' },
  { word: 'الشمس', clue: 'النجم الذي ينير الأرض نهاراً', lang: 'ar', level: 'primary' },
  { word: 'النيل', clue: 'أطول نهر يمر بأرض مصر', lang: 'ar', level: 'primary' },
  { word: 'الكتاب', clue: 'خير صديق يزودنا بالمعرفة', lang: 'ar', level: 'primary' },
  { word: 'الصداقة', clue: 'علاقة محبة وتعاون بين الأصدقاء', lang: 'ar', level: 'primary' },
  // Arabic Prep
  { word: 'المعرفة', clue: 'ثمرة القراءة والتعلّم المستمر', lang: 'ar', level: 'prep' },
  { word: 'التعاون', clue: 'العمل معاً لتحقيق النجاح', lang: 'ar', level: 'prep' },
  { word: 'البيئة', clue: 'كل ما يحيط بنا من ماء وهواء وتربة', lang: 'ar', level: 'prep' },
  { word: 'الوطن', clue: 'الأرض التي نحبها ونحميها دائماً', lang: 'ar', level: 'prep' },
];

function deterministicShuffle(len: number, seed: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = (i * 5 + seed * 3 + 1) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((v, i) => v === i) && len > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function WordScramblePanel({
  gradeId,
  studentId,
}: {
  gradeId: string;
  studentId?: string | null;
}) {
  const level: 'primary' | 'prep' = gradeId.endsWith('m') ? 'prep' : 'primary';
  const [lang, setLang] = useState<'en' | 'ar'>('en');
  const deck = useMemo(
    () => SCRAMBLE_WORDS.filter((w) => w.lang === lang && w.level === level),
    [lang, level],
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<'none' | 'correct' | 'wrong'>('none');
  const [score, setScore] = useState(0);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const current = deck[idx] || deck[0];
  const letters = useMemo(() => Array.from(current.word), [current.word]);
  const bankOrder = useMemo(
    () => deterministicShuffle(letters.length, idx + 2),
    [letters.length, idx],
  );

  const triggerCelebration = (mode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const resetCurrent = () => {
    setPicked([]);
    setStatus('none');
  };

  const handleSwitchLang = (next: 'en' | 'ar') => {
    setLang(next);
    setIdx(0);
    setPicked([]);
    setStatus('none');
  };

  const handleHint = () => {
    if (status === 'correct') return;
    const nextPos = picked.length;
    if (nextPos >= letters.length) return;
    const neededChar = letters[nextPos];
    const tileIdx = letters.findIndex((ch, i) => ch === neededChar && !picked.includes(i));
    if (tileIdx >= 0) {
      setPicked((prev) => [...prev, tileIdx]);
      setStatus('none');
    }
  };

  const handleCheck = () => {
    const built = picked.map((i) => letters[i]).join('');
    if (built === current.word) {
      setStatus('correct');
      setScore((s) => s + 1);
      addBonusStars(2, studentId);
      speakSmart(current.word, { lang: current.lang, rate: 0.88 });
      if (idx + 1 >= deck.length) {
        playCelebrationSound(true);
        triggerCelebration('big', 'رائع! أكملت كل كلمات اللعبة (+٢ نجوم)!', true);
      } else {
        playCorrectSound();
        triggerCelebration('mini', 'برافو! كوّنت الكلمة صح (+٢ نجوم)!');
      }
    } else {
      setStatus('wrong');
      playWrongSound();
    }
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
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Puzzle className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              لعبة الحروف المبعثرة (كوّن الكلمة)
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              اضغط على الحروف بالترتيب الصحيح · الكلمات الصحيحة: {toArabicDigits(score)}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => handleSwitchLang('en')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              lang === 'en' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            إنجليزي
          </button>
          <button
            type="button"
            onClick={() => handleSwitchLang('ar')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              lang === 'ar' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            عربي
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-canvas border border-border-hairline p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-bold text-accent tabular-nums">
            كلمة {toArabicDigits(idx + 1)} من {toArabicDigits(deck.length)}
          </p>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-ink">
            {current.clue}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakSmart(current.word, { lang: current.lang, rate: 0.72 })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs font-bold hover:bg-accent hover:text-white cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            اسمع الكلمة
          </button>
          <button
            type="button"
            onClick={handleHint}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-gold-soft text-gold text-xs font-bold cursor-pointer"
          >
            <Lightbulb className="w-4 h-4" aria-hidden="true" />
            تلميح حرف
          </button>
        </div>
      </div>

      {/* Answer Slots */}
      <div
        dir={current.lang === 'en' ? 'ltr' : 'rtl'}
        className={`min-h-[68px] p-3.5 rounded-xl border-2 border-dashed flex flex-wrap items-center justify-center gap-2 ${
          status === 'correct'
            ? 'border-success bg-success-soft/45'
            : status === 'wrong'
              ? 'border-danger bg-danger-soft/45'
              : 'border-border-hairline bg-canvas'
        }`}
      >
        {letters.map((_, pos) => {
          const chosenTile = picked[pos];
          const hasLetter = chosenTile !== undefined;
          return (
            <button
              key={`slot-${pos}`}
              type="button"
              disabled={!hasLetter}
              onClick={() => {
                setPicked((prev) => prev.filter((__, i) => i !== pos));
                setStatus('none');
              }}
              className={`w-11 h-12 sm:w-12 sm:h-12 rounded-xl font-display text-lg sm:text-xl font-extrabold transition-colors ${
                hasLetter
                  ? 'bg-[#15489E] text-white shadow-xs cursor-pointer hover:opacity-85'
                  : 'bg-surface border-2 border-dashed border-border-hairline text-ink-muted/30 cursor-default'
              }`}
            >
              {hasLetter ? letters[chosenTile] : '·'}
            </button>
          );
        })}
      </div>

      {/* Shuffled Bank */}
      <div
        dir={current.lang === 'en' ? 'ltr' : 'rtl'}
        className="flex flex-wrap items-center justify-center gap-2.5"
      >
        {bankOrder.map((tileIdx) => {
          const used = picked.includes(tileIdx);
          return (
            <button
              key={`tile-${tileIdx}`}
              type="button"
              disabled={used}
              onClick={() => {
                setPicked((prev) => [...prev, tileIdx]);
                setStatus('none');
              }}
              className={`w-11 h-12 sm:w-12 sm:h-12 rounded-xl border-2 font-display text-lg sm:text-xl font-extrabold transition-all ${
                used
                  ? 'bg-surface-muted border-border-hairline text-ink-muted/25 cursor-default scale-95'
                  : 'bg-surface border-border-hairline text-ink hover:border-accent hover:-translate-y-0.5 cursor-pointer'
              }`}
            >
              {letters[tileIdx]}
            </button>
          );
        })}
      </div>

      {status === 'correct' && (
        <div className="rounded-xl p-3.5 bg-success-soft/75 border border-success/30 flex items-center gap-2 text-sm font-bold text-success">
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          ممتاز! الكلمة صحيحة تماماً: <span dir={current.lang === 'en' ? 'ltr' : 'rtl'}>{current.word}</span>
        </div>
      )}
      {status === 'wrong' && (
        <div className="rounded-xl p-3.5 bg-danger-soft/75 border border-danger/30 flex items-center gap-2 text-sm font-bold text-danger">
          <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          الترتيب غير صحيح — اضغط على أي حرف لإرجاعه أو استخدم «تلميح حرف».
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={resetCurrent}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border-hairline text-xs sm:text-sm font-semibold text-ink hover:border-accent cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          إعادة الحروف
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={picked.length !== letters.length || status === 'correct'}
            onClick={handleCheck}
            className="px-5 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            تحقّق
          </button>
          <button
            type="button"
            onClick={() => {
              setIdx((i) => (i + 1) % deck.length);
              resetCurrent();
            }}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-semibold hover:opacity-90 cursor-pointer"
          >
            التالية
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
