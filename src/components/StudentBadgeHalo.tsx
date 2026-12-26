import { Camera, Crown } from 'lucide-react';
import { useEffect, useState } from 'react';
import { STAR_BANK_EVENT } from '../lib/starBank';
import {
  STUDENT_SHOWCASE_EVENT,
  type ShowcaseBadge,
  type StudentShowcaseSnapshot,
  getAvatarPresetById,
} from '../lib/studentBadgeShowcase';

export function useStudentShowcaseRevision(): number {
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const bump = () => setRev((n) => n + 1);
    window.addEventListener(STUDENT_SHOWCASE_EVENT, bump);
    window.addEventListener(STAR_BANK_EVENT, bump);
    window.addEventListener('alidrisi:stats-updated', bump);
    return () => {
      window.removeEventListener(STUDENT_SHOWCASE_EVENT, bump);
      window.removeEventListener(STAR_BANK_EVENT, bump);
      window.removeEventListener('alidrisi:stats-updated', bump);
    };
  }, []);
  return rev;
}

function LaurelWreathSvg({ size, color }: { size: number; color: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 w-full h-full"
    >
      {/* Left branch */}
      <path
        d="M 90 176 C 42 162, 22 118, 32 72 C 36 52, 46 38, 60 28"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {[
        [36, 128, -42],
        [28, 108, -22],
        [26, 88, -4],
        [30, 68, 16],
        [40, 50, 34],
        [54, 34, 48],
      ].map(([cx, cy, rot], idx) => (
        <ellipse
          key={`l-${idx}`}
          cx={cx}
          cy={cy}
          rx="10"
          ry="4.6"
          fill={color}
          opacity={0.92 - idx * 0.04}
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
      ))}
      {/* Right branch */}
      <path
        d="M 110 176 C 158 162, 178 118, 168 72 C 164 52, 154 38, 140 28"
        stroke={color}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      {[
        [164, 128, 42],
        [172, 108, 22],
        [174, 88, 4],
        [170, 68, -16],
        [160, 50, -34],
        [146, 34, -48],
      ].map(([cx, cy, rot], idx) => (
        <ellipse
          key={`r-${idx}`}
          cx={cx}
          cy={cy}
          rx="10"
          ry="4.6"
          fill={color}
          opacity={0.92 - idx * 0.04}
          transform={`rotate(${rot} ${cx} ${cy})`}
        />
      ))}
      {/* Bottom knot */}
      <circle cx="100" cy="178" r="4.5" fill={color} />
    </svg>
  );
}

export interface StudentBadgeHaloProps {
  studentName: string;
  snapshot: StudentShowcaseSnapshot;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isLeader?: boolean;
  showNameRibbon?: boolean;
  showEditHint?: boolean;
  onClick?: () => void;
  className?: string;
}

