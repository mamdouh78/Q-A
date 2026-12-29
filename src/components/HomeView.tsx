import {
  Download,
  Flame,
  Info,
  Plus,
  Search,
  Star,
  Users,
  X,
} from 'lucide-react';
import { type ComponentType, useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { usePWAInstall } from '../hooks/usePWA';
import { STAR_BANK_EVENT, getTotalAvailableStars } from '../lib/starBank';
import type { StudentShowcaseSnapshot } from '../lib/studentBadgeShowcase';
import type { GradeDefinition, StudentProfile, StudyQuestion, StudyTerm, TermFilter } from '../types';
import {
  DailyChallengeModal,
  isDailyChallengeDoneToday,
  loadDailyChallengeState,
} from './DailyChallengeModal';
import { DailyHabitsTrackerPanel } from './DailyHabitsTrackerPanel';
import type { ExamCenterTarget } from './ExamCenterView';
import { GAME_STAGE_STYLES, GameArtwork, type GameArtworkId } from './GameArtwork';
import { MidYearVacationHub } from './MidYearVacationHub';
import type { ProgressTab } from './ProgressView';
import { StudentBadgeHalo } from './StudentBadgeHalo';
import { VacationGrandChallengePanel } from './VacationGrandChallengePanel';
import { VacationStudyPlannerPanel } from './VacationStudyPlannerPanel';

interface HomeViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  masteredCount: number;
  selectedGradeId: string;
  selectedTerm: TermFilter;
  activeStudent: StudentProfile | null;
  showcaseSnapshot?: StudentShowcaseSnapshot | null;
  onOpenStudents: () => void;
  onOpenShowcase?: () => void;
  onSelectGradeAndStudy: (gradeId: string) => void;
  onChangeGrade: (gradeId: string) => void;
  onChangeTerm: (term: TermFilter) => void;
  onOpenGrades: () => void;
  onOpenStudyBook: () => void;
  onOpenVisualLibrary?: (gradeId?: string) => void;
  onOpenStudyBookTarget: (gradeId?: string, subjectId?: string, term?: StudyTerm) => void;
  onOpenExamCenterTarget: (gradeId?: string, term?: TermFilter) => void;
  onOpenExamTarget: (target: ExamCenterTarget, gradeId?: string, term?: TermFilter) => void;
  onOpenProgress: () => void;
  onOpenProgressTab?: (tab: ProgressTab) => void;
  onOpenExams: () => void;
  onOpenOfflineCenter: () => void;
  onOpenAddQuestion: () => void;
  onOpenAbout: () => void;
  onRecordAnswer?: (q: StudyQuestion, isCorrect: boolean) => void;
}

type LauncherCategory = 'all' | 'study' | 'games' | 'memorize_lang' | 'tools' | 'vacation';

interface LauncherIconItem {
  id: string;
  label: string;
  category: Exclude<LauncherCategory, 'all' | 'vacation'>;
  /** Real natural photograph path for featured hero tiles */
  photoSrc?: string;
  /** Joyful full-color illustrated SVG fallback/tile art */
  artworkId?: GameArtworkId;
  /** Fallback Lucide icon for utility tiles only */
  fallbackIcon?: ComponentType<{ className?: string }>;
  fallbackBg?: string;
  featured?: boolean;
  onClick: () => void;
}

