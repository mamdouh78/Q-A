import {
  ArrowLeft,
  Award,
  BookMarked,
  BookOpen,
  ClipboardCheck,
  Download,
  Flame,
  Gamepad2,
  Info,
  Star,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACADEMIC_YEAR, STAGE_GROUPS, toArabicDigits } from '../data/grades';
import { usePWAInstall } from '../hooks/usePWA';
import { STAR_BANK_EVENT, getTotalAvailableStars } from '../lib/starBank';
import type { GradeDefinition, StudentProfile, StudyQuestion } from '../types';
import {
  DailyChallengeModal,
  isDailyChallengeDoneToday,
  loadDailyChallengeState,
} from './DailyChallengeModal';
import { DailyRiddleStrip } from './DailyRiddleStrip';

interface HomeViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  masteredCount: number;
  selectedGradeId: string;
  activeStudent: StudentProfile | null;
  onOpenStudents: () => void;
  onSelectGradeAndStudy: (gradeId: string) => void;
  onOpenGrades: () => void;
  onOpenStudyBook: () => void;
  onOpenExams: () => void;
  onOpenOfflineCenter: () => void;
  onOpenAddQuestion: () => void;
  onOpenAbout: () => void;
  onRecordAnswer?: (q: StudyQuestion, isCorrect: boolean) => void;
}

type HomeTab = 'hub' | 'grades' | 'download';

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
  activeStudent,
  onOpenStudents,
  onSelectGradeAndStudy,
  onOpenGrades,
  onOpenStudyBook,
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
          <p className="text-xs font-semibold text-accent">
            منهج جمهورية مصر العربية · العام الدراسي {ACADEMIC_YEAR}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.2rem] font-extrabold text-ink leading-[1.3]">
            ذاكر كل المواد بأسلوب سؤال وجواب بسيط وتفاعلي
          </h1>
          <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl">
            من الصف الأول الابتدائي حتى الثالث الإعدادي — بنك أسئلة، أوراق تدريب منزلية، تحدي
            السرعة، سلّم المعرفة، إملاء صوتي، ولوحة شرف لمتابعة الأبناء.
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
              ذاكرلي (كتاب الملخصات)
            </button>
            <button
              type="button"
              onClick={onOpenExams}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              الاختبارات والألعاب
            </button>
            <button
              type="button"
              onClick={onOpenStudents}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-accent hover:bg-accent-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              {activeStudent ? activeStudent.name.split(/\s+/)[0] : 'حساب الأبناء'}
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
            {toArabicDigits(20)}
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

      {/* Compact Daily 5-Question Challenge Strip */}
      <section className="bg-gradient-to-l from-gold-soft/80 via-surface to-surface border border-gold/35 rounded-2xl p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

      <DailyRiddleStrip studentId={activeStudent?.id} />

      {/* Tab Switcher — Eliminates Long Vertical Scrolling */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl">
            {[
              { id: 'hub' as const, label: 'أقسام المنصة' },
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

        {/* Tab 1: Compact 6-Card Hub Grid */}
        {activeTab === 'hub' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onSelectGradeAndStudy(activeGrade.id)}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  بنك الأسئلة والشرح
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  أسئلة وبطاقات تعليمية مشروحة لجميع مواد صفك الدراسي.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenExams}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-[#F0F5FC] text-[#15489E] flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  أوراق التدريب والشهور
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  نماذج ترم أول وثانٍ قابلة للطباعة والكتابة والتصحيح التلقائي.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenExams}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-gold-soft text-gold flex items-center justify-center shrink-0">
                <Gamepad2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  الألعاب والتحديات التفاعلية
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  ورقة إنقاذ ليلة الامتحان، تحدي السرعة، سلّم المعرفة، رتّب الجملة، ذاكرة وقاموس ناطق.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenExams}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  نماذج الكتب والملازم
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  تدريبات بأسلوب كتب الوزارة والأضواء والأستاذ لكل مادة.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenStudents}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  متابعة الأبناء ودوري الإخوة
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  ملفات الأبناء، لوحة الشرف والشارات، وخطة المذاكرة اليومية.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenAbout}
              className="text-right bg-surface border border-border-hairline rounded-xl p-4 hover:border-accent transition-colors flex items-start gap-3.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-lg bg-surface-muted text-ink flex items-center justify-center shrink-0">
                <Info className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-bold text-ink">
                  عن التطبيق والمطور
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  م. ممدوح إدريس · برامج الإدريسي · تحديثات التطبيق والتواصل.
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onOpenStudyBook}
              className="text-right bg-gradient-to-l from-[#EEF4FF] to-surface border border-[#93C5FD] rounded-xl p-4 hover:border-[#15489E] transition-colors flex items-start gap-3.5 cursor-pointer sm:col-span-2 lg:col-span-3"
            >
              <div className="w-10 h-10 rounded-lg bg-[#15489E] text-white flex items-center justify-center shrink-0">
                <BookMarked className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-1">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-[#15489E]">
                  جديد: قسم «ذاكرلي» — كتاب ملخصات الدروس وحل المسائل خطوة بخطوة
                </h2>
                <p className="text-xs text-ink-muted leading-relaxed">
                  افتح كتيّب كل درس وقلّب صفحاته بسهولة: ملخص منظم + شرح إزاي المسألة اتحلّت + تدريبات فورية بالحلول الكاملة.
                </p>
              </div>
            </button>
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
