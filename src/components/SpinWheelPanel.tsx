import { CheckCircle2, Lock, Sparkles, Star, Timer, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface WheelQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explain: string;
  reward: number;
}

interface WheelSlice {
  id: string;
  label: string;
  color: string;
  kind: 'stars' | 'challenge' | 'trap' | 'bonus';
  stars?: number;
  category?: 'arabic' | 'math' | 'english' | 'science' | 'social' | 'riddle';
  message?: string;
}

const DAILY_SPINS_LIMIT = 3;
const QUESTION_SECONDS = 20;
const SPINS_KEY_PREFIX = 'alidrisi_wheel_spins_v2_';
const SEEN_KEY_PREFIX = 'alidrisi_wheel_seen_v2_';

const QUESTION_BANK: Record<NonNullable<WheelSlice['category']>, WheelQuestion[]> = {
  arabic: [
    {
      id: 'ar1',
      prompt: 'ما جمع كلمة «عَالم» (الشخص صاحب العلم)؟',
      options: ['عُلَماء', 'عَوالِم', 'عَلامات', 'مَعالِم'],
      correctIndex: 0,
      explain: 'جمع عَالِم (صاحب العلم) هو عُلَماء، أما عالَم (الكون) فجمعها عَوالِم.',
      reward: 4,
    },
    {
      id: 'ar2',
      prompt: 'في جملة «أصبحَ المجتهدون متفوقين»، ما إعراب كلمة «متفوقين»؟',
      options: ['خبر أصبح منصوب بالياء', 'اسم أصبح مرفوع', 'مفعول به منصوب', 'خبر مرفوع بالواو'],
      correctIndex: 0,
      explain: 'أصبح من أخوات كان: ترفع الاسم وتنصب الخبر، وجمع المذكر يُنصب بالياء.',
      reward: 5,
    },
    {
      id: 'ar3',
      prompt: 'ما مضاد كلمة «التواضع»؟',
      options: ['التكبر', 'الشجاعة', 'الصدق', 'الأمانة'],
      correctIndex: 0,
      explain: 'مضاد التواضع هو التكبر أو الغرور.',
      reward: 3,
    },
    {
      id: 'ar4',
      prompt: 'اختر الفعل الصحيح بعد أداة الشرط الجازمة: «مَنْ ....... في الخير يجدْ ثوابه»',
      options: ['يسعَ', 'يسعى', 'سعى', 'يسعون'],
      correctIndex: 0,
      explain: 'الفعل المعتل الآخر يُجزم بحذف حرف العلة فتُكتب «يسعَ».',
      reward: 5,
    },
  ],
  math: [
    {
      id: 'ma1',
      prompt: 'احسب ذهنياً: (٩ × ٨) − (٦ × ٤) = ؟',
      options: ['٤٨', '٥٢', '٤٤', '٥٦'],
      correctIndex: 0,
      explain: '٩×٨ = ٧٢، و٦×٤ = ٢٤، ثم ٧٢ − ٢٤ = ٤٨.',
      reward: 5,
    },
    {
      id: 'ma2',
      prompt: 'إذا كان ربع عدد يساوي ١٥، فما هو هذا العدد الكامل؟',
      options: ['٦٠', '٤٥', '٣٠', '٧٥'],
      correctIndex: 0,
      explain: 'ربع العدد = ١٥ ← العدد الكامل = ١٥ × ٤ = ٦٠.',
      reward: 4,
    },
    {
      id: 'ma3',
      prompt: 'ما محيط مستطيل طوله ١٢ سم وعرضه ٧ سم؟',
      options: ['٣٨ سم', '٨٤ سم', '١٩ سم', '٣٤ سم'],
      correctIndex: 0,
      explain: 'المحيط = (الطول + العرض) × ٢ = (١٢ + ٧) × ٢ = ٣٨ سم.',
      reward: 4,
    },
    {
      id: 'ma4',
      prompt: 'احسب: ١٢٠ ÷ ٥ + ١٦ = ؟',
      options: ['٤٠', '٣٨', '٤٢', '٣٦'],
      correctIndex: 0,
      explain: 'نبدأ بالقسمة أولاً: ١٢٠ ÷ ٥ = ٢٤، ثم ٢٤ + ١٦ = ٤٠.',
      reward: 5,
    },
  ],
  english: [
    {
      id: 'en1',
      prompt: 'Choose the right form: "Did Sara ....... her book yesterday?"',
      options: ['find', 'found', 'finds', 'finding'],
      correctIndex: 0,
      explain: 'بعد did يعود الفعل إلى المصدر دائماً (find).',
      reward: 4,
    },
    {
      id: 'en2',
      prompt: 'What is the opposite of the word "ancient"?',
      options: ['modern', 'old', 'heavy', 'silent'],
      correctIndex: 0,
      explain: 'ancient تعني قديم جداً، وعكسها modern (حديث).',
      reward: 4,
    },
    {
      id: 'en3',
      prompt: 'Choose: "If it rains, we ....... inside."',
      options: ['will stay', 'stayed', 'staying', 'stays'],
      correctIndex: 0,
      explain: 'الشرط الأول: If + مضارع بسيط، will + مصدر الفعل.',
      reward: 5,
    },
    {
      id: 'en4',
      prompt: 'Which word means "مصادر متجددة" in English?',
      options: ['renewable', 'dangerous', 'breakable', 'invisible'],
      correctIndex: 0,
      explain: 'renewable تعني متجدد (مثل الطاقة الشمسية والرياح).',
      reward: 5,
    },
  ],
  science: [
    {
      id: 'sc1',
      prompt: 'أي جزء من النبات يصنع الغذاء عن طريق البناء الضوئي؟',
      options: ['الأوراق', 'الجذور', 'الساق الخشبية', 'البذور'],
      correctIndex: 0,
      explain: 'الأوراق تحتوي على الكلوروفيل الذي يمتص ضوء الشمس لصنع الغذاء.',
      reward: 3,
    },
    {
      id: 'sc2',
      prompt: 'ما الكوكب الذي يُعرف بـ «الكوكب الأحمر»؟',
      options: ['المريخ', 'الزهرة', 'المشتري', 'عطارد'],
      correctIndex: 0,
      explain: 'يبدو المريخ أحمر بسبب أكسيد الحديد (الصدأ) على سطحه.',
      reward: 4,
    },
    {
      id: 'sc3',
      prompt: 'أيّ مما يلي يُعد من مصادر الطاقة المتجددة؟',
      options: ['الرياح', 'البترول', 'الفحم', 'الغاز الطبيعي'],
      correctIndex: 0,
      explain: 'الرياح والشمس والمياه مصادر متجددة لا تنفد وصديقة للبيئة.',
      reward: 4,
    },
    {
      id: 'sc4',
      prompt: 'ما الغاز الذي تتنفسه الكائنات الحية للبقاء على قيد الحياة؟',
      options: ['الأكسجين', 'ثاني أكسيد الكربون', 'النيتروجين', 'الهيليوم'],
      correctIndex: 0,
      explain: 'الأكسجين ضروري للتنفس وإنتاج الطاقة داخل خلايا الجسم.',
      reward: 3,
    },
  ],
  social: [
    {
      id: 'so1',
      prompt: 'ما أعلى قمة جبلية في جمهورية مصر العربية؟',
      options: ['جبل سانت كاترين', 'جبل موسى', 'جبل العوينات', 'جبل شايب البنات'],
      correctIndex: 0,
      explain: 'جبل سانت كاترين في جنوب سيناء هو أعلى قمة جبلية في مصر.',
      reward: 4,
    },
    {
      id: 'so2',
      prompt: 'أي بحيرة تكونت خلف السد العالي بجنوب مصر؟',
      options: ['بحيرة ناصر', 'بحيرة المنزلة', 'بحيرة البرلس', 'بحيرة قارون'],
      correctIndex: 0,
      explain: 'بحيرة ناصر (النوبة) أكبر بحيرة صناعية في العالم جنوب السد العالي.',
      reward: 4,
    },
    {
      id: 'so3',
      prompt: 'ما اسم الممر الملاحي الذي يربط بين البحرين الأحمر والمتوسط؟',
      options: ['قناة السويس', 'فرع دمياط', 'فرع رشيد', 'مضيق تيران'],
      correctIndex: 0,
      explain: 'تربط قناة السويس البحر الأحمر بالبحر المتوسط وتختصر طريق التجارة العالمية.',
      reward: 3,
    },
    {
      id: 'so4',
      prompt: 'أين تقع أكبر محطة لتوليد الكهرباء من الطاقة الشمسية في مصر؟',
      options: ['بنبان بأسوان', 'العلمين', 'بورسعيد', 'الفيوم'],
      correctIndex: 0,
      explain: 'مجمع بنبان للطاقة الشمسية في أسوان من أكبر المشاريع في العالم.',
      reward: 5,
    },
  ],
  riddle: [
    {
      id: 'ri1',
      prompt: 'لغز ذكاء: شيء كلما أخذتَ منه كَبُر، فما هو؟',
      options: ['الحفرة', 'الجبل', 'البحر', 'الكتاب'],
      correctIndex: 0,
      explain: 'كلما حفرت وأخذت تراباً من الحفرة، زاد حجمها!',
      reward: 4,
    },
    {
      id: 'ri2',
      prompt: 'لغز ذكاء: له عقربان ولا يلسع، فما هو؟',
      options: ['الساعة', 'الهاتف', 'البوصلة', 'الميزان'],
      correctIndex: 0,
      explain: 'الساعة لها عقرب للساعات وعقرب للدقائق.',
      reward: 3,
    },
    {
      id: 'ri3',
      prompt: 'لغز ذكاء: ما الشهر الذي فيه ٢٨ يوماً على الأقل؟',
      options: ['كل الشهور', 'فبراير فقط', 'يناير فقط', 'أبريل فقط'],
      correctIndex: 0,
      explain: 'جميع شهور السنة تحتوي على ٢٨ يوماً على الأقل!',
      reward: 5,
    },
    {
      id: 'ri4',
      prompt: 'لغز ذكاء: أنا أمشي بلا أرجل، وأبكي بلا عيون، فمن أنا؟',
      options: ['السحابة', 'الريح', 'الشمس', 'الظل'],
      correctIndex: 0,
      explain: 'السحابة تتحرك في السماء وتمطر ماءً.',
      reward: 4,
    },
  ],
};

