import { useEffect, useMemo } from 'react';

export type CelebrationMode = 'mini' | 'big';

interface CelebrationOverlayProps {
  /** Increment this number to trigger a fresh celebration wave. */
  triggerKey: number;
  mode?: CelebrationMode;
  message?: string;
  onDone?: () => void;
}

const BALLOON_COLORS = [
  '#EF4444', // joyful red
  '#F59E0B', // sunny gold
  '#10B981', // emerald
  '#3B82F6', // bright sky blue
  '#EC4899', // pink
  '#8B5CF6', // violet
  '#06B6D4', // turquoise
];

const CONFETTI_COLORS = [
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#EC4899',
  '#EF4444',
  '#FBBF24',
  '#8B5CF6',
  '#14B8A6',
];

function BalloonSvg({ color }: { color: string }) {
  return (
    <svg width="48" height="76" viewBox="0 0 48 76" fill="none" aria-hidden="true">
      <ellipse cx="24" cy="24" rx="19" ry="22" fill={color} />
      <ellipse cx="17" cy="15" rx="4.5" ry="7.5" fill="white" fillOpacity="0.35" transform="rotate(-18 17 15)" />
      <path d="M21 45L24 50L27 45H21Z" fill={color} />
      <path
        d="M24 50C26 56 20 61 24 68C26 71 23 73 24 75"
        stroke={color}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * Lightweight, GPU-accelerated, non-blocking celebration overlay with rising balloons,
 * falling confetti ribbons, twinkling stars, and an encouraging Arabic banner.
 */
export function CelebrationOverlay({
  triggerKey,
  mode = 'big',
  message,
  onDone,
}: CelebrationOverlayProps) {
  const durationMs = mode === 'big' ? 4200 : 1900;

  useEffect(() => {
    if (triggerKey <= 0) return;
    const t = window.setTimeout(() => onDone?.(), durationMs);
    return () => window.clearTimeout(t);
  }, [triggerKey, durationMs, onDone]);

  const balloons = useMemo(() => {
    if (triggerKey <= 0) return [];
    const count = mode === 'big' ? 14 : 6;
    return Array.from({ length: count }, (_, i) => {
      const spread = 8 + ((i * (84 / count)) % 86);
      const jitter = ((i * 17 + triggerKey * 7) % 9) - 4;
      return {
        id: `${triggerKey}-b-${i}`,
        left: Math.min(92, Math.max(4, spread + jitter)),
        delay: (i % 5) * (mode === 'big' ? 0.22 : 0.08),
        duration: (mode === 'big' ? 3.2 : 1.7) + (i % 4) * 0.35,
        scale: mode === 'big' ? 0.8 + (i % 4) * 0.14 : 0.62 + (i % 3) * 0.12,
        color: BALLOON_COLORS[(i + triggerKey) % BALLOON_COLORS.length],
        sway: i % 2 === 0 ? 1 : -1,
      };
    });
  }, [triggerKey, mode]);

  const confetti = useMemo(() => {
    if (triggerKey <= 0) return [];
    const count = mode === 'big' ? 42 : 18;
    return Array.from({ length: count }, (_, i) => ({
      id: `${triggerKey}-c-${i}`,
      left: (i * 23 + triggerKey * 13) % 98,
      delay: (i % 8) * (mode === 'big' ? 0.12 : 0.04),
      duration: (mode === 'big' ? 2.6 : 1.45) + (i % 5) * 0.26,
      color: CONFETTI_COLORS[(i + triggerKey) % CONFETTI_COLORS.length],
      size: 7 + (i % 4) * 2.5,
      round: i % 3 === 0,
      star: i % 5 === 0,
    }));
  }, [triggerKey, mode]);

  if (triggerKey <= 0) return null;

  return (
    <div
      key={triggerKey}
      className="fixed inset-0 z-[120] pointer-events-none overflow-hidden"
      aria-live="polite"
      aria-label={message || 'تهانينا'}
    >
      {/* Rising Balloons */}
      {balloons.map((b) => (
        <div
          key={b.id}
          className={`absolute -bottom-24 celebration-balloon ${b.sway > 0 ? 'sway-right' : 'sway-left'}`}
          style={{
            left: `${b.left}%`,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
            transform: `scale(${b.scale})`,
          }}
        >
          <BalloonSvg color={b.color} />
        </div>
      ))}

      {/* Falling Confetti Ribbons & Stars */}
      {confetti.map((c) => (
        <div
          key={c.id}
          className="absolute -top-6 celebration-confetti"
          style={{
            left: `${c.left}%`,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.duration}s`,
            width: `${c.size}px`,
            height: `${c.round ? c.size : c.size * 1.6}px`,
            backgroundColor: c.star ? 'transparent' : c.color,
            borderRadius: c.round ? '9999px' : '2px',
            color: c.color,
            fontSize: c.star ? `${c.size + 6}px` : undefined,
            lineHeight: 1,
          }}
        >
          {c.star ? '★' : null}
        </div>
      ))}

      {/* Joyful Arabic Praise Banner */}
      {message && (
        <div className="fixed top-20 inset-x-0 flex justify-center px-4">
          <div
            className={`celebration-banner rounded-2xl px-6 py-3 shadow-lg border-2 font-display font-extrabold text-center ${
              mode === 'big'
                ? 'bg-gradient-to-l from-[#0F6A5B] via-[#15489E] to-[#0F6A5B] text-white border-white/60 text-lg sm:text-xl'
                : 'bg-[#047857] text-white border-white/50 text-base sm:text-lg'
            }`}
          >
            {message}
          </div>
        </div>
      )}
    </div>
  );
}
