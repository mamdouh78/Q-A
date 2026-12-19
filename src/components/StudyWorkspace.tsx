import { Bookmark, Download, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import type {
  GradeDefinition,
  MasteryStatus,
  QuestionProgress,
  QuestionType,
  StudyMode,
  StudyQuestion,
  TermFilter,
} from '../types';
import { FlashcardMode } from './FlashcardMode';
import { QAListMode } from './QAListMode';
import { QuizMode } from './QuizMode';

interface StudyWorkspaceProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  selectedGradeId: string;
  selectedTerm: TermFilter;
  initialBookmarkedOnly?: boolean;
  initialReviewOnly?: boolean;
  onChangeGrade: (gradeId: string) => void;
  onChangeTerm: (term: TermFilter) => void;
  onToggleBookmark: (q: StudyQuestion) => void;
  onSetMastery: (q: StudyQuestion, mastery: MasteryStatus) => void;
  onRecordQuizAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
  onFinishQuiz: (gradeId: string, subjectId: string, term: TermFilter, total: number, correct: number) => void;
  onOpenAddQuestion: (defaultGradeId: string, defaultSubjectId?: string) => void;
  onOpenOfflineCenter: () => void;
  onEditQuestion: (q: StudyQuestion) => void;
  onDeleteQuestion: (q: StudyQuestion) => void;
  onClearPresetFilters: () => void;
}

