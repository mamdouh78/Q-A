export type GameArtworkId =
  | 'speed'
  | 'duel'
  | 'ladder'
  | 'wheel'
  | 'memory'
  | 'dictionary'
  | 'dictation'
  | 'scramble'
  | 'stories'
  | 'order'
  | 'board'
  | 'math'
  | 'clock'
  | 'units'
  | 'spot'
  | 'lab'
  | 'treasure'
  | 'examnight'
  | 'mistakes'
  | 'timer'
  | 'tables'
  | 'grammar'
  | 'smartdict'
  | 'egyptmap'
  | 'selfcheck'
  | 'habits'
  | 'sciencelab'
  | 'speedread'
  | 'flashcards'
  | 'geometry'
  | 'rewards'
  | 'timeline'
  | 'memorize'
  | 'phonics'
  | 'tournament';

export const GAME_STAGE_STYLES: Record<GameArtworkId, string> = {
  speed: 'from-sky-100 via-blue-50 to-indigo-100 border-blue-200/80',
  duel: 'from-rose-100 via-pink-50 to-amber-100 border-rose-200/80',
  ladder: 'from-indigo-100 via-sky-50 to-emerald-100 border-indigo-200/80',
  wheel: 'from-amber-100 via-yellow-50 to-orange-100 border-amber-200/80',
  memory: 'from-purple-100 via-fuchsia-50 to-pink-100 border-purple-200/80',
  dictionary: 'from-cyan-100 via-sky-50 to-blue-100 border-sky-200/80',
  dictation: 'from-teal-100 via-emerald-50 to-cyan-100 border-teal-200/80',
  scramble: 'from-violet-100 via-purple-50 to-amber-100 border-purple-200/80',
  stories: 'from-emerald-100 via-teal-50 to-sky-100 border-emerald-200/80',
  order: 'from-cyan-100 via-blue-50 to-teal-100 border-cyan-200/80',
  board: 'from-blue-100 via-indigo-50 to-sky-100 border-blue-200/80',
  math: 'from-amber-100 via-orange-50 to-yellow-100 border-amber-200/80',
  clock: 'from-sky-100 via-cyan-50 to-indigo-100 border-sky-200/80',
  units: 'from-emerald-100 via-lime-50 to-teal-100 border-emerald-200/80',
  spot: 'from-orange-100 via-amber-50 to-rose-100 border-orange-200/80',
  lab: 'from-indigo-100 via-violet-50 to-blue-100 border-indigo-200/80',
  treasure: 'from-yellow-100 via-amber-50 to-orange-100 border-amber-300/80',
  examnight: 'from-indigo-100 via-amber-50 to-yellow-100 border-amber-200/80',
  mistakes: 'from-rose-100 via-orange-50 to-emerald-100 border-rose-200/80',
  timer: 'from-rose-100 via-amber-50 to-sky-100 border-rose-200/80',
  tables: 'from-amber-100 via-yellow-50 to-emerald-100 border-amber-200/80',
  grammar: 'from-indigo-100 via-blue-50 to-cyan-100 border-indigo-200/80',
  smartdict: 'from-teal-100 via-cyan-50 to-emerald-100 border-teal-200/80',
  egyptmap: 'from-sky-100 via-amber-50 to-emerald-100 border-sky-200/80',
  selfcheck: 'from-violet-100 via-indigo-50 to-amber-100 border-violet-200/80',
  habits: 'from-emerald-100 via-teal-50 to-amber-100 border-emerald-200/80',
  sciencelab: 'from-cyan-100 via-emerald-50 to-sky-100 border-emerald-200/80',
  speedread: 'from-sky-100 via-blue-50 to-cyan-100 border-sky-200/80',
  flashcards: 'from-purple-100 via-violet-50 to-indigo-100 border-purple-200/80',
  geometry: 'from-blue-100 via-sky-50 to-teal-100 border-blue-200/80',
  rewards: 'from-rose-100 via-amber-50 to-pink-100 border-rose-200/80',
  timeline: 'from-amber-100 via-orange-50 to-yellow-100 border-amber-200/80',
  memorize: 'from-emerald-100 via-teal-50 to-cyan-100 border-teal-200/80',
  phonics: 'from-purple-100 via-indigo-50 to-sky-100 border-indigo-200/80',
  tournament: 'from-orange-100 via-amber-50 to-rose-100 border-orange-200/80',
};