const SLICE_TEMPLATES: WheelSlice[] = [
  { id: 'arabic', label: 'عربي صعب', color: '#15489E', kind: 'challenge', category: 'arabic' },
  { id: 'math', label: 'حساب ذهني', color: '#7C3AED', kind: 'challenge', category: 'math' },
  { id: 'jackpot', label: '+٥ نجوم', color: '#E11D48', kind: 'stars', stars: 5, message: 'ضربة حظ نادرة! ربحت +٥ نجوم ذهبية مباشرة!' },
  { id: 'english', label: 'تحدي إنجليزي', color: '#16A34A', kind: 'challenge', category: 'english' },
  { id: 'science', label: 'علوم ذكية', color: '#0F766E', kind: 'challenge', category: 'science' },
  { id: 'trap', label: 'لغز +٢؟', color: '#EA580C', kind: 'trap', category: 'riddle' },
  { id: 'social', label: 'سؤال مصر', color: '#0284C7', kind: 'challenge', category: 'social' },
  { id: 'bonus', label: 'هدية +٣', color: '#D97706', kind: 'stars', stars: 3, message: 'مكافأة جميلة! +٣ نجوم أُضيفت لرصيدك!' },
];

const EXTRA_TRAP_SLICE: WheelSlice = {
  id: 'hard-riddle',
  label: 'فخ الذكاء',
  color: '#BE123C',
  kind: 'trap',
  category: 'riddle',
};

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function getSpinsUsedToday(studentId?: string | null): number {
  try {
    const key = `${SPINS_KEY_PREFIX}${studentId || 'guest'}_${getTodayKey()}`;
    return Math.max(0, Number(localStorage.getItem(key) || '0'));
  } catch {
    return 0;
  }
}

