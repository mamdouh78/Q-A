import {
  CheckCircle2,
  Droplets,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  Sparkles,
  Thermometer,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BUILT_IN_GRADES, toArabicDigits } from '../data/grades';
import {
  SCIENCE_LAB_EXPERIMENTS,
  type ScienceTerm,
  getExperimentCountForGradeAndTerm,
  getExperimentsForGradeAndTerm,
} from '../data/scienceLabData';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import type { GradeDefinition } from '../types';
import { ExtraScienceSimulation } from './ScienceSimulationsExtra';

interface VirtualScienceLabPanelProps {
  gradeId?: string;
  grades?: GradeDefinition[];
  studentId?: string | null;
}

const WATER_STEPS = [
  {
    id: 'evap',
    title: '١. التبخر',
    desc: 'تسخّن الشمس مياه البحار والأنهار فتتحول إلى بخار ماء يصعد للسماء.',
  },
  {
    id: 'cond',
    title: '٢. التكثف',
    desc: 'يبرد بخار الماء في طبقات الجو العليا ويتجمع على شكل قطرات صغيرة تكوّن السحب.',
  },
  {
    id: 'precip',
    title: '٣. الهطول (المطر)',
    desc: 'عندما تثقل قطرات الماء داخل السحابة تسقط على الأرض على هيئة مطر أو ثلج.',
  },
  {
    id: 'collect',
    title: '٤. التجمع',
    desc: 'تعود مياه الأمطار إلى الأنهار والبحار والمياه الجوفية لتبدأ الدورة من جديد!',
  },
];

function normalizeGradeId(rawId: string | undefined, list: GradeDefinition[]): string {
  if (rawId && list.some((g) => g.id === rawId)) return rawId;
  return list[0]?.id ?? 'grade-4p';
}

