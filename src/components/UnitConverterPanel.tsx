import { ArrowLeftRight, CheckCircle2, Play, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

type UnitCat = 'length' | 'mass' | 'time' | 'volume';

interface UnitRule {
  cat: UnitCat;
  label: string;
  units: { id: string; name: string; factorToBase: number }[];
  formulaTip: string;
}

const UNIT_RULES: Record<UnitCat, UnitRule> = {
  length: {
    cat: 'length',
    label: 'الطول والمسافة',
    units: [
      { id: 'km', name: 'كيلومتر', factorToBase: 1000 },
      { id: 'm', name: 'متر', factorToBase: 1 },
      { id: 'cm', name: 'سنتيمتر', factorToBase: 0.01 },
      { id: 'mm', name: 'ملليمتر', factorToBase: 0.001 },
    ],
    formulaTip: '١ كم = ١٠٠٠ م · ١ م = ١٠٠ سم · ١ سم = ١٠ مم',
  },
  mass: {
    cat: 'mass',
    label: 'الكتلة والوزن',
    units: [
      { id: 'ton', name: 'طن', factorToBase: 1000 },
      { id: 'kg', name: 'كيلوجرام', factorToBase: 1 },
      { id: 'g', name: 'جرام', factorToBase: 0.001 },
    ],
    formulaTip: '١ طن = ١٠٠٠ كجم · ١ كجم = ١٠٠٠ جم',
  },
  time: {
    cat: 'time',
    label: 'الوقت والزمن',
    units: [
      { id: 'day', name: 'يوم', factorToBase: 86400 },
      { id: 'hr', name: 'ساعة', factorToBase: 3600 },
      { id: 'min', name: 'دقيقة', factorToBase: 60 },
      { id: 'sec', name: 'ثانية', factorToBase: 1 },
    ],
    formulaTip: '١ يوم = ٢٤ ساعة · ١ ساعة = ٦٠ دقيقة · ١ دقيقة = ٦٠ ثانية',
  },
  volume: {
    cat: 'volume',
    label: 'السعة والحجم',
    units: [
      { id: 'l', name: 'لتر', factorToBase: 1000 },
      { id: 'ml', name: 'ملليلتر', factorToBase: 1 },
    ],
    formulaTip: '١ لتر = ١٠٠٠ ملليلتر',
  },
};

interface QuizItem {
  prompt: string;
  answer: number;
  unit: string;
  options: number[];
}

function makeUnitQuiz(): QuizItem {
  const templates = [
    { val: [2, 3, 5, 7][Math.floor(Math.random() * 4)], mult: 100, q: (v: number) => `${toArabicDigits(v)} متر = ؟ سنتيمتر`, u: 'سم' },
    { val: [1, 2, 4, 6][Math.floor(Math.random() * 4)], mult: 1000, q: (v: number) => `${toArabicDigits(v)} كيلومتر = ؟ متر`, u: 'م' },
    { val: [2, 3, 5][Math.floor(Math.random() * 3)], mult: 1000, q: (v: number) => `${toArabicDigits(v)} كيلوجرام = ؟ جرام`, u: 'جم' },
    { val: [2, 3, 4][Math.floor(Math.random() * 3)], mult: 60, q: (v: number) => `${toArabicDigits(v)} ساعة = ؟ دقيقة`, u: 'دقيقة' },
    { val: [3, 5, 8][Math.floor(Math.random() * 3)], mult: 10, q: (v: number) => `${toArabicDigits(v)} سنتيمتر = ؟ ملليمتر`, u: 'مم' },
    { val: [2, 3, 4][Math.floor(Math.random() * 3)], mult: 1000, q: (v: number) => `${toArabicDigits(v)} لتر = ؟ ملليلتر`, u: 'مل' },
  ];
  const t = templates[Math.floor(Math.random() * templates.length)];
  const answer = t.val * t.mult;
  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const shift = [0.1, 0.5, 2, 10][Math.floor(Math.random() * 4)];
    const cand = Math.max(1, Math.round(answer * shift));
    if (cand !== answer) opts.add(cand);
  }
  return {
    prompt: t.q(t.val),
    answer,
    unit: t.u,
    options: Array.from(opts).sort((a, b) => a - b),
  };
}

