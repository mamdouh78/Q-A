import { CheckCircle2, Compass, MapPin, RotateCcw, Sparkles, Trophy, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay } from './CelebrationOverlay';

interface EgyptMapQuizPanelProps {
  studentId?: string | null;
}

interface MapPlace {
  id: string;
  name: string;
  x: number; // SVG 0..420
  y: number; // SVG 0..440
  color: string;
  question: string;
  fact: string;
}

const EGYPT_PLACES: MapPlace[] = [
  {
    id: 'med-sea',
    name: 'البحر المتوسط',
    x: 165,
    y: 42,
    color: '#0284C7',
    question: 'اضغط على البحر الذي يحدّ مصر من الشمال.',
    fact: 'البحر المتوسط يحدّ مصر شمالاً وتقع عليه مدن مثل الإسكندرية وبورسعيد ودمياط.',
  },
  {
    id: 'alex',
    name: 'الإسكندرية',
    x: 165,
    y: 88,
    color: '#2563EB',
    question: 'أين تقع عروس البحر المتوسط وثاني أكبر مدن مصر؟',
    fact: 'الإسكندرية ميناء مصري مهم وتشتهر بمكتبتها وقلعة قايتباي.',
  },
  {
    id: 'delta',
    name: 'دلتا النيل',
    x: 212,
    y: 96,
    color: '#16A34A',
    question: 'اضغط على المنطقة الزراعية الخصبة التي تأخذ شكل مثلث شمال القاهرة.',
    fact: 'دلتا النيل تتفرع إلى فرعَيْ دمياط شرقاً ورشيد غرباً وهي أخصب أراضي مصر الزراعية.',
  },
  {
    id: 'suez',
    name: 'قناة السويس',
    x: 256,
    y: 112,
    color: '#0EA5E9',
    question: 'أين يقع الممر الملاحي العالمي الذي يربط بين البحرين الأحمر والمتوسط؟',
    fact: 'قناة السويس افتتحت عام ١٨٦٩م وتم تطويرها بقناة السويس الجديدة لتسريع التجارة العالمية.',
  },
  {
    id: 'cairo',
    name: 'القاهرة',
    x: 214,
    y: 132,
    color: '#DC2626',
    question: 'اضغط على عاصمة جمهورية مصر العربية.',
    fact: 'القاهرة أكبر مدينة في مصر وتقع عند رأس دلتا النيل.',
  },
  {
    id: 'sinai',
    name: 'شبه جزيرة سيناء',
    x: 300,
    y: 138,
    color: '#D97706',
    question: 'أين تقع أرض الفيروز التي تربط مصر بقارة آسيا؟',
    fact: 'شبه جزيرة سيناء تضم أعلى قمة جبلية في مصر وهي جبل سانت كاترين.',
  },
  {
    id: 'sharm',
    name: 'شرم الشيخ',
    x: 306,
    y: 192,
    color: '#0D9488',
    question: 'اضغط على مدينة السلام الواقعة جنوب شبه جزيرة سيناء.',
    fact: 'شرم الشيخ مدينة سياحية عالمية على البحر الأحمر وتشتهر بالشعاب المرجانية.',
  },
  {
    id: 'red-sea',
    name: 'البحر الأحمر',
    x: 328,
    y: 265,
    color: '#0369A1',
    question: 'اضغط على البحر الذي يحدّ مصر من جهة الشرق.',
    fact: 'البحر الأحمر يمتد شرق مصر ويشتهر بالغردقة ومرسى علم والشعاب المرجانية.',
  },
  {
    id: 'siwa',
    name: 'واحة سيوة',
    x: 68,
    y: 155,
    color: '#15803D',
    question: 'أين تقع الواحة الشهيرة بأشجار النخيل والزيتون غرب الصحراء الغربية؟',
    fact: 'واحة سيوة تعتمد على المياه الجوفية وتُعد من أجمل مناطق السياحة البيئية.',
  },
  {
    id: 'western-desert',
    name: 'الصحراء الغربية',
    x: 112,
    y: 260,
    color: '#B45309',
    question: 'اضغط على أكبر صحارى مصر مساحةً (غرب نهر النيل).',
    fact: 'الصحراء الغربية تمثل نحو ثلثي مساحة مصر وتوجد بها الواحات ومنخفض القطارة.',
  },
  {
    id: 'eastern-desert',
    name: 'الصحراء الشرقية',
    x: 278,
    y: 262,
    color: '#C2410C',
    question: 'أين تقع الصحراء المحصورة بين نهر النيل والبحر الأحمر؟',
    fact: 'تتميز الصحراء الشرقية بسلاسل جبال البحر الأحمر الغنية بالمعادن مثل الذهب.',
  },
  {
    id: 'nile',
    name: 'نهر النيل',
    x: 226,
    y: 235,
    color: '#1D4ED8',
    question: 'اضغط على شريان الحياة وأطول أنهار العالم المار في مصر.',
    fact: 'يجري نهر النيل من الجنوب إلى الشمال ويصب في البحر المتوسط.',
  },
  {
    id: 'luxor',
    name: 'الأقصر',
    x: 242,
    y: 298,
    color: '#9333EA',
    question: 'أين تقع المدينة التي تضم ثلث آثار العالم؟',
    fact: 'الأقصر تضم معبد الكرنك ووادي الملوك وتُعرف بمتحف العالم المفتوح.',
  },
  {
    id: 'aswan',
    name: 'أسوان / السد العالي',
    x: 244,
    y: 356,
    color: '#0F766E',
    question: 'اضغط على المدينة الواقعة في جنوب مصر حيث يوجد السد العالي وبحيرة ناصر.',
    fact: 'يحمي السد العالي مصر من خطر الفيضان والجفاف ويولّد الكهرباء النظيفة.',
  },
];

