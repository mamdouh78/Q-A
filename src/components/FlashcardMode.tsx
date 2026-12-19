import { ArrowLeft, ArrowRight, Bookmark, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import type { MasteryStatus, QuestionProgress, StudyQuestion } from '../types';

interface FlashcardModeProps {
  questions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  onToggleBookmark: (q: StudyQuestion) => void;
  onSetMastery: (q: StudyQuestion, mastery: MasteryStatus) => void;
}

export function FlashcardMode({
  questions,
  progressMap,
  onToggleBookmark,
  onSetMastery,
}: FlashcardModeProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const safeIndex = Math.min(index, Math.max(0, questions.length - 1));
  const current = questions[safeIndex];

  const questionsSignature = questions.map((q) => q.id).join('|');
  useEffect(() => {
    setIndex(0);
    setFlipped(false);
    setShowHint(false);
  }, [questionsSignature]);

  const goNext = useCallback(() => {
    setFlipped(false);
    setShowHint(false);
    setIndex((prev) => (prev + 1) % questions.length);
  }, [questions.length]);

  const goPrev = useCallback(() => {
    setFlipped(false);
    setShowHint(false);
    setIndex((prev) => (prev - 1 + questions.length) % questions.length);
  }, [questions.length]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === 'ArrowLeft') {
        goNext();
      } else if (e.code === 'ArrowRight') {
        goPrev();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev]);

  if (!current) return null;

  const subject = SUBJECT_MAP[current.subjectId];
  const progress = progressMap[current.id];
  const isBookmarked = Boolean(progress?.bookmarked);
  const progressPercent = ((safeIndex + 1) / questions.length) * 100;

  const handleRate = (status: MasteryStatus) => {
    onSetMastery(current, status);
    if (questions.length > 1) {
      goNext();
    } else {
      setFlipped(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 py-2">
      {/* Progress bar */}
      <div className="flex items-center justify-between gap-4 text-sm text-ink-muted">
        <span className="tabular-nums font-medium text-ink">
          البطاقة {toArabicDigits(safeIndex + 1)} من {toArabicDigits(questions.length)}
        </span>
        <span className="text-xs hidden sm:inline">
          اختصار لوحة المفاتيح: مسافة لقلب البطاقة · الأسهم للتنقل
        </span>
      </div>
      <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-transform origin-right"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>

      {/* Flip Card Stage */}
      <div className="flashcard-stage w-full">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          aria-label={flipped ? 'عرض السؤال' : 'اقلب البطاقة لعرض الإجابة'}
          className={`flashcard-inner relative w-full min-h-[340px] sm:min-h-[370px] cursor-pointer select-none ${
            flipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front: Question */}
          <div className="flashcard-face absolute inset-0 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                <span className="font-semibold text-ink">{subject?.shortName || current.subjectId}</span>
                <span aria-hidden="true">·</span>
                <span>{TERM_LABELS[current.term]}</span>
                <span aria-hidden="true">·</span>
                <span>{TYPE_LABELS[current.type]}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(current);
                }}
                aria-label={isBookmarked ? 'إزالة من المحفوظات' : 'حفظ البطاقة'}
                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                  isBookmarked ? 'text-gold bg-gold-soft' : 'text-ink-muted hover:bg-surface-muted'
                }`}
              >
                <Bookmark
                  className="w-4 h-4"
                  fill={isBookmarked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div className="my-auto py-6 text-center space-y-4">
              <p className="text-xs font-semibold text-accent">السؤال</p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink leading-relaxed">
                {current.prompt}
              </h3>

              {showHint && current.hint && (
                <p className="text-sm text-ink bg-gold-soft/75 rounded-lg px-4 py-2.5 max-w-lg mx-auto">
                  تلميح: {current.hint}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-border-hairline">
              {current.hint ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowHint((h) => !h);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" aria-hidden="true" />
                  {showHint ? 'إخفاء التلميح' : 'عرض تلميح'}
                </button>
              ) : (
                <span />
              )}
              <span className="text-xs font-semibold text-accent">اضغط لقلب البطاقة وإظهار الإجابة</span>
            </div>
          </div>

          {/* Back: Answer */}
          <div className="flashcard-face flashcard-back absolute inset-0 bg-accent-soft border border-accent/25 rounded-2xl p-6 sm:p-10 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-accent">الإجابة النموذجية</span>
              <span className="text-xs text-ink-muted">{subject?.shortName || current.subjectId}</span>
            </div>

            <div className="my-auto py-6 text-center space-y-4">
              <p className="font-display text-xl sm:text-2xl font-bold text-ink leading-relaxed">
                {current.answer}
              </p>
              {current.explanation && (
                <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl mx-auto">
                  {current.explanation}
                </p>
              )}
            </div>

            <div className="text-center pt-2 border-t border-accent/15">
              <span className="text-xs text-ink-muted">اضغط على البطاقة للعودة إلى السؤال</span>
            </div>
          </div>
        </div>
      </div>

      {/* Self-Rating Actions */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => handleRate('review')}
          className="flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-4 rounded-xl bg-surface border border-border-hairline text-sm font-semibold text-danger hover:bg-danger-soft hover:border-danger/30 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>تحتاج مراجعة</span>
        </button>
        <button
          type="button"
          onClick={() => handleRate('learning')}
          className="flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-4 rounded-xl bg-surface border border-border-hairline text-sm font-semibold text-gold hover:bg-gold-soft hover:border-gold/30 transition-colors cursor-pointer"
        >
          <span>قيد التدريب</span>
        </button>
        <button
          type="button"
          onClick={() => handleRate('mastered')}
          className="flex flex-col sm:flex-row items-center justify-center gap-2 py-3 px-4 rounded-xl bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>أعرفه جيداً</span>
        </button>
      </div>

      {/* Navigation row */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
          السابق
        </button>
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="px-4 py-2 rounded-lg text-sm font-semibold text-accent hover:bg-accent-soft transition-colors cursor-pointer"
        >
          {flipped ? 'إظهار السؤال' : 'إظهار الإجابة'}
        </button>
        <button
          type="button"
          onClick={goNext}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        >
          التالي
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