function SafeLauncherPhoto({
  src,
  alt,
  artworkId,
}: {
  src: string;
  alt: string;
  artworkId?: GameArtworkId;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`w-full h-full flex items-center justify-center bg-gradient-to-br p-2 ${
          artworkId ? GAME_STAGE_STYLES[artworkId] : 'from-amber-100 to-sky-100'
        }`}
      >
        {artworkId ? (
          <GameArtwork id={artworkId} className="w-full h-full object-contain" />
        ) : (
          <Star className="w-8 h-8 text-gold fill-gold" aria-hidden="true" />
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

export function HomeView({
  grades,
  questions,
  masteredCount,
  selectedGradeId,
  activeStudent,
  showcaseSnapshot,
  onOpenStudents,
  onOpenShowcase,
  onSelectGradeAndStudy,
  onChangeGrade,
  onOpenGrades,
  onOpenStudyBook,
  onOpenVisualLibrary,
  onOpenStudyBookTarget,
  onOpenExamTarget,
  onOpenProgress,
  onOpenProgressTab,
  onOpenExams,
  onOpenOfflineCenter,
  onOpenAddQuestion,
  onOpenAbout,
  onRecordAnswer,
}: HomeViewProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [category, setCategory] = useState<LauncherCategory>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [dailyOpen, setDailyOpen] = useState(false);
  const [dailyRev, setDailyRev] = useState(0);
  const [starRev, setStarRev] = useState(0);

  useEffect(() => {
    const onStars = () => setStarRev((n) => n + 1);
    window.addEventListener(STAR_BANK_EVENT, onStars);
    return () => window.removeEventListener(STAR_BANK_EVENT, onStars);
  }, []);

  const activeGrade = grades.find((g) => g.id === selectedGradeId) || grades[3] || grades[0];
  const dailyState = loadDailyChallengeState(activeGrade.id, activeStudent?.id);
  const dailyDone = isDailyChallengeDoneToday(activeGrade.id, activeStudent?.id);
  void dailyRev;
  void starRev;
  const availableStars = getTotalAvailableStars(masteredCount, activeStudent?.id);

  const openAlbum = () => {
    if (onOpenProgressTab) onOpenProgressTab('album');
    else onOpenProgress();
  };

  const openVisual = () => {
    if (onOpenVisualLibrary) onOpenVisualLibrary(activeGrade.id);
    else onOpenStudyBook();
  };

  const icons: LauncherIconItem[] = useMemo(
    () => [
      // ====== 6 JOYFUL REAL-PHOTO FEATURED ICONS ======
      {
        id: 'visual',
        label: 'الملزمة المصوّرة',
        category: 'study',
        photoSrc: '/assets/icons/visual_booklet.jpg',
        artworkId: 'flashcards',
        featured: true,
        onClick: openVisual,
      },
      {
        id: 'studybook',
        label: 'ذاكرلي',
        category: 'study',
        photoSrc: '/assets/icons/study_books.jpg',
        artworkId: 'stories',
        featured: true,
        onClick: () => onOpenStudyBookTarget(activeGrade.id, 'all'),
      },
      {
        id: 'memorize',
        label: 'مساعد الحفظ',
        category: 'memorize_lang',
        photoSrc: '/assets/icons/quran_stand.jpg',
        artworkId: 'memorize',
        featured: true,
        onClick: () => onOpenExamTarget({ tab: 'memorize', openHub: false }, activeGrade.id),
      },
      {
        id: 'tournament',
        label: 'بطولة الفرق',
        category: 'games',
        photoSrc: '/assets/icons/trophy_team.jpg',
        artworkId: 'tournament',
        featured: true,
        onClick: () => onOpenExamTarget({ tab: 'tournament', openHub: false }, activeGrade.id),
      },
      {
        id: 'phonics',
        label: 'الصوتيات والأفعال',
        category: 'memorize_lang',
        photoSrc: '/assets/icons/english_globe.jpg',
        artworkId: 'phonics',
        featured: true,
        onClick: () => onOpenExamTarget({ tab: 'phonics', openHub: false }, activeGrade.id),
      },
      {
        id: 'sciencelab',
        label: 'مختبر العلوم',
        category: 'games',
        photoSrc: '/assets/icons/science_lab.jpg',
        artworkId: 'sciencelab',
        featured: true,
        onClick: () => onOpenExamTarget({ tab: 'sciencelab', openHub: false }, activeGrade.id),
      },

      // ====== CHEERFUL FULL-COLOR ILLUSTRATED TILES ======
      {
        id: 'bank',
        label: 'بنك الأسئلة',
        category: 'study',
        artworkId: 'lab',
        onClick: () => onSelectGradeAndStudy(activeGrade.id),
      },
      {
        id: 'midyear',
        label: 'نصف العام',
        category: 'study',
        artworkId: 'selfcheck',
        onClick: () => onOpenExamTarget({ tab: 'midyear', openHub: false }, activeGrade.id),
      },
      {
        id: 'ministry',
        label: 'نماذج الوزارة',
        category: 'study',
        artworkId: 'order',
        onClick: () => onOpenExamTarget({ tab: 'ministry', openHub: false }, activeGrade.id),
      },
      {
        id: 'examnight',
        label: 'ليلة الامتحان',
        category: 'study',
        artworkId: 'examnight',
        onClick: () => onOpenExamTarget({ tab: 'examnight', openHub: false }, activeGrade.id),
      },
      {
        id: 'dictionary',
        label: 'القاموس الناطق',
        category: 'memorize_lang',
        artworkId: 'dictionary',
        onClick: () => onOpenExamTarget({ tab: 'dictionary', openHub: false }, activeGrade.id),
      },
      {
        id: 'grammar',
        label: 'القواعد والإعراب',
        category: 'memorize_lang',
        artworkId: 'grammar',
        onClick: () => onOpenExamTarget({ tab: 'grammar', openHub: false }, activeGrade.id),
      },
      {
        id: 'board',
        label: 'الخط والتنقيط',
        category: 'memorize_lang',
        artworkId: 'board',
        onClick: () => onOpenExamTarget({ tab: 'board', openHub: false }, activeGrade.id),
      },
      {
        id: 'stories',
        label: 'القصص',
        category: 'memorize_lang',
        artworkId: 'stories',
        onClick: () => onOpenExamTarget({ tab: 'stories', openHub: false }, activeGrade.id),
      },
      {
        id: 'gameshub',
        label: 'كل الألعاب (٣٥)',
        category: 'games',
        artworkId: 'speed',
        onClick: () => onOpenExamTarget({ tab: 'speed', openHub: true }, activeGrade.id),
      },
      {
        id: 'tables',
        label: 'جدول الضرب',
        category: 'games',
        artworkId: 'tables',
        onClick: () => onOpenExamTarget({ tab: 'tables', openHub: false }, activeGrade.id),
      },
      {
        id: 'clock',
        label: 'الساعة الذكية',
        category: 'games',
        artworkId: 'clock',
        onClick: () => onOpenExamTarget({ tab: 'clock', openHub: false }, activeGrade.id),
      },
      {
        id: 'geometry',
        label: 'مختبر الهندسة',
        category: 'games',
        artworkId: 'geometry',
        onClick: () => onOpenExamTarget({ tab: 'geometry', openHub: false }, activeGrade.id),
      },
      {
        id: 'egyptmap',
        label: 'خريطة مصر',
        category: 'games',
        artworkId: 'egyptmap',
        onClick: () => onOpenExamTarget({ tab: 'egyptmap', openHub: false }, activeGrade.id),
      },
      {
        id: 'timeline',
        label: 'الخط الزمني',
        category: 'games',
        artworkId: 'timeline',
        onClick: () => onOpenExamTarget({ tab: 'timeline', openHub: false }, activeGrade.id),
      },
      {
        id: 'album',
        label: 'ألبوم الشهادات',
        category: 'tools',
        artworkId: 'treasure',
        onClick: openAlbum,
      },
      {
        id: 'progress',
        label: 'التقدم والدرجات',
        category: 'tools',
        artworkId: 'ladder',
        onClick: onOpenProgress,
      },
      {
        id: 'habits',
        label: 'الصلاة والعادات',
        category: 'tools',
        artworkId: 'habits',
        onClick: () => onOpenExamTarget({ tab: 'habits', openHub: false }, activeGrade.id),
      },
      {
        id: 'rewards',
        label: 'متجر المكافآت',
        category: 'tools',
        artworkId: 'rewards',
        onClick: () => onOpenExamTarget({ tab: 'rewards', openHub: false }, activeGrade.id),
      },
      {
        id: 'mistakes',
        label: 'دفتر الأخطاء',
        category: 'tools',
        artworkId: 'mistakes',
        onClick: () => onOpenExamTarget({ tab: 'mistakes', openHub: false }, activeGrade.id),
      },
      {
        id: 'students',
        label: 'الأبناء والأوسمة',
        category: 'tools',
        artworkId: 'duel',
        onClick: onOpenStudents,
      },
      {
        id: 'grades',
        label: 'كل الصفوف',
        category: 'tools',
        artworkId: 'flashcards',
        onClick: onOpenGrades,
      },
      {
        id: 'offline',
        label: 'الأوفلاين والحفظ',
        category: 'tools',
        fallbackIcon: Download,
        fallbackBg: 'from-sky-100 via-cyan-50 to-emerald-100 border-sky-200/80 text-sky-700',
        onClick: onOpenOfflineCenter,
      },
      {
        id: 'addq',
        label: 'إضافة سؤال',
        category: 'tools',
        fallbackIcon: Plus,
        fallbackBg: 'from-emerald-100 via-teal-50 to-sky-100 border-teal-200/80 text-teal-700',
        onClick: onOpenAddQuestion,
      },
      {
        id: 'about',
        label: 'عن التطبيق',
        category: 'tools',
        fallbackIcon: Info,
        fallbackBg: 'from-amber-50 via-yellow-50 to-orange-100 border-amber-200/80 text-amber-800',
        onClick: onOpenAbout,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeGrade.id, onOpenProgress, onOpenProgressTab, onOpenStudyBookTarget, onOpenExamTarget, onOpenVisualLibrary],
  );

  const visibleIcons = useMemo(() => {
    const q = query.trim().toLowerCase();
    return icons.filter((item) => {
      if (category !== 'all' && category !== 'vacation' && item.category !== category) {
        return false;
      }
      if (q && !item.label.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [icons, category, query]);

  const showFeaturedPhotoRow = category === 'all' && !query.trim();
  const featuredItems = showFeaturedPhotoRow ? visibleIcons.filter((i) => i.featured) : [];
  const gridItems = showFeaturedPhotoRow ? visibleIcons.filter((i) => !i.featured) : visibleIcons;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
      {/* Compact Slim Top Identity Strip */}
      <section className="flex flex-wrap items-center justify-between gap-2.5 bg-surface border border-border-hairline rounded-2xl px-3 sm:px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {activeStudent && showcaseSnapshot ? (
            <StudentBadgeHalo
              studentName={activeStudent.name}
              snapshot={showcaseSnapshot}
              size="sm"
              showEditHint={Boolean(onOpenShowcase)}
              onClick={onOpenShowcase}
            />
          ) : (
            <button
              type="button"
              onClick={onOpenStudents}
              className="w-10 h-10 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="ملفات الأبناء"
            >
              <Users className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          <div className="min-w-0">
            <p className="font-display text-sm sm:text-base font-extrabold text-ink truncate">
              {activeStudent ? `أهلاً يا ${activeStudent.name.split(/\s+/)[0]}` : 'سؤال وجواب - الإدريسي'}
            </p>
            <p className="text-[11px] text-ink-muted truncate tabular-nums">
              {activeGrade.shortName} · {toArabicDigits(questions.length)} سؤال · {ACADEMIC_YEAR}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <select
            value={activeGrade.id}
            onChange={(e) => onChangeGrade(e.target.value)}
            aria-label="اختيار الصف الدراسي"
            className="px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-extrabold text-ink cursor-pointer"
          >
            {grades.map((g) => (
              <option key={g.id} value={g.id}>
                {g.shortName}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenExams}
            title="رصيد النجوم"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-gold-soft text-gold text-xs font-extrabold tabular-nums cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 fill-gold" aria-hidden="true" />
            {toArabicDigits(availableStars)}
          </button>

          <button
            type="button"
            onClick={() => setDailyOpen(true)}
            className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
              dailyDone
                ? 'bg-surface-muted text-gold'
                : 'bg-gold text-white hover:opacity-90'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {dailyDone ? `سلسلة ${toArabicDigits(dailyState.streak)}` : 'تحدي اليوم'}
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setQuery('');
            }}
            aria-label="بحث في الأيقونات"
            className="p-2 rounded-xl border border-border-hairline bg-canvas text-ink-muted hover:text-ink cursor-pointer"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={install}
              className="hidden sm:inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              تثبيت
            </button>
          )}
        </div>
      </section>

      {searchOpen && (
        <div className="relative max-w-md mx-auto">
          <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن أي أداة أو لعبة أو ملزمة..."
            className="w-full pr-10 pl-4 py-2.5 rounded-2xl border border-accent/40 bg-surface text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
      )}

      {/* Single-Row Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(
          [
            { id: 'all', label: 'الكل' },
            { id: 'study', label: 'المذاكرة والملزمة' },
            { id: 'memorize_lang', label: 'الحفظ واللغات' },
            { id: 'games', label: 'الألعاب والفرق' },
            { id: 'tools', label: 'المتابعة والأدوات' },
            { id: 'vacation', label: 'إجازة نصف العام' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              category === tab.id
                ? 'bg-accent text-white shadow-xs'
                : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {category === 'vacation' ? (
        <div className="space-y-5">
          <MidYearVacationHub
            gradeId={activeGrade.id}
            activeStudent={activeStudent}
            onOpenStudyBook={() => onOpenStudyBookTarget(activeGrade.id, 'all', 'term2')}
            onOpenGame={(tab) => onOpenExamTarget({ tab, openHub: false }, activeGrade.id)}
            onOpenGamesHub={() => onOpenExamTarget({ tab: 'speed', openHub: true }, activeGrade.id)}
          />
          <VacationStudyPlannerPanel activeStudent={activeStudent} />
          <DailyHabitsTrackerPanel studentId={activeStudent?.id} />
          <VacationGrandChallengePanel
            questions={questions}
            activeStudent={activeStudent}
            onOpenExams={() => onOpenExamTarget({ tab: 'midyear', openHub: false }, activeGrade.id)}
          />
        </div>
      ) : visibleIcons.length === 0 ? (
        <div className="bg-surface border border-border-hairline rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-ink">لا توجد أيقونة مطابقة للبحث</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="text-xs font-bold text-accent hover:underline cursor-pointer"
          >
            عرض كل الأيقونات
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Top 6 Real Natural Photo Icons (Joyful & Kid-Friendly!) */}
          {featuredItems.length > 0 && (
            <section
              aria-label="الأقسام الرئيسية المصوّرة"
              className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 sm:gap-3.5"
            >
              {featuredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="group flex flex-col items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-2xl p-1"
                >
                  <div className="relative w-full aspect-square rounded-[22px] sm:rounded-[26px] overflow-hidden ring-2 ring-white shadow-[0_8px_20px_rgba(15,23,42,0.14)] group-hover:-translate-y-1 group-hover:shadow-[0_14px_24px_rgba(15,23,42,0.2)] transition-transform duration-200 bg-surface-muted">
                    <SafeLauncherPhoto
                      src={item.photoSrc!}
                      alt={item.label}
                      artworkId={item.artworkId}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/15 pointer-events-none"
                    />
                  </div>
                  <span className="text-xs sm:text-[13px] font-extrabold text-ink text-center leading-tight line-clamp-1">
                    {item.label}
                  </span>
                </button>
              ))}
            </section>
          )}

          {/* Joyful Full-Color Illustrated App-Icon Grid */}
          <section
            aria-label="أيقونات الأنشطة والأدوات"
            className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-x-2 gap-y-4 sm:gap-x-3.5 sm:gap-y-5"
          >
            {gridItems.map((item) => {
              const FallbackIcon = item.fallbackIcon;
              const stageStyle = item.artworkId
                ? GAME_STAGE_STYLES[item.artworkId]
                : item.fallbackBg || 'from-amber-100 to-sky-100 border-amber-200/80';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="group flex flex-col items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-2xl p-1"
                >
                  <div
                    className={`w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] rounded-[20px] sm:rounded-[22px] overflow-hidden border bg-gradient-to-br flex items-center justify-center shadow-[0_6px_14px_rgba(15,23,42,0.1)] ring-2 ring-white/90 group-hover:-translate-y-1 group-hover:shadow-[0_10px_18px_rgba(15,23,42,0.16)] transition-transform duration-200 ${stageStyle}`}
                  >
                    {item.photoSrc ? (
                      <SafeLauncherPhoto
                        src={item.photoSrc}
                        alt={item.label}
                        artworkId={item.artworkId}
                      />
                    ) : item.artworkId ? (
                      <GameArtwork
                        id={item.artworkId}
                        className="w-14 h-14 sm:w-16 sm:h-16 drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : FallbackIcon ? (
                      <FallbackIcon className="w-8 h-8" aria-hidden="true" />
                    ) : null}
                  </div>
                  <span className="text-[11px] sm:text-xs font-extrabold text-ink text-center leading-tight line-clamp-2 max-w-[96px]">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </section>
        </div>
      )}

      <DailyChallengeModal
        open={dailyOpen}
        onClose={() => setDailyOpen(false)}
        grade={activeGrade}
        questions={questions}
        activeStudent={activeStudent}
        onRecordAnswer={onRecordAnswer}
        onCompleted={() => setDailyRev((n) => n + 1)}
      />
    </div>
  );
}
