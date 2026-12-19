import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { SUBJECT_MAP, STAGE_GROUPS, toArabicDigits } from '../data/grades';
import type { GradeDefinition, QuestionProgress, StudyQuestion } from '../types';

interface GradesViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  onSelectGrade: (gradeId: string) => void;
  onStartGradeExam: (gradeId: string) => void;
  onOpenAddGrade: () => void;
  onDeleteCustomGrade: (gradeId: string) => void;
}

export function GradesView({
  grades,
  questions,
  progressMap,
  onSelectGrade,
  onStartGradeExam,
  onOpenAddGrade,
  onDeleteCustomGrade,
}: GradesViewProps) {
  const customGrades = grades.filter((g) => g.isCustom);

  const renderGradeCard = (grade: GradeDefinition) => {
    const gradeQuestions = questions.filter((q) => q.gradeId === grade.id);
    const total = gradeQuestions.length;
    const mastered = gradeQuestions.filter((q) => progressMap[q.id]?.mastery === 'mastered').length;
    const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;
    const subjectNames = grade.subjectIds
      .slice(0, 5)
      .map((id) => SUBJECT_MAP[id]?.shortName || id)
      .join(' · ');

    return (
      <article
        key={grade.id}
        className="flex flex-col bg-surface border border-border-hairline rounded-xl p-6 hover:border-accent/40 transition-colors"
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <p className="text-xs text-ink-muted mb-1">
              {grade.yearLabel}
              <span aria-hidden="true"> · </span>
              {toArabicDigits(total)} سؤال
              <span aria-hidden="true"> · </span>
              {toArabicDigits(percent)}٪ إتقان
            </p>
            <h3 className="font-display text-lg font-bold text-ink">{grade.name}</h3>
          </div>
          {grade.isCustom && (
            <button
              type="button"
              onClick={() => onDeleteCustomGrade(grade.id)}
              title="حذف الصف المخصص"
              aria-label={`حذف ${grade.name}`}
              className="p-2 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-sm text-ink-muted leading-relaxed mb-4">{grade.description}</p>

        <p className="text-xs text-ink-muted mb-5 truncate">
          المواد: {subjectNames}
          {grade.subjectIds.length > 5 ? ` · +${toArabicDigits(grade.subjectIds.length - 5)}` : ''}
        </p>

        {/* Mastery bar */}
        <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden mb-5">
          <div
            className="h-full bg-accent rounded-full transition-transform origin-right"
            style={{ transform: `scaleX(${Math.max(0, Math.min(1, percent / 100))})` }}
          />
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectGrade(grade.id)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-surface-muted text-ink text-sm font-semibold hover:bg-accent hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            المذاكرة
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStartGradeExam(grade.id)}
            className="inline-flex items-center justify-center px-3 py-2.5 rounded-lg border border-border-hairline text-accent text-sm font-semibold hover:bg-accent-soft transition-colors whitespace-nowrap cursor-pointer"
          >
            اختبار شامل
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border-hairline pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
            جميع الصفوف الدراسية
          </h1>
          <p className="text-sm sm:text-base text-ink-muted mt-1.5">
            المنهج المصري ٢٠٢٦/٢٠٢٧ من الصف الأول الابتدائي حتى الصف الثالث الإعدادي، مع إمكانية إضافة صفوف مخصصة.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAddGrade}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          إضافة صف مخصص
        </button>
      </div>

      {STAGE_GROUPS.map((stage) => {
        const stageGrades = grades.filter((g) => g.stageId === stage.id);
        return (
          <section key={stage.id} className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">{stage.title}</h2>
              <p className="text-sm text-ink-muted mt-0.5">{stage.subtitle}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stageGrades.map(renderGradeCard)}
            </div>
          </section>
        );
      })}

      {customGrades.length > 0 && (
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">الصفوف والمسارات المضافة يدوياً</h2>
            <p className="text-sm text-ink-muted mt-0.5">صفوف ومسارات إضافية أنشأتها أنت لمذاكرة موادك الخاصة.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {customGrades.map(renderGradeCard)}
          </div>
        </section>
      )}
    </div>
  );
}