export function StudentBadgeHalo({
  studentName,
  snapshot,
  size = 'md',
  isLeader = false,
  showNameRibbon = false,
  showEditHint = false,
  onClick,
  className = '',
}: StudentBadgeHaloProps) {
  const { prefs, featuredBadges, allBadges, rankTier, effectiveFrame, displayTitle } = snapshot;
  const preset = getAvatarPresetById(prefs.presetId);
  const initial = (studentName.trim() || 'ط').slice(0, 1);

  const showCrown = isLeader || effectiveFrame === 'crown' || rankTier.crownVisible;

  const dims =
    size === 'xs'
      ? { box: 34, avatar: 28, ringPad: 2, badgeSize: 15, badgeText: 9, orbitR: 0 }
      : size === 'sm'
        ? { box: 60, avatar: 40, ringPad: 3, badgeSize: 20, badgeText: 11, orbitR: 25 }
        : size === 'md'
          ? { box: 108, avatar: 66, ringPad: 4, badgeSize: 26, badgeText: 13, orbitR: 43 }
          : { box: 228, avatar: 108, ringPad: 5, badgeSize: 38, badgeText: 19, orbitR: 84 };

  // Compute badge coordinates around the circle center
  const getBadgePositions = (): { badge: ShowcaseBadge; x: number; y: number }[] => {
    if (size === 'xs') return [];
    const maxCount = size === 'sm' ? 3 : size === 'md' ? 5 : 6;
    const pool =
      size === 'lg'
        ? featuredBadges.length > 0
          ? featuredBadges
          : allBadges.slice(0, 6)
        : featuredBadges.slice(0, maxCount);

    const list = pool.slice(0, maxCount);
    const n = list.length;
    if (n === 0) return [];

    // Choose angles (in degrees, where -90 is top, 90 is bottom)
    let angles: number[] = [];
    if (effectiveFrame === 'arc' || effectiveFrame === 'crown' || size === 'sm') {
      // Cozy bottom-hugging or semi-circle arc so crown stays unobstructed on top
      if (n === 1) angles = [90];
      else if (n === 2) angles = [52, 128];
      else if (n === 3) angles = [32, 90, 148];
      else if (n === 4) angles = [18, 66, 114, 162];
      else if (n === 5) angles = [6, 48, 90, 132, 174];
      else angles = [-12, 28, 68, 112, 152, 192];
    } else if (effectiveFrame === 'laurel') {
      // Balanced twin wings left & right hugging the laurel wreath
      if (n === 1) angles = [90];
      else if (n === 2) angles = [18, 162];
      else if (n === 3) angles = [18, 90, 162];
      else if (n === 4) angles = [-16, 28, 152, 196];
      else if (n === 5) angles = [-20, 26, 90, 154, 200];
      else angles = [-32, 12, 58, 122, 168, 212];
    } else {
      // Full orbital constellation around the avatar
      const startDeg = showCrown ? -30 : -90;
      angles = list.map((_, i) => startDeg + (360 / n) * i);
    }

    const center = dims.box / 2;
    return list.map((badge, i) => {
      const rad = (angles[i] * Math.PI) / 180;
      return {
        badge,
        x: center + dims.orbitR * Math.cos(rad),
        y: center + dims.orbitR * Math.sin(rad),
      };
    });
  };

  const badgeNodes = getBadgePositions();
  const topCornerBadge = featuredBadges[0];

  const avatarContent = (() => {
    if (prefs.avatarMode === 'photo' && prefs.photoDataUrl) {
      return (
        <img
          src={prefs.photoDataUrl}
          alt={studentName}
          className="w-full h-full object-cover"
        />
      );
    }
    if (prefs.avatarMode === 'preset') {
      return (
        <div
          className={`w-full h-full bg-gradient-to-br ${preset.gradientClass} flex items-center justify-center select-none`}
          aria-hidden="true"
        >
          <span
            style={{
              fontSize: Math.round(dims.avatar * 0.56),
              lineHeight: 1,
            }}
          >
            {preset.symbol}
          </span>
        </div>
      );
    }
    return (
      <div
        className="w-full h-full flex items-center justify-center font-display font-extrabold text-white select-none"
        style={{
          background: `linear-gradient(135deg, ${rankTier.ringHex}, #15489E)`,
          fontSize: Math.round(dims.avatar * 0.48),
          lineHeight: 1,
        }}
      >
        {initial}
      </div>
    );
  })();

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group relative inline-flex flex-col items-center justify-center shrink-0 focus:outline-none ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      title={onClick ? 'اضغط لتخصيص صورة الطالب وهالة الأوسمة' : undefined}
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: dims.box, height: dims.box }}
      >
        {/* Outer subtle halo glow for md/lg */}
        {(size === 'md' || size === 'lg') && (
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full pointer-events-none halo-pulse-ring"
            style={{
              background: `radial-gradient(circle, ${rankTier.glowHex} 0%, transparent 72%)`,
            }}
          />
        )}

        {/* Orbital dashed track for orbit style in md/lg */}
        {(size === 'md' || size === 'lg') && effectiveFrame === 'orbit' && (
          <div
            aria-hidden="true"
            className={`absolute rounded-full border-2 border-dashed pointer-events-none ${
              prefs.orbitAnimated ? 'halo-spin-slow' : ''
            }`}
            style={{
              width: dims.orbitR * 2,
              height: dims.orbitR * 2,
              borderColor: `${rankTier.ringHex}55`,
            }}
          />
        )}

        {/* Subtle arc ring for large showcase */}
        {size === 'lg' && effectiveFrame !== 'orbit' && effectiveFrame !== 'laurel' && (
          <div
            aria-hidden="true"
            className="absolute rounded-full border pointer-events-none"
            style={{
              width: dims.orbitR * 2,
              height: dims.orbitR * 2,
              borderColor: `${rankTier.ringHex}35`,
            }}
          />
        )}

        {/* Laurel Wreath */}
        {effectiveFrame === 'laurel' && size !== 'xs' && (
          <LaurelWreathSvg
            size={dims.box}
            color={rankTier.id === 'royal' ? '#0284C7' : '#D97706'}
          />
        )}

        {/* Crown floating above */}
        {showCrown && (
          <div
            aria-hidden="true"
            className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none ${
              size === 'lg' ? 'halo-float' : ''
            }`}
            style={{
              top:
                size === 'xs'
                  ? -6
                  : size === 'sm'
                    ? -4
                    : size === 'md'
                      ? 4
                      : 20,
            }}
          >
            <div
              className="flex items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow-sm border border-amber-200"
              style={{
                width: size === 'xs' ? 14 : size === 'sm' ? 17 : size === 'md' ? 22 : 34,
                height: size === 'xs' ? 14 : size === 'sm' ? 17 : size === 'md' ? 22 : 34,
              }}
            >
              <Crown
                style={{
                  width: size === 'xs' ? 9 : size === 'sm' ? 10 : size === 'md' ? 13 : 20,
                  height: size === 'xs' ? 9 : size === 'sm' ? 10 : size === 'md' ? 13 : 20,
                }}
              />
            </div>
          </div>
        )}

        {/* Center Avatar with Rank Gradient Ring */}
        <div
          className={`relative z-10 rounded-full p-[3px] bg-gradient-to-tr ${rankTier.ringGradient} shadow-sm ${
            onClick ? 'group-hover:scale-105 transition-transform' : ''
          }`}
          style={{
            width: dims.avatar + dims.ringPad * 2,
            height: dims.avatar + dims.ringPad * 2,
            padding: dims.ringPad,
          }}
        >
          <div className="w-full h-full rounded-full overflow-hidden ring-2 ring-white/90 bg-surface">
            {avatarContent}
          </div>

          {/* Camera hint badge on editable md/lg avatars */}
          {showEditHint && (size === 'md' || size === 'lg') && (
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 w-7 h-7 rounded-full bg-accent text-white border-2 border-white shadow-sm flex items-center justify-center group-hover:bg-accent-hover transition-colors"
            >
              <Camera className="w-3.5 h-3.5" />
            </span>
          )}
        </div>

        {/* Tiny top-badge dot for xs Header avatar */}
        {size === 'xs' && topCornerBadge && (
          <span
            aria-hidden="true"
            title={topCornerBadge.title}
            className="absolute -bottom-0.5 -left-1 z-20 flex items-center justify-center rounded-full border border-white shadow-xs select-none"
            style={{
              width: dims.badgeSize,
              height: dims.badgeSize,
              backgroundColor: topCornerBadge.bgHex,
              fontSize: dims.badgeText,
              lineHeight: 1,
            }}
          >
            {topCornerBadge.symbol}
          </span>
        )}

        {/* Orbiting / Surrounding Badges for sm / md / lg */}
        {badgeNodes.map(({ badge, x, y }) => (
          <div
            key={badge.id}
            title={badge.unlocked ? `${badge.title} — ${badge.description}` : `قيد الفتح: ${badge.title}`}
            className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center border-2 shadow-sm select-none transition-transform ${
              badge.unlocked ? 'hover:scale-125' : 'opacity-40 grayscale border-dashed'
            }`}
            style={{
              left: x,
              top: y,
              width: dims.badgeSize,
              height: dims.badgeSize,
              backgroundColor: badge.unlocked ? badge.bgHex : '#F1F5F9',
              borderColor: badge.unlocked ? badge.ringHex : '#94A3B8',
              fontSize: dims.badgeText,
              lineHeight: 1,
            }}
          >
            <span aria-hidden="true">{badge.symbol}</span>
          </div>
        ))}
      </div>

      {/* Optional Curved Honor Ribbon under lg/md avatar */}
      {showNameRibbon && (
        <div className="relative z-20 -mt-3 max-w-full px-4 py-1.5 rounded-full bg-gradient-to-l from-[#15489E] via-accent to-[#15489E] text-white shadow-md border-2 border-amber-300/90 text-center">
          <p className="font-display text-xs sm:text-sm font-extrabold leading-tight truncate max-w-[200px]">
            {studentName}
          </p>
          <p className="text-[10px] font-semibold text-amber-200 leading-tight truncate max-w-[200px]">
            {displayTitle} · {rankTier.label}
          </p>
        </div>
      )}
    </Wrapper>
  );
}

