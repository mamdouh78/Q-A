import { ArrowLeft, BookOpen, Download, Users, Award, ClipboardCheck, Info } from 'lucide-react';
import { ACADEMIC_YEAR, STAGE_GROUPS, toArabicDigits } from '../data/grades';
import { usePWAInstall } from '../hooks/usePWA';
import type { GradeDefinition, StudentProfile, StudyQuestion } from '../types';
import { useState } from 'react';

interface HomeViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  masteredCount: number;
  selectedGradeId: string;
  activeStudent: StudentProfile | null;
  onOpenStudents: () => void;
  onSelectGradeAndStudy: (gradeId: string) => void;
  onOpenGrades: () => void;
  onOpenExams: () => void;
  onOpenOfflineCenter: () => void;
  onOpenAddQuestion: () => void;
  onOpenAbout: () => void;
}

function SafeImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-accent-soft via-surface-muted to-gold-soft text-accent p-8 ${className ?? ''}`}
      >
        <BookOpen className="w-10 h-10 mb-3 opacity-80" aria-hidden="true" />
        <span className="text-sm font-semibold text-ink-muted text-center">{alt}</span>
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
  onOpenExams,
  onOpenOfflineCenter,
  onOpenAddQuestion,
  onOpenAbout,
}: HomeViewProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const questionCountByGrade = (gradeId: string) => questions.filter((q) => q.gradeId === gradeId).length;
  const activeGrade = grades.find((g) => g.id === selectedGradeId) || grades[3] || grades[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-16">
      {/* Split Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center py-2">
          <p className="text-xs sm:text-sm font-medium text-accent mb-3">
            منهج جمهورية مصر العربية · العام الدراسي {ACADEMIC_YEAR}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.85rem] font-extrabold text-ink leading-[1.25] tracking-tight mb-5">
            ذاكر كل المواد بأسلوب سؤال وجواب بسيط ومنظّم
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl mb-8">
            منصة دراسة شاملة تضم الصفوف من الأول الابتدائي حتى الثالث الإعدادي، مع بطاقات تعليمية تفاعلية،
            واختبارات فورية، وإمكانية إضافة صفوفك وأسئلتك الخاصة وحفظ تقدمك.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectGradeAndStudy(activeGrade.id)}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg bg-accent text-white text-sm sm:text-base font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              ابدأ مذاكرة {activeGrade.shortName}
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenExams}
              className="px-5 py-3 rounded-lg bg-surface border border-border-hairline text-sm sm:text-base font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              امتحانات منتصف العام
            </button>
            <button
              type="button"
              onClick={onOpenStudents}
              className="inline-flex items-center gap-1.5 px-3 py-3 rounded-lg text-sm font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              {activeStudent ? `الطالب: ${activeStudent.name.split(/\s+/)[0]}` : 'دخول باسم طالب / ولي أمر'}
            </button>
            <button
              type="button"
              onClick={onOpenGrades}
              className="px-3 py-3 rounded-lg text-sm font-semibold text-ink-muted hover:text-ink transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              كل الصفوف
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[260px] sm:min-h-[340px]">
          <div className="h-full w-full overflow-hidden rounded-2xl border border-border-hairline bg-[#F3F7FC] flex items-center justify-center p-2">
            <SafeImage
              src="/assets/aistudio/image_014f2d92-7814-4503-aa21-60c901d97a3e_94153d51.jpg"
              alt="سؤال وجواب الإدريسي — المنهج المصري ٢٠٢٦/٢٠٢٧ من ١ ابتدائي إلى ٣ إعدادي"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Summary Strip */}
      <section
        aria-label="ملخص المحتوى الدراسي"
        className="grid grid-cols-2 lg:grid-cols-4 border-y border-border-hairline divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-border-hairline"
      >
        <div className="py-6 lg:px-6 text-right">
          <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {toArabicDigits(grades.length)}
          </p>
          <p className="text-sm text-ink-muted mt-1">صفوف دراسية متاحة</p>
        </div>
        <div className="py-6 lg:px-6 text-right">
          <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {toArabicDigits(questions.length)}
          </p>
          <p className="text-sm text-ink-muted mt-1">سؤال وجواب في البنك</p>
        </div>
        <div className="py-6 lg:px-6 text-right">
          <p className="font-display text-2xl sm:text-3xl font-bold text-ink tabular-nums">
            {toArabicDigits(3)}
          </p>
          <p className="text-sm text-ink-muted mt-1">أوضاع للمذاكرة والتقييم</p>
        </div>
        <div className="py-6 lg:px-6 text-right">
          <p className="font-display text-2xl sm:text-3xl font-bold text-accent tabular-nums">
            {toArabicDigits(masteredCount)}
          </p>
          <p className="text-sm text-ink-muted mt-1">أسئلة أتقنتها حتى الآن</p>
        </div>
      </section>

      {/* Organized Platform Hub Sections */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            أقسام المنصة التعليمية
          </h2>
          <p className="text-sm sm:text-base text-ink-muted mt-1">
            وصول سريع ومنسق لجميع الخدمات وبنك الأسئلة والاختبارات ومتابعة أولياء الأمور.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">بنك الأسئلة والشرح</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                تصفح أسئلة المنهج المصري كاملة مع الشرح والتفصيل لجميع المواد من ١ ابتدائي إلى ٣ إعدادي.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectGradeAndStudy(activeGrade.id)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover transition-colors pt-2 cursor-pointer"
            >
              ابدأ المذاكرة والبطاقات <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-[#F0F5FC] text-[#15489E] flex items-center justify-center">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">نماذج منتصف العام</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                اختبارات محاكاة حقيقية للورقة الامتحانية مع مؤقت زمني، تصحيح آلي، وشهادة تقدير فورية باسم الطالب.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenExams}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover transition-colors pt-2 cursor-pointer"
            >
              دخول مركز الاختبارات <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <ClipboardCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">اختبارات كتب الوزارة والملازم</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                اختبارات مخصصة لكل مادة مأخوذة مباشرة من كتب الوزارة وملازم كبار المعلمين بمصر.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenExams}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition-colors pt-2 cursor-pointer"
            >
              تصفح اختبارات الوزارة والملازم <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center">
              <Users className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">متابعة أولياء الأمور والأبناء</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                إنشاء حساب أساسي لولي الأمر تحتدث ملفات الأبناء مع تتبع مستويات الإتقان وسجل اختبارات كل طفل.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStudents}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 hover:text-purple-800 transition-colors pt-2 cursor-pointer"
            >
              إدارة حسابات الأبناء والمتابعة <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Download className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">التنزيل والعمل بدون إنترنت</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                تحميل التطبيق على الكمبيوتر (Windows EXE) والهاتف (Android APK) والتصفح والامتحانات دون اتصال.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenOfflineCenter}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-700 hover:text-amber-800 transition-colors pt-2 cursor-pointer"
            >
              مركز التحميل والعمل بلا إنترنت <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl p-6 space-y-4 hover:border-accent transition-colors flex flex-col">
            <div className="w-12 h-12 rounded-xl bg-surface-muted text-ink flex items-center justify-center">
              <Info className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h3 className="font-display text-lg font-bold text-ink">عن التطبيق والمطور</h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                تطوير م. ممدوح إدريس · برامج الإدريسي · تواصل مباشر عبر الفيسبوك وواتساب.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAbout}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent transition-colors pt-2 cursor-pointer"
            >
              معلومات المطور والتحديثات <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 3 Egyptian Educational Stages */}
      <section className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink">
              المراحل والصفوف الدراسية
            </h2>
            <p className="text-sm sm:text-base text-ink-muted mt-1.5">
              اختر صفك الدراسي للانتقال مباشرة إلى الأسئلة والبطاقات والاختبارات.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddQuestion}
            className="text-sm font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            أضف سؤالاً جديداً ←
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {STAGE_GROUPS.map((stage) => {
            const stageGrades = grades.filter((g) => g.stageId === stage.id);
            return (
              <article
                key={stage.id}
                className="flex flex-col bg-surface border border-border-hairline rounded-xl overflow-hidden"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-surface-muted border-b border-border-hairline">
                  <SafeImage src={stage.image} alt={stage.imageAlt} className="w-full h-full object-cover" />
                </div>
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="font-display text-lg font-bold text-ink mb-1">{stage.title}</h3>
                  <p className="text-xs text-ink-muted mb-5">{stage.subtitle}</p>

                  <div className="divide-y divide-border-hairline mt-auto">
                    {stageGrades.map((grade) => {
                      const count = questionCountByGrade(grade.id);
                      return (
                        <button
                          key={grade.id}
                          type="button"
                          onClick={() => onSelectGradeAndStudy(grade.id)}
                          className="w-full py-3 flex items-center justify-between gap-3 text-right hover:text-accent transition-colors group cursor-pointer"
                        >
                          <span className="text-sm font-semibold text-ink group-hover:text-accent transition-colors">
                            {grade.name}
                          </span>
                          <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap shrink-0">
                            {toArabicDigits(count)} سؤال · ابدأ
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Install as App & Offline Download Strip */}
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <img
            src="/pwa-192x192.png"
            alt="أيقونة تطبيق سؤال وجواب - الإدريسي"
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl shrink-0 shadow-sm"
          />
          <div className="space-y-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-ink">
              تطبيق للهاتف والكمبيوتر يعمل بدون إنترنت
            </h2>
            <p className="text-sm text-ink-muted max-w-2xl leading-relaxed">
              ثبّت «سؤال وجواب - الإدريسي» كبرنامج مستقل على Android أو iPhone أو Windows/Mac، وحمّل بنك الأسئلة بصيغة PDF أو Excel أو JSON للمذاكرة في أي وقت بلا اتصال.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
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
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              isInstallable && !isInstalled
                ? 'bg-surface-muted text-ink hover:bg-border-hairline'
                : 'bg-accent text-white hover:bg-accent-hover'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            {isInstalled ? 'تحميل الأسئلة أوفلاين' : 'التثبيت وتحميل الأسئلة'}
          </button>
          <button
            type="button"
            onClick={onOpenAbout}
            className="px-4 py-2.5 rounded-lg text-sm font-semibold text-ink-muted hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
          >
            عن التطبيق والمطور
          </button>
        </div>
      </section>
    </div>
  );
}