export function StudyWorkspace({
  grades,
  questions,
  progressMap,
  selectedGradeId,
  selectedTerm,
  initialBookmarkedOnly = false,
  initialReviewOnly = false,
  onChangeGrade,
  onChangeTerm,
  onToggleBookmark,
  onSetMastery,
  onRecordQuizAnswer,
  onFinishQuiz,
  onOpenAddQuestion,
  onOpenOfflineCenter,
  onEditQuestion,
  onDeleteQuestion,
  onClearPresetFilters,
}: StudyWorkspaceProps) {
  const [studyMode, setStudyMode] = useState<StudyMode>('qa');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | QuestionType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(initialBookmarkedOnly);
  const [reviewOnly, setReviewOnly] = useState(initialReviewOnly);

  const activeGrade = grades.find((g) => g.id === selectedGradeId) || grades[0];

  const availableSubjects = useMemo(() => {
    const gradeSubjects = activeGrade?.subjectIds || [];
    const fromQuestions = questions
      .filter((q) => selectedGradeId === 'all' || q.gradeId === selectedGradeId)
      .map((q) => q.subjectId);
    const uniqueIds = Array.from(new Set([...gradeSubjects, ...fromQuestions]));
    return uniqueIds.map((id) => SUBJECT_MAP[id]).filter(Boolean);
  }, [activeGrade, questions, selectedGradeId]);

  const filteredQuestions = useMemo(() => {
    const norm = searchQuery.trim().toLowerCase();
    return questions.filter((q) => {
      if (selectedGradeId !== 'all' && q.gradeId !== selectedGradeId) return false;
      if (subjectFilter !== 'all' && q.subjectId !== subjectFilter) return false;
      if (selectedTerm !== 'all' && q.term !== selectedTerm) return false;
      if (typeFilter !== 'all' && q.type !== typeFilter) return false;
      if (bookmarkedOnly && !progressMap[q.id]?.bookmarked) return false;
      if (reviewOnly && progressMap[q.id]?.mastery !== 'review') return false;
      if (norm) {
        const hay = `${q.prompt} ${q.answer} ${q.unitTitle || ''} ${q.explanation || ''}`.toLowerCase();
        if (!hay.includes(norm)) return false;
      }
      return true;
    });
  }, [questions, selectedGradeId, subjectFilter, selectedTerm, typeFilter, bookmarkedOnly, reviewOnly, searchQuery, progressMap]);

  const resetFilters = () => {
    setSubjectFilter('all');
    setTypeFilter('all');
    setSearchQuery('');
    setBookmarkedOnly(false);
    setReviewOnly(false);
    onChangeTerm('all');
    onClearPresetFilters();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Workspace Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border-hairline pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
            {selectedGradeId === 'all' ? 'بنك الأسئلة الكامل' : activeGrade?.name}
          </h1>
          <p className="text-sm text-ink-muted">
            {selectedGradeId === 'all'
              ? 'جميع الصفوف من الأول الابتدائي حتى الثالث الإعدادي'
              : `${activeGrade?.stageLabel} · العام الدراسي ${activeGrade?.yearLabel}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Study Mode Segmented Switch */}
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg" role="tablist" aria-label="وضع المذاكرة">
            {[
              { id: 'qa' as const, label: 'سؤال وجواب' },
              { id: 'flashcards' as const, label: 'بطاقات تعليمية' },
              { id: 'quiz' as const, label: 'اختبار تفاعلي' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={studyMode === mode.id}
                onClick={() => setStudyMode(mode.id)}
                className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  studyMode === mode.id
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenOfflineCenter}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-surface border border-border-hairline text-ink text-sm font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            تحميل / طباعة
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenAddQuestion(
                selectedGradeId === 'all' ? grades[3]?.id || grades[0].id : selectedGradeId,
                subjectFilter === 'all' ? undefined : subjectFilter,
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            إضافة سؤال
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="bg-surface border border-border-hairline rounded-xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل الأسئلة أو الوحدات..."
              className="w-full pr-10 pl-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
          </div>

          {/* Grade selector */}
          <div className="md:col-span-3">
            <select
              aria-label="اختيار الصف الدراسي"
              value={selectedGradeId}
              onChange={(e) => {
                onChangeGrade(e.target.value);
                setSubjectFilter('all');
              }}
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="all">جميع الصفوف</option>
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {/* Term segmented */}
          <div className="md:col-span-2">
            <select
              aria-label="اختيار الفصل الدراسي"
              value={selectedTerm}
              onChange={(e) => onChangeTerm(e.target.value as TermFilter)}
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              {(['all', 'term1', 'term2'] as TermFilter[]).map((t) => (
                <option key={t} value={t}>
                  {TERM_LABELS[t]}
                </option>
              ))}
            </select>
          </div>

          {/* Type selector */}
          <div className="md:col-span-2">
            <select
              aria-label="نوع السؤال"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | QuestionType)}
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
            >
              <option value="all">كل الأنواع</option>
              {(['mcq', 'true_false', 'qa'] as QuestionType[]).map((qt) => (
                <option key={qt} value={qt}>
                  {TYPE_LABELS[qt]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subjects & Quick filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border-hairline">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              كل المواد
            </button>
            {availableSubjects.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubjectFilter(sub.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  subjectFilter === sub.id
                    ? 'bg-accent text-white'
                    : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {sub.shortName}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBookmarkedOnly((b) => !b)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                bookmarkedOnly
                  ? 'bg-gold-soft text-gold'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={bookmarkedOnly ? 'currentColor' : 'none'} aria-hidden="true" />
              المحفوظة فقط
            </button>
            <button
              type="button"
              onClick={() => setReviewOnly((r) => !r)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                reviewOnly
                  ? 'bg-danger-soft text-danger'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              تحتاج مراجعة
            </button>
            {(subjectFilter !== 'all' ||
              typeFilter !== 'all' ||
              selectedTerm !== 'all' ||
              bookmarkedOnly ||
              reviewOnly ||
              searchQuery.trim().length > 0) && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                مسح الفلاتر
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Content Area or Empty State */}
      {filteredQuestions.length === 0 ? (
        <div className="bg-surface border border-border-hairline rounded-2xl p-10 text-center space-y-4">
          <p className="font-display text-xl font-bold text-ink">لا توجد أسئلة مطابقة لهذا الاختيار</p>
          <p className="text-sm text-ink-muted max-w-md mx-auto">
            جرّب تغيير الفلاتر أو إضافة سؤال جديد بنفسك لهذا الصف والمادة وسيظهر فوراً في جميع أوضاع المذاكرة.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                onOpenAddQuestion(
                  selectedGradeId === 'all' ? grades[3]?.id || grades[0].id : selectedGradeId,
                  subjectFilter === 'all' ? undefined : subjectFilter,
                )
              }
              className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
            >
              إضافة أول سؤال هنا
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-lg bg-surface-muted text-ink text-sm font-semibold hover:bg-border-hairline transition-colors cursor-pointer"
            >
              إعادة تعيين الفلاتر ({toArabicDigits(questions.length)})
            </button>
          </div>
        </div>
      ) : studyMode === 'qa' ? (
        <QAListMode
          questions={filteredQuestions}
          progressMap={progressMap}
          onToggleBookmark={onToggleBookmark}
          onSetMastery={onSetMastery}
          onEditQuestion={onEditQuestion}
          onDeleteQuestion={onDeleteQuestion}
        />
      ) : studyMode === 'flashcards' ? (
        <FlashcardMode
          questions={filteredQuestions}
          progressMap={progressMap}
          onToggleBookmark={onToggleBookmark}
          onSetMastery={onSetMastery}
        />
      ) : (
        <QuizMode
          questions={filteredQuestions}
          onRecordAnswer={onRecordQuizAnswer}
          onFinishQuiz={(total, correct) =>
            onFinishQuiz(selectedGradeId, subjectFilter, selectedTerm, total, correct)
          }
        />
      )}
    </div>
  );
}
