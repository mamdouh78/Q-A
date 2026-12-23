import { Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, speakEncouragement } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface WheelSlice {
  label: string;
  color: string;
  kind: 'stars' | 'tip' | 'challenge' | 'fun';
  stars?: number;
  message: string;
}

const WHEEL_SLICES: WheelSlice[] = [
  { label: '+٣ نجوم', color: '#F59E0B', kind: 'stars', stars: 3, message: 'هدية رائعة! ربحت +٣ نجوم في صندوق الكنز!' },
  { label: 'سؤال عربي', color: '#15489E', kind: 'challenge', message: 'تحدّي عربي: اذكر جمع كلمة «كتاب» ومضاد «واسع» بصوت عالٍ!' },
  { label: 'معلومة', color: '#0F766E', kind: 'fun', message: 'هل تعلم؟ قلب الحوت الأزرق كبير بحجم سيارة صغيرة!' },
  { label: '+٥ نجوم', color: '#E11D48', kind: 'stars', stars: 5, message: 'يا سلام على الحظ! ربحت +٥ نجوم ذهبية!' },
  { label: 'سؤال حساب', color: '#7C3AED', kind: 'challenge', message: 'تحدّي حساب: احسب ذهنياً (٧ × ٨) + ٤ بسرعة!' },
  { label: 'تحية وتصفيق', color: '#0284C7', kind: 'tip', message: 'تصفيق حار لمجهودك اليوم! أنت بطل حقيقي!' },
  { label: 'إنجليزي', color: '#16A34A', kind: 'challenge', message: 'تحدّي إنجليزي: قُل ٣ أسماء حيوانات بالإنجليزية مع نطقها!' },
  { label: 'حكمة', color: '#EA580C', kind: 'tip', message: 'حكمة اليوم: من جدّ وجد، ومن سار على الدرب وصل!' },
];

const DAILY_GIFT_PREFIX = 'alidrisi_wheel_stars_v1_';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function canClaimWheelStars(studentId?: string | null): boolean {
  try {
    const key = `${DAILY_GIFT_PREFIX}${studentId || 'guest'}_${getTodayKey()}`;
    return Number(localStorage.getItem(key) || '0') < 3;
  } catch {
    return true;
  }
}

function markWheelStarClaimed(studentId?: string | null): void {
  try {
    const key = `${DAILY_GIFT_PREFIX}${studentId || 'guest'}_${getTodayKey()}`;
    const cur = Number(localStorage.getItem(key) || '0');
    localStorage.setItem(key, String(cur + 1));
  } catch {
    // ignore quota errors
  }
}

export function SpinWheelPanel({ studentId }: { studentId?: string | null }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WheelSlice | null>(null);
  const [note, setNote] = useState('');
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const sliceAngle = 360 / WHEEL_SLICES.length;

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    setResult(null);
    setNote('');

    const winnerIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
    const sliceCenter = winnerIdx * sliceAngle + sliceAngle / 2;
    const extraTurns = 360 * (4 + Math.floor(Math.random() * 2));
    // Pointer is at the top (0 deg); rotate wheel so sliceCenter lands under 0 deg
    const currentMod = rotation % 360;
    const targetMod = (360 - sliceCenter) % 360;
    const delta = extraTurns + ((targetMod - currentMod + 360) % 360);
    setRotation((prev) => prev + delta);

    window.setTimeout(() => {
      const won = WHEEL_SLICES[winnerIdx];
      setSpinning(false);
      setResult(won);
      if (won.kind === 'stars' && won.stars) {
        if (canClaimWheelStars(studentId)) {
          addBonusStars(won.stars, studentId);
          markWheelStarClaimed(studentId);
          playCelebrationSound(true);
          setCelebration((p) => ({ key: p.key + 1, mode: 'big', message: won.message }));
          speakEncouragement(won.message);
        } else {
          setNote('جمعت الحد اليومي لهدايا النجوم من العجلة (٣ مرات) — استمتع بالتحديات الآن!');
          playCorrectSound();
        }
      } else if (won.kind === 'tip') {
        playCelebrationSound(true);
        setCelebration((p) => ({ key: p.key + 1, mode: 'mini', message: won.message }));
      } else {
        playCorrectSound();
      }
    }, 3400);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />

      <div className="flex items-center gap-3 border-b border-border-hairline pb-4">
        <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-ink">
            عجلة الحظ للمذاكرة والمكافآت
          </h2>
          <p className="text-xs text-ink-muted">
            لفّ العجلة لتربح نجوماً إضافية أو تحدياً خفيفاً ومعلومة ممتعة!
          </p>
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
            {WHEEL_SLICES.map((s, i) => {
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
                <g key={s.label}>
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
                    fontSize="11"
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

        <button
          type="button"
          disabled={spinning}
          onClick={spin}
          className="inline-flex items-center gap-2 px-8 py-3 rounded-2xl bg-gradient-to-l from-[#15489E] to-sky-600 text-white text-base font-extrabold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          {spinning ? 'تدور العجلة...' : 'لفّ العجلة الآن!'}
        </button>

        {result && (
          <div className="w-full max-w-md rounded-2xl bg-gold-soft/75 border border-gold/40 p-4 text-center space-y-1.5">
            <p className="font-display text-base font-extrabold text-ink inline-flex items-center justify-center gap-1.5">
              {result.kind === 'stars' && <Star className="w-4 h-4 text-gold fill-gold" aria-hidden="true" />}
              النتيجة: {result.label}
            </p>
            <p className="text-sm font-semibold text-ink leading-relaxed">{result.message}</p>
            {note && <p className="text-xs font-bold text-ink-muted">{note}</p>}
          </div>
        )}

        <p className="text-[11px] text-ink-muted tabular-nums">
          يمكنك ربح هدايا نجوم العجلة حتى {toArabicDigits(3)} مرات يومياً والاستمرار في التحديات بلا حد!
        </p>
      </div>
    </section>
  );
}
