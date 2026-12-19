import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Pencil,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  DIFFICULTY_LABELS,
  MASTERY_LABELS,
  SUBJECT_MAP,
  TERM_LABELS,
  TYPE_LABELS,
  toArabicDigits,
} from '../data/grades';
import type { MasteryStatus, QuestionProgress, StudyQuestion } from '../types';

interface QAListModeProps {
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  onToggleBookmark: (q: StudyQuestion) => void;
  onSetMastery: (q: StudyQuestion, mastery: MasteryStatus) => void;
  onEditQuestion: (q: StudyQuestion) => void;
  onDeleteQuestion: (q: StudyQuestion) => void;
}

function isEnglishText(text: string): boolean {
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return latin > arabic * 1.4 && latin > 6;
}

export function QAListMode({
  questions,
  progressMap,
  onToggleBookmark,
  onSetMastery,
  onEditQuestion,
  onDeleteQuestion,
}: QAListModeProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [hintIds, setHintIds] = useState<Record<string, boolean>>({});
  const [allExpanded, setAllExpanded] = useState(false);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleHint = (id: string) => {
    setHintIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleAll = () => {
    if (allExpanded) {
      setRevealedIds({});
      setAllExpanded(false);
    } else {
      const next: Record<string, boolean> = {};
      questions.forEach((q) => {
        next[q.id] = true;
      });
      setRevealedIds(next);
      setAllExpanded(true);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 pb-2">
        <p className="text-sm text-ink-muted tabular-nums">
          عرض {toArabicDigits(questions.length)} سؤال
        </p>
        <button
          type="button"
          onClick={handleToggleAll}
          className="text-sm font-semibold text-accent hover:text-accent-hover transition-colors whitespace-nowrap cursor-pointer"
        >
          {allExpanded ? 'إخفاء جميع الإجابات' : 'إظهار جميع الإجابات'}
        </button>
      </div>

      <div className="bg-surface border border-border-hairline rounded-xl divide-y divide-border-hairline overflow-hidden">
        {questions.map((q, index) => {
          const subject = SUBJECT_MAP[q.subjectId];
          const progress = progressMap[q.id];
          const isBookmarked = Boolean(progress?.bookmarked);
          const mastery: MasteryStatus = progress?.mastery || 'new';
          const isRevealed = Boolean(revealedIds[q.id]);
          const showHint = Boolean(hintIds[q.id]);
          const englishPrompt = isEnglishText(q.prompt);

          return (
            <article key={q.id} className="p-5 sm:p-6 space-y-4">
              {/* Quiet unboxed metadata line */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                  <span className="font-mono tabular-nums text-ink font-medium">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-ink">{subject?.shortName || q.subjectId}</span>
                  <span aria-hidden="true">·</span>
                  <span>{TERM_LABELS[q.term]}</span>
                  {q.unitTitle && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{q.unitTitle}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{TYPE_LABELS[q.type]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{DIFFICULTY_LABELS[q.difficulty]}</span>
                  {q.isCustom && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-gold font-semibold">سؤالك المضاف</span>
                    </>
                  )}
                </div>

                {/* Action controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleBookmark(q)}
                    aria-label={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ السؤال للمراجعة'}
                    title={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ للمراجعة'}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      isBookmarked
                        ? 'text-gold bg-gold-soft'
                        : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
                    }`}
                  >
                    <Bookmark
                      className="w-4 h-4"
                      fill={isBookmarked ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                  {q.isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditQuestion(q)}
                        aria-label="تعديل السؤال"
                        title="تعديل السؤال"
                        className="p-2 rounded-lg text-ink-muted hover:text-accent hover:bg-accent-soft transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q)}
                        aria-label="حذف السؤال"
                        title="حذف السؤال"
                        className="p-2 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Question prompt */}
              <h3
                dir={englishPrompt ? 'ltr' : 'rtl'}
                className={`text-base sm:text-lg font-semibold text-ink leading-relaxed ${
                  englishPrompt ? 'text-left' : 'text-right'
                }`}
              >
                {q.prompt}
              </h3>

              {/* MCQ Options preview when present */}
              {q.type === 'mcq' && q.options && q.options.length > 0 && (
                <ul
                  dir={englishPrompt ? 'ltr' : 'rtl'}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  {q.options.map((opt, optIdx) => {
                    const isCorrectOpt = isRevealed && q.correctOptionIndex === optIdx;
                    return (
                      <li
                        key={optIdx}
                        className={`px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 transition-colors ${
                          isCorrectOpt
                            ? 'bg-success-soft border-success/40 text-success font-semibold'
                            : 'bg-canvas border-border-hairline text-ink'
                        }`}
                      >
                        <span>
                          {toArabicDigits(optIdx + 1)}. {opt}
                        </span>
                        {isCorrectOpt && (
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Hint block */}
              {showHint && q.hint && (
                <div className="bg-gold-soft/70 rounded-lg px-4 py-3 text-sm text-ink">
                  <span className="font-semibold text-gold ml-1">تلميح:</span>
                  {q.hint}
                </div>
              )}

              {/* Answer & explanation block */}
              {isRevealed && (
                <div className="bg-accent-soft/60 border border-accent/20 rounded-lg px-4 py-3.5 space-y-1.5">
                  <p className="text-sm sm:text-base font-semibold text-accent">
                    الإجابة النموذجية: {q.answer}
                  </p>
                  {q.explanation && (
                    <p className="text-sm text-ink leading-relaxed">{q.explanation}</p>
                  )}
                </div>
              )}

              {/* Bottom action row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {isRevealed ? (
                      <>
                        <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إخفاء الإجابة
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إظهار الإجابة
                      </>
                    )}
                  </button>

                  {q.hint && (
                    <button
                      type="button"
                      onClick={() => toggleHint(q.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-muted text-ink text-xs sm:text-sm font-medium hover:bg-border-hairline transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {showHint ? 'إخفاء التلميح' : 'تلميح'}
                    </button>
                  )}
                </div>

                {/* Mastery status buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSetMastery(q, mastery === 'mastered' ? 'new' : 'mastered')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mastery === 'mastered'
                        ? 'bg-success-soft text-success'
                        : 'text-ink-muted hover:text-success hover:bg-success-soft/60'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {mastery === 'mastered' ? MASTERY_LABELS.mastered : 'أتقنته'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetMastery(q, mastery === 'review' ? 'new' : 'review')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      mastery === 'review'
                        ? 'bg-danger-soft text-danger'
                        : 'text-ink-muted hover:text-danger hover:bg-danger-soft/60'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    {mastery === 'review' ? MASTERY_LABELS.review : 'أعده لاحقاً'}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
