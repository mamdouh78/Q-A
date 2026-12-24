import { CheckCircle2, Compass, Globe2, HelpCircle, MapPin, RotateCcw, Target } from 'lucide-react';
import { useState } from 'react';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';

interface MapQuizTarget {
  id: string;
  label: string;
  prompt: string;
  pt: [number, number];
}

function useMapQuiz(targets: MapQuizTarget[]) {
  const [quizActive, setQuizActive] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const currentTarget = targets[stepIdx] || null;
  const finished = quizActive && solvedIds.length >= targets.length;

  const startOrStop = () => {
    if (quizActive) {
      setQuizActive(false);
      setStepIdx(0);
      setSolvedIds([]);
      setFeedback(null);
    } else {
      setQuizActive(true);
      setStepIdx(0);
      setSolvedIds([]);
      setFeedback(null);
    }
  };

  const resetQuiz = () => {
    setStepIdx(0);
    setSolvedIds([]);
    setFeedback(null);
  };

  const handlePickSpot = (spotId: string, spotLabel: string) => {
    if (!quizActive || !currentTarget || finished) return;
    if (spotId === currentTarget.id) {
      const nextSolved = solvedIds.includes(spotId) ? solvedIds : [...solvedIds, spotId];
      setSolvedIds(nextSolved);
      if (nextSolved.length >= targets.length) {
        playCelebrationSound();
        setFeedback({ ok: true, text: `أحسنت! حددت كل المواقع الـ ${targets.length} على الخريطة بنجاح!` });
      } else {
        playCorrectSound();
        setFeedback({ ok: true, text: `ممتاز! هذا فعلاً موقع «${currentTarget.label}».` });
        setStepIdx((prev) => Math.min(targets.length - 1, prev + 1));
      }
    } else {
      playWrongSound();
      setFeedback({ ok: false, text: `هذا موقع «${spotLabel}» — ابحث عن «${currentTarget.label}»!` });
    }
  };

  return { quizActive, currentTarget, stepIdx, solvedIds, finished, feedback, startOrStop, resetQuiz, handlePickSpot };
}

