import { CheckCircle2, Ruler, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';

interface GeometryLabPanelProps {
  studentId?: string | null;
}

type ShapeType = 'rect' | 'square' | 'triangle';

export function GeometryLabPanel({ studentId }: GeometryLabPanelProps) {
  const [shape, setShape] = useState<ShapeType>('rect');
  const [width, setWidth] = useState(8);
  const [height, setHeight] = useState(5);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizResult, setQuizResult] = useState<boolean | null>(null);
  const [quizDim, setQuizDim] = useState<{ w: number; h: number }>({ w: 6, h: 4 });

  const metrics = useMemo(() => {
    if (shape === 'square') {
      const p = width * 4;
      const a = width * width;
      return {
        perimeter: p,
        area: a,
        pSteps: `المحيط = الضلع × ٤ = ${toArabicDigits(width)} × ٤ = ${toArabicDigits(p)} سم`,
        aSteps: `المساحة = الضلع × نفسه = ${toArabicDigits(width)} × ${toArabicDigits(width)} = ${toArabicDigits(a)} سم²`,
      };
    }
    if (shape === 'triangle') {
      const hyp = Math.round(Math.sqrt(width * width + height * height) * 10) / 10;
      const p = Math.round((width + height + hyp) * 10) / 10;
      const a = (width * height) / 2;
      return {
        perimeter: p,
        area: a,
        pSteps: `محيط المثلث القائم = القاعدة + الارتفاع + الوتر ≈ ${toArabicDigits(p)} سم`,
        aSteps: `المساحة = ½ × القاعدة × الارتفاع = ½ × ${toArabicDigits(width)} × ${toArabicDigits(height)} = ${toArabicDigits(a)} سم²`,
      };
    }
    const p = 2 * (width + height);
    const a = width * height;
    return {
      perimeter: p,
      area: a,
      pSteps: `المحيط = (الطول + العرض) × ٢ = (${toArabicDigits(width)} + ${toArabicDigits(height)}) × ٢ = ${toArabicDigits(p)} سم`,
      aSteps: `المساحة = الطول × العرض = ${toArabicDigits(width)} × ${toArabicDigits(height)} = ${toArabicDigits(a)} سم²`,
    };
  }, [shape, width, height]);

  const scale = 14;
  const drawW = width * scale;
  const drawH = (shape === 'square' ? width : height) * scale;
  const x0 = Math.round((280 - drawW) / 2);
  const y0 = Math.round((210 - drawH) / 2);

  const checkQuiz = () => {
    const val = Number(quizAnswer.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
    const expected = quizDim.w * quizDim.h;
    const ok = val === expected;
    setQuizResult(ok);
    if (ok) {
      playCorrectSound();
      addBonusStars(3, studentId);
    } else {
      playWrongSound();
    }
  };

  const newQuiz = () => {
    setQuizDim({
      w: Math.floor(Math.random() * 8) + 3,
      h: Math.floor(Math.random() * 6) + 2,
    });
    setQuizAnswer('');
    setQuizResult(null);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Ruler className="w-5 h-5 text-blue-600" aria-hidden="true" />
            مختبر الهندسة والمحيط والمساحة
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            غيّر الأبعاد بالسحب وشاهد الشكل والمحيط والمساحة بالخطوات فوراً!
          </p>
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1 shrink-0">
          {[
            { id: 'rect' as const, label: 'مستطيل' },
            { id: 'square' as const, label: 'مربع' },
            { id: 'triangle' as const, label: 'مثلث قائم' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setShape(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                shape === s.id ? 'bg-[#15489E] text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Live Scaled SVG Canvas */}
        <div className="lg:col-span-6 rounded-2xl border border-border-hairline bg-canvas p-3 flex items-center justify-center">
          <svg viewBox="0 0 280 210" className="w-full h-auto max-h-60" role="img" aria-label="رسم هندسي تفاعلي">
            {/* Soft graph paper lines */}
            {Array.from({ length: 14 }, (_, i) => (
              <line key={`v-${i}`} x1={i * 20} y1={0} x2={i * 20} y2={210} stroke="#E2E8F0" strokeWidth="1" />
            ))}
            {Array.from({ length: 11 }, (_, i) => (
              <line key={`h-${i}`} x1={0} y1={i * 20} x2={280} y2={i * 20} stroke="#E2E8F0" strokeWidth="1" />
            ))}

            {shape === 'triangle' ? (
              <polygon
                points={`${x0},${y0 + drawH} ${x0 + drawW},${y0 + drawH} ${x0},${y0}`}
                fill="rgba(37, 99, 235, 0.2)"
                stroke="#15489E"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            ) : (
              <rect
                x={x0}
                y={y0}
                width={drawW}
                height={drawH}
                fill="rgba(37, 99, 235, 0.18)"
                stroke="#15489E"
                strokeWidth="3"
                rx="3"
              />
            )}

            <text
              x={x0 + drawW / 2}
              y={y0 + drawH + 16}
              textAnchor="middle"
              fill="#15489E"
              fontSize="12"
              fontWeight="800"
            >
              {toArabicDigits(width)} سم
            </text>
            {shape !== 'square' && (
              <text
                x={x0 - 16}
                y={y0 + drawH / 2 + 4}
                textAnchor="middle"
                fill="#0F766E"
                fontSize="12"
                fontWeight="800"
              >
                {toArabicDigits(height)} سم
              </text>
            )}
          </svg>
        </div>

        {/* Sliders & Step-by-step Formulas */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-3">
            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-extrabold">
                <span className="text-ink">
                  {shape === 'square' ? 'طول الضلع' : shape === 'triangle' ? 'القاعدة' : 'الطول'}
                </span>
                <span className="text-[#15489E] tabular-nums">{toArabicDigits(width)} سم</span>
              </div>
              <input
                type="range"
                min={2}
                max={12}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="w-full accent-[#15489E] cursor-pointer"
              />
            </label>

            {shape !== 'square' && (
              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-extrabold">
                  <span className="text-ink">{shape === 'triangle' ? 'الارتفاع' : 'العرض'}</span>
                  <span className="text-teal-700 tabular-nums">{toArabicDigits(height)} سم</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={10}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-[#EEF4FF] border border-[#93C5FD] p-3">
              <p className="text-[11px] font-bold text-[#15489E]">المحيط</p>
              <p className="font-display text-xl font-extrabold text-[#15489E] tabular-nums">
                {toArabicDigits(metrics.perimeter)} سم
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <p className="text-[11px] font-bold text-emerald-800">المساحة</p>
              <p className="font-display text-xl font-extrabold text-emerald-700 tabular-nums">
                {toArabicDigits(metrics.area)} سم²
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-canvas border border-border-hairline p-3 space-y-1 text-xs text-ink font-semibold">
            <p>{metrics.pSteps}</p>
            <p>{metrics.aSteps}</p>
          </div>
        </div>
      </div>

      {/* Quick Application Check */}
      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs sm:text-sm font-extrabold text-amber-950">
          مسألة تطبيقية: احسب مساحة مستطيل طوله {toArabicDigits(quizDim.w)} سم وعرضه{' '}
          {toArabicDigits(quizDim.h)} سم =
        </p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={quizAnswer}
            onChange={(e) => {
              setQuizAnswer(e.target.value);
              setQuizResult(null);
            }}
            placeholder="سم²"
            className="w-20 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-center text-sm font-bold text-ink focus:outline-none focus:border-[#15489E]"
          />
          <button
            type="button"
            onClick={checkQuiz}
            disabled={!quizAnswer.trim()}
            className="px-3.5 py-1.5 rounded-lg bg-[#15489E] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            تحقق
          </button>
          <button
            type="button"
            onClick={newQuiz}
            className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold cursor-pointer"
          >
            مسألة جديدة
          </button>
        </div>
        {quizResult !== null && (
          <p
            className={`w-full text-xs font-bold flex items-center gap-1 ${
              quizResult ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {quizResult ? (
              <>
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                إجابة صحيحة! ({toArabicDigits(quizDim.w * quizDim.h)} سم²) (+٣ نجوم)
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4" aria-hidden="true" />
                حاول مرة أخرى: المساحة = {toArabicDigits(quizDim.w)} × {toArabicDigits(quizDim.h)}
              </>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
