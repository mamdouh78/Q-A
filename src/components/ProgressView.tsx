import { ArrowLeft, Bookmark, CheckCircle2, Cloud, Plus, RotateCcw, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import { SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import type {
  GradeDefinition,
  QuestionProgress,
  QuizAttempt,
  StudentProfile,
  StudyQuestion,
} from '../types';

interface ProgressViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  students: StudentProfile[];
  activeStudent: StudentProfile | null;
  allProgressDocs: Record<string, QuestionProgress>;
  quizAttempts: QuizAttempt[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenStudents: () => void;
  onSelectStudent: (studentId: string | null) => void;
  onOpenGrade: (gradeId: string) => void;
  onOpenBookmarked: () => void;
  onOpenReview: () => void;
}

function formatArabicDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function ProgressView({
  grades,
  questions,
  students,
  activeStudent,
  allProgressDocs,
  quizAttempts,
  isSignedIn,
  onSignIn,
  onOpenStudents,
  onSelectStudent,
  onOpenGrade,
  onOpenBookmarked,
  onOpenReview,
}: ProgressViewProps) {
  const [reportScope, setReportScope] = useState<string>('all'); // 'all' = parent overview across all kids
  const [examFilter, setExamFilter] = useState<'all' | 'midyear'>('all');

  const gradeNameMap = Object.fromEntries(grades.map((g) => [g.id, g.shortName]));

  // Derive progress docs for selected scope
  const scopedProgressList = Object.values(allProgressDocs).filter((p) => {
    if (reportScope === 'all') return true;
    return p.studentId === reportScope;
  });

  // Aggregate per questionId in case viewing 'all'
  const progressByQuestion: Record<string, QuestionProgress> = {};
  scopedProgressList.forEach((p) => {
    const prev = progressByQuestion[p.questionId];
    if (!prev || p.mastery === 'mastered') {
      progressByQuestion[p.questionId] = p;
    }
  });

  const masteredCount = Object.values(progressByQuestion).filter((p) => p.mastery === 'mastered').length;
  const reviewCount = Object.values(progressByQuestion).filter((p) => p.mastery === 'review').length;
  const bookmarkedCount = Object.values(progressByQuestion).filter((p) => p.bookmarked).length;

  const scopedAttempts = quizAttempts.filter((a) => {
    if (reportScope !== 'all' && a.studentId !== reportScope) return false;
    if (examFilter === 'midyear' && a.examCategory !== 'midyear') return false;
    return true;
  });

  const totalAttempts = scopedAttempts.length;
  const avgScore =
    totalAttempts > 0
      ? Math.round(scopedAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / totalAttempts)
      : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Top Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-hairline pb-6">
        <div>
          <p className="text-xs font-semibold text-accent mb-1">لوحة متابعة ولي الأمر والأبناء</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
            متابعة مستوى كل طالب ونتائج الامتحانات
          </h1>
          <p className="text-sm sm:text-base text-ink-muted mt-1.5">
            أضف أبناءك بأسمائهم وصفوفهم ليتدرّب كل طالب باسمه، وتابع جميع درجاتهم وتقدمهم من مكان واحد.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            {students.length === 0 ? 'إضافة أول طالب' : 'إدارة الأبناء والتبديل'}
          </button>

          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
            >
              <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
              حفظ سحابي لولي الأمر
            </button>
          )}
        </div>
      </div>

      {/* Parent Account: Children Profiles Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              ملفات الأبناء المسجّلين ({toArabicDigits(students.length)})
            </h2>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
            <Users className="w-9 h-9 text-ink-muted/50 mx-auto" aria-hidden="true" />
            <p className="text-base font-bold text-ink">لم تتم إضافة أبناء بعد تحت حساب ولي الأمر</p>
            <p className="text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
              أضف اسم كل طفل وصفّه الدراسي لكي تُحفظ نتائج امتحاناته وإتقانه باسمه وتتمكن من متابعتهم جميعاً بسهولة.
            </p>
            <button
              type="button"
              onClick={onOpenStudents}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              إضافة طالب الآن
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
            {students.map((st) => {
              const stAttempts = quizAttempts.filter((a) => a.studentId === st.id);
              const stMidyear = stAttempts.filter((a) => a.examCategory === 'midyear');
              const stAvg =
                stAttempts.length > 0
                  ? Math.round(stAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / stAttempts.length)
                  : null;
              const stMastered = Object.values(allProgressDocs).filter(
                (p) => p.studentId === st.id && p.mastery === 'mastered',
              ).length;
              const isActive = activeStudent?.id === st.id;
              const isSelectedReport = reportScope === st.id;

              return (
                <article
                  key={st.id}
                  className={`flex flex-col rounded-2xl border p-5 space-y-4 ${
                    isActive
                      ? 'bg-[#F0F5FC] border-[#15489E]/40'
                      : 'bg-surface border-border-hairline'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                          isActive ? 'bg-[#15489E] text-white' : 'bg-surface-muted text-ink'
                        }`}
                      >
                        {st.name.slice(0, 1)}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-ink truncate">
                          {st.name}
                        </h3>
                        <p className="text-xs text-ink-muted truncate">
                          {gradeNameMap[st.gradeId] || st.gradeId}
                          {isActive ? ' · الطالب النشط' : ''}
                        </p>
                      </div>
                    </div>
                    {stAvg !== null && (
                      <span
                        className={`font-display text-lg font-extrabold tabular-nums shrink-0 ${
                          stAvg >= 75 ? 'text-success' : stAvg >= 50 ? 'text-gold' : 'text-danger'
                        }`}
                      >
                        {toArabicDigits(stAvg)}٪
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 border-y border-border-hairline py-2.5 text-center gap-2">
                    <div>
                      <p className="text-sm font-bold text-ink tabular-nums">{toArabicDigits(stAttempts.length)}</p>
                      <p className="text-[11px] text-ink-muted">اختبارات</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-ink tabular-nums">{toArabicDigits(stMidyear.length)}</p>
                      <p className="text-[11px] text-ink-muted">منتصف العام</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-accent tabular-nums">{toArabicDigits(stMastered)}</p>
                      <p className="text-[11px] text-ink-muted">مُتقَن</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-auto">
                    <button
                      type="button"
                      onClick={() => onSelectStudent(st.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#15489E] text-white'
                          : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {isActive ? 'نشط الآن' : 'دخول باسم الطالب'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportScope(isSelectedReport ? 'all' : st.id)}
                      className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isSelectedReport
                          ? 'bg-ink text-white'
                          : 'bg-surface-muted text-ink hover:bg-border-hairline'
                      }`}
                    >
                      {isSelectedReport ? 'عرض الكل' : 'التقرير'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Report Scope Tabs when multiple kids exist */}
      {students.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted">نطاق التقرير المعروض:</span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg">
            <button
              type="button"
              onClick={() => setReportScope('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                reportScope === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              جميع الأبناء
            </button>
            {students.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setReportScope(st.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  reportScope === st.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {st.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Summary metrics strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border-y border-border-hairline divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-border-hairline">
        <div className="py-6 lg:px-6">
          <p className="font-display text-3xl font-bold text-accent tabular-nums">
            {toArabicDigits(masteredCount)}
          </p>
          <p className="text-sm text-ink-muted mt-1">أسئلة مُتقَنة</p>
        </div>
        <div className="py-6 lg:px-6">
          <p className="font-display text-3xl font-bold text-danger tabular-nums">
            {toArabicDigits(reviewCount)}
          </p>
          <p className="text-sm text-ink-muted mt-1">تحتاج مراجعة</p>
        </div>
        <div className="py-6 lg:px-6">
          <p className="font-display text-3xl font-bold text-gold tabular-nums">
            {toArabicDigits(bookmarkedCount)}
          </p>
          <p className="text-sm text-ink-muted mt-1">أسئلة محفوظة</p>
        </div>
        <div className="py-6 lg:px-6">
          <p className="font-display text-3xl font-bold text-ink tabular-nums">
            {totalAttempts > 0 ? `${toArabicDigits(avgScore)}٪` : '—'}
          </p>
          <p className="text-sm text-ink-muted mt-1">
            متوسط الاختبارات ({toArabicDigits(totalAttempts)})
          </p>
        </div>
      </section>

      {/* Quick review shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={onOpenBookmarked}
          className="flex items-center justify-between p-5 bg-surface border border-border-hairline rounded-xl hover:border-accent/40 transition-colors text-right cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-gold-soft text-gold flex items-center justify-center shrink-0">
              <Bookmark className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ink">مراجعة الأسئلة المحفوظة</p>
              <p className="text-xs text-ink-muted tabular-nums">
                {toArabicDigits(bookmarkedCount)} سؤال في قائمة المفضلة
              </p>
            </div>
          </div>
          <ArrowLeft className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenReview}
          className="flex items-center justify-between p-5 bg-surface border border-border-hairline rounded-xl hover:border-accent/40 transition-colors text-right cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-danger-soft text-danger flex items-center justify-center shrink-0">
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-ink">إعادة الأسئلة التي تحتاج مراجعة</p>
              <p className="text-xs text-ink-muted tabular-nums">
                {toArabicDigits(reviewCount)} سؤال بحاجة لتثبيت
              </p>
            </div>
          </div>
          <ArrowLeft className="w-4 h-4 text-ink-muted shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Progress by Grade */}
        <section className="lg:col-span-6 bg-surface border border-border-hairline rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border-hairline">
            <h2 className="font-display text-lg font-bold text-ink">نسبة الإتقان حسب الصف الدراسي</h2>
          </div>
          <div className="divide-y divide-border-hairline">
            {grades.map((grade) => {
              const gQuestions = questions.filter((q) => q.gradeId === grade.id);
              const total = gQuestions.length;
              const mastered = gQuestions.filter((q) => progressByQuestion[q.id]?.mastery === 'mastered').length;
              const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

              return (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => onOpenGrade(grade.id)}
                  className="w-full px-6 py-4 text-right hover:bg-canvas transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <span className="text-sm font-semibold text-ink">{grade.name}</span>
                    <span className="text-xs text-ink-muted tabular-nums">
                      {toArabicDigits(mastered)} / {toArabicDigits(total)} · {toArabicDigits(percent)}٪
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-transform origin-right"
                      style={{ transform: `scaleX(${percent / 100})` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Exam History with Child Name & Mid-Year Filter */}
        <section className="lg:col-span-6 bg-surface border border-border-hairline rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-border-hairline flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">سجل الاختبارات ونتائج الأبناء</h2>
            <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
              <button
                type="button"
                onClick={() => setExamFilter('all')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  examFilter === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setExamFilter('midyear')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  examFilter === 'midyear' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                منتصف العام
              </button>
            </div>
          </div>

          {scopedAttempts.length === 0 ? (
            <div className="p-8 text-center my-auto space-y-2">
              <CheckCircle2 className="w-8 h-8 text-ink-muted/50 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-ink">لا توجد نتائج اختبارات ضمن هذا التصنيف بعد</p>
              <p className="text-xs text-ink-muted leading-relaxed">
                عند إنهاء أي نموذج من «الاختبارات» سيظهر هنا فوراً باسم الطالب ودرجته وتاريخ الاختبار.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border-hairline">
              {scopedAttempts.slice(0, 20).map((attempt) => {
                const subName =
                  attempt.subjectId === 'all'
                    ? 'شامل'
                    : SUBJECT_MAP[attempt.subjectId]?.shortName || attempt.subjectId;
                const gName =
                  attempt.gradeId === 'all'
                    ? 'جميع الصفوف'
                    : gradeNameMap[attempt.gradeId] || attempt.gradeId;

                return (
                  <div key={attempt.id} className="px-6 py-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-bold text-ink truncate">
                        {attempt.examTitle || `${gName} · ${subName}`}
                      </p>
                      <p className="text-xs text-ink-muted truncate">
                        {attempt.studentName ? `الطالب: ${attempt.studentName} · ` : ''}
                        {attempt.examCategory === 'midyear' ? 'امتحان منتصف العام · ' : ''}
                        {TERM_LABELS[attempt.term]} · {formatArabicDate(attempt.createdAt)}
                      </p>
                    </div>
                    <div className="text-left shrink-0">
                      <p
                        className={`font-display text-lg font-bold tabular-nums ${
                          attempt.scorePercent >= 70 ? 'text-success' : 'text-danger'
                        }`}
                      >
                        {toArabicDigits(attempt.scorePercent)}٪
                      </p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {toArabicDigits(attempt.correctAnswers)}/{toArabicDigits(attempt.totalQuestions)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