function MapQuizBanner({
  quiz,
  total,
}: {
  quiz: ReturnType<typeof useMapQuiz>;
  total: number;
}) {
  if (!quiz.quizActive) return null;
  return (
    <div
      className={`rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
        quiz.finished
          ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
          : 'bg-[#EFF6FF] border-[#93C5FD] text-[#1E3A8A]'
      }`}
    >
      <div className="space-y-0.5">
        {quiz.finished ? (
          <p className="inline-flex items-center gap-1.5 font-extrabold">
            <CheckCircle2 className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
            أنهيت اختبار الخريطة بنجاح ({quiz.solvedIds.length}/{total})!
          </p>
        ) : (
          <p className="inline-flex items-center gap-1.5 font-extrabold">
            <Target className="w-4 h-4 text-[#DC2626] shrink-0" aria-hidden="true" />
            سؤال {quiz.stepIdx + 1}/{total}: {quiz.currentTarget?.prompt}
          </p>
        )}
        {quiz.feedback && (
          <p className={`text-[11px] font-bold ${quiz.feedback.ok ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
            {quiz.feedback.text}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={quiz.resetQuiz}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-[11px] font-bold text-[#0F172A] hover:border-[#15489E] cursor-pointer"
      >
        <RotateCcw className="w-3 h-3" aria-hidden="true" />
        إعادة الاختبار
      </button>
    </div>
  );
}

type LonLat = readonly [number, number];

interface MapBounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
  x0: number;
  y0: number;
  w: number;
  h: number;
}

function projectPoint(lon: number, lat: number, b: MapBounds): [number, number] {
  const x = b.x0 + ((lon - b.minLon) / (b.maxLon - b.minLon)) * b.w;
  const y = b.y0 + ((b.maxLat - lat) / (b.maxLat - b.minLat)) * b.h;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

function ringToPath(coords: readonly LonLat[], b: MapBounds, close = true): string {
  if (coords.length === 0) return '';
  const cmds = coords.map(([lon, lat], i) => {
    const [x, y] = projectPoint(lon, lat, b);
    return `${i === 0 ? 'M' : 'L'}${x} ${y}`;
  });
  return close ? `${cmds.join(' ')} Z` : cmds.join(' ');
}

// ================= REAL GEOGRAPHIC COORDINATES =================

// Egypt boundary + real coastline + Gulf of Suez + Gulf of Aqaba + Sinai + Halayeb
const EGYPT_MAIN_COAST: readonly LonLat[] = [
  [25.15, 31.58], // Sallum
  [25.95, 31.52], // Sidi Barrani
  [27.24, 31.36], // Marsa Matruh
  [27.86, 31.22], // Ras El Hekma
  [28.95, 30.85], // El Alamein
  [29.40, 30.97], // Borg El Arab
  [29.92, 31.21], // Alexandria
  [30.18, 31.32], // Abu Qir
  [30.38, 31.49], // Rosetta mouth
  [31.08, 31.60], // Baltim / Burullus
  [31.52, 31.50], // Ras El Bar
  [31.83, 31.53], // Damietta
  [32.30, 31.27], // Port Said
  [33.05, 31.07], // Bardawil
  [33.80, 31.14], // El Arish
  [34.23, 31.32], // Rafah
  [34.90, 29.49], // Taba (Egypt-Palestine border)
  [34.67, 29.02], // Nuweiba
  [34.52, 28.50], // Dahab
  [34.33, 27.91], // Sharm El-Sheikh
  [34.25, 27.72], // Ras Muhammad
  [33.86, 27.96], // El Tur approach
  [33.62, 28.24], // El Tur
  [33.10, 29.05], // Abu Zenima
  [32.70, 29.55], // Ras Sedr
  [32.56, 29.96], // Suez East
  [32.52, 29.95], // Suez West
  [32.35, 29.60], // Ain Sokhna
  [32.65, 29.11], // Zaafarana
  [33.08, 28.36], // Ras Gharib
  [33.36, 27.85], // Ras Shukheir
  [33.84, 27.25], // Hurghada
  [33.94, 26.73], // Safaga
  [34.28, 26.10], // Quseir
  [34.90, 25.06], // Marsa Alam
  [35.48, 23.94], // Berenice
  [35.95, 23.10], // Shalateen
  [36.88, 22.00], // Halayeb (22°N)
  [31.40, 22.00], // Southern border across Lake Nasser
  [25.00, 22.00], // Jebel Uweinat SW corner
  [25.00, 25.70], // Western desert border
  [24.72, 29.20], // Siwa curve
  [25.15, 31.58],
];

// Real Nile path through Egypt including Qena Bend & Lake Nasser
const NILE_VALLEY_PATH: readonly LonLat[] = [
  [31.32, 22.00], // Lake Nasser South
  [31.62, 22.36], // Abu Simbel
  [32.86, 23.96], // Aswan High Dam
  [32.92, 24.47], // Kom Ombo
  [32.88, 24.98], // Edfu
  [32.55, 25.29], // Esna
  [32.64, 25.69], // Luxor
  [32.72, 26.16], // Qena Bend
  [32.24, 26.05], // Nag Hammadi
  [31.70, 26.56], // Sohag
  [31.18, 27.18], // Asyut
  [30.75, 28.10], // Minya
  [31.10, 29.07], // Beni Suef
  [31.23, 30.05], // Cairo
  [31.15, 30.19], // Delta Barrages (Apex)
];
const NILE_DAMIETTA: readonly LonLat[] = [
  [31.15, 30.19],
  [31.25, 30.72],
  [31.38, 31.04], // Mansoura
  [31.83, 31.53], // Damietta
];
const NILE_ROSETTA: readonly LonLat[] = [
  [31.15, 30.19],
  [30.82, 30.82],
  [30.52, 31.15],
  [30.38, 31.49], // Rosetta
];
const SUEZ_CANAL: readonly LonLat[] = [
  [32.55, 29.96], // Suez
  [32.28, 30.60], // Ismailia
  [32.30, 31.27], // Port Said
];
const DELTA_GREEN: readonly LonLat[] = [
  [31.15, 30.19],
  [30.00, 31.16],
  [30.38, 31.49],
  [31.08, 31.58],
  [31.83, 31.53],
  [32.25, 31.24],
  [31.95, 30.55],
  [31.15, 30.19],
];
const LAKE_NASSER: readonly LonLat[] = [
  [31.25, 22.02],
  [31.65, 22.42],
  [32.35, 23.02],
  [32.85, 23.90],
  [32.68, 23.92],
  [32.15, 23.08],
  [31.48, 22.40],
  [31.05, 22.02],
];

// Real Arab World Wings + Context Neighbors
const ARAB_AFRICA_WING: readonly LonLat[] = [
  [-5.8, 35.8], [0.0, 35.9], [4.0, 36.8], [10.3, 37.2], [11.2, 33.1], [15.0, 32.3],
  [20.1, 32.1], [25.1, 31.6], [29.9, 31.2], [32.3, 31.2], [34.2, 31.3], [34.9, 29.5],
  [32.6, 29.9], [34.9, 25.0], [37.2, 19.6], [43.2, 12.6], [45.0, 10.5], [51.3, 11.8],
  [48.0, 4.0], [41.5, -1.5], [35.0, 4.0], [29.0, 5.0], [23.5, 11.0], [24.0, 19.5],
  [12.0, 23.5], [4.0, 19.0], [-5.5, 25.0], [-12.0, 16.0], [-16.0, 16.0], [-17.1, 21.0],
  [-13.2, 27.2], [-9.5, 30.4], [-5.8, 35.8],
];
const ARAB_ASIA_WING: readonly LonLat[] = [
  [34.2, 31.3], [35.8, 35.9], [38.0, 36.9], [42.4, 37.2], [44.8, 36.8], [46.0, 33.5],
  [48.5, 29.9], [50.1, 26.3], [51.5, 25.3], [54.4, 24.4], [56.4, 26.3], [59.8, 22.5],
  [54.1, 17.0], [49.1, 14.5], [45.0, 12.8], [43.3, 12.6], [42.6, 17.0], [39.1, 21.5],
  [36.5, 26.0], [34.9, 29.5], [34.2, 31.3],
];
const EUROPE_CONTEXT: readonly LonLat[] = [
  [-9.5, 37.0], [-5.6, 36.0], [-1.0, 37.6], [3.2, 42.4], [8.5, 44.4], [12.5, 45.4],
  [16.0, 40.5], [18.5, 40.0], [22.9, 40.6], [26.2, 40.1], [29.0, 41.1], [35.0, 42.0],
  [-9.5, 42.0], [-9.5, 37.0],
];
const IRAN_TURKEY_CONTEXT: readonly LonLat[] = [
  [26.2, 40.1], [36.0, 41.5], [44.0, 40.0], [54.0, 37.0], [61.0, 35.0], [61.5, 25.2],
  [57.1, 26.9], [53.0, 27.0], [49.5, 30.0], [46.0, 33.5], [44.8, 36.8], [42.4, 37.2],
  [36.0, 36.8], [27.0, 38.0], [26.2, 40.1],
];

// Real Africa Outline + Madagascar + Nile Tributaries
const AFRICA_CONTINENT: readonly LonLat[] = [
  [-5.8, 35.8], [3.1, 36.8], [10.3, 37.3], [11.2, 33.1], [15.1, 32.3], [20.1, 32.1],
  [25.1, 31.6], [29.9, 31.2], [32.3, 31.2], [34.2, 31.3], [34.9, 29.5], [32.5, 29.9],
  [33.8, 27.2], [36.9, 22.0], [37.2, 19.6], [41.0, 15.0], [43.3, 12.6], [45.0, 10.5],
  [51.3, 11.8], [48.5, 5.0], [45.3, 2.0], [40.9, -2.2], [39.7, -4.0], [39.3, -6.8],
  [40.5, -10.5], [40.6, -15.0], [34.8, -19.8], [35.4, -24.0], [32.6, -26.0],
  [31.0, -29.9], [27.9, -33.0], [25.6, -34.0], [20.0, -34.8], [18.4, -33.9],
  [16.5, -28.6], [14.5, -22.9], [11.8, -17.0], [13.2, -8.8], [12.3, -6.0],
  [9.4, 0.4], [9.3, 4.0], [6.0, 4.5], [3.4, 6.4], [-4.0, 5.3], [-7.7, 4.4],
  [-13.2, 8.5], [-16.5, 12.2], [-17.4, 14.7], [-16.0, 18.1], [-17.0, 21.0],
  [-13.2, 27.2], [-9.6, 30.4], [-7.6, 33.6], [-5.8, 35.8],
];
const MADAGASCAR_ISLAND: readonly LonLat[] = [
  [49.3, -12.0], [50.4, -15.4], [49.4, -18.2], [47.5, -25.0], [45.2, -25.6],
  [43.4, -23.4], [44.4, -18.0], [46.3, -15.7], [49.3, -12.0],
];
const WHITE_NILE_FULL: readonly LonLat[] = [
  [33.0, -0.5], [32.6, 2.2], [31.6, 4.9], [31.5, 7.8], [31.6, 9.5],
  [32.5, 15.6], // Khartoum confluence
  [33.9, 17.7], [31.8, 18.5], [30.5, 19.2], [31.3, 22.0],
  [32.86, 23.96], [32.72, 26.16], [31.18, 27.18], [31.23, 30.05], [31.15, 30.19],
];
const BLUE_NILE_PATH: readonly LonLat[] = [
  [37.4, 11.6], // Lake Tana (Ethiopian Highlands)
  [36.5, 10.6], [34.4, 11.3], [33.6, 13.5], [32.5, 15.6], // Meets White Nile at Khartoum
];

// Real World Continents Accurate Coastlines
const NORTH_AMERICA: readonly LonLat[] = [
  [-166, 65], [-160, 71], [-140, 70], [-125, 70], [-96, 69], [-92, 62], [-80, 62],
  [-65, 60], [-56, 52], [-60, 46], [-70, 42], [-76, 35], [-81, 25], [-83, 29],
  [-90, 29], [-97, 26], [-96, 19], [-87, 21], [-83, 10], [-78, 8], [-85, 11],
  [-92, 14], [-105, 20], [-110, 24], [-117, 32], [-124, 40], [-125, 49],
  [-136, 58], [-152, 60], [-162, 55], [-166, 65],
];
const SOUTH_AMERICA: readonly LonLat[] = [
  [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -13], [-41, -22],
  [-48, -28], [-54, -34], [-62, -40], [-66, -50], [-69, -55], [-74, -52],
  [-74, -40], [-71, -30], [-70, -18], [-77, -12], [-81, -5], [-78, 2], [-78, 9],
];
const EUROPE_POLY: readonly LonLat[] = [
  [-9.5, 37], [-9.2, 43], [-2, 43.4], [-4.5, 48.3], [2, 51], [8.5, 54], [8.2, 57],
  [12, 56], [10.5, 60], [5, 61], [15, 68], [28, 71], [42, 67], [58, 69], [58, 52],
  [44, 47], [38, 45], [29, 41.2], [24, 38], [21, 37], [18, 40], [15.5, 38],
  [12, 42], [9, 44.3], [3.2, 42.4], [-5.6, 36], [-9.5, 37],
];
const UK_POLY: readonly LonLat[] = [[-5.5, 50], [-3, 58.5], [1.5, 52.5], [-2, 50.5], [-5.5, 50]];
const ASIA_POLY: readonly LonLat[] = [
  [27, 40], [36, 41.5], [44, 40], [58, 52], [58, 69], [75, 73], [105, 77], [140, 72],
  [175, 66], [162, 56], [142, 54], [135, 44], [129, 35], [126, 38], [121, 40],
  [122, 31], [114, 22], [108, 16], [104, 2], [100, 8], [96, 16], [90, 22],
  [80, 12], [77, 8], [72, 20], [67, 25], [56.5, 26.5], [49, 29.8], [59.8, 22.5],
  [44, 12.6], [34.9, 29.5], [35.5, 36], [27, 40],
];
const JAPAN_POLY: readonly LonLat[] = [[131, 32], [136, 35], [141, 41], [145, 44], [140, 38], [131, 32]];
const INDONESIA_POLY: readonly LonLat[] = [[96, 5], [105, -6], [115, -8], [110, -2], [96, 5]];
const AUSTRALIA_POLY: readonly LonLat[] = [
  [114, -22], [122, -17], [131, -12], [136, -12], [142, -11], [146, -18],
  [153, -27], [150, -37], [141, -38], [134, -33], [125, -33], [115, -34], [114, -22],
];

// ================= EXPORTED REAL ATLAS COMPONENTS =================

export function RealEgyptAtlas({ mode = 'elements' }: { mode?: 'elements' | 'minerals' }) {
  const [egyptFocus, setEgyptFocus] = useState<'all' | 'compass' | 'nile' | 'scale'>('all');
  const [mineralFilter, setMineralFilter] = useState<'all' | 'gold' | 'phosphate' | 'iron' | 'gas'>('all');

  const b: MapBounds = { minLon: 24.0, maxLon: 37.8, minLat: 21.3, maxLat: 32.3, x0: 26, y0: 22, w: 368, h: 204 };

  const cairo = projectPoint(31.23, 30.05, b);
  const alex = projectPoint(29.92, 31.21, b);
  const aswan = projectPoint(32.89, 24.09, b);
  const portSaid = projectPoint(32.30, 31.27, b);
  const sukari = projectPoint(34.71, 24.94, b);
  const abuTartur = projectPoint(30.05, 25.43, b);
  const bahariya = projectPoint(28.88, 28.35, b);
  const umBogma = projectPoint(33.36, 28.98, b);
  const zohr = projectPoint(32.22, 31.82, b);
  const benban = projectPoint(32.73, 24.45, b);

  const egyptTargets: MapQuizTarget[] =
    mode === 'minerals'
      ? [
          { id: 'sukari', label: 'السكري (ذهب)', prompt: 'اضغط على موقع منجم السكري للذهب', pt: sukari },
          { id: 'abuTartur', label: 'أبو طرطور (فوسفات)', prompt: 'اضغط على هضبة أبو طرطور للفوسفات', pt: abuTartur },
          { id: 'bahariya', label: 'الواحات البحرية (حديد)', prompt: 'اضغط على الواحات البحرية للحديد', pt: bahariya },
          { id: 'umBogma', label: 'أم بجمة (منجنيز)', prompt: 'اضغط على موقع أم بجمة بسيناء', pt: umBogma },
          { id: 'zohr', label: 'حقل ظهر (غاز)', prompt: 'اضغط على حقل ظهر بالبحر المتوسط', pt: zohr },
        ]
      : [
          { id: 'cairo', label: 'القاهرة', prompt: 'اضغط على موقع العاصمة «القاهرة»', pt: cairo },
          { id: 'alex', label: 'الإسكندرية', prompt: 'اضغط على «الإسكندرية» على البحر المتوسط', pt: alex },
          { id: 'portSaid', label: 'بورسعيد', prompt: 'اضغط على مدخل قناة السويس الشمالي «بورسعيد»', pt: portSaid },
          { id: 'aswan', label: 'أسوان', prompt: 'اضغط على «أسوان» جنوب مصر', pt: aswan },
          { id: 'sinai', label: 'سيناء', prompt: 'اضغط على شبه جزيرة «سيناء»', pt: projectPoint(33.7, 29.6, b) },
        ];

  const quiz = useMapQuiz(egyptTargets);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#92400E]">
          {mode === 'elements' ? (
            <Compass className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
          ) : (
            <MapPin className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
          )}
          {mode === 'elements' ? 'خريطة مصر الحقيقية وعناصر الخريطة' : 'خريطة مصر الحقيقية للثروات المعدنية والطاقة'}
        </span>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (!quiz.quizActive) {
                setEgyptFocus('all');
                setMineralFilter('all');
              }
              quiz.startOrStop();
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors ${
              quiz.quizActive
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] hover:bg-[#FDE68A]'
            }`}
          >
            <HelpCircle className="w-3 h-3" aria-hidden="true" />
            {quiz.quizActive ? 'إنهاء الاختبار' : 'اختبر نفسك على الخريطة'}
          </button>

          {!quiz.quizActive &&
            (mode === 'elements'
              ? (
                  [
                    ['all', 'كل الخريطة'],
                    ['compass', 'البوصلة والحدود'],
                    ['nile', 'النيل والدلتا وسيناء'],
                    ['scale', 'المفتاح والمقياس'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setEgyptFocus(id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                      egyptFocus === id ? 'bg-[#B45309] text-white' : 'bg-white border border-[#CBD5E1] text-[#475569]'
                    }`}
                  >
                    {label}
                  </button>
                ))
              : (
                  [
                    ['all', 'الكل'],
                    ['gold', 'ذهب السكري'],
                    ['phosphate', 'فوسفات أبو طرطور'],
                    ['iron', 'حديد ومنجنيز'],
                    ['gas', 'غاز وطاقة'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMineralFilter(id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                      mineralFilter === id ? 'bg-[#B45309] text-white' : 'bg-white border border-[#CBD5E1] text-[#475569]'
                    }`}
                  >
                    {label}
                  </button>
                )))}
        </div>
      </div>

      <MapQuizBanner quiz={quiz} total={egyptTargets.length} />

      <svg viewBox="0 0 420 242" className="w-full h-auto block" role="img" aria-label="خريطة جمهورية مصر العربية الجغرافية">
        <defs>
          <linearGradient id="egyptSeaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        {/* Ocean/Sea background */}
        <rect x="4" y="4" width="412" height="234" rx="14" fill="url(#egyptSeaGrad)" stroke="#7DD3FC" strokeWidth="2" />

        {/* Graticule grid (real lat/lon lines) */}
        {[26, 30, 34].map((lon) => {
          const [x1] = projectPoint(lon, 32.3, b);
          return (
            <g key={`lon-${lon}`}>
              <line x1={x1} y1="22" x2={x1} y2="226" stroke="#0284C7" strokeOpacity="0.2" strokeDasharray="3 3" />
              <text x={x1} y="235" textAnchor="middle" fontSize="7.5" fill="#0369A1">{lon}°ق</text>
            </g>
          );
        })}
        {[24, 28, 31].map((lat) => {
          const [, y1] = projectPoint(24, lat, b);
          return (
            <g key={`lat-${lat}`}>
              <line x1="26" y1={y1} x2="394" y2={y1} stroke="#0284C7" strokeOpacity="0.2" strokeDasharray="3 3" />
              <text x="14" y={y1 + 2} textAnchor="middle" fontSize="7.5" fill="#0369A1">{lat}°ش</text>
            </g>
          );
        })}

        {/* Neighbor land context (Libya West & Sudan South) */}
        <path d={`M26 226 L${projectPoint(25.15, 31.58, b)[0]} ${projectPoint(25.15, 31.58, b)[1]} L${projectPoint(25, 22, b)[0]} ${projectPoint(25, 22, b)[1]} L385 214 L385 226 Z`} fill="#F1EDE1" />

        {/* Real Egypt Territory */}
        <path
          d={ringToPath(EGYPT_MAIN_COAST, b)}
          fill="#FEF3C7"
          stroke={mode === 'elements' && egyptFocus === 'compass' ? '#DC2626' : '#B45309'}
          strokeWidth={mode === 'elements' && egyptFocus === 'compass' ? '2.4' : '1.8'}
          strokeLinejoin="round"
        />

        {/* Real Nile Delta Green Fan */}
        <path d={ringToPath(DELTA_GREEN, b)} fill="#86EFAC" stroke="#16A34A" strokeWidth="1" />

        {/* Real Lake Nasser */}
        <path d={ringToPath(LAKE_NASSER, b)} fill="#38BDF8" stroke="#0284C7" strokeWidth="0.9" />

        {/* Real Nile River + Branches + Suez Canal */}
        <path
          d={ringToPath(NILE_VALLEY_PATH, b, false)}
          fill="none"
          stroke="#0284C7"
          strokeWidth={mode === 'elements' && egyptFocus === 'nile' ? '3.8' : '2.7'}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={ringToPath(NILE_DAMIETTA, b, false)} fill="none" stroke="#0284C7" strokeWidth="1.9" />
        <path d={ringToPath(NILE_ROSETTA, b, false)} fill="none" stroke="#0284C7" strokeWidth="1.9" />
        <path d={ringToPath(SUEZ_CANAL, b, false)} fill="none" stroke="#0369A1" strokeWidth="2.2" />

        {/* Map Title */}
        <rect x="122" y="10" width="176" height="20" rx="7" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.3" />
        <text x="210" y="24" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">
          خريطة جمهورية مصر العربية
        </text>

        {/* Seas & Regions */}
        <text x="165" y="42" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0369A1">البحر المتوسط</text>
        <text x="372" y="138" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">البحر الأحمر</text>
        <text x="115" y="130" textAnchor="middle" fontSize="9" fontWeight="800" fill="#92400E">الصحراء الغربية</text>
        {!quiz.quizActive && <text x="292" y="64" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#9A3412">سيناء</text>}

        {/* Cities (hidden labels during elements quiz until solved) */}
        {!quiz.quizActive && (
          <>
            <circle cx={cairo[0]} cy={cairo[1]} r="3.4" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.2" />
            <text x={cairo[0] - 8} y={cairo[1] + 3} textAnchor="end" fontSize="8.5" fontWeight="900" fill="#991B1B">القاهرة</text>
            <circle cx={alex[0]} cy={alex[1]} r="2.6" fill="#0F172A" />
            <text x={alex[0] - 6} y={alex[1] - 4} textAnchor="end" fontSize="8" fontWeight="800" fill="#1E293B">الإسكندرية</text>
            <circle cx={aswan[0]} cy={aswan[1]} r="2.6" fill="#0F172A" />
            <text x={aswan[0] - 6} y={aswan[1] + 3} textAnchor="end" fontSize="8" fontWeight="800" fill="#1E293B">أسوان</text>
            <circle cx={portSaid[0]} cy={portSaid[1]} r="2.4" fill="#0369A1" />
          </>
        )}

        {/* Minerals Mode Pins */}
        {mode === 'minerals' && !quiz.quizActive && (
          <>
            {(mineralFilter === 'all' || mineralFilter === 'gold') && (
              <g>
                <circle cx={sukari[0]} cy={sukari[1]} r="5.5" fill="#EAB308" stroke="#78350F" strokeWidth="1.6" />
                <text x={sukari[0] + 8} y={sukari[1] + 3} textAnchor="start" fontSize="8.5" fontWeight="900" fill="#854D0E">السكري (ذهب)</text>
              </g>
            )}
            {(mineralFilter === 'all' || mineralFilter === 'phosphate') && (
              <g>
                <circle cx={abuTartur[0]} cy={abuTartur[1]} r="5.5" fill="#8B5CF6" stroke="#FFFFFF" strokeWidth="1.6" />
                <text x={abuTartur[0]} y={abuTartur[1] + 14} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#5B21B6">أبو طرطور (فوسفات)</text>
              </g>
            )}
            {(mineralFilter === 'all' || mineralFilter === 'iron') && (
              <g>
                <circle cx={bahariya[0]} cy={bahariya[1]} r="5.5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.6" />
                <text x={bahariya[0]} y={bahariya[1] - 8} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#991B1B">الواحات البحرية (حديد)</text>
                <circle cx={umBogma[0]} cy={umBogma[1]} r="5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="1.6" />
                <text x={umBogma[0] + 7} y={umBogma[1] + 10} textAnchor="start" fontSize="8" fontWeight="900" fill="#0F766E">أم بجمة (منجنيز)</text>
              </g>
            )}
            {(mineralFilter === 'all' || mineralFilter === 'gas') && (
              <g>
                <circle cx={zohr[0]} cy={zohr[1]} r="5.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.6" />
                <text x={zohr[0] + 8} y={zohr[1] + 2} textAnchor="start" fontSize="8.5" fontWeight="900" fill="#0369A1">حقل ظهر (غاز)</text>
                <circle cx={benban[0]} cy={benban[1]} r="5" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={benban[0] - 8} y={benban[1] - 5} textAnchor="end" fontSize="8" fontWeight="900" fill="#B45309">بنبان (شمسية)</text>
              </g>
            )}
          </>
        )}

        {/* Interactive Quiz Hotspots */}
        {quiz.quizActive &&
          egyptTargets.map((spot) => {
            const solved = quiz.solvedIds.includes(spot.id);
            return (
              <g
                key={spot.id}
                onClick={() => quiz.handlePickSpot(spot.id, spot.label)}
                className="cursor-pointer"
                role="button"
                aria-label={spot.label}
              >
                <circle cx={spot.pt[0]} cy={spot.pt[1]} r="14" fill="transparent" />
                <circle
                  cx={spot.pt[0]}
                  cy={spot.pt[1]}
                  r={solved ? '6' : '5.5'}
                  fill={solved ? '#16A34A' : '#FFFFFF'}
                  stroke={solved ? '#FFFFFF' : '#DC2626'}
                  strokeWidth="2.4"
                />
                {solved && (
                  <text
                    x={spot.pt[0]}
                    y={spot.pt[1] - 9}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="900"
                    fill="#14532D"
                  >
                    {spot.label} ✓
                  </text>
                )}
              </g>
            );
          })}

        {/* Compass Rose */}
        <g opacity={mode === 'elements' && (egyptFocus === 'scale' || egyptFocus === 'nile') ? 0.45 : 1}>
          <circle cx="52" cy="54" r="20" fill="#FFFFFF" stroke={egyptFocus === 'compass' ? '#DC2626' : '#0369A1'} strokeWidth="1.8" />
          <line x1="52" y1="38" x2="52" y2="70" stroke="#1E293B" strokeWidth="1.5" />
          <line x1="36" y1="54" x2="68" y2="54" stroke="#1E293B" strokeWidth="1.5" />
          <polygon points="52,36 48.5,45 55.5,45" fill="#DC2626" />
          <text x="52" y="33" textAnchor="middle" fontSize="8" fontWeight="900" fill="#DC2626">ش</text>
          <text x="52" y="81" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">ج</text>
          <text x="74" y="57" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">ق</text>
          <text x="30" y="57" textAnchor="middle" fontSize="7.5" fontWeight="800" fill="#334155">غ</text>
        </g>

        {/* Legend & Scale Box */}
        <g opacity={mode === 'elements' && egyptFocus === 'compass' ? 0.5 : 1}>
          <rect
            x="16"
            y="168"
            width="92"
            height="56"
            rx="8"
            fill="#FFFFFF"
            fillOpacity="0.94"
            stroke={egyptFocus === 'scale' ? '#DC2626' : '#94A3B8'}
            strokeWidth={egyptFocus === 'scale' ? '2' : '1.2'}
          />
          <text x="62" y="180" textAnchor="middle" fontSize="8" fontWeight="900" fill="#0F172A">مفتاح ومقياس الرسم</text>
          <rect x="86" y="186" width="12" height="6" rx="1" fill="#86EFAC" />
          <text x="82" y="191" textAnchor="end" fontSize="7.5" fontWeight="700" fill="#334155">أرض زراعية</text>
          <rect x="86" y="196" width="12" height="6" rx="1" fill="#FEF3C7" stroke="#B45309" strokeWidth="0.7" />
          <text x="82" y="201" textAnchor="end" fontSize="7.5" fontWeight="700" fill="#334155">صحراء</text>
          <line x1="26" y1="212" x2="90" y2="212" stroke="#0F172A" strokeWidth="2" />
          <text x="58" y="220" textAnchor="middle" fontSize="7" fontWeight="800" fill="#0F172A">٠ ——— ٢٠٠ كم</text>
        </g>
      </svg>
    </div>
  );
}

export function RealArabWorldAtlas() {
  const [straitFocus, setStraitFocus] = useState<'all' | 'gibraltar' | 'suez' | 'mandab' | 'hormuz'>('all');
  const b: MapBounds = { minLon: -18, maxLon: 62, minLat: -2, maxLat: 39, x0: 14, y0: 14, w: 392, h: 194 };

  const gib = projectPoint(-5.6, 35.9, b);
  const suez = projectPoint(32.4, 30.5, b);
  const mandab = projectPoint(43.3, 12.6, b);
  const hormuz = projectPoint(56.4, 26.5, b);
  const cairo = projectPoint(31.2, 30.0, b);
  const riyadh = projectPoint(46.7, 24.7, b);
  const baghdad = projectPoint(44.4, 33.3, b);
  const rabat = projectPoint(-6.8, 34.0, b);

  const arabTargets: MapQuizTarget[] = [
    { id: 'gibraltar', label: 'مضيق جبل طارق', prompt: 'اضغط على «مضيق جبل طارق» غرب الوطن العربي', pt: gib },
    { id: 'suez', label: 'قناة السويس', prompt: 'اضغط على «قناة السويس» في مصر', pt: suez },
    { id: 'mandab', label: 'مضيق باب المندب', prompt: 'اضغط على «مضيق باب المندب» جنوب البحر الأحمر', pt: mandab },
    { id: 'hormuz', label: 'مضيق هرمز', prompt: 'اضغط على «مضيق هرمز» مدخل الخليج العربي', pt: hormuz },
    { id: 'riyadh', label: 'الرياض', prompt: 'اضغط على موقع عاصمة السعودية «الرياض»', pt: riyadh },
  ];
  const quiz = useMapQuiz(arabTargets);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15489E]">
          <Globe2 className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
          خريطة الوطن العربي الحقيقية والممرات المائية
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (!quiz.quizActive) setStraitFocus('all');
              quiz.startOrStop();
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors ${
              quiz.quizActive
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] hover:bg-[#FDE68A]'
            }`}
          >
            <HelpCircle className="w-3 h-3" aria-hidden="true" />
            {quiz.quizActive ? 'إنهاء الاختبار' : 'اختبر نفسك على الخريطة'}
          </button>

          {!quiz.quizActive &&
            (
              [
                ['all', 'الكل'],
                ['gibraltar', 'جبل طارق'],
                ['suez', 'قناة السويس'],
                ['mandab', 'باب المندب'],
                ['hormuz', 'هرمز'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStraitFocus(id)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                  straitFocus === id ? 'bg-[#15489E] text-white' : 'bg-white border border-[#CBD5E1] text-[#475569]'
                }`}
              >
                {label}
              </button>
            ))}
        </div>
      </div>

      <MapQuizBanner quiz={quiz} total={arabTargets.length} />

      <svg viewBox="0 0 420 222" className="w-full h-auto block" role="img" aria-label="خريطة الوطن العربي">
        <rect x="4" y="4" width="412" height="214" rx="14" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="2" />
        {/* Context landmasses */}
        <path d={ringToPath(EUROPE_CONTEXT, b)} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
        <path d={ringToPath(IRAN_TURKEY_CONTEXT, b)} fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />

        {/* Real Arab Wings */}
        <path d={ringToPath(ARAB_AFRICA_WING, b)} fill="#BBF7D0" stroke="#15803D" strokeWidth="1.6" strokeLinejoin="round" />
        <path d={ringToPath(ARAB_ASIA_WING, b)} fill="#FDE68A" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />

        {/* Nile across Egypt & Sudan */}
        <path d={ringToPath(WHITE_NILE_FULL, b, false)} fill="none" stroke="#0284C7" strokeWidth="1.8" />

        {/* Region labels */}
        <text x={projectPoint(14, 24, b)[0]} y={projectPoint(14, 24, b)[1]} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">
          الجناح الأفريقي (١٠ دول)
        </text>
        <text x={projectPoint(44, 23, b)[0]} y={projectPoint(44, 23, b)[1]} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#78350F">
          الجناح الآسيوي (١٢ دولة)
        </text>
        <text x={projectPoint(16, 35, b)[0]} y={projectPoint(16, 35, b)[1]} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#0369A1">
          البحر المتوسط
        </text>
        <text x={projectPoint(39, 20, b)[0]} y={projectPoint(39, 20, b)[1]} textAnchor="middle" fontSize="8" fontWeight="900" fill="#0369A1">
          البحر الأحمر
        </text>
        <text x={projectPoint(52, 8, b)[0]} y={projectPoint(52, 8, b)[1]} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#0369A1">
          المحيط الهندي
        </text>

        {/* Capitals */}
        {[
          [cairo, 'القاهرة'],
          [riyadh, 'الرياض'],
          [baghdad, 'بغداد'],
          [rabat, 'الرباط'],
        ].map(([pt, name]) => (
          <g key={name as string}>
            <circle cx={(pt as [number, number])[0]} cy={(pt as [number, number])[1]} r="2.2" fill="#0F172A" />
            <text x={(pt as [number, number])[0]} y={(pt as [number, number])[1] + 9} textAnchor="middle" fontSize="7" fontWeight="800" fill="#0F172A">
              {name as string}
            </text>
          </g>
        ))}

        {/* 4 Strategic Waterways */}
        {!quiz.quizActive && (
          <>
            {(straitFocus === 'all' || straitFocus === 'gibraltar') && (
              <g>
                <circle cx={gib[0]} cy={gib[1]} r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={gib[0] + 7} y={gib[1] - 4} fontSize="8" fontWeight="900" fill="#991B1B">مضيق جبل طارق</text>
              </g>
            )}
            {(straitFocus === 'all' || straitFocus === 'suez') && (
              <g>
                <circle cx={suez[0]} cy={suez[1]} r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={suez[0] - 6} y={suez[1] - 6} textAnchor="end" fontSize="8" fontWeight="900" fill="#991B1B">قناة السويس</text>
              </g>
            )}
            {(straitFocus === 'all' || straitFocus === 'mandab') && (
              <g>
                <circle cx={mandab[0]} cy={mandab[1]} r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={mandab[0] + 7} y={mandab[1] + 4} fontSize="8" fontWeight="900" fill="#991B1B">باب المندب</text>
              </g>
            )}
            {(straitFocus === 'all' || straitFocus === 'hormuz') && (
              <g>
                <circle cx={hormuz[0]} cy={hormuz[1]} r="5" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1.5" />
                <text x={hormuz[0] - 6} y={hormuz[1] - 6} textAnchor="end" fontSize="8" fontWeight="900" fill="#991B1B">مضيق هرمز</text>
              </g>
            )}
          </>
        )}

        {quiz.quizActive &&
          arabTargets.map((spot) => {
            const solved = quiz.solvedIds.includes(spot.id);
            return (
              <g
                key={spot.id}
                onClick={() => quiz.handlePickSpot(spot.id, spot.label)}
                className="cursor-pointer"
                role="button"
                aria-label={spot.label}
              >
                <circle cx={spot.pt[0]} cy={spot.pt[1]} r="14" fill="transparent" />
                <circle
                  cx={spot.pt[0]}
                  cy={spot.pt[1]}
                  r={solved ? '6' : '5.5'}
                  fill={solved ? '#16A34A' : '#FFFFFF'}
                  stroke={solved ? '#FFFFFF' : '#DC2626'}
                  strokeWidth="2.4"
                />
                {solved && (
                  <text
                    x={spot.pt[0]}
                    y={spot.pt[1] - 9}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="900"
                    fill="#14532D"
                  >
                    {spot.label} ✓
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}

export function RealAfricaAtlas() {
  const b: MapBounds = { minLon: -20, maxLon: 56, minLat: -37, maxLat: 39, x0: 20, y0: 16, w: 380, h: 200 };
  const victoria = projectPoint(33.2, -1.2, b);
  const tana = projectPoint(37.4, 11.6, b);
  const khartoum = projectPoint(32.5, 15.6, b);
  const cairo = projectPoint(31.2, 30.0, b);
  const eqY = projectPoint(0, 0, b)[1];
  const cancerY = projectPoint(0, 23.5, b)[1];
  const capricornY = projectPoint(0, -23.5, b)[1];

  const africaTargets: MapQuizTarget[] = [
    { id: 'victoria', label: 'البحيرات الاستوائية', prompt: 'اضغط على منابع النيل الدائمة «البحيرات الاستوائية»', pt: victoria },
    { id: 'tana', label: 'هضبة الحبشة', prompt: 'اضغط على المنبع الموسمي «هضبة الحبشة»', pt: tana },
    { id: 'khartoum', label: 'الخرطوم', prompt: 'اضغط على «الخرطوم» ملتقى النيل الأبيض والأزرق', pt: khartoum },
    { id: 'cairo', label: 'مصر (المصب)', prompt: 'اضغط على «مصر» مصب نهر النيل في المتوسط', pt: cairo },
  ];
  const quiz = useMapQuiz(africaTargets);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15489E]">
          <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          خريطة قارة أفريقيا الحقيقية وحوض النيل
        </span>
        <button
          type="button"
          onClick={quiz.startOrStop}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors ${
            quiz.quizActive
              ? 'bg-[#DC2626] text-white'
              : 'bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] hover:bg-[#FDE68A]'
          }`}
        >
          <HelpCircle className="w-3 h-3" aria-hidden="true" />
          {quiz.quizActive ? 'إنهاء الاختبار' : 'اختبر نفسك على الخريطة'}
        </button>
      </div>

      <MapQuizBanner quiz={quiz} total={africaTargets.length} />

      <svg viewBox="0 0 420 228" className="w-full h-auto block" role="img" aria-label="خريطة قارة أفريقيا وحوض النيل">
        <rect x="4" y="4" width="412" height="220" rx="14" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="2" />
        {/* Latitude Circles */}
        <line x1="16" y1={cancerY} x2="404" y2={cancerY} stroke="#D97706" strokeWidth="1.1" strokeDasharray="4 3" />
        <text x="22" y={cancerY - 3} fontSize="7.5" fontWeight="800" fill="#B45309">مدار السرطان ٢٣.٥°</text>
        <line x1="16" y1={eqY} x2="404" y2={eqY} stroke="#DC2626" strokeWidth="1.4" />
        <text x="22" y={eqY - 3} fontSize="7.5" fontWeight="900" fill="#DC2626">خط الاستواء ٠°</text>
        <line x1="16" y1={capricornY} x2="404" y2={capricornY} stroke="#D97706" strokeWidth="1.1" strokeDasharray="4 3" />
        <text x="22" y={capricornY - 3} fontSize="7.5" fontWeight="800" fill="#B45309">مدار الجدي ٢٣.٥°</text>

        {/* Real Africa + Madagascar */}
        <path d={ringToPath(AFRICA_CONTINENT, b)} fill="#FEF3C7" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
        <path d={ringToPath(MADAGASCAR_ISLAND, b)} fill="#FEF3C7" stroke="#B45309" strokeWidth="1.5" />

        {/* White Nile + Blue Nile + Lake Victoria + Lake Tana */}
        <path d={ringToPath(WHITE_NILE_FULL, b, false)} fill="none" stroke="#0284C7" strokeWidth="2.8" strokeLinecap="round" />
        <path d={ringToPath(BLUE_NILE_PATH, b, false)} fill="none" stroke="#0369A1" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={victoria[0]} cy={victoria[1]} r="5" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
        <circle cx={tana[0]} cy={tana[1]} r="4" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.2" />
        <circle cx={khartoum[0]} cy={khartoum[1]} r="3" fill="#0F172A" />
        <circle cx={cairo[0]} cy={cairo[1]} r="3.2" fill="#DC2626" />

        {!quiz.quizActive && (
          <>
            <text x={tana[0] + 7} y={tana[1] - 2} fontSize="8" fontWeight="900" fill="#92400E">هضبة الحبشة (موسمية)</text>
            <text x={victoria[0] + 7} y={victoria[1] + 4} fontSize="8" fontWeight="900" fill="#0369A1">البحيرات الاستوائية (دائمة)</text>
            <text x={cairo[0] + 7} y={cairo[1] - 4} fontSize="8.5" fontWeight="900" fill="#15803D">مصر (المصب)</text>
          </>
        )}
        <text x="58" y="160" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">المحيط الأطلسي</text>
        <text x="366" y="176" textAnchor="middle" fontSize="9" fontWeight="900" fill="#0369A1">المحيط الهندي</text>

        {quiz.quizActive &&
          africaTargets.map((spot) => {
            const solved = quiz.solvedIds.includes(spot.id);
            return (
              <g
                key={spot.id}
                onClick={() => quiz.handlePickSpot(spot.id, spot.label)}
                className="cursor-pointer"
                role="button"
                aria-label={spot.label}
              >
                <circle cx={spot.pt[0]} cy={spot.pt[1]} r="14" fill="transparent" />
                <circle
                  cx={spot.pt[0]}
                  cy={spot.pt[1]}
                  r={solved ? '6.5' : '5.5'}
                  fill={solved ? '#16A34A' : '#FFFFFF'}
                  stroke={solved ? '#FFFFFF' : '#DC2626'}
                  strokeWidth="2.4"
                />
                {solved && (
                  <text
                    x={spot.pt[0] + 8}
                    y={spot.pt[1] + 3}
                    fontSize="8"
                    fontWeight="900"
                    fill="#14532D"
                  >
                    {spot.label} ✓
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}

export function RealWorldAtlas() {
  const [worldFocus, setWorldFocus] = useState<'all' | 'equator' | 'mountains'>('all');
  const b: MapBounds = { minLon: -170, maxLon: 178, minLat: -58, maxLat: 78, x0: 10, y0: 12, w: 400, h: 188 };

  const eqY = projectPoint(0, 0, b)[1];
  const cancerY = projectPoint(0, 23.5, b)[1];
  const capricornY = projectPoint(0, -23.5, b)[1];
  const himalaya = projectPoint(86, 28, b);
  const andes = projectPoint(-69, -20, b);
  const alps = projectPoint(10, 46, b);
  const rockies = projectPoint(-110, 46, b);

  const worldTargets: MapQuizTarget[] = [
    { id: 'africa', label: 'أفريقيا', prompt: 'اضغط على قارة «أفريقيا»', pt: projectPoint(20, 8, b) },
    { id: 'asia', label: 'آسيا', prompt: 'اضغط على أكبر قارة «آسيا»', pt: projectPoint(95, 48, b) },
    { id: 'europe', label: 'أوروبا', prompt: 'اضغط على قارة «أوروبا»', pt: projectPoint(18, 52, b) },
    { id: 'southAmerica', label: 'أمريكا الجنوبية', prompt: 'اضغط على قارة «أمريكا الجنوبية»', pt: projectPoint(-60, -14, b) },
    { id: 'australia', label: 'أستراليا', prompt: 'اضغط على أصغر قارة «أستراليا»', pt: projectPoint(134, -25, b) },
  ];
  const quiz = useMapQuiz(worldTargets);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15489E]">
          <Globe2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          خريطة قارات العالم الحقيقية ودوائر العرض والتضاريس
        </span>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (!quiz.quizActive) setWorldFocus('all');
              quiz.startOrStop();
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-colors ${
              quiz.quizActive
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#FEF3C7] border border-[#F59E0B] text-[#92400E] hover:bg-[#FDE68A]'
            }`}
          >
            <HelpCircle className="w-3 h-3" aria-hidden="true" />
            {quiz.quizActive ? 'إنهاء الاختبار' : 'اختبر نفسك على الخريطة'}
          </button>

          {!quiz.quizActive &&
            (
              [
                ['all', 'كل العالم'],
                ['equator', 'دوائر العرض'],
                ['mountains', 'الجبال والأنهار'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setWorldFocus(id)}
                className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer ${
                  worldFocus === id ? 'bg-[#15489E] text-white' : 'bg-white border border-[#CBD5E1] text-[#475569]'
                }`}
              >
                {label}
              </button>
            ))}
        </div>
      </div>

      <MapQuizBanner quiz={quiz} total={worldTargets.length} />

      <svg viewBox="0 0 420 212" className="w-full h-auto block" role="img" aria-label="خريطة العالم وقاراته">
        <rect x="4" y="4" width="412" height="204" rx="14" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="2" />
        {/* Real World Continents */}
        <path d={ringToPath(NORTH_AMERICA, b)} fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
        <path d={ringToPath(SOUTH_AMERICA, b)} fill="#BBF7D0" stroke="#15803D" strokeWidth="1.2" />
        <path d={ringToPath(EUROPE_POLY, b)} fill="#DDD6FE" stroke="#5B21B6" strokeWidth="1.2" />
        <path d={ringToPath(UK_POLY, b)} fill="#DDD6FE" stroke="#5B21B6" strokeWidth="1" />
        <path d={ringToPath(AFRICA_CONTINENT, b)} fill="#FED7AA" stroke="#C2410C" strokeWidth="1.2" />
        <path d={ringToPath(MADAGASCAR_ISLAND, b)} fill="#FED7AA" stroke="#C2410C" strokeWidth="1" />
        <path d={ringToPath(ASIA_POLY, b)} fill="#FECACA" stroke="#B91C1C" strokeWidth="1.2" />
        <path d={ringToPath(JAPAN_POLY, b)} fill="#FECACA" stroke="#B91C1C" strokeWidth="1" />
        <path d={ringToPath(INDONESIA_POLY, b)} fill="#FECACA" stroke="#B91C1C" strokeWidth="1" />
        <path d={ringToPath(AUSTRALIA_POLY, b)} fill="#A7F3D0" stroke="#047857" strokeWidth="1.2" />

        {/* Labels */}
        {!quiz.quizActive && (
          <>
            <text x={projectPoint(-100, 46, b)[0]} y={projectPoint(-100, 46, b)[1]} textAnchor="middle" fontSize="8" fontWeight="900" fill="#78350F">أمريكا ش</text>
            <text x={projectPoint(-60, -14, b)[0]} y={projectPoint(-60, -14, b)[1]} textAnchor="middle" fontSize="8" fontWeight="900" fill="#14532D">أمريكا ج</text>
            <text x={projectPoint(18, 52, b)[0]} y={projectPoint(18, 52, b)[1]} textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#4C1D95">أوروبا</text>
            <text x={projectPoint(20, 8, b)[0]} y={projectPoint(20, 8, b)[1]} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#9A3412">أفريقيا</text>
            <text x={projectPoint(95, 48, b)[0]} y={projectPoint(95, 48, b)[1]} textAnchor="middle" fontSize="9" fontWeight="900" fill="#7F1D1D">آسيا</text>
            <text x={projectPoint(134, -25, b)[0]} y={projectPoint(134, -25, b)[1]} textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#065F46">أستراليا</text>
          </>
        )}

        {/* Latitude lines */}
        {(worldFocus === 'all' || worldFocus === 'equator') && (
          <g>
            <line x1="10" y1={cancerY} x2="410" y2={cancerY} stroke="#D97706" strokeWidth="1.1" strokeDasharray="4 3" />
            <text x="404" y={cancerY - 3} textAnchor="end" fontSize="7" fontWeight="900" fill="#B45309">مدار السرطان</text>
            <line x1="10" y1={eqY} x2="410" y2={eqY} stroke="#DC2626" strokeWidth="1.6" />
            <text x="404" y={eqY - 3} textAnchor="end" fontSize="7.5" fontWeight="900" fill="#DC2626">خط الاستواء ٠°</text>
            <line x1="10" y1={capricornY} x2="410" y2={capricornY} stroke="#D97706" strokeWidth="1.1" strokeDasharray="4 3" />
            <text x="404" y={capricornY - 3} textAnchor="end" fontSize="7" fontWeight="900" fill="#B45309">مدار الجدي</text>
          </g>
        )}

        {/* Mountain & River Highlights */}
        {worldFocus === 'mountains' && !quiz.quizActive && (
          <g>
            <polygon points={`${himalaya[0] - 6},${himalaya[1] + 5} ${himalaya[0]},${himalaya[1] - 7} ${himalaya[0] + 6},${himalaya[1] + 5}`} fill="#7F1D1D" />
            <text x={himalaya[0]} y={himalaya[1] - 10} textAnchor="middle" fontSize="7.5" fontWeight="900" fill="#7F1D1D">الهيمالايا وإيفرست</text>
            <polygon points={`${andes[0] - 5},${andes[1] + 5} ${andes[0]},${andes[1] - 6} ${andes[0] + 5},${andes[1] + 5}`} fill="#14532D" />
            <text x={andes[0] - 8} y={andes[1] + 15} textAnchor="end" fontSize="7.5" fontWeight="900" fill="#14532D">الأنديز والأمازون</text>
            <polygon points={`${alps[0] - 4},${alps[1] + 4} ${alps[0]},${alps[1] - 5} ${alps[0] + 4},${alps[1] + 4}`} fill="#4C1D95" />
            <text x={alps[0]} y={alps[1] - 7} textAnchor="middle" fontSize="7" fontWeight="900" fill="#4C1D95">الألب</text>
            <polygon points={`${rockies[0] - 4},${rockies[1] + 4} ${rockies[0]},${rockies[1] - 5} ${rockies[0] + 4},${rockies[1] + 4}`} fill="#78350F" />
            <text x={rockies[0]} y={rockies[1] - 7} textAnchor="middle" fontSize="7" fontWeight="900" fill="#78350F">روكي</text>
          </g>
        )}

        {quiz.quizActive &&
          worldTargets.map((spot) => {
            const solved = quiz.solvedIds.includes(spot.id);
            return (
              <g
                key={spot.id}
                onClick={() => quiz.handlePickSpot(spot.id, spot.label)}
                className="cursor-pointer"
                role="button"
                aria-label={spot.label}
              >
                <circle cx={spot.pt[0]} cy={spot.pt[1]} r="16" fill="transparent" />
                <circle
                  cx={spot.pt[0]}
                  cy={spot.pt[1]}
                  r={solved ? '6.5' : '6'}
                  fill={solved ? '#16A34A' : '#FFFFFF'}
                  stroke={solved ? '#FFFFFF' : '#DC2626'}
                  strokeWidth="2.4"
                />
                {solved && (
                  <text
                    x={spot.pt[0]}
                    y={spot.pt[1] - 9}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="900"
                    fill="#14532D"
                  >
                    {spot.label} ✓
                  </text>
                )}
              </g>
            );
          })}
      </svg>
    </div>
  );
}
