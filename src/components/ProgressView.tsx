import { ArrowLeft, Bookmark, CheckCircle2, Cloud, RotateCcw } from 'lucide-react';
import { SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import type { GradeDefinition, QuestionProgress, QuizAttempt, StudyQuestion } from '../types';

interface ProgressViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  quizAttempts: QuizAttempt[];
  isSignedIn: boolean;
  onSignIn: () => void;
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
  progressMap,
  quizAttempts,
  isSignedIn,
  onSignIn,
  onOpenGrade,
  onOpenBookmarked,
  onOpenReview,
}: ProgressViewProps) {
  const allProgress = Object.values(progressMap);
  const masteredCount = allProgress.filter((p) => p.mastery === 'mastered').length;
  const reviewCount = allProgress.filter((p) => p.mastery === 'review').length;
  const bookmarkedCount = allProgress.filter((p) => p.bookmarked).length;
  const totalAttempts = quizAttempts.length;
  const avgScore =
    totalAttempts > 0
      ? Math.round(quizAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / totalAttempts)
      : 0;

  const gradeNameMap = Object.fromEntries(grades.map((g) => [g.id, g.shortName]));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-hairline pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">تقدمي الدراسي</h1>
          <p className="text-sm sm:text-base text-ink-muted mt-1.5">
            متابعة حقيقية لمستوى الإتقان، الأسئلة المحفوظة، وسجل الاختبارات التفاعلية.
          </p>
        </div>

        {!isSignedIn && (
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
            سجّل الدخول للحفظ السحابي
          </button>
        )}
      </div>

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
        <section className="lg:col-span-7 bg-surface border border-border-hairline rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border-hairline">
            <h2 className="font-display text-lg font-bold text-ink">نسبة الإتقان حسب الصف الدراسي</h2>
          </div>
          <div className="divide-y divide-border-hairline">
            {grades.map((grade) => {
              const gQuestions = questions.filter((q) => q.gradeId === grade.id);
              const total = gQuestions.length;
              const mastered = gQuestions.filter((q) => progressMap[q.id]?.mastery === 'mastered').length;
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

        {/* Quiz History */}
        <section className="lg:col-span-5 bg-surface border border-border-hairline rounded-2xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-border-hairline">
            <h2 className="font-display text-lg font-bold text-ink">آخر الاختبارات المكتملة</h2>
          </div>

          {quizAttempts.length === 0 ? (
            <div className="p-8 text-center my-auto space-y-2">
              <CheckCircle2 className="w-8 h-8 text-ink-muted/50 mx-auto" aria-hidden="true" />
              <p className="text-sm font-semibold text-ink">لم تكمل أي اختبار بعد</p>
              <p className="text-xs text-ink-muted leading-relaxed">
                ادخل إلى أي صف دراسي واختر وضع «اختبار تفاعلي» ليتم تسجيل نتائجك هنا تلقائياً.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border-hairline">
              {quizAttempts.slice(0, 12).map((attempt) => {
                const subName =
                  attempt.subjectId === 'all'
                    ? 'كل المواد'
                    : SUBJECT_MAP[attempt.subjectId]?.shortName || attempt.subjectId;
                const gName =
                  attempt.gradeId === 'all'
                    ? 'جميع الصفوف'
                    : gradeNameMap[attempt.gradeId] || attempt.gradeId;

                return (
                  <div key={attempt.id} className="px-6 py-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {gName} · {subName}
                      </p>
                      <p className="text-xs text-ink-muted mt-0.5">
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