function saveSpinsUsedToday(count: number, studentId?: string | null): void {
  try {
    const key = `${SPINS_KEY_PREFIX}${studentId || 'guest'}_${getTodayKey()}`;
    localStorage.setItem(key, String(count));
  } catch {
    // ignore storage errors
  }
}

function loadSeenIds(studentId?: string | null): string[] {
  try {
    const raw = localStorage.getItem(`${SEEN_KEY_PREFIX}${studentId || 'guest'}`);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveSeenIds(ids: string[], studentId?: string | null): void {
  try {
    localStorage.setItem(`${SEEN_KEY_PREFIX}${studentId || 'guest'}`, JSON.stringify(ids.slice(-30)));
  } catch {
    // ignore
  }
}

function buildDynamicSlices(): WheelSlice[] {
  const pool = [...SLICE_TEMPLATES];
  // 50% chance to replace the easy +3 gift with an extra hard riddle trap
  if (Math.random() < 0.5) {
    const bonusIdx = pool.findIndex((s) => s.id === 'bonus');
    if (bonusIdx !== -1) pool[bonusIdx] = EXTRA_TRAP_SLICE;
  }
  // Shuffle order every spin round so the wheel looks and feels fresh
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

function pickQuestion(
  category: NonNullable<WheelSlice['category']>,
  seenIds: string[],
): WheelQuestion {
  const list = QUESTION_BANK[category];
  const unseen = list.filter((q) => !seenIds.includes(q.id));
  const pool = unseen.length > 0 ? unseen : list;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  // Shuffle answer options so correct index isn't always 0!
  const indexed = chosen.options.map((text, idx) => ({ text, isCorrect: idx === chosen.correctIndex }));
  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...chosen,
    options: indexed.map((x) => x.text),
    correctIndex: indexed.findIndex((x) => x.isCorrect),
  };
}

export function SpinWheelPanel({ studentId }: { studentId?: string | null }) {
  const [slices, setSlices] = useState<WheelSlice[]>(() => buildDynamicSlices());
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [spinsUsed, setSpinsUsed] = useState<number>(() => getSpinsUsedToday(studentId));
  const [seenIds, setSeenIds] = useState<string[]>(() => loadSeenIds(studentId));

  const [starResult, setStarResult] = useState<string | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<{
    slice: WheelSlice;
    question: WheelQuestion;
  } | null>(null);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);
  const [timedOut, setTimedOut] = useState(false);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSpinsUsed(getSpinsUsedToday(studentId));
    setSeenIds(loadSeenIds(studentId));
  }, [studentId]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  // Countdown for active challenge question
  useEffect(() => {
    if (!activeChallenge || pickedOption !== null || timedOut) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimedOut(true);
          playWrongSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [activeChallenge, pickedOption, timedOut]);

  const remainingSpins = Math.max(0, DAILY_SPINS_LIMIT - spinsUsed);
  const canSpin = !spinning && !activeChallenge && remainingSpins > 0;
  const sliceAngle = 360 / slices.length;

  const spin = () => {
    if (!canSpin) return;

    // Fresh dynamic layout on every spin
    const nextSlices = buildDynamicSlices();
    setSlices(nextSlices);
    setSpinning(true);
    setStarResult(null);
    setActiveChallenge(null);
    setPickedOption(null);
    setTimedOut(false);

    // Reserve one of the 3 daily spins immediately
    const nextUsed = spinsUsed + 1;
    setSpinsUsed(nextUsed);
    saveSpinsUsedToday(nextUsed, studentId);

    const winnerIdx = Math.floor(Math.random() * nextSlices.length);
    const sliceCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const extraTurns = 360 * (5 + Math.floor(Math.random() * 2));
    const currentMod = rotation % 360;
    const targetMod = (360 - sliceCenter) % 360;
    const delta = extraTurns + ((targetMod - currentMod + 360) % 360);
    setRotation((prev) => prev + delta);

    window.setTimeout(() => {
      const won = nextSlices[winnerIdx];
      setSpinning(false);

      if (won.kind === 'stars' && won.stars) {
        addBonusStars(won.stars, studentId);
        const msg = won.message || `ربحت +${toArabicDigits(won.stars)} نجوم!`;
        setStarResult(msg);
        playCelebrationSound(true);
        setCelebration((p) => ({ key: p.key + 1, mode: 'big', message: msg }));
        speakEncouragement(msg);
      } else if (won.category) {
        const q = pickQuestion(won.category, seenIds);
        const nextSeen = [...seenIds, q.id];
        setSeenIds(nextSeen);
        saveSeenIds(nextSeen, studentId);
        setSecondsLeft(QUESTION_SECONDS);
        setActiveChallenge({ slice: won, question: q });
        playCorrectSound();
      }
    }, 3400);
  };

  const handleAnswer = (idx: number) => {
    if (!activeChallenge || pickedOption !== null || timedOut) return;
    setPickedOption(idx);
    const ok = idx === activeChallenge.question.correctIndex;
    if (ok) {
      const reward = activeChallenge.question.reward;
      addBonusStars(reward, studentId);
      const msg = `عبقري! إجابة صحيحة خلال الوقت (+${toArabicDigits(reward)} نجوم)`;
      playCelebrationSound(true);
      setCelebration((p) => ({ key: p.key + 1, mode: 'mini', message: msg }));
    } else {
      playWrongSound();
    }
  };

  const closeChallenge = () => {
    setActiveChallenge(null);
    setPickedOption(null);
    setTimedOut(false);
  };

  const isChallengeDone = pickedOption !== null || timedOut;

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />

      {/* Header + 3-Spin Daily Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              عجلة الحظ المتغيّرة (التحدي الأصعب)
            </h2>
            <p className="text-xs text-ink-muted">
              الشرائح والأسئلة تتغيّر كل لفّة · أجب خلال ٢٠ ثانية لتربح النجوم!
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-canvas border border-border-hairline shrink-0">
          <span className="text-xs font-bold text-ink-muted">لفّات اليوم:</span>
          <div className="flex items-center gap-1" aria-label={`المتبقي ${remainingSpins} من ${DAILY_SPINS_LIMIT}`}>
            {Array.from({ length: DAILY_SPINS_LIMIT }, (_, i) => (
              <span
                key={i}
                className={`w-3 h-3 rounded-full transition-colors ${
                  i < remainingSpins ? 'bg-amber-500' : 'bg-border-hairline'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-extrabold text-ink tabular-nums">
            {toArabicDigits(remainingSpins)} / {toArabicDigits(DAILY_SPINS_LIMIT)}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-5">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
          {/* Top Pointer */}
          <div
            className="absolute -top-2 z-20 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[22px] border-t-ink drop-shadow"
            aria-hidden="true"
          />

          <svg
            viewBox="0 0 240 240"
            className="w-full h-full drop-shadow-md"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning ? 'transform 3.3s cubic-bezier(0.17, 0.89, 0.25, 1)' : 'none',
            }}
          >
            {slices.map((s, i) => {
              const startDeg = i * sliceAngle - 90;
              const endDeg = startDeg + sliceAngle;
              const startRad = (startDeg * Math.PI) / 180;
              const endRad = (endDeg * Math.PI) / 180;
              const x1 = 120 + 112 * Math.cos(startRad);
              const y1 = 120 + 112 * Math.sin(startRad);
              const x2 = 120 + 112 * Math.cos(endRad);
              const y2 = 120 + 112 * Math.sin(endRad);
              const midRad = ((startDeg + endDeg) / 2) * (Math.PI / 180);
              const tx = 120 + 70 * Math.cos(midRad);
              const ty = 120 + 70 * Math.sin(midRad);
              const textDeg = (startDeg + endDeg) / 2 + 90;
              return (
                <g key={`${s.id}-${i}`}>
                  <path
                    d={`M 120 120 L ${x1} ${y1} A 112 112 0 0 1 ${x2} ${y2} Z`}
                    fill={s.color}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    x={tx}
                    y={ty}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#FFFFFF"
                    fontSize="10.5"
                    fontWeight="800"
                    transform={`rotate(${textDeg} ${tx} ${ty})`}
                  >
                    {s.label}
                  </text>
                </g>
              );
            })}
            <circle cx="120" cy="120" r="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="4" />
            <text x="120" y="124" textAnchor="middle" fontSize="14" fontWeight="900" fill="#15489E">
              ★
            </text>
          </svg>
        </div>

        {/* Spin Button or Daily Limit Lock */}
        {remainingSpins === 0 && !activeChallenge && !spinning ? (
          <div className="rounded-2xl bg-surface-muted border border-border-hairline px-5 py-3 text-center space-y-1 max-w-md">
            <p className="inline-flex items-center gap-1.5 text-sm font-extrabold text-ink">
              <Lock className="w-4 h-4 text-ink-muted" aria-hidden="true" />
              أنهيت لفّاتك الـ ٣ لهذا اليوم
            </p>
            <p className="text-xs text-ink-muted">
              عُد غداً لعجلة جديدة وشرائح مختلفة وتحديات أصعب!
            </p>
          </div>
        ) : !activeChallenge ? (
          <button
            type="button"
            disabled={!canSpin}
            onClick={spin}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-gradient-to-l from-[#15489E] to-sky-600 text-white text-base font-extrabold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            {spinning
              ? 'تدور العجلة...'
              : `لفّ العجلة الآن (متبقي ${toArabicDigits(remainingSpins)})`}
          </button>
        ) : null}

        {/* Instant Star Gift */}
        {starResult && !activeChallenge && (
          <div className="w-full max-w-md rounded-2xl bg-gold-soft/80 border border-gold/40 p-4 text-center space-y-1">
            <p className="font-display text-base font-extrabold text-ink inline-flex items-center justify-center gap-1.5">
              <Star className="w-4 h-4 text-gold fill-gold" aria-hidden="true" />
              هدية العجلة
            </p>
            <p className="text-sm font-semibold text-ink">{starResult}</p>
          </div>
        )}

        {/* Active Timed Hard Challenge */}
        {activeChallenge && (
          <div className="w-full max-w-xl rounded-2xl border-2 border-[#15489E]/40 bg-canvas p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="px-3 py-1 rounded-full text-white text-xs font-extrabold"
                style={{ backgroundColor: activeChallenge.slice.color }}
              >
                {activeChallenge.slice.label} · +{toArabicDigits(activeChallenge.question.reward)} نجوم
              </span>

              <span
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                  secondsLeft <= 6 && !isChallengeDone
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-sky-100 text-sky-900'
                }`}
              >
                <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                {toArabicDigits(secondsLeft)} ثانية
              </span>
            </div>

            <p
              className="font-display text-base sm:text-lg font-extrabold text-ink leading-relaxed"
              dir={activeChallenge.slice.category === 'english' ? 'ltr' : 'rtl'}
            >
              {activeChallenge.question.prompt}
            </p>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              dir={activeChallenge.slice.category === 'english' ? 'ltr' : 'rtl'}
            >
              {activeChallenge.question.options.map((opt, idx) => {
                const isPicked = pickedOption === idx;
                const isCorrect = idx === activeChallenge.question.correctIndex;
                let cls =
                  'bg-surface border-border-hairline text-ink hover:border-[#15489E] hover:bg-[#EEF4FF]';
                if (isChallengeDone) {
                  if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                  else if (isPicked) cls = 'bg-rose-50 border-rose-500 text-rose-900';
                  else cls = 'bg-surface border-border-hairline text-ink-muted opacity-60';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={isChallengeDone}
                    onClick={() => handleAnswer(idx)}
                    className={`px-4 py-3 rounded-xl border-2 text-sm font-bold transition-colors cursor-pointer ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {isChallengeDone && (
              <div className="space-y-3 pt-2 border-t border-border-hairline">
                <div
                  className={`rounded-xl border p-3 text-xs sm:text-sm font-bold flex items-start gap-2 ${
                    pickedOption === activeChallenge.question.correctIndex
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {pickedOption === activeChallenge.question.correctIndex ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="space-y-0.5">
                    <p>
                      {timedOut
                        ? 'انتهى الوقت! لم تُحتسب النجوم هذه المرة.'
                        : pickedOption === activeChallenge.question.correctIndex
                          ? `إجابة رائعة! ربحت +${toArabicDigits(activeChallenge.question.reward)} نجوم!`
                          : 'إجابة غير صحيحة — راجع الشرح لتفوز المرة القادمة!'}
                    </p>
                    <p className="font-medium opacity-90">{activeChallenge.question.explain}</p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={closeChallenge}
                    className="px-5 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {remainingSpins > 0 ? 'حسناً — العودة للعجلة' : 'حسناً — انتهت لفّات اليوم'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <p className="text-[11px] text-ink-muted text-center">
          الحد اليومي: {toArabicDigits(DAILY_SPINS_LIMIT)} لفّات فقط لكل طالب · الشرائح تتبدّل تلقائياً مع كل لفّة.
        </p>
      </div>
    </section>
  );
}