export function UnitConverterPanel({ studentId }: { studentId?: string | null }) {
  const [mode, setMode] = useState<'convert' | 'quiz'>('convert');
  const [cat, setCat] = useState<UnitCat>('length');
  const rule = UNIT_RULES[cat];
  const [fromId, setFromId] = useState(rule.units[1].id);
  const [toId, setToId] = useState(rule.units[2].id);
  const [amount, setAmount] = useState('3');

  const [quiz, setQuiz] = useState<QuizItem>(() => makeUnitQuiz());
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const handleCatChange = (next: UnitCat) => {
    setCat(next);
    const units = UNIT_RULES[next].units;
    setFromId(units[0].id);
    setToId(units[1].id);
  };

  const result = useMemo(() => {
    const num = parseFloat(amount);
    if (!Number.isFinite(num)) return null;
    const fromU = rule.units.find((u) => u.id === fromId) || rule.units[0];
    const toU = rule.units.find((u) => u.id === toId) || rule.units[1];
    const val = (num * fromU.factorToBase) / toU.factorToBase;
    const ratio = fromU.factorToBase / toU.factorToBase;
    return {
      formatted: Number.isInteger(val) ? String(val) : val.toFixed(3).replace(/\.?0+$/, ''),
      stepText:
        ratio >= 1
          ? `نضرب في ${toArabicDigits(Math.round(ratio * 1000) / 1000)} (من أكبر إلى أصغر)`
          : `نقسم على ${toArabicDigits(Math.round((1 / ratio) * 1000) / 1000)} (من أصغر إلى أكبر)`,
      fromName: fromU.name,
      toName: toU.name,
    };
  }, [amount, fromId, toId, rule]);

  const handlePickQuiz = (opt: number) => {
    if (picked !== null) return;
    setPicked(opt);
    if (opt === quiz.answer) {
      const next = score + 1;
      setScore(next);
      addBonusStars(2, studentId);
      if (next % 4 === 0) {
        playCelebrationSound(true);
        setCelebration((p) => ({
          key: p.key + 1,
          mode: 'big',
          message: 'ممتاز يا بطل القياسات (+٢ نجوم)!',
        }));
      } else {
        playCorrectSound();
        setCelebration((p) => ({
          key: p.key + 1,
          mode: 'mini',
          message: 'تحويل صحيح (+٢ نجوم)!',
        }));
      }
    } else {
      playWrongSound();
    }
    window.setTimeout(() => {
      setPicked(null);
      setQuiz(makeUnitQuiz());
    }, 900);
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
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              محوّل الوحدات المبسط (للرياضيات والعلوم)
            </h2>
            <p className="text-xs text-ink-muted">
              افهم خطوة الضرب أو القسمة عند تحويل الطول والكتلة والوقت والسعة.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => setMode('convert')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'convert' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            محوّل تفاعلي
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('quiz');
              setPicked(null);
              setQuiz(makeUnitQuiz());
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'quiz' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            اختبر نفسك
          </button>
        </div>
      </div>

      {mode === 'convert' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(UNIT_RULES) as UnitCat[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => handleCatChange(k)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  cat === k
                    ? 'bg-emerald-700 text-white'
                    : 'bg-canvas border border-border-hairline text-ink hover:border-emerald-500'
                }`}
              >
                {UNIT_RULES[k].label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">القيمة</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-base font-bold text-ink focus:border-emerald-600 focus:outline-none"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">من وحدة</span>
              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm font-bold text-ink cursor-pointer"
              >
                {rule.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold text-ink">إلى وحدة</span>
              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm font-bold text-ink cursor-pointer"
              >
                {rule.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {result && (
            <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-5 text-center space-y-1.5">
              <p className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-800 tabular-nums">
                {toArabicDigits(amount)} {result.fromName} = {toArabicDigits(result.formatted)} {result.toName}
              </p>
              <p className="text-xs font-bold text-emerald-700">{result.stepText}</p>
            </div>
          )}

          <p className="text-xs text-ink-muted text-center font-semibold bg-canvas border border-border-hairline rounded-xl py-2.5 px-3">
            القاعدة السريعة: {rule.formulaTip}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-emerald-700 tabular-nums">إجاباتك الصحيحة: {toArabicDigits(score)}</span>
            <button
              type="button"
              onClick={() => {
                setPicked(null);
                setQuiz(makeUnitQuiz());
              }}
              className="inline-flex items-center gap-1 text-accent hover:underline cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              سؤال جديد
            </button>
          </div>

          <div className="rounded-2xl bg-canvas border border-border-hairline p-6 text-center">
            <p className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              {quiz.prompt}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quiz.options.map((opt) => {
              const isOk = opt === quiz.answer;
              const isPick = picked === opt;
              let cls = 'bg-surface border-border-hairline text-ink hover:border-emerald-500';
              if (picked !== null) {
                if (isOk) cls = 'bg-success-soft border-success text-success';
                else if (isPick) cls = 'bg-danger-soft border-danger text-danger';
                else cls = 'bg-surface border-border-hairline opacity-50';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePickQuiz(opt)}
                  className={`py-4 rounded-xl border-2 font-bold text-base sm:text-lg flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-default tabular-nums ${cls}`}
                >
                  {toArabicDigits(opt)} {quiz.unit}
                  {picked !== null && isOk && <CheckCircle2 className="w-4 h-4" />}
                  {picked !== null && isPick && !isOk && <XCircle className="w-4 h-4" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