export function EgyptMapQuizPanel({ studentId }: EgyptMapQuizPanelProps) {
  const [mode, setMode] = useState<'quiz' | 'explore'>('quiz');
  const [selectedExploreId, setSelectedExploreId] = useState<string>('cairo');
  const [order, setOrder] = useState<string[]>(() =>
    [...EGYPT_PLACES].sort(() => Math.random() - 0.5).map((p) => p.id),
  );
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<{ type: 'correct' | 'wrong'; clickedId: string } | null>(null);
  const [celKey, setCelKey] = useState(0);

  const quizLength = 8;
  const currentPlace = useMemo(() => {
    const id = order[qIdx % order.length];
    return EGYPT_PLACES.find((p) => p.id === id) || EGYPT_PLACES[0];
  }, [order, qIdx]);

  const explorePlace = useMemo(
    () => EGYPT_PLACES.find((p) => p.id === selectedExploreId) || EGYPT_PLACES[0],
    [selectedExploreId],
  );

  const finished = mode === 'quiz' && qIdx >= quizLength;

  const handlePinClick = (place: MapPlace) => {
    if (mode === 'explore') {
      setSelectedExploreId(place.id);
      return;
    }
    if (finished || status !== null) return;
    setAttempts((a) => a + 1);
    if (place.id === currentPlace.id) {
      playCorrectSound();
      setScore((s) => s + 1);
      setStatus({ type: 'correct', clickedId: place.id });
    } else {
      playWrongSound();
      setStatus({ type: 'wrong', clickedId: place.id });
    }
  };

  const nextQuestion = () => {
    const next = qIdx + 1;
    setStatus(null);
    setQIdx(next);
    if (next >= quizLength) {
      const bonus = Math.max(2, score);
      addBonusStars(bonus, studentId);
      playCelebrationSound();
      setCelKey((k) => k + 1);
    }
  };

  const restartQuiz = () => {
    setOrder([...EGYPT_PLACES].sort(() => Math.random() - 0.5).map((p) => p.id));
    setQIdx(0);
    setScore(0);
    setAttempts(0);
    setStatus(null);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celKey}
        mode="big"
        message={`ممتاز في الجغرافيا! ${toArabicDigits(score)} من ${toArabicDigits(quizLength)}`}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            خريطة الكنز التفاعلية (مصر)
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            تعلّم أهم المعالم والمدن المصرية مباشرة على الخريطة بدلاً من الحفظ النظري.
          </p>
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode('quiz')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'quiz' ? 'bg-[#15489E] text-white' : 'text-ink-muted hover:text-ink'
            }`}
          >
            تحدي الخريطة
          </button>
          <button
            type="button"
            onClick={() => setMode('explore')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'explore' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            استكشف بحرية
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Interactive Offline SVG Map of Egypt */}
        <div className="lg:col-span-7 rounded-2xl border border-sky-200 bg-gradient-to-b from-sky-100 via-sky-50 to-amber-50 p-2 sm:p-4 overflow-hidden">
          <svg
            viewBox="0 0 420 440"
            className="w-full h-auto max-h-[460px] select-none"
            role="img"
            aria-label="خريطة مصر التفاعلية"
          >
            {/* Mediterranean Sea label */}
            <text x="155" y="25" textAnchor="middle" fill="#0369A1" fontSize="13" fontWeight="700">
              البحر المتوسط
            </text>

            {/* Main Egypt landmass */}
            <path
              d="M 42 78 L 155 82 L 195 78 L 238 80 L 252 96 L 258 128 L 266 176 L 288 228 L 315 282 L 340 342 L 352 385 L 44 388 L 42 78 Z"
              fill="#FDE68A"
              stroke="#B45309"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {/* Sinai Peninsula */}
            <path
              d="M 262 110 L 328 118 L 332 162 L 304 210 L 270 165 Z"
              fill="#FCD34D"
              stroke="#B45309"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Nile Delta green triangle */}
            <path
              d="M 164 82 L 240 80 L 214 134 Z"
              fill="#86EFAC"
              stroke="#15803D"
              strokeWidth="1.5"
            />

            {/* Nile River */}
            <path
              d="M 214 132 Q 210 175 224 218 Q 232 252 242 296 Q 246 330 242 365 Q 236 380 232 390"
              fill="none"
              stroke="#2563EB"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Lake Nasser */}
            <ellipse cx="238" cy="374" rx="10" ry="16" fill="#3B82F6" opacity="0.85" />

            {/* Red Sea body & label */}
            <path
              d="M 262 128 L 296 205 L 338 292 L 368 380 L 395 368 L 342 232 L 308 165 Z"
              fill="#BAE6FD"
              stroke="#0284C7"
              strokeWidth="1.5"
              opacity="0.7"
            />

            {/* Landmarks */}
            {EGYPT_PLACES.map((place) => {
              const isExploreSelected = mode === 'explore' && place.id === selectedExploreId;
              const isCorrectHighlight =
                mode === 'quiz' && status !== null && place.id === currentPlace.id;
              const isWrongClick =
                mode === 'quiz' && status?.type === 'wrong' && place.id === status.clickedId;

              const radius = isExploreSelected || isCorrectHighlight ? 11 : 8;
              const fill = isCorrectHighlight
                ? '#16A34A'
                : isWrongClick
                  ? '#E11D48'
                  : isExploreSelected
                    ? '#15489E'
                    : place.color;

              return (
                <g
                  key={place.id}
                  onClick={() => handlePinClick(place)}
                  className="cursor-pointer"
                  role="button"
                  aria-label={place.name}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') handlePinClick(place);
                  }}
                >
                  {(isCorrectHighlight || isExploreSelected) && (
                    <circle cx={place.x} cy={place.y} r={17} fill={fill} opacity={0.22} />
                  )}
                  <circle
                    cx={place.x}
                    cy={place.y}
                    r={radius}
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  {/* Show labels only in Explore mode or after answering */}
                  {(mode === 'explore' || isCorrectHighlight || isWrongClick) && (
                    <text
                      x={place.x}
                      y={place.y - 13}
                      textAnchor="middle"
                      fill="#0F172A"
                      fontSize="10.5"
                      fontWeight="800"
                      style={{ paintOrder: 'stroke', stroke: '#FFFFFF', strokeWidth: 3 }}
                    >
                      {place.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right Info / Question Panel */}
        <div className="lg:col-span-5 space-y-4">
          {mode === 'explore' ? (
            <div className="rounded-2xl border border-border-hairline bg-canvas p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#15489E]">
                <MapPin className="w-5 h-5" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold">{explorePlace.name}</h3>
              </div>
              <p className="text-sm text-ink leading-relaxed">{explorePlace.fact}</p>

              <div className="pt-3 border-t border-border-hairline">
                <p className="text-xs font-bold text-ink-muted mb-2">انتقل بسرعة إلى معلم:</p>
                <div className="flex flex-wrap gap-1.5">
                  {EGYPT_PLACES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedExploreId(p.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                        selectedExploreId === p.id
                          ? 'bg-[#15489E] text-white border-[#15489E]'
                          : 'bg-surface border-border-hairline text-ink hover:border-accent'
                      }`}
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : finished ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-4">
              <Trophy className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="font-display text-xl font-extrabold text-ink">
                  أنهيت رحلة الخريطة!
                </h3>
                <p className="text-sm text-ink-muted tabular-nums">
                  النتيجة: <strong className="text-emerald-700">{toArabicDigits(score)}</strong> من{' '}
                  {toArabicDigits(quizLength)} (من {toArabicDigits(attempts)} محاولة)
                </p>
              </div>
              <button
                type="button"
                onClick={restartQuiz}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                جولة جديدة
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-border-hairline bg-canvas p-5 space-y-4">
              <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
                <span>
                  سؤال {toArabicDigits(qIdx + 1)} من {toArabicDigits(quizLength)}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  صح: {toArabicDigits(score)}
                </span>
              </div>

              <div className="rounded-xl bg-[#EEF4FF] border border-[#93C5FD] p-4">
                <p className="font-display text-base font-extrabold text-[#15489E] leading-relaxed">
                  {currentPlace.question}
                </p>
                <p className="text-[11px] text-ink-muted mt-1">
                  اضغط مباشرة على الدائرة الصحيحة فوق الخريطة.
                </p>
              </div>

              {status !== null && (
                <div
                  className={`rounded-xl border p-4 space-y-2 ${
                    status.type === 'correct'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <p className="text-sm font-extrabold flex items-center gap-1.5">
                    {status.type === 'correct' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إجابة صحيحة! {currentPlace.name}
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        المكان الصحيح مُلوّن بالأخضر: {currentPlace.name}
                      </>
                    )}
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">{currentPlace.fact}</p>
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="mt-1 px-4 py-2 rounded-lg bg-[#15489E] text-white text-xs font-bold cursor-pointer"
                  >
                    {qIdx + 1 >= quizLength ? 'عرض النتيجة' : 'السؤال التالي ←'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
