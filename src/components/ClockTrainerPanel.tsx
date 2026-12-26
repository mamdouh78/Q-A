import { CheckCircle2, Clock, Hand, Play, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useMemo, useRef, useState } from 'react';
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

const EASY_MINUTES = [0, 15, 30, 45];
const MEDIUM_MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

function makeChallenge(level: 'easy' | 'medium', prev?: TimeChallenge | null): TimeChallenge {
  const pool = level === 'easy' ? EASY_MINUTES : MEDIUM_MINUTES;
  for (let i = 0; i < 12; i += 1) {
    const hour = Math.floor(Math.random() * 12) + 1;
    const minute = pool[Math.floor(Math.random() * pool.length)];
    if (!prev || prev.hour !== hour || prev.minute !== minute) return { hour, minute };
  }
  return { hour: 3, minute: 30 };
}

function shortestAngleDiff(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

export function ClockTrainerPanel({ studentId }: { studentId?: string | null }) {
  const [mode, setMode] = useState<'explore' | 'challenge'>('explore');
  const [level, setLevel] = useState<'easy' | 'medium'>('easy');
  const [hour, setHour] = useState<number>(3);
  const [minute, setMinute] = useState<number>(0);
  const [target, setTarget] = useState<TimeChallenge>(() => makeChallenge('easy'));
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [score, setScore] = useState(0);
  const [handControl, setHandControl] = useState<'auto' | 'hour' | 'minute'>('auto');
  const [activeDragHand, setActiveDragHand] = useState<'hour' | 'minute' | null>(null);
  const [snapToFive, setSnapToFive] = useState<boolean>(true);
  const [showMinuteHints, setShowMinuteHints] = useState<boolean>(true);
  const lastMinuteRef = useRef<number>(0);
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

  const getPointerInfo = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const scale = 260 / Math.max(rect.width, 1);
    const dist = Math.hypot(dx, dy) * scale;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    return { deg, dist };
  };

  const applyAngleToHand = (hand: 'hour' | 'minute', deg: number, allowRollover: boolean) => {
    if (hand === 'hour') {
      const snappedHour = Math.round(deg / 30) % 12 || 12;
      setHour(snappedHour);
    } else {
      const rawMinute = snapToFive ? Math.round(deg / 30) * 5 : Math.round(deg / 6);
      const nextMinute = ((rawMinute % 60) + 60) % 60;
      const prevMinute = lastMinuteRef.current;
      // Realistic clock feel: crossing 12 smoothly advances/rewinds the hour!
      if (allowRollover) {
        if (prevMinute >= 45 && nextMinute <= 15) {
          setHour((h) => (h % 12) + 1);
        } else if (prevMinute <= 15 && nextMinute >= 45) {
          setHour((h) => ((h - 2 + 12) % 12) + 1);
        }
      }
      lastMinuteRef.current = nextMinute;
      setMinute(nextMinute);
    }
    setFeedback('none');
  };

  const chooseHandForPointer = (deg: number, dist: number): 'hour' | 'minute' => {
    if (handControl !== 'auto') return handControl;
    const diffHour = shortestAngleDiff(deg, hourAngle % 360);
    const diffMinute = shortestAngleDiff(deg, minuteAngle % 360);
    // If finger lands clearly close to the hour hand tip / inner ring -> pick hour hand
    if (diffHour <= 18 && dist <= 78) return 'hour';
    if (diffMinute <= 18 && dist >= 45) return 'minute';
    return dist <= 62 ? 'hour' : 'minute';
  };

  const handlePointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    const info = getPointerInfo(e.clientX, e.clientY);
    if (!info || info.dist < 14) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const hand = chooseHandForPointer(info.deg, info.dist);
    lastMinuteRef.current = minute;
    setActiveDragHand(hand);
    applyAngleToHand(hand, info.deg, false);
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!activeDragHand) return;
    const info = getPointerInfo(e.clientX, e.clientY);
    if (!info || info.dist < 12) return;
    applyAngleToHand(activeDragHand, info.deg, true);
  };

  const handlePointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setActiveDragHand(null);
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
        setTarget((prev) => makeChallenge(level, prev));
        setFeedback('none');
      }, 1150);
    } else {
      setFeedback('wrong');
      playWrongSound();
    }
  };

  const adjustMinute = (delta: number) => {
    const total = hour * 60 + minute + delta;
    const wrappedTotal = ((total % 720) + 720) % 720;
    const nextHour = Math.floor(wrappedTotal / 60) || 12;
    const nextMinute = wrappedTotal % 60;
    lastMinuteRef.current = nextMinute;
    setHour(nextHour);
    setMinute(nextMinute);
    setFeedback('none');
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

  const hourTipRad = ((hourAngle - 90) * Math.PI) / 180;
  const minuteTipRad = ((minuteAngle - 90) * Math.PI) / 180;
  const hourTipX = 130 + 52 * Math.cos(hourTipRad);
  const hourTipY = 130 + 52 * Math.sin(hourTipRad);
  const minTipX = 130 + 82 * Math.cos(minuteTipRad);
  const minTipY = 130 + 82 * Math.sin(minuteTipRad);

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
            <h2 className="font-display text-lg font-bold text-ink">لعبة الساعة الذكية للأطفال</h2>
            <p className="text-xs text-ink-muted tabular-nums">
              اسحب الكرة الملونة في طرف كل عقرب بسهولة · الإجابات الصحيحة: {toArabicDigits(score)}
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
              setTarget(makeChallenge(level));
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
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold text-sky-700">المطلوب منك الآن:</p>
              <div className="inline-flex items-center gap-1 bg-white/80 rounded-lg p-0.5 border border-sky-200">
                <button
                  type="button"
                  onClick={() => {
                    setLevel('easy');
                    setTarget(makeChallenge('easy'));
                    setFeedback('none');
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                    level === 'easy' ? 'bg-sky-600 text-white' : 'text-sky-800'
                  }`}
                >
                  سهل (ربع/نصف)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLevel('medium');
                    setTarget(makeChallenge('medium'));
                    setFeedback('none');
                  }}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                    level === 'medium' ? 'bg-sky-600 text-white' : 'text-sky-800'
                  }`}
                >
                  متقدم (٥ دقائق)
                </button>
              </div>
            </div>
            <p className="font-display text-lg sm:text-xl font-extrabold text-ink">
              اضبط الساعة على:{' '}
              <span className="text-[#15489E]">{describeArabicTime(target.hour, target.minute)}</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
        {/* Interactive Analog SVG Clock */}
        <div className="flex flex-col items-center gap-3">
          {/* Active Hand Picker */}
          <div className="inline-flex flex-wrap items-center justify-center gap-1 p-1 bg-surface-muted border border-border-hairline rounded-xl">
            <button
              type="button"
              onClick={() => setHandControl('auto')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                handControl === 'auto' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              تلقائي (اسحب أي عقرب)
            </button>
            <button
              type="button"
              onClick={() => setHandControl('hour')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                handControl === 'hour' ? 'bg-[#15489E] text-white shadow-xs' : 'text-ink-muted'
              }`}
            >
              العقرب الأزرق (الساعة)
            </button>
            <button
              type="button"
              onClick={() => setHandControl('minute')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                handControl === 'minute' ? 'bg-rose-600 text-white shadow-xs' : 'text-ink-muted'
              }`}
            >
              العقرب الأحمر (الدقائق)
            </button>
          </div>

          <svg
            ref={svgRef}
            viewBox="0 0 260 260"
            className="w-64 h-64 sm:w-72 sm:h-72 touch-none select-none cursor-grab active:cursor-grabbing drop-shadow-sm"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            aria-label="ساعة تفاعلية للأطفال"
          >
            {/* Outer subtle minute helper ring */}
            <circle cx="130" cy="130" r="124" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="130" cy="130" r="108" fill="#FFFFFF" stroke="#15489E" strokeWidth="6" />
            <circle cx="130" cy="130" r="99" fill="#F8FBFF" stroke="#DBEAFE" strokeWidth="2" />

            {/* Helper minute numbers around outer rim */}
            {showMinuteHints &&
              Array.from({ length: 12 }, (_, i) => {
                const m = i * 5;
                const angle = (m * 6 - 90) * (Math.PI / 180);
                const r = 116;
                return (
                  <text
                    key={`hint-${m}`}
                    x={130 + r * Math.cos(angle)}
                    y={130 + r * Math.sin(angle) + 3.5}
                    textAnchor="middle"
                    fill="#475569"
                    fontSize="9.5"
                    fontWeight="700"
                  >
                    {String(m).padStart(2, '0')}
                  </text>
                );
              })}

            {/* Tick marks */}
            {Array.from({ length: 60 }, (_, i) => {
              const angle = (i * 6 - 90) * (Math.PI / 180);
              const isHour = i % 5 === 0;
              const r1 = isHour ? 86 : 92;
              const r2 = 97;
              return (
                <line
                  key={`tick-${i}`}
                  x1={130 + r1 * Math.cos(angle)}
                  y1={130 + r1 * Math.sin(angle)}
                  x2={130 + r2 * Math.cos(angle)}
                  y2={130 + r2 * Math.sin(angle)}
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
              const isCurrHour = hour === num;
              return (
                <g key={`num-${num}`}>
                  {isCurrHour && (
                    <circle
                      cx={130 + r * Math.cos(angle)}
                      cy={130 + r * Math.sin(angle)}
                      r="12"
                      fill="#DBEAFE"
                    />
                  )}
                  <text
                    x={130 + r * Math.cos(angle)}
                    y={130 + r * Math.sin(angle) + 5.5}
                    textAnchor="middle"
                    fill={isCurrHour ? '#15489E' : '#0F172A'}
                    fontSize="15.5"
                    fontWeight="800"
                  >
                    {toArabicDigits(num)}
                  </text>
                </g>
              );
            })}

            {/* Hour hand (short thick navy) + easy grab knob */}
            <line
              x1="130"
              y1="130"
              x2={hourTipX}
              y2={hourTipY}
              stroke="#15489E"
              strokeWidth={activeDragHand === 'hour' ? 9 : 7.5}
              strokeLinecap="round"
            />
            <circle
              cx={hourTipX}
              cy={hourTipY}
              r={activeDragHand === 'hour' ? 11 : 8.5}
              fill="#15489E"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              opacity={handControl === 'minute' ? 0.45 : 0.96}
            />

            {/* Minute hand (long crimson) + easy grab knob */}
            <line
              x1="130"
              y1="130"
              x2={minTipX}
              y2={minTipY}
              stroke="#DC2626"
              strokeWidth={activeDragHand === 'minute' ? 6.5 : 5}
              strokeLinecap="round"
            />
            <circle
              cx={minTipX}
              cy={minTipY}
              r={activeDragHand === 'minute' ? 11.5 : 9}
              fill="#DC2626"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              opacity={handControl === 'hour' ? 0.45 : 0.96}
            />

            <circle cx="130" cy="130" r="8" fill="#0F172A" />
            <circle cx="130" cy="130" r="3.5" fill="#FFFFFF" />
          </svg>

          <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-ink-muted">
              <Hand className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              اسحب الكرة الزرقاء للساعات أو الحمراء للدقائق
            </span>
            <button
              type="button"
              onClick={() => setSnapToFive((s) => !s)}
              className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                snapToFive
                  ? 'bg-accent-soft border-accent/40 text-accent'
                  : 'bg-canvas border-border-hairline text-ink-muted'
              }`}
            >
              تثبيت كل ٥ د: {snapToFive ? 'مفعّل' : 'حر'}
            </button>
            <button
              type="button"
              onClick={() => setShowMinuteHints((s) => !s)}
              className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                showMinuteHints
                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                  : 'bg-canvas border-border-hairline text-ink-muted'
              }`}
            >
              أرقام الدقائق: {showMinuteHints ? 'ظاهرة' : 'مخفية'}
            </button>
          </div>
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
            <p className="text-xs font-bold text-ink">اختر الساعة (العقرب الأزرق):</p>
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
            <p className="text-xs font-bold text-ink">اختر الدقائق (العقرب الأحمر):</p>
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
                    lastMinuteRef.current = opt.m;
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
            {/* Precise Fine-Tuning Buttons */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-bold text-ink-muted">تحريك سريع:</span>
              <button
                type="button"
                onClick={() => adjustMinute(-5)}
                className="px-2.5 py-1 rounded-lg bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-rose-400 cursor-pointer"
              >
                -٥ د
              </button>
              <button
                type="button"
                onClick={() => adjustMinute(-1)}
                className="px-2.5 py-1 rounded-lg bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-rose-400 cursor-pointer"
              >
                -١ د
              </button>
              <button
                type="button"
                onClick={() => adjustMinute(1)}
                className="px-2.5 py-1 rounded-lg bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-rose-400 cursor-pointer"
              >
                +١ د
              </button>
              <button
                type="button"
                onClick={() => adjustMinute(5)}
                className="px-2.5 py-1 rounded-lg bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-rose-400 cursor-pointer"
              >
                +٥ د
              </button>
              <button
                type="button"
                onClick={() => adjustMinute(15)}
                className="px-2.5 py-1 rounded-lg bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-rose-400 cursor-pointer"
              >
                +١٥ د
              </button>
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
                  setTarget((prev) => makeChallenge(level, prev));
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