/**
 * Compact inline strip of earned badges + rank label sitting right next to a student's name.
 */
export function StudentNameBadgesInline({
  snapshot,
  maxBadges = 3,
  showCount = true,
  className = '',
}: {
  snapshot: StudentShowcaseSnapshot;
  maxBadges?: number;
  showCount?: boolean;
  className?: string;
}) {
  const { featuredBadges, unlockedBadges } = snapshot;
  const shown = featuredBadges.slice(0, maxBadges);
  if (shown.length === 0 && !showCount) return null;

  return (
    <span className={`inline-flex items-center gap-0.5 align-middle shrink-0 ${className}`}>
      {shown.map((b) => (
        <span
          key={b.id}
          title={b.title}
          className="inline-flex items-center justify-center w-5 h-5 rounded-full border border-white shadow-2xs text-[11px] leading-none select-none"
          style={{ backgroundColor: b.bgHex }}
          aria-hidden="true"
        >
          {b.symbol}
        </span>
      ))}
      {showCount && unlockedBadges.length > shown.length && (
        <span className="inline-flex items-center justify-center px-1.5 h-5 rounded-full bg-gold-soft border border-gold/30 text-gold text-[10px] font-extrabold tabular-nums">
          +{unlockedBadges.length - shown.length}
        </span>
      )}
    </span>
  );
}
