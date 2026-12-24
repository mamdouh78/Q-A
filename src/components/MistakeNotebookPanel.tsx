import {
  BookMarked,
  BookOpen,
  CheckCircle2,
  PenLine,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SUBJECT_MAP, TYPE_LABELS, toArabicDigits } from '../data/grades';
import { recordLabCompletion } from '../lib/achievements';
import { gradeWrittenAnswer } from '../lib/answerGrading';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import type { QuestionProgress, StudyQuestion } from '../types';
import { speakText } from './InteractiveExamLab';

interface MistakeNotebookPanelProps {
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  gradeId?: string;
  onRecordAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
  onReviewInStudyBook?: (q: StudyQuestion) => void;
}

export function MistakeNotebookPanel({
  questions,
  progressMap,
  gradeId,
  onRecordAnswer,
  onReviewInStudyBook,
}: MistakeNotebookPanelProps) {
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [writtenDrafts, setWrittenDrafts] = useState<Record<string, string>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'correct' | 'wrong'>>({});

  const mistakeQuestions = useMemo(() => {
    return questions.filter((q) => {
      if (gradeId && gradeId !== 'all' && q.gradeId !== gradeId) return false;
      const p = progressMap[q.id];
      if (!p) return false;
      return (
        p.mastery === 'review' ||
        (p.attemptsCount > 0 && p.correctCount < p.attemptsCount && p.mastery !== 'mastered')
      );
    });
  }, [questions, progressMap, gradeId]);

  const subjectIds = useMemo(
    () => Array.from(new Set(mistakeQuestions.map((q) => q.subjectId))),
    [mistakeQuestions],
  );

  const visibleItems = useMemo(
    () =>
      mistakeQuestions.filter(
        (q) => subjectFilter === 'all' || q.subjectId === subjectFilter,
      ),
    [mistakeQuestions, subjectFilter],
  );

  const handleCheckCorrect = (q: StudyQuestion, isCorrect: boolean) => {
    setFeedbackMap((prev) => ({ ...prev, [q.id]: isCorrect ? 'correct' : 'wrong' }));
    setRevealedIds((prev) => ({ ...prev, [q.id]: true }));
    if (isCorrect) {
      playCorrectSound();
      recordLabCompletion('mistake_cleared');
    } else {
      playWrongSound();
    }
    onRecordAnswer(q, isCorrect);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
      <div className="px-6 py-5 border-b border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-danger-soft text-danger flex items-center justify-center shrink-0">
            <BookMarked className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              كراسة المراجعة والأخطاء المتكررة ({toArabicDigits(mistakeQuestions.length)})
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              تجمع تلقائياً كل سؤال أخطأت فيه في الاختبارات لتراجعه وتتقنه فيُرفع من الكراسة فوراً.
            </p>
          </div>
        </div>

        {subjectIds.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              الكل
            </button>
            {subjectIds.map((sid) => (
              <button
                key={sid}
                type="button"
                onClick={() => setSubjectFilter(sid)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  subjectFilter === sid
                    ? 'bg-accent text-white'
                    : 'bg-surface-muted text-ink-muted hover:text-ink'
                }`}
              >
                {SUBJECT_MAP[sid]?.shortName || sid}
              </button>
            ))}
          </div>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <div className="p-8 text-center space-y-2">
          <CheckCircle2 className="w-9 h-9 text-success mx-auto" aria-hidden="true" />
          <p className="text-base font-bold text-ink">كراسة الأخطاء نظيفة تماماً!</p>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
            لا توجد أسئلة متكررة تحتاج مراجعة حالياً. أي سؤال تخطئ فيه أثناء الاختبارات سيُضاف هنا
            تلقائياً لتتدرّب عليه لاحقاً.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border-hairline">
          {visibleItems.map((q) => {
            const p = progressMap[q.id];
            const fb = feedbackMap[q.id];
            const revealed = Boolean(revealedIds[q.id]);
            const errorsCount = p ? Math.max(1, p.attemptsCount - p.correctCount) : 1;

            return (
              <article key={q.id} className="p-5 sm:p-6 space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1 flex-1 min-w-0">
                    <p className="text-[11px] text-ink-muted">
                      {SUBJECT_MAP[q.subjectId]?.name || q.subjectId} · {TYPE_LABELS[q.type]} ·{' '}
                      <span className="text-danger font-semibold">
                        تكرر الخطأ {toArabicDigits(errorsCount)} مرة
                      </span>
                    </p>
                    <h3 className="text-sm sm:text-base font-bold text-ink leading-relaxed">
                      {q.prompt}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {onReviewInStudyBook && (
                      <button
                        type="button"
                        onClick={() => onReviewInStudyBook(q)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-[11px] font-bold hover:bg-accent hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        راجع الشرح في ذاكرلي
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => speakText(q.prompt, 'ar')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-ink-muted hover:text-accent hover:bg-accent-soft transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      استمع
                    </button>
                  </div>
                </div>

                {q.type === 'mcq' && q.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleCheckCorrect(q, idx === q.correctOptionIndex)}
                        className="px-3.5 py-2 rounded-lg border border-border-hairline bg-canvas text-right text-xs sm:text-sm font-medium text-ink hover:border-accent hover:bg-accent-soft/40 transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {q.type === 'true_false' && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleCheckCorrect(q, q.booleanAnswer === true)}
                      className="px-4 py-2 rounded-lg border border-border-hairline bg-canvas text-xs sm:text-sm font-semibold text-ink hover:border-accent cursor-pointer"
                    >
                      ( ✓ ) صحيحة
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCheckCorrect(q, q.booleanAnswer === false)}
                      className="px-4 py-2 rounded-lg border border-border-hairline bg-canvas text-xs sm:text-sm font-semibold text-ink hover:border-accent cursor-pointer"
                    >
                      ( ✗ ) خطأ
                    </button>
                  </div>
                )}

                {q.type === 'qa' && (
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={writtenDrafts[q.id] || ''}
                      onChange={(e) =>
                        setWrittenDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="اكتب الإجابة الصحيحة لتأكيد الإتقان..."
                      className="flex-1 px-3.5 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = gradeWrittenAnswer(q, writtenDrafts[q.id] || '');
                        handleCheckCorrect(q, res.status === 'correct');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover whitespace-nowrap cursor-pointer"
                    >
                      <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                      تحقّق
                    </button>
                  </div>
                )}

                {revealed && (
                  <div
                    className={`rounded-lg px-4 py-2.5 text-xs sm:text-sm border space-y-1 ${
                      fb === 'correct'
                        ? 'bg-success-soft/70 border-success/30 text-success'
                        : 'bg-danger-soft/70 border-danger/30 text-danger'
                    }`}
                  >
                    <p className="font-bold flex items-center gap-1.5">
                      {fb === 'correct' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          أحسنت! تم إتقان السؤال ورفعه من كراسة الأخطاء
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 shrink-0" />
                          حاول مرة أخرى — راجع الإجابة الصحيحة
                        </>
                      )}
                    </p>
                    <p className="text-ink font-medium">الإجابة النموذجية: {q.answer}</p>
                    {q.explanation && <p className="text-ink-muted">{q.explanation}</p>}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