interface GameArtworkProps {
  id: GameArtworkId;
  className?: string;
}

export function GameArtwork({ id, className = 'w-16 h-16 sm:w-20 sm:h-20' }: GameArtworkProps) {
  switch (id) {
    case 'speed':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="ga-speed-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FF7A59" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          {/* Decorative stars & speed lines */}
          <circle cx="15" cy="22" r="3" fill="#FBBF24" />
          <circle cx="66" cy="24" r="2.5" fill="#38BDF8" />
          <path d="M16 56 L24 48 M64 56 L56 48" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          {/* Rocket flame */}
          <path d="M33 58 C33 70, 40 75, 40 75 C40 75, 47 70, 47 58 Z" fill="#F59E0B" />
          <path d="M36 58 C36 66, 40 69, 40 69 C40 69, 44 66, 44 58 Z" fill="#FEF08A" />
          {/* Rocket fins */}
          <path d="M27 44 L18 57 L29 55 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M53 44 L62 57 L51 55 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Rocket hull */}
          <path
            d="M40 10 C51 20, 54 38, 50 56 L30 56 C26 38, 29 20, 40 10 Z"
            fill="url(#ga-speed-body)"
            stroke="#9F1239"
            strokeWidth="2"
          />
          {/* Nose tip */}
          <path d="M40 10 C45 15, 48 20, 49 24 L31 24 C32 20, 35 15, 40 10 Z" fill="#FACC15" />
          {/* Cute window */}
          <circle cx="40" cy="36" r="8" fill="#E0F2FE" stroke="#1E40AF" strokeWidth="2.5" />
          <circle cx="37.5" cy="33.5" r="2.2" fill="#FFFFFF" />
          {/* Bolt badge */}
          <path d="M62 10 L57 18 H62 L59 25 L67 16 H62 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      );

    case 'duel':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Left Gold Trophy */}
          <path d="M12 24 H32 V36 C32 43, 27 47, 22 47 C17 47, 12 43, 12 36 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <path d="M12 27 C7 27, 7 35, 12 35" fill="none" stroke="#B45309" strokeWidth="2" />
          <path d="M32 27 C37 27, 37 35, 32 35" fill="none" stroke="#B45309" strokeWidth="2" />
          <rect x="20" y="47" width="4" height="8" fill="#D97706" />
          <rect x="14" y="55" width="16" height="5" rx="2" fill="#B45309" />
          {/* Right Blue Trophy */}
          <path d="M48 24 H68 V36 C68 43, 63 47, 58 47 C53 47, 48 43, 48 36 Z" fill="#38BDF8" stroke="#1D4ED8" strokeWidth="2" />
          <path d="M48 27 C43 27, 43 35, 48 35" fill="none" stroke="#1D4ED8" strokeWidth="2" />
          <path d="M68 27 C73 27, 73 35, 68 35" fill="none" stroke="#1D4ED8" strokeWidth="2" />
          <rect x="56" y="47" width="4" height="8" fill="#2563EB" />
          <rect x="50" y="55" width="16" height="5" rx="2" fill="#1D4ED8" />
          {/* Center Spark / VS */}
          <circle cx="40" cy="36" r="11" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M42 29 L36 37 H41 L38 43 L45 35 H40 Z" fill="#FEF08A" />
          {/* Floating stars */}
          <path d="M40 12 L42 16 L46 16 L43 19 L44 23 L40 20.5 L36 23 L37 19 L34 16 L38 16 Z" fill="#F59E0B" />
        </svg>
      );

    case 'ladder':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Fluffy clouds */}
          <path d="M12 28 C12 23, 19 22, 22 25 C25 22, 31 24, 30 29 Z" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          <path d="M50 22 C50 17, 57 16, 60 19 C63 16, 69 18, 68 23 Z" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.5" />
          {/* Golden flag at summit */}
          <line x1="53" y1="12" x2="53" y2="36" stroke="#1E3A8A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M53 13 L69 18 L53 24 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Tilted wooden/colorful ladder */}
          <line x1="23" y1="68" x2="37" y2="18" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="43" y1="68" x2="57" y2="18" stroke="#92400E" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="26" y1="59" x2="45" y2="59" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
          <line x1="29" y1="48" x2="48" y2="48" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <line x1="32" y1="37" x2="51" y2="37" stroke="#34D399" strokeWidth="4" strokeLinecap="round" />
          <line x1="35" y1="26" x2="54" y2="26" stroke="#F472B6" strokeWidth="4" strokeLinecap="round" />
          {/* Shining star */}
          <path d="M21 15 L23 19 L27 19.5 L24 22.5 L25 26.5 L21 24.5 L17 26.5 L18 22.5 L15 19.5 L19 19 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="1" />
        </svg>
      );

    case 'wheel':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Stand */}
          <path d="M32 68 L40 52 L48 68 Z" fill="#475569" />
          <rect x="26" y="66" width="28" height="5" rx="2.5" fill="#1E293B" />
          {/* Wheel outer rim */}
          <circle cx="40" cy="40" r="26" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
          {/* 6 colorful slices */}
          <path d="M40 40 L40 16 A24 24 0 0 1 60.8 28 Z" fill="#F43F5E" />
          <path d="M40 40 L60.8 28 A24 24 0 0 1 60.8 52 Z" fill="#FBBF24" />
          <path d="M40 40 L60.8 52 A24 24 0 0 1 40 64 Z" fill="#10B981" />
          <path d="M40 40 L40 64 A24 24 0 0 1 19.2 52 Z" fill="#0EA5E9" />
          <path d="M40 40 L19.2 52 A24 24 0 0 1 19.2 28 Z" fill="#8B5CF6" />
          <path d="M40 40 L19.2 28 A24 24 0 0 1 40 16 Z" fill="#FB923C" />
          {/* Center button */}
          <circle cx="40" cy="40" r="7" fill="#FEF08A" stroke="#B45309" strokeWidth="2.5" />
          {/* Top pointer */}
          <path d="M34 8 H46 L40 20 Z" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );

    case 'memory':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Back purple card */}
          <g transform="rotate(-10 29 41)">
            <rect x="13" y="18" width="32" height="44" rx="7" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="2.5" />
            <rect x="18" y="23" width="22" height="34" rx="4" fill="#A78BFA" />
            <circle cx="29" cy="40" r="7" fill="#FDE047" />
            <circle cx="26.5" cy="38.5" r="1.2" fill="#5B21B6" />
            <circle cx="31.5" cy="38.5" r="1.2" fill="#5B21B6" />
            <path d="M26.5 42 C28 43.8, 30 43.8, 31.5 42" fill="none" stroke="#5B21B6" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          {/* Front bright teal/white card */}
          <g transform="rotate(9 51 42)">
            <rect x="35" y="20" width="32" height="44" rx="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
            <path
              d="M51 30 L54 36.5 L61 37.5 L56 42.3 L57.2 49.3 L51 46 L44.8 49.3 L46 42.3 L41 37.5 L48 36.5 Z"
              fill="#FBBF24"
              stroke="#D97706"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="48.5" cy="40" r="1.1" fill="#92400E" />
            <circle cx="53.5" cy="40" r="1.1" fill="#92400E" />
            <path d="M49 43 C50.5 44.5, 51.5 44.5, 53 43" fill="none" stroke="#92400E" strokeWidth="1.3" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'dictionary':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Open book */}
          <path d="M12 22 C24 18, 36 22, 40 26 L40 62 C35 58, 23 55, 12 58 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M68 22 C56 18, 44 22, 40 26 L40 62 C45 58, 57 55, 68 58 Z" fill="#F0F9FF" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Spine accent */}
          <line x1="40" y1="26" x2="40" y2="62" stroke="#0369A1" strokeWidth="2.5" />
          {/* Letters A and أ */}
          <text x="26" y="46" textAnchor="middle" fontSize="18" fontWeight="900" fill="#15489E">أ</text>
          <text x="54" y="46" textAnchor="middle" fontSize="17" fontWeight="900" fill="#0EA5E9">A</text>
          {/* Sound waves */}
          <circle cx="40" cy="14" r="5" fill="#F59E0B" />
          <path d="M31 12 C28 14, 28 17, 31 19" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M49 12 C52 14, 52 17, 49 19" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'dictation':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Sound waves */}
          <path d="M18 28 C14 33, 14 41, 18 46" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
          <path d="M62 28 C66 33, 66 41, 62 46" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
          {/* Mic head */}
          <rect x="29" y="13" width="22" height="32" rx="11" fill="#0D9488" stroke="#115E59" strokeWidth="2.5" />
          {/* Mic grille */}
          <line x1="34" y1="22" x2="46" y2="22" stroke="#CCFBF1" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="34" y1="28" x2="46" y2="28" stroke="#CCFBF1" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="34" y1="34" x2="46" y2="34" stroke="#CCFBF1" strokeWidth="2.2" strokeLinecap="round" />
          {/* Mic cradle */}
          <path d="M23 34 C23 47, 30 52, 40 52 C50 52, 57 47, 57 34" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="52" x2="40" y2="63" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="28" y="62" width="24" height="5" rx="2.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          {/* Floating note */}
          <circle cx="65" cy="18" r="3" fill="#F43F5E" />
          <circle cx="16" cy="18" r="2.5" fill="#FBBF24" />
        </svg>
      );

    case 'scramble':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Block 1: Coral */}
          <g transform="rotate(-12 24 44)">
            <rect x="11" y="30" width="26" height="26" rx="6" fill="#FB7185" stroke="#BE123C" strokeWidth="2.2" />
            <text x="24" y="49" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">ب</text>
          </g>
          {/* Block 2: Sky Blue */}
          <g transform="rotate(10 55 44)">
            <rect x="42" y="30" width="26" height="26" rx="6" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.2" />
            <text x="55" y="49" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">A</text>
          </g>
          {/* Center Top Block: Sunny Amber */}
          <rect x="27" y="14" width="26" height="26" rx="6" fill="#FBBF24" stroke="#B45309" strokeWidth="2.2" />
          <text x="40" y="33" textAnchor="middle" fontSize="17" fontWeight="900" fill="#78350F">أ</text>
          {/* Sparkle */}
          <circle cx="17" cy="19" r="2.5" fill="#A855F7" />
          <circle cx="65" cy="20" r="2.5" fill="#10B981" />
        </svg>
      );

    case 'stories':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Moon & stars */}
          <path d="M56 12 C50 12, 46 17, 47 23 C48 28, 53 31, 59 29 C54 28, 52 24, 52 20 C52 16, 54 13, 56 12 Z" fill="#FBBF24" />
          <circle cx="24" cy="18" r="2.5" fill="#FBBF24" />
          <circle cx="38" cy="14" r="2" fill="#38BDF8" />
          {/* Open fairytale storybook */}
          <path d="M10 34 C22 29, 34 32, 40 37 L40 65 C34 61, 22 59, 10 62 Z" fill="#ECFDF5" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M70 34 C58 29, 46 32, 40 37 L40 65 C46 61, 58 59, 70 62 Z" fill="#FFFFFF" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" />
          {/* Little tree/castle inside book */}
          <path d="M25 38 L19 49 H31 Z" fill="#10B981" />
          <rect x="23.5" y="49" width="3" height="5" fill="#92400E" />
          {/* Story lines */}
          <line x1="47" y1="42" x2="62" y2="40" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
          <line x1="47" y1="49" x2="62" y2="47" stroke="#6EE7B7" strokeWidth="3" strokeLinecap="round" />
          <line x1="47" y1="56" x2="57" y2="54" stroke="#A7F3D0" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'order':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Colorful train/ordered blocks 1 - 2 - 3 */}
          <rect x="10" y="34" width="18" height="22" rx="4" fill="#F43F5E" stroke="#9F1239" strokeWidth="2" />
          <rect x="31" y="28" width="18" height="28" rx="4" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
          <rect x="52" y="22" width="18" height="34" rx="4" fill="#06B6D4" stroke="#0E7490" strokeWidth="2" />
          {/* Connecting bars */}
          <line x1="28" y1="45" x2="31" y2="45" stroke="#334155" strokeWidth="3" />
          <line x1="49" y1="45" x2="52" y2="45" stroke="#334155" strokeWidth="3" />
          {/* Numbers */}
          <text x="19" y="49" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">١</text>
          <text x="40" y="46" textAnchor="middle" fontSize="14" fontWeight="900" fill="#78350F">٢</text>
          <text x="61" y="43" textAnchor="middle" fontSize="14" fontWeight="900" fill="#FFFFFF">٣</text>
          {/* Wheels */}
          <circle cx="19" cy="59" r="4" fill="#334155" />
          <circle cx="40" cy="59" r="4" fill="#334155" />
          <circle cx="61" cy="59" r="4" fill="#334155" />
          {/* Check arrow */}
          <path d="M16 20 L38 14 L34 11 M38 14 L35 18" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'board':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Easel legs */}
          <line x1="28" y1="54" x2="21" y2="69" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="52" y1="54" x2="59" y2="69" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          {/* Green chalkboard */}
          <rect x="13" y="16" width="54" height="39" rx="6" fill="#065F46" stroke="#D97706" strokeWidth="3.5" />
          {/* Chalk doodle / wavy star */}
          <path d="M23 36 C28 24, 36 24, 41 35 C46 44, 53 38, 56 29" fill="none" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
          <circle cx="57" cy="27" r="3" fill="#38BDF8" />
          {/* Crayon/Pencil */}
          <g transform="rotate(-35 55 54)">
            <rect x="49" y="42" width="9" height="24" rx="2" fill="#F43F5E" stroke="#9F1239" strokeWidth="1.5" />
            <path d="M49 42 L53.5 34 L58 42 Z" fill="#FDE68A" stroke="#9F1239" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'math':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Four colorful math tiles */}
          <rect x="13" y="14" width="25" height="25" rx="6" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="42" y="14" width="25" height="25" rx="6" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" />
          <rect x="13" y="43" width="25" height="25" rx="6" fill="#10B981" stroke="#047857" strokeWidth="2" />
          <rect x="42" y="43" width="25" height="25" rx="6" fill="#EC4899" stroke="#9D174D" strokeWidth="2" />
          {/* Math symbols */}
          <path d="M20 21 L31 32 M31 21 L20 32" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M49 26.5 H60 M54.5 21 V32" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M20 53 H31 M20 59 H31" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
          <text x="54.5" y="61" textAnchor="middle" fontSize="16" fontWeight="900" fill="#FFFFFF">١٢</text>
        </svg>
      );

    case 'clock':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Alarm ears */}
          <circle cx="20" cy="20" r="8" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <circle cx="60" cy="20" r="8" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          {/* Feet */}
          <line x1="25" y1="61" x2="19" y2="69" stroke="#1E40AF" strokeWidth="4" strokeLinecap="round" />
          <line x1="55" y1="61" x2="61" y2="69" stroke="#1E40AF" strokeWidth="4" strokeLinecap="round" />
          {/* Clock body */}
          <circle cx="40" cy="42" r="24" fill="#38BDF8" stroke="#1D4ED8" strokeWidth="3" />
          <circle cx="40" cy="42" r="19" fill="#FFFFFF" />
          {/* Rosy cheeks & smile */}
          <circle cx="31" cy="46" r="2.3" fill="#FDA4AF" />
          <circle cx="49" cy="46" r="2.3" fill="#FDA4AF" />
          <path d="M36 50 C38.5 52.5, 41.5 52.5, 44 50" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
          {/* Clock hands */}
          <line x1="40" y1="42" x2="40" y2="28" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="42" x2="51" y2="42" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="42" r="3" fill="#F59E0B" />
        </svg>
      );

    case 'units':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Colorful slanted ruler */}
          <g transform="rotate(-20 40 42)">
            <rect x="12" y="34" width="56" height="16" rx="4" fill="#FBBF24" stroke="#B45309" strokeWidth="2.2" />
            <line x1="20" y1="34" x2="20" y2="41" stroke="#78350F" strokeWidth="2" />
            <line x1="28" y1="34" x2="28" y2="43" stroke="#78350F" strokeWidth="2" />
            <line x1="36" y1="34" x2="36" y2="41" stroke="#78350F" strokeWidth="2" />
            <line x1="44" y1="34" x2="44" y2="43" stroke="#78350F" strokeWidth="2" />
            <line x1="52" y1="34" x2="52" y2="41" stroke="#78350F" strokeWidth="2" />
            <line x1="60" y1="34" x2="60" y2="43" stroke="#78350F" strokeWidth="2" />
          </g>
          {/* Weight / Beaker badge */}
          <path d="M24 54 L28 40 H38 L42 54 C42 60, 38 64, 33 64 C28 64, 24 60, 24 54 Z" fill="#10B981" stroke="#065F46" strokeWidth="2" />
          <text x="33" y="57" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">kg</text>
          {/* Measuring cup */}
          <rect x="49" y="42" width="16" height="22" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <rect x="51" y="51" width="12" height="11" rx="1.5" fill="#38BDF8" />
        </svg>
      );

    case 'spot':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Paper sheet */}
          <rect x="14" y="14" width="38" height="48" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2.5" />
          <line x1="22" y1="25" x2="42" y2="25" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="34" x2="38" y2="34" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="43" x2="44" y2="43" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          {/* Detective Magnifying glass */}
          <line x1="54" y1="50" x2="67" y2="63" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
          <circle cx="44" cy="40" r="15" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="3.5" />
          {/* Bright green checkmark spotted inside */}
          <path d="M37 40 L42 45 L51 35" fill="none" stroke="#10B981" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'lab':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Four vibrant interlocking puzzle pieces */}
          <rect x="15" y="15" width="23" height="23" rx="5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2" />
          <rect x="42" y="15" width="23" height="23" rx="5" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="15" y="42" width="23" height="23" rx="5" fill="#10B981" stroke="#047857" strokeWidth="2" />
          <rect x="42" y="42" width="23" height="23" rx="5" fill="#F43F5E" stroke="#BE123C" strokeWidth="2" />
          {/* Puzzle tabs */}
          <circle cx="40" cy="26.5" r="4.5" fill="#3B82F6" />
          <circle cx="26.5" cy="40" r="4.5" fill="#10B981" />
          <circle cx="53.5" cy="40" r="4.5" fill="#F59E0B" />
          <circle cx="40" cy="53.5" r="4.5" fill="#F43F5E" />
          {/* Map pin center sparkle */}
          <circle cx="40" cy="40" r="4" fill="#FFFFFF" />
        </svg>
      );

    case 'treasure':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Chest lid open */}
          <path d="M16 32 C16 20, 64 20, 64 32 Z" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
          <rect x="24" y="21" width="6" height="11" fill="#FBBF24" />
          <rect x="50" y="21" width="6" height="11" fill="#FBBF24" />
          {/* Glowing treasure gems & stars */}
          <circle cx="29" cy="33" r="5.5" fill="#FDE047" stroke="#D97706" strokeWidth="1.5" />
          <circle cx="40" cy="30" r="6.5" fill="#FBBF24" stroke="#B45309" strokeWidth="1.5" />
          <polygon points="52,25 58,31 52,37 46,31" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
          {/* Chest base */}
          <rect x="14" y="34" width="52" height="30" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="2.5" />
          <rect x="14" y="34" width="52" height="6" rx="2" fill="#FBBF24" stroke="#78350F" strokeWidth="1.5" />
          {/* Lock plate */}
          <rect x="34" y="38" width="12" height="14" rx="3" fill="#FEF08A" stroke="#92400E" strokeWidth="2" />
          <circle cx="40" cy="44" r="2.2" fill="#78350F" />
          {/* Sparkles */}
          <path d="M16 14 L18 18 L22 18 L19 21 L20 25 L16 22.5 L12 25 L13 21 L10 18 L14 18 Z" fill="#FBBF24" />
          <path d="M64 14 L66 17 L69 17 L67 19.5 L67.5 23 L64 21 L60.5 23 L61 19.5 L59 17 L62 17 Z" fill="#F43F5E" />
        </svg>
      );

    case 'examnight':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Night crescent & stars */}
          <path d="M22 14 C16 14, 12 19, 13 25 C14 30, 19 33, 25 31 C20 30, 18 26, 18 22 C18 18, 20 15, 22 14 Z" fill="#FBBF24" />
          {/* Glowing study lamp */}
          <path d="M40 20 L56 14 L64 28 L44 33 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <path d="M56 26 L66 42 H44 Z" fill="#FEF08A" opacity="0.7" />
          <path d="M40 24 L31 38 L41 58" fill="none" stroke="#1E3A8A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="28" y="58" width="24" height="5" rx="2.5" fill="#1E40AF" />
          {/* A+ Notebook */}
          <rect x="16" y="39" width="26" height="26" rx="5" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2.2" />
          <text x="29" y="56" textAnchor="middle" fontSize="14" fontWeight="900" fill="#10B981">A+</text>
        </svg>
      );

    case 'mistakes':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Notebook */}
          <rect x="16" y="14" width="42" height="52" rx="6" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.5" />
          {/* Spiral rings */}
          <circle cx="16" cy="24" r="2.5" fill="#F43F5E" />
          <circle cx="16" cy="34" r="2.5" fill="#F43F5E" />
          <circle cx="16" cy="44" r="2.5" fill="#F43F5E" />
          <circle cx="16" cy="54" r="2.5" fill="#F43F5E" />
          {/* Lines & Fix Checkmark */}
          <line x1="25" y1="26" x2="49" y2="26" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 42 L33 49 L48 34" fill="none" stroke="#10B981" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Cute Pink/Blue Eraser */}
          <g transform="rotate(-25 56 54)">
            <rect x="44" y="47" width="24" height="14" rx="3" fill="#FB7185" stroke="#9F1239" strokeWidth="2" />
            <rect x="57" y="47" width="11" height="14" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'timer':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          {/* Mint leaves on tomato timer */}
          <path d="M40 20 C35 12, 26 14, 29 21 C33 23, 37 22, 40 20 Z" fill="#10B981" stroke="#047857" strokeWidth="1.5" />
          <path d="M40 20 C45 12, 54 14, 51 21 C47 23, 43 22, 40 20 Z" fill="#34D399" stroke="#047857" strokeWidth="1.5" />
          {/* Tomato body */}
          <circle cx="40" cy="44" r="23" fill="#F43F5E" stroke="#BE123C" strokeWidth="2.5" />
          {/* Inner dial */}
          <circle cx="40" cy="45" r="14" fill="#FFFFFF" />
          <path d="M40 45 L40 35" stroke="#E11D48" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 45 L48 49" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="45" r="2.5" fill="#F59E0B" />
          {/* Shine */}
          <circle cx="27" cy="31" r="3" fill="#FDA4AF" />
        </svg>
      );

    case 'tables':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="14" width="52" height="52" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
          <line x1="31" y1="14" x2="31" y2="66" stroke="#F59E0B" strokeWidth="2" />
          <line x1="49" y1="14" x2="49" y2="66" stroke="#F59E0B" strokeWidth="2" />
          <line x1="14" y1="31" x2="66" y2="31" stroke="#F59E0B" strokeWidth="2" />
          <line x1="14" y1="49" x2="66" y2="49" stroke="#F59E0B" strokeWidth="2" />
          <circle cx="22.5" cy="22.5" r="4" fill="#15489E" />
          <circle cx="40" cy="40" r="4" fill="#10B981" />
          <circle cx="57.5" cy="57.5" r="4" fill="#E11D48" />
          <text x="40" y="27" textAnchor="middle" fill="#B45309" fontSize="13" fontWeight="900">×</text>
        </svg>
      );

    case 'grammar':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="16" y="15" width="48" height="50" rx="8" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" />
          <rect x="16" y="15" width="12" height="50" rx="4" fill="#2563EB" />
          <line x1="35" y1="28" x2="56" y2="28" stroke="#15489E" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="35" y1="39" x2="52" y2="39" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          <line x1="35" y1="50" x2="48" y2="50" stroke="#93C5FD" strokeWidth="3" strokeLinecap="round" />
          <circle cx="58" cy="54" r="10" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M53.5 54 L56.5 57 L62.5 51" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'smartdict':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="22" width="38" height="40" rx="8" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.5" />
          <line x1="22" y1="34" x2="44" y2="34" stroke="#0D9488" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="45" x2="38" y2="45" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" />
          <circle cx="55" cy="30" r="13" fill="#15489E" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M49 30 H54 L59 24 V36 L54 30" fill="#FFFFFF" />
          <path d="M62 27 C64 29, 64 31, 62 33" fill="none" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'egyptmap':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="12" y="14" width="56" height="52" rx="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
          <path d="M22 22 H52 L58 58 H22 Z" fill="#FDE68A" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <path d="M33 22 L45 22 L39 32 Z" fill="#4ADE80" />
          <path d="M39 32 Q38 44 42 57" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
          <circle cx="40" cy="32" r="5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case 'selfcheck':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <circle cx="40" cy="34" r="19" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2.5" />
          <path d="M33 53 H47 V60 C47 63, 44 65, 40 65 C36 65, 33 63, 33 60 Z" fill="#94A3B8" stroke="#475569" strokeWidth="2" />
          <path d="M32 34 L38 40 L49 27" fill="none" stroke="#15803D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="40" y1="8" x2="40" y2="12" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <line x1="15" y1="34" x2="11" y2="34" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <line x1="65" y1="34" x2="69" y2="34" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'habits':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M46 16 A22 22 0 1 0 64 52 A17 17 0 1 1 46 16 Z" fill="#10B981" stroke="#047857" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M52 24 L54 29 L59 29 L55 32 L56.5 37 L52 34 L47.5 37 L49 32 L45 29 L50 29 Z" fill="#FBBF24" />
        </svg>
      );

    case 'sciencelab':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M32 16 H48 V28 L60 58 A6 6 0 0 1 54 66 H26 A6 6 0 0 1 20 58 L32 28 Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M25 48 H55 L58 58 A3 3 0 0 1 54 63 H26 A3 3 0 0 1 22 58 Z" fill="#10B981" />
          <circle cx="34" cy="54" r="3" fill="#FFFFFF" opacity="0.8" />
          <circle cx="44" cy="40" r="2.5" fill="#14B8A6" />
          <circle cx="38" cy="34" r="2" fill="#0D9488" />
        </svg>
      );

    case 'speedread':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M14 24 C26 18, 36 22, 40 28 C44 22, 54 18, 66 24 V58 C54 52, 44 56, 40 62 C36 56, 26 52, 14 58 Z" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="40" y1="28" x2="40" y2="62" stroke="#0284C7" strokeWidth="2" />
          <circle cx="58" cy="24" r="10" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
          <path d="M58 19 V24 L62 26" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'flashcards':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="24" width="44" height="36" rx="8" fill="#DDD6FE" stroke="#7C3AED" strokeWidth="2" transform="rotate(-7 36 42)" />
          <rect x="20" y="20" width="46" height="38" rx="8" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.5" />
          <line x1="29" y1="34" x2="56" y2="34" stroke="#7C3AED" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="29" y1="45" x2="49" y2="45" stroke="#A78BFA" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'geometry':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <polygon points="14,62 66,62 14,18" fill="#BFDBFE" stroke="#15489E" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="14" y="52" width="10" height="10" fill="none" stroke="#15489E" strokeWidth="2" />
          <circle cx="52" cy="28" r="11" fill="#34D399" stroke="#047857" strokeWidth="2" opacity="0.85" />
        </svg>
      );

    case 'rewards':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="18" y="34" width="44" height="32" rx="6" fill="#FB7185" stroke="#BE123C" strokeWidth="2.5" />
          <rect x="14" y="24" width="52" height="12" rx="4" fill="#F43F5E" stroke="#BE123C" strokeWidth="2.5" />
          <rect x="36" y="24" width="8" height="42" fill="#FDE047" />
          <path d="M40 24 C32 10, 20 14, 28 24 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
          <path d="M40 24 C48 10, 60 14, 52 24 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
        </svg>
      );

    case 'timeline':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <polygon points="12,56 32,24 52,56" fill="#FCD34D" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="36,56 52,32 68,56" fill="#F59E0B" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <line x1="12" y1="64" x2="68" y2="64" stroke="#15489E" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="24" cy="64" r="4" fill="#FFFFFF" stroke="#15489E" strokeWidth="2" />
          <circle cx="44" cy="64" r="4" fill="#FFFFFF" stroke="#15489E" strokeWidth="2" />
          <circle cx="62" cy="64" r="4" fill="#FFFFFF" stroke="#15489E" strokeWidth="2" />
        </svg>
      );

    case 'memorize':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M16 20 Q28 14 40 22 Q52 14 64 20 V58 Q52 52 40 60 Q28 52 16 58 Z" fill="#FFFFFF" stroke="#0F6A5B" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="40" y1="22" x2="40" y2="60" stroke="#0F6A5B" strokeWidth="2" />
          <circle cx="52" cy="36" r="5" fill="#FCD34D" opacity="0.85" />
          <path d="M24 32 H34 M24 40 H34 M46 46 H56" stroke="#0F6A5B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'phonics':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <rect x="14" y="18" width="52" height="44" rx="12" fill="#EDE9FE" stroke="#5B4B8A" strokeWidth="2.5" />
          <text x="40" y="47" textAnchor="middle" fontSize="22" fontWeight="800" fill="#5B4B8A" fontFamily="sans-serif">ABC</text>
          <path d="M26 66 L34 60 H46 L54 66" fill="#F59E0B" opacity="0.7" />
        </svg>
      );

    case 'tournament':
      return (
        <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
          <path d="M24 18 H56 V34 C56 46, 48 52, 40 52 C32 52, 24 46, 24 34 Z" fill="#FBBF24" stroke="#B45309" strokeWidth="2.5" />
          <rect x="36" y="52" width="8" height="10" fill="#D97706" />
          <rect x="26" y="62" width="28" height="7" rx="3" fill="#B45309" />
          <circle cx="16" cy="28" r="6" fill="#0F6A5B" />
          <circle cx="64" cy="28" r="6" fill="#DC6B2F" />
        </svg>
      );
  }
}
