import {
  ArrowLeft,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Clock,
  Download,
  Flame,
  Gamepad2,
  Info,
  Languages,
  NotebookPen,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACADEMIC_YEAR, STAGE_GROUPS, toArabicDigits } from '../data/grades';
import { usePWAInstall } from '../hooks/usePWA';
import { STAR_BANK_EVENT, getTotalAvailableStars } from '../lib/starBank';
import type { GradeDefinition, StudentProfile, StudyQuestion, StudyTerm, TermFilter } from '../types';
import {
  DailyChallengeModal,
  isDailyChallengeDoneToday,
  loadDailyChallengeState,
} from './DailyChallengeModal';
import { DailyRiddleStrip } from './DailyRiddleStrip';
import { AcademicIndexHub } from './AcademicIndexHub';
import type { ExamCenterTarget } from './ExamCenterView';
import { MidYearVacationHub } from './MidYearVacationHub';
import { VacationGrandChallengePanel } from './VacationGrandChallengePanel';
import { VacationStudyPlannerPanel } from './VacationStudyPlannerPanel';
import { DailyHabitsTrackerPanel } from './DailyHabitsTrackerPanel';
import { StudentBadgeHalo, StudentNameBadgesInline } from './StudentBadgeHalo';
import type { StudentShowcaseSnapshot } from '../lib/studentBadgeShowcase';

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
  onOpenStudyBookTarget: (gradeId?: string, subjectId?: string, term?: StudyTerm) => void;
  onOpenExamCenterTarget: (gradeId?: string, term?: TermFilter) => void;
  onOpenExamTarget: (target: ExamCenterTarget, gradeId?: string, term?: TermFilter) => void;
  onOpenProgress: () => void;
  onOpenExams: () => void;
  onOpenOfflineCenter: () => void;
  onOpenAddQuestion: () => void;
  onOpenAbout: () => void;
  onRecordAnswer?: (q: StudyQuestion, isCorrect: boolean) => void;
}

type HomeTab = 'hub' | 'vacation' | 'grades' | 'download';

function SafeImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-accent-soft via-surface-muted to-gold-soft text-accent p-6 ${className ?? ''}`}
      >
        <BookOpen className="w-8 h-8 mb-2 opacity-80" aria-hidden="true" />
        <span className="text-xs font-semibold text-ink-muted text-center">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function HomeView({
  grades,
  questions,
  masteredCount,
  selectedGradeId,
  selectedTerm,
  activeStudent,
  showcaseSnapshot,
  onOpenStudents,
  onOpenShowcase,
  onSelectGradeAndStudy,
  onChangeGrade,
  onChangeTerm,
  onOpenGrades,
  onOpenStudyBook,
  onOpenStudyBookTarget,
  onOpenExamCenterTarget,
  onOpenExamTarget,
  onOpenProgress,
  onOpenExams,
  onOpenOfflineCenter,
  onOpenAddQuestion,
  onOpenAbout,
  onRecordAnswer,
}: HomeViewProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<HomeTab>('hub');
  const [dailyOpen, setDailyOpen] = useState(false);
  const [dailyRev, setDailyRev] = useState(0);
  const [starRev, setStarRev] = useState(0);

  useEffect(() => {
    const onStars = () => setStarRev((n) => n + 1);
    window.addEventListener(STAR_BANK_EVENT, onStars);
    return () => window.removeEventListener(STAR_BANK_EVENT, onStars);
  }, []);

  const questionCountByGrade = (gradeId: string) =>
    questions.filter((q) => q.gradeId === gradeId).length;
  const activeGrade = grades.find((g) => g.id === selectedGradeId) || grades[3] || grades[0];
  const dailyState = loadDailyChallengeState(activeGrade.id, activeStudent?.id);
  const dailyDone = isDailyChallengeDoneToday(activeGrade.id, activeStudent?.id);
  void dailyRev;
  void starRev;
  const availableStars = getTotalAvailableStars(masteredCount, activeStudent?.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
      {/* Compact Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          {activeStudent && showcaseSnapshot ? (
            <div className="inline-flex flex-wrap items-center gap-3 p-2.5 pl-4 rounded-2xl bg-gradient-to-l from-gold-soft/75 via-surface to-accent-soft/55 border border-gold/30 max-w-full">
              <StudentBadgeHalo
                studentName={activeStudent.name}
                snapshot={showcaseSnapshot}
                size="md"
                showEditHint={Boolean(onOpenShowcase)}
                onClick={onOpenShowcase}
              />
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-sm sm:text-base font-extrabold text-ink truncate max-w-[180px]">
                    أهلاً يا {activeStudent.name.split(/\s+/)[0]}
                  </span>
                  <StudentNameBadgesInline snapshot={showcaseSnapshot} maxBadges={3} />
                </div>
                <p className="text-[11px] sm:text-xs font-semibold text-accent">
                  {showcaseSnapshot.displayTitle} · {showcaseSnapshot.rankTier.label}
                </p>
                <p className="text-[11px] text-ink-muted tabular-nums">
                  {activeGrade.shortName} · {toArabicDigits(showcaseSnapshot.unlockedBadges.length)} وسام مفتوح ·{' '}
                  {ACADEMIC_YEAR}
                </p>
                {onOpenShowcase && (
                  <button
                    type="button"
                    onClick={onOpenShowcase}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-gold hover:underline cursor-pointer pt-0.5"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                    تخصيص الصورة وهالة الأوسمة
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs font-semibold text-accent">
              {activeStudent
                ? `أهلاً يا ${activeStudent.name.split(/\s+/)[0]} · ${activeGrade.shortName} · ${ACADEMIC_YEAR}`
                : `منهج جمهورية مصر العربية · العام الدراسي ${ACADEMIC_YEAR}`}
            </p>
          )}
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.2rem] font-extrabold text-ink leading-[1.3]">
            ذاكر كل المواد بأسلوب سؤال وجواب بسيط وتفاعلي
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl">
            من الصف الأول الابتدائي حتى الثالث الإعدادي — فهرس منظم للترمين، ملخصات «ذاكرلي»،
            اختبارات، قاموس ناطق، ألعاب ذكية، وخطة إجازة نصف العام.
          </p>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectGradeAndStudy(activeGrade.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ابدأ مذاكرة {activeGrade.shortName}
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenStudyBook}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#15489E] text-white text-sm font-semibold hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookMarked className="w-4 h-4 shrink-0" aria-hidden="true" />
              كتيّب ذاكرلي
            </button>
            <button
              type="button"
              onClick={() => onOpenExamTarget({ tab: 'speed', openHub: true }, activeGrade.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              الألعاب والتحديات
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-[190px] sm:h-[220px] lg:h-[235px] w-full overflow-hidden rounded-2xl border border-border-hairline bg-[#F3F7FC] flex items-center justify-center p-2">
            <SafeImage
              src="/assets/aistudio/image_014f2d92-7814-4503-aa21-60c901d97a3e_94153d51.jpg"
              alt="سؤال وجواب الإدريسي — المنهج المصري ٢٠٢٦/٢٠٢٧"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Slim 4-Metric Bar */}
      <section
        aria-label="ملخص المحتوى الدراسي"
        className="grid grid-cols-2 lg:grid-cols-4 bg-surface border border-border-hairline rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-border-hairline"
      >
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">صفوف دراسية</span>
          <span className="font-display text-lg font-extrabold text-ink tabular-nums">
            {toArabicDigits(grades.length)}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">سؤال في البنك</span>
          <span className="font-display text-lg font-extrabold text-ink tabular-nums">
            {toArabicDigits(questions.length)}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">ألعاب وتحديات</span>
          <span className="font-display text-lg font-extrabold text-accent tabular-nums">
            {toArabicDigits(32)}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenExams}
          className="px-4 py-3 flex items-center justify-between gap-2 hover:bg-gold-soft/40 transition-colors cursor-pointer text-right"
        >
          <span className="text-xs text-ink-muted inline-flex items-center gap-1">
            <Star className="w-3.5 h-3.5 text-gold fill-gold" aria-hidden="true" />
            رصيد النجوم
          </span>
          <span className="font-display text-lg font-extrabold text-gold tabular-nums">
            {toArabicDigits(availableStars)}
          </span>
        </button>
      </section>

      {/* Daily Corner: Challenge + Riddle */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 bg-gradient-to-l from-gold-soft/80 via-surface to-surface border border-gold/35 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gold text-white flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-ink">
                {dailyDone ? 'أنجزت تحدي اليوم! أحسنت يا بطل' : `تحدي اليوم السريع — ${activeGrade.shortName}`}
              </h2>
              <p className="text-xs text-ink-muted tabular-nums">
                ٥ أسئلة متجددة يومياً بالبلالين والتصفيق
                {dailyState.streak > 0
                  ? ` · سلسلتك: ${toArabicDigits(dailyState.streak)} ${dailyState.streak === 1 ? 'يوم' : 'أيام'}`
                  : ' · ابدأ سلسلتك اليوم!'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDailyOpen(true)}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              dailyDone
                ? 'bg-surface border border-gold/40 text-gold hover:bg-gold-soft'
                : 'bg-gold text-white hover:opacity-90'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
            {dailyDone ? 'جولة إضافية' : 'ابدأ تحدي اليوم'}
          </button>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-center">
          <DailyRiddleStrip studentId={activeStudent?.id} />
        </div>
      </section>

      <DailyChallengeModal
        open={dailyOpen}
        onClose={() => setDailyOpen(false)}
        grade={activeGrade}
        questions={questions}
        activeStudent={activeStudent}
        onRecordAnswer={onRecordAnswer}
        onCompleted={() => setDailyRev((n) => n + 1)}
      />

      {/* Tab Switcher — Eliminates Long Vertical Scrolling */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl overflow-x-auto">
            {[
              { id: 'hub' as const, label: 'الأقسام والفهرس' },
              { id: 'vacation' as const, label: 'إجازة نصف العام' },
              { id: 'grades' as const, label: `المراحل والصفوف (${toArabicDigits(grades.length)})` },
              { id: 'download' as const, label: 'التنزيل والأوفلاين' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === t.id
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenAddQuestion}
              className="text-xs sm:text-sm font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              + إضافة سؤال
            </button>
            <button
              type="button"
              onClick={onOpenGrades}
              className="text-xs sm:text-sm font-semibold text-ink-muted hover:text-ink transition-colors whitespace-nowrap cursor-pointer"
            >
              كل الصفوف
            </button>
          </div>
        </div>

        {/* Tab: Vacation Activities */}
        {activeTab === 'vacation' && (
          <div className="space-y-6">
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
        )}

        {/* Tab 1: Academic Index Hub & Organized 3-Group Shortcuts */}
        {activeTab === 'hub' && (
          <div className="space-y-7">
            <AcademicIndexHub
              grades={grades}
              selectedGradeId={activeGrade.id}
              selectedTerm={selectedTerm}
              onChangeGrade={onChangeGrade}
              onChangeTerm={onChangeTerm}
              onOpenStudyBook={(gId, sId, term) => onOpenStudyBookTarget(gId, sId, term)}
              onOpenExamCenter={(gId, term) => onOpenExamCenterTarget(gId, term)}
            />

            {/* Group 1: Study & Exams */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-ink">
                  ١. المذاكرة والشرح والامتحانات
                </h2>
                <span className="text-[11px] font-medium text-ink-muted">مرتبط مباشرة بصف {activeGrade.shortName}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => onSelectGradeAndStudy(activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">بنك الأسئلة والشرح</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">بطاقات مشروحة لكل مادة.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStudyBookTarget(activeGrade.id, 'all')}
                  className="text-right bg-surface border border-[#93C5FD] rounded-xl p-4 hover:border-[#15489E] transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#15489E] text-white flex items-center justify-center shrink-0">
                    <BookMarked className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-[#15489E]">كتيّب «ذاكرلي»</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">ملخصات وحلول خطوة بخطوة.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'midyear', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#F0F5FC] text-[#15489E] flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">امتحانات نصف العام</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">نماذج شاملة قابلة للطباعة.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'ministry', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">نماذج الوزارة والشهور</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">أسلوب كتب الوزارة والملازم.</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 2: Games, Languages & Interactive Tools */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-ink">
                  ٢. الألعاب واللغات والمهارات
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'speed', openHub: true }, activeGrade.id)}
                  className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  عرض الـ ٣٢ نشاط ←
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'speed', openHub: true }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-gold-soft text-gold flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">مركز الألعاب</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">٣٢ لعبة ونشاطاً منظمين بالفئات.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'dictionary', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
                    <Languages className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">القاموس الناطق</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">٦٠ كلمة + تهجئة ABC واختبار.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'stories', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">قصص الترم الثاني</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">قصص مشوقة لكل سن دراسي.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'clock', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">لعبة الساعة</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">اسحب العقارب بمرونة وسهولة.</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Group 3: Progress, Family & App Tools */}
            <div className="space-y-3">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-ink">
                ٣. المتابعة والأدوات
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenExamTarget({ tab: 'mistakes', openHub: false }, activeGrade.id)}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center shrink-0">
                    <NotebookPen className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">دفتر الأخطاء</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">راجع الأسئلة التي تحتاج تثبيتاً.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenProgress}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
                    <BarChart3 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">التقدم والدرجات</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">تقرير الإنجاز لكل مادة وصف.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenStudents}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">الأبناء ودوري الإخوة</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">ملفات الأبناء ولوحة الشرف.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-lg bg-surface-muted text-ink flex items-center justify-center shrink-0">
                    <Info className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-display text-sm font-bold text-ink">عن التطبيق والمطور</h3>
                    <p className="text-xs text-ink-muted leading-relaxed">م. ممدوح إدريس · برامج الإدريسي.</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Compact 3-Column Stage & Grade Selector */}
        {activeTab === 'grades' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            {STAGE_GROUPS.map((stage) => {
              const stageGrades = grades.filter((g) => g.stageId === stage.id);
              return (
                <article
                  key={stage.id}
                  className="bg-surface border border-border-hairline rounded-xl p-5 flex flex-col"
                >
                  <div className="border-b border-border-hairline pb-3 mb-3">
                    <h2 className="font-display text-base font-bold text-ink">{stage.title}</h2>
                    <p className="text-xs text-ink-muted mt-0.5">{stage.subtitle}</p>
                  </div>

                  <div className="divide-y divide-border-hairline mt-auto">
                    {stageGrades.map((grade) => {
                      const count = questionCountByGrade(grade.id);
                      return (
                        <button
                          key={grade.id}
                          type="button"
                          onClick={() => onSelectGradeAndStudy(grade.id)}
                          className="w-full py-2.5 flex items-center justify-between gap-2 text-right hover:text-accent transition-colors cursor-pointer"
                        >
                          <span className="text-sm font-semibold text-ink">{grade.name}</span>
                          <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0">
                            {toArabicDigits(count)} سؤال ←
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Tab 3: Compact Offline & Download Strip */}
        {activeTab === 'download' && (
          <div className="bg-surface border border-border-hairline rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-start gap-4">
              <img
                src="/pwa-192x192.png"
                alt="أيقونة تطبيق سؤال وجواب - الإدريسي"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl shrink-0 shadow-sm"
              />
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-ink">
                  تطبيق للهاتف والكمبيوتر يعمل بدون إنترنت
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted max-w-2xl leading-relaxed">
                  ثبّت «سؤال وجواب - الإدريسي» على Android أو Windows، وحمّل الأسئلة PDF / Excel /
                  JSON للمذاكرة في أي وقت بلا اتصال.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={install}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                  تثبيت التطبيق
                </button>
              )}
              <button
                type="button"
                onClick={onOpenOfflineCenter}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                مركز التحميل والأوفلاين
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