export function VirtualScienceLabPanel({
  gradeId,
  grades = BUILT_IN_GRADES,
  studentId,
}: VirtualScienceLabPanelProps) {
  const gradeOptions = grades.length > 0 ? grades : BUILT_IN_GRADES;
  const [selectedGradeId, setSelectedGradeId] = useState<string>(() =>
    normalizeGradeId(gradeId, gradeOptions),
  );
  const [selectedTerm, setSelectedTerm] = useState<ScienceTerm>('term1');
  const [activeExpIdx, setActiveExpIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<number | null>(null);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);

  // Core simulation states
  const [switchClosed, setSwitchClosed] = useState(false);
  const [secondBattery, setSecondBattery] = useState(false);
  const [extraBulb, setExtraBulb] = useState(false);
  const [waterStepIdx, setWaterStepIdx] = useState(0);
  const [tempC, setTempC] = useState(25);

  useEffect(() => {
    setSelectedGradeId(normalizeGradeId(gradeId, gradeOptions));
    setActiveExpIdx(0);
    setQuizPicked(null);
  }, [gradeId, gradeOptions]);

  const currentGradeObj = useMemo(
    () => gradeOptions.find((g) => g.id === selectedGradeId) ?? gradeOptions[0],
    [gradeOptions, selectedGradeId],
  );

  // Strict grade + term experiments — NEVER mixes grades or terms!
  const experiments = useMemo(
    () => getExperimentsForGradeAndTerm(selectedGradeId, selectedTerm),
    [selectedGradeId, selectedTerm],
  );

  const term1Count = useMemo(
    () => getExperimentCountForGradeAndTerm(selectedGradeId, 'term1'),
    [selectedGradeId],
  );
  const term2Count = useMemo(
    () => getExperimentCountForGradeAndTerm(selectedGradeId, 'term2'),
    [selectedGradeId],
  );

  const activeExp = experiments[activeExpIdx] ?? experiments[0];

  const handleSelectGrade = (nextId: string) => {
    setSelectedGradeId(nextId);
    setActiveExpIdx(0);
    setQuizPicked(null);
  };

  const handleSelectTerm = (nextTerm: ScienceTerm) => {
    setSelectedTerm(nextTerm);
    setActiveExpIdx(0);
    setQuizPicked(null);
  };

  const matterState = useMemo(() => {
    if (tempC <= 0) {
      return {
        label: 'حالة صلبة (ثلج)',
        color: '#0284C7',
        bg: 'bg-sky-50 border-sky-200',
        desc: 'الجزيئات متراصة وقريبة جداً من بعضها وتتحرك اهتزازاً بسيطاً في مكانها.',
        kind: 'solid' as const,
      };
    }
    if (tempC < 100) {
      return {
        label: 'حالة سائلة (ماء)',
        color: '#2563EB',
        bg: 'bg-blue-50 border-blue-200',
        desc: 'الجزيئات متقاربة لكنها تنزلق بحرية وتأخذ شكل الإناء الموضوعة فيه.',
        kind: 'liquid' as const,
      };
    }
    return {
      label: 'حالة غازية (بخار ماء)',
      color: '#EA580C',
      bg: 'bg-orange-50 border-orange-200',
      desc: 'الجزيئات متباعدة جداً وتتحرك بسرعة عالية وتنتشر في كل الفراغ المتاح.',
      kind: 'gas' as const,
    };
  }, [tempC]);

  const brightness = !switchClosed ? 0 : secondBattery ? (extraBulb ? 2 : 3) : extraBulb ? 1 : 2;
  const glowOpacity = brightness === 0 ? 0 : brightness === 1 ? 0.35 : brightness === 2 ? 0.65 : 0.95;

  const moleculeCoords = useMemo(() => {
    if (matterState.kind === 'solid') {
      const pts: { x: number; y: number }[] = [];
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          pts.push({ x: 95 + c * 28, y: 88 + r * 28 });
        }
      }
      return pts;
    }
    if (matterState.kind === 'liquid') {
      return [
        { x: 75, y: 120 }, { x: 108, y: 125 }, { x: 142, y: 118 }, { x: 176, y: 124 }, { x: 210, y: 120 },
        { x: 90, y: 146 }, { x: 125, y: 150 }, { x: 160, y: 145 }, { x: 196, y: 148 }, { x: 230, y: 144 },
        { x: 72, y: 168 }, { x: 108, y: 170 }, { x: 146, y: 167 }, { x: 184, y: 170 }, { x: 222, y: 168 },
      ];
    }
    return [
      { x: 60, y: 38 }, { x: 135, y: 28 }, { x: 220, y: 42 }, { x: 265, y: 74 }, { x: 92, y: 72 },
      { x: 178, y: 66 }, { x: 46, y: 105 }, { x: 128, y: 108 }, { x: 205, y: 102 }, { x: 256, y: 128 },
      { x: 78, y: 148 }, { x: 152, y: 144 }, { x: 224, y: 156 }, { x: 110, y: 168 }, { x: 190, y: 36 },
    ];
  }, [matterState.kind]);

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-emerald-600" aria-hidden="true" />
            مختبر العلوم واكتشف التفاعلي — {currentGradeObj?.shortName}
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            {toArabicDigits(SCIENCE_LAB_EXPERIMENTS.length)} تجربة عملية مقسّمة بدقة لكل صف دراسي ولكل ترم مستقل (اكتشف ١–٣ ابتدائي والعلوم ٤ ابتدائي–٣ إعدادي).
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold self-start">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          تجارب هذا الترم: {toArabicDigits(experiments.length)}
        </span>
      </div>

      {/* Strict Grade & Term Isolation Bar */}
      <div className="bg-surface-muted rounded-2xl p-3 space-y-3 border border-border-hairline/70">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
            <GraduationCap className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>السنة الدراسية (كل صف مستقل):</span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-surface rounded-xl border border-border-hairline">
            <button
              type="button"
              onClick={() => handleSelectTerm('term1')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                selectedTerm === 'term1'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              الترم الأول ({toArabicDigits(term1Count)})
            </button>
            <button
              type="button"
              onClick={() => handleSelectTerm('term2')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                selectedTerm === 'term2'
                  ? 'bg-[#C2410C] text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              الترم الثاني ({toArabicDigits(term2Count)})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {gradeOptions.map((g) => {
            const active = g.id === selectedGradeId;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGrade(g.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-ink text-white border-ink shadow-xs'
                    : 'bg-surface border-border-hairline text-ink-muted hover:border-ink/40 hover:text-ink'
                }`}
              >
                {g.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Experiment Selector Cards strictly for this Grade + Term */}
      {experiments.length === 0 ? (
        <p className="text-center py-8 text-sm text-ink-muted">
          لا توجد تجارب مضافة لهذا الصف في هذا الترم حالياً.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {experiments.map((exp, idx) => {
              const active = idx === activeExpIdx;
              const solved = solvedIds.includes(exp.id);
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => {
                    setActiveExpIdx(idx);
                    setQuizPicked(null);
                  }}
                  className={`p-3.5 rounded-2xl border text-right cursor-pointer transition-all space-y-1 ${
                    active
                      ? 'bg-[#EEF4FF] border-[#15489E] shadow-xs'
                      : 'bg-canvas border-border-hairline hover:border-emerald-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-emerald-700">{exp.unitLabel}</span>
                    {solved && (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <p className="font-display text-sm font-extrabold text-ink">{exp.title}</p>
                  <p className="text-[11px] text-ink-muted line-clamp-1">{exp.goal}</p>
                </button>
              );
            })}
          </div>

          {/* Active Experiment Workbench */}
          {activeExp && (
            <div className="rounded-2xl border border-border-hairline bg-surface p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-[#15489E]">{activeExp.unitLabel}</p>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-ink">
                    {activeExp.title}
                  </h3>
                  <p className="text-xs text-ink-muted">{activeExp.goal}</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeExp.steps.map((st, idx) => (
                    <span
                      key={st}
                      className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-surface-muted text-ink"
                    >
                      {toArabicDigits(idx + 1)}. {st}
                    </span>
                  ))}
                </div>
              </div>

              {/* Render interactive simulation matching activeExp.simId */}
              {activeExp.simId === 'circuit' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-7 rounded-2xl border border-border-hairline bg-slate-900 p-4 flex items-center justify-center">
                    <svg viewBox="0 0 360 220" className="w-full h-auto max-h-64" role="img" aria-label="دائرة كهربائية تفاعلية">
                      <path
                        d="M 70 160 L 70 60 L 290 60 L 290 160 L 210 160 M 150 160 L 70 160"
                        fill="none"
                        stroke={switchClosed ? '#38BDF8' : '#64748B'}
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <line
                        x1="150"
                        y1="160"
                        x2={switchClosed ? '210' : '198'}
                        y2={switchClosed ? '160' : '132'}
                        stroke={switchClosed ? '#22C55E' : '#F97316'}
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <circle cx="150" cy="160" r="5" fill="#FFFFFF" />
                      <circle cx="210" cy="160" r="5" fill="#FFFFFF" />
                      <text x="180" y="186" textAnchor="middle" fill="#E2E8F0" fontSize="11" fontWeight="700">
                        {switchClosed ? 'مفتاح مغلق (يمر التيار)' : 'مفتاح مفتوح (دائرة مفتوحة)'}
                      </text>
                      <rect x="48" y="96" width="44" height="32" rx="6" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
                      <text x="70" y="116" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="900">1.5V</text>
                      {secondBattery && (
                        <>
                          <rect x="48" y="130" width="44" height="24" rx="5" fill="#FBBF24" stroke="#FEF3C7" strokeWidth="1.5" />
                          <text x="70" y="146" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="900">+1.5V</text>
                        </>
                      )}
                      <circle cx={extraBulb ? '160' : '180'} cy="60" r="34" fill="#FDE047" opacity={glowOpacity * 0.45} />
                      <circle
                        cx={extraBulb ? '160' : '180'}
                        cy="60"
                        r="22"
                        fill={switchClosed ? '#FEF08A' : '#334155'}
                        stroke={switchClosed ? '#FACC15' : '#94A3B8'}
                        strokeWidth="3"
                      />
                      <path
                        d={`M ${extraBulb ? 152 : 172} 66 Q ${extraBulb ? 160 : 180} 50 ${extraBulb ? 168 : 188} 66`}
                        fill="none"
                        stroke={switchClosed ? '#B45309' : '#64748B'}
                        strokeWidth="2.5"
                      />
                      {extraBulb && (
                        <>
                          <circle cx="212" cy="60" r="34" fill="#FDE047" opacity={glowOpacity * 0.45} />
                          <circle
                            cx="212"
                            cy="60"
                            r="22"
                            fill={switchClosed ? '#FEF08A' : '#334155'}
                            stroke={switchClosed ? '#FACC15' : '#94A3B8'}
                            strokeWidth="3"
                          />
                          <path d="M 204 66 Q 212 50 220 66" fill="none" stroke={switchClosed ? '#B45309' : '#64748B'} strokeWidth="2.5" />
                        </>
                      )}
                    </svg>
                  </div>
                  <div className="lg:col-span-5 space-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !switchClosed;
                        setSwitchClosed(next);
                        if (next) playCorrectSound();
                      }}
                      className={`w-full py-3 px-4 rounded-xl text-sm font-extrabold cursor-pointer transition-colors flex items-center justify-center gap-2 ${
                        switchClosed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                      }`}
                    >
                      <Zap className="w-4 h-4" aria-hidden="true" />
                      {switchClosed ? 'افتح المفتاح (أطفئ الدائرة)' : 'أغلق المفتاح (أضئ المصباح!)'}
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setSecondBattery((v) => !v)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          secondBattery ? 'bg-[#EEF4FF] border-[#15489E] text-[#15489E]' : 'bg-canvas border-border-hairline text-ink'
                        }`}
                      >
                        {secondBattery ? '✓ بطارية ثانية مضافة' : '+ بطارية ثانية'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setExtraBulb((v) => !v)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                          extraBulb ? 'bg-[#EEF4FF] border-[#15489E] text-[#15489E]' : 'bg-canvas border-border-hairline text-ink'
                        }`}
                      >
                        {extraBulb ? '✓ مصباحان على التوالي' : '+ مصباح ثانٍ'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : activeExp.simId === 'water' ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {WATER_STEPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setWaterStepIdx(idx)}
                      className={`p-3 rounded-xl border text-right transition-colors cursor-pointer space-y-1 ${
                        waterStepIdx === idx
                          ? 'bg-sky-50 border-sky-500 text-sky-900'
                          : 'bg-canvas border-border-hairline text-ink hover:border-sky-300'
                      }`}
                    >
                      <p className="font-display text-xs sm:text-sm font-extrabold flex items-center gap-1">
                        <Droplets className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                        {s.title}
                      </p>
                      <p className="text-[11px] leading-relaxed text-ink-muted">{s.desc}</p>
                    </button>
                  ))}
                </div>
              ) : activeExp.simId === 'matter' ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-6 rounded-2xl border border-border-hairline bg-canvas p-4">
                    <svg viewBox="0 0 300 190" className="w-full h-auto max-h-56" role="img" aria-label="جزيئات المادة">
                      <rect x="20" y="15" width="260" height="165" rx="14" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
                      {moleculeCoords.map((pt, i) => (
                        <circle key={i} cx={pt.x} cy={pt.y} r="8" fill={matterState.color} opacity="0.88" />
                      ))}
                    </svg>
                  </div>
                  <div className="lg:col-span-6 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm font-extrabold">
                        <span className="text-ink flex items-center gap-1">
                          <Thermometer className="w-4 h-4 text-[#15489E]" aria-hidden="true" />
                          درجة الحرارة:
                        </span>
                        <span className="tabular-nums" style={{ color: matterState.color }}>
                          {toArabicDigits(tempC)}° مئوية
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-20}
                        max={120}
                        step={5}
                        value={tempC}
                        onChange={(e) => setTempC(Number(e.target.value))}
                        className="w-full accent-[#15489E] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] font-bold text-ink-muted tabular-nums">
                        <span>−٢٠° (تجمد)</span>
                        <span>٠°</span>
                        <span>١٠٠° (غليان)</span>
                        <span>١٢٠°</span>
                      </div>
                    </div>
                    <div className={`rounded-xl border p-4 space-y-1 ${matterState.bg}`}>
                      <p className="font-display text-base font-extrabold" style={{ color: matterState.color }}>
                        {matterState.label}
                      </p>
                      <p className="text-xs sm:text-sm text-ink leading-relaxed">{matterState.desc}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <ExtraScienceSimulation simId={activeExp.simId} />
              )}

              {/* Observation box */}
              <div className="rounded-xl bg-canvas border border-border-hairline p-4 space-y-1 text-xs sm:text-sm">
                <p className="font-extrabold text-[#15489E] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" aria-hidden="true" />
                  الملاحظة العلمية:
                </p>
                <p className="text-ink-muted leading-relaxed">{activeExp.observation}</p>
              </div>

              {/* Per-experiment quick quiz */}
              <div className="rounded-xl bg-sky-50 border border-sky-200 p-4 space-y-2.5">
                <p className="text-xs sm:text-sm font-extrabold text-sky-900">
                  سؤال التجربة: {activeExp.quickQuiz.question}
                </p>
                <div className="flex flex-wrap gap-2">
                  {activeExp.quickQuiz.options.map((opt, idx) => {
                    const picked = quizPicked === idx;
                    const ok = idx === activeExp.quickQuiz.correctIndex;
                    let cls = 'bg-white border-sky-200 text-ink hover:border-sky-500';
                    if (quizPicked !== null) {
                      if (ok) cls = 'bg-emerald-100 border-emerald-500 text-emerald-900';
                      else if (picked) cls = 'bg-rose-100 border-rose-500 text-rose-900';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (quizPicked !== null) return;
                          setQuizPicked(idx);
                          if (ok) {
                            playCorrectSound();
                            if (!solvedIds.includes(activeExp.id)) {
                              setSolvedIds((prev) => [...prev, activeExp.id]);
                              addBonusStars(2, studentId);
                            }
                          } else {
                            playWrongSound();
                          }
                        }}
                        className={`px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {quizPicked !== null && (
                  <p
                    className={`text-xs font-bold flex items-center gap-1.5 ${
                      quizPicked === activeExp.quickQuiz.correctIndex
                        ? 'text-emerald-800'
                        : 'text-rose-800'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {quizPicked === activeExp.quickQuiz.correctIndex
                      ? `إجابة صحيحة! ${activeExp.quickQuiz.explain} (+٢ نجمة)`
                      : `الإجابة الأدق: «${activeExp.quickQuiz.options[activeExp.quickQuiz.correctIndex]}» — ${activeExp.quickQuiz.explain}`}
                  </p>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
