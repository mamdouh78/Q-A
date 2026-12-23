import { CheckCircle2, Clock, Play, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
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

const ARABIC_HOURS: Record<number, string> = {
  1: 'الواحدة',
  2: 'الثانية',
  3: 'الثالثة',
  4: 'الرابعة',
  5: 'الخامسة',
  6: 'السادسة',
  7: 'السابعة',
  8: 'الثامنة',
  9: 'التاسعة',
  10: 'العاشرة',
  11: 'الحادية عشرة',
  12: 'الثانية عشرة',
};

function describeArabicTime(hour: number, minute: number): string {
  const h = ((hour - 1 + 12) % 12) + 1;
  const nextH = (h % 12) + 1;
  if (minute === 0) return `الساعة ${ARABIC_HOURS[h]} تماماً`;
  if (minute === 15) return `الساعة ${ARABIC_HOURS[h]} والربع`;
  if (minute === 30) return `الساعة ${ARABIC_HOURS[h]} والنصف`;
  if (minute === 45) return `الساعة ${ARABIC_HOURS[nextH]} إلا الربع`;
  if (minute === 20) return `الساعة ${ARABIC_HOURS[h]} والثلث`;
  if (minute === 40) return `الساعة ${ARABIC_HOURS[nextH]} إلا الثلث`;
  return `الساعة ${ARABIC_HOURS[h]} و${toArabicDigits(minute)} دقيقة`;
}

function formatDigital(hour: number, minute: number): string {
  const h = ((hour - 1 + 12) % 12) + 1;
  return `${toArabicDigits(h)}:${String(minute)
    .padStart(2, '0')
    .replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])}`;
}

interface TimeChallenge {
  hour: number;
  minute: number;
}

const QUARTER_MINUTES = [0, 15, 30, 45];

function makeChallenge(prev?: TimeChallenge | null): TimeChallenge {
  for (let i = 0; i < 10; i += 1) {
    const hour = Math.floor(Math.random() * 12) + 1;
    const minute = QUARTER_MINUTES[Math.floor(Math.random() * QUARTER_MINUTES.length)];
    if (!prev || prev.hour !== hour || prev.minute !== minute) return { hour, minute };
  }
  return { hour: 3, minute: 30 };
}

export function ClockTrainerPanel({ studentId }: { studentId?: string | null }) {
  const [mode, setMode] = useState<'explore' | 'challenge'>('explore');
  const [hour, setHour] = useState<number>(3);
  const [minute, setMinute] = useState<number>(0);
  const [target, setTarget] = useState<TimeChallenge>(() => makeChallenge());
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [score, setScore] = useState(0);
  const [dragging, setDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const triggerCelebration = (cMode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(cMode);
    setCelebration((prev) => ({ key: prev.key + 1, mode: cMode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const hourAngle = useMemo(() => ((hour % 12) + minute / 60) * 30, [hour, minute]);
  const minuteAngle = useMemo(() => minute * 6, [minute]);

  const updateMinuteFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    const snapped = Math.round(deg / 30) * 5;
    setMinute(snapped % 60);
    setFeedback('none');
  };

  const handleCheck = () => {
    if (hour === target.hour && minute === target.minute) {
      setFeedback('correct');
      const next = score + 1;
      setScore(next);
      addBonusStars(2, studentId);
      if (next % 4 === 0) {
        playCelebrationSound(true);
        triggerCelebration('big', 'رائع! أصبحت بارعاً في قراءة الساعة (+٢ نجوم)!', true);
      } else {
        playCorrectSound();
        triggerCelebration('mini', 'ممتاز! ضبطت الساعة صح (+٢ نجوم)!');
      }
      window.setTimeout(() => {
        setTarget((prev) => makeChallenge(prev));
        setFeedback('none');
      }, 1100);
    } else {
      setFeedback('wrong');
      playWrongSound();
    }
  };

  const speakCurrent = () => {
    speakSmart(describeArabicTime(hour, minute), { lang: 'ar', rate: 0.92 });
  };

  const speakTarget = () => {
    speakSmart(`اضبط الساعة على ${describeArabicTime(target.hour, target.minute)}`, {
      lang: 'ar',
      rate: 0.92,
    });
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
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">لعبة الساعة الذكية</h2>
            <p className="text-xs text-ink-muted tabular-nums">
              اسحب عقرب الدقائق أو استخدم الأزرار · الإجابات الصحيحة: {toArabicDigits(score)}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('explore');
              setFeedback('none');
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'explore' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            استكشف الوقت
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('challenge');
              setTarget(makeChallenge());
              setFeedback('none');
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'challenge' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            تحدّي ضبط الساعة
          </button>
        </div>
      </div>

      {mode === 'challenge' && (
        <div className="rounded-2xl bg-sky-50 border border-sky-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-sky-700">المطلوب منك الآن:</p>
            <p className="font-display text-lg sm:text-xl font-extrabold text-ink">
              اضبط الساعة على: <span className="text-[#15489E]">{describeArabicTime(target.hour, target.minute)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={speakTarget}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-sky-200 text-sky-700 text-xs font-bold hover:bg-sky-100 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            اسمع المطلوب
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        {/* Interactive Analog SVG Clock */}
        <div className="flex flex-col items-center gap-3">
          <svg
            ref={svgRef}
            viewBox="0 0 240 240"
            className="w-56 h-56 sm:w-64 sm:h-64 touch-none select-none cursor-pointer drop-shadow-sm"
            onPointerDown={(e) => {
              setDragging(true);
              updateMinuteFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (dragging) updateMinuteFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={() => setDragging(false)}
            onPointerLeave={() => setDragging(false)}
          >
            <circle cx="120" cy="120" r="112" fill="#FFFFFF" stroke="#15489E" strokeWidth="8" />
            <circle cx="120" cy="120" r="102" fill="#F8FBFF" stroke="#DBEAFE" strokeWidth="2" />

            {/* Tick marks */}
            {Array.from({ length: 60 }, (_, i) => {
              const angle = (i * 6 - 90) * (Math.PI / 180);
              const isHour = i % 5 === 0;
              const r1 = isHour ? 86 : 93;
              const r2 = 98;
              return (
                <line
                  key={`tick-${i}`}
                  x1={120 + r1 * Math.cos(angle)}
                  y1={120 + r1 * Math.sin(angle)}
                  x2={120 + r2 * Math.cos(angle)}
                  y2={120 + r2 * Math.sin(angle)}
                  stroke={isHour ? '#15489E' : '#94A3B8'}
                  strokeWidth={isHour ? 3 : 1.5}
                  strokeLinecap="round"
                />
              );
            })}

            {/* Numbers 1-12 */}
            {Array.from({ length: 12 }, (_, i) => {
              const num = i + 1;
              const angle = (num * 30 - 90) * (Math.PI / 180);
              const r = 72;
              return (
                <text
                  key={`num-${num}`}
                  x={120 + r * Math.cos(angle)}
                  y={120 + r * Math.sin(angle) + 6}
                  textAnchor="middle"
                  fill="#0F172A"
                  fontSize="16"
                  fontWeight="800"
                >
                  {toArabicDigits(num)}
                </text>
              );
            })}

            {/* Hour hand */}
            <line
              x1="120"
              y1="120"
              x2="120"
              y2="68"
              stroke="#0F172A"
              strokeWidth="7"
              strokeLinecap="round"
              transform={`rotate(${hourAngle} 120 120)`}
            />

            {/* Minute hand */}
            <line
              x1="120"
              y1="120"
              x2="120"
              y2="42"
              stroke="#DC2626"
              strokeWidth="4.5"
              strokeLinecap="round"
              transform={`rotate(${minuteAngle} 120 120)`}
            />

            <circle cx="120" cy="120" r="8" fill="#15489E" />
            <circle cx="120" cy="120" r="3" fill="#FFFFFF" />
          </svg>
          <p className="text-[11px] text-ink-muted">
            المس حافة الساعة لتحريك عقرب الدقائق الأحمر
          </p>
        </div>

        {/* Controls & Readout */}
        <div className="space-y-4">
          {mode === 'explore' && (
            <div className="rounded-2xl bg-canvas border border-border-hairline p-4 text-center space-y-2">
              <p className="font-mono text-3xl font-extrabold text-[#15489E] tabular-nums" dir="ltr">
                {formatDigital(hour, minute)}
              </p>
              <p className="font-display text-base font-bold text-ink">
                {describeArabicTime(hour, minute)}
              </p>
              <button
                type="button"
                onClick={speakCurrent}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-accent-soft text-accent text-xs font-bold hover:bg-accent hover:text-white cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                انطق الوقت الآن
              </button>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-bold text-ink">اضبط الساعة (العقرب الأسود):</p>
            <div className="grid grid-cols-6 gap-1.5">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                <button
                  key={`h-${h}`}
                  type="button"
                  onClick={() => {
                    setHour(h);
                    setFeedback('none');
                  }}
                  className={`py-2 rounded-lg text-sm font-bold tabular-nums cursor-pointer transition-colors ${
                    hour === h
                      ? 'bg-[#15489E] text-white'
                      : 'bg-canvas border border-border-hairline text-ink hover:border-accent'
                  }`}
                >
                  {toArabicDigits(h)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold text-ink">اضبط الدقائق (العقرب الأحمر):</p>
            <div className="grid grid-cols-4 gap-2">
              {[
                { m: 0, label: 'تماماً (:00)' },
                { m: 15, label: 'وربع (:15)' },
                { m: 30, label: 'ونصف (:30)' },
                { m: 45, label: 'إلا ربع (:45)' },
              ].map((opt) => (
                <button
                  key={`m-${opt.m}`}
                  type="button"
                  onClick={() => {
                    setMinute(opt.m);
                    setFeedback('none');
                  }}
                  className={`py-2 px-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    minute === opt.m
                      ? 'bg-rose-600 text-white'
                      : 'bg-canvas border border-border-hairline text-ink hover:border-rose-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {feedback === 'correct' && (
            <div className="rounded-xl p-3 bg-success-soft/75 border border-success/30 flex items-center gap-2 text-sm font-bold text-success">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
              ممتاز! إجابة صحيحة تماماً (+٢ نجوم)!
            </div>
          )}
          {feedback === 'wrong' && (
            <div className="rounded-xl p-3 bg-danger-soft/75 border border-danger/30 flex items-center gap-2 text-sm font-bold text-danger">
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              الوقت الحالي ({describeArabicTime(hour, minute)}) — حاول مرة أخرى!
            </div>
          )}

          {mode === 'challenge' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCheck}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                تحقّق من الساعة
              </button>
              <button
                type="button"
                onClick={() => {
                  setTarget((prev) => makeChallenge(prev));
                  setFeedback('none');
                }}
                className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-border-hairline text-xs font-bold text-ink hover:border-accent cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                سؤال آخر
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
