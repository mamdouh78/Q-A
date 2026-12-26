import {
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Printer,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, toArabicDigits } from '../data/grades';
import { triggerSmartPrint } from '../lib/printAndExport';
import { playCorrectSound } from '../lib/soundEffects';
import type { GradeDefinition, StudyQuestion } from '../types';
import { speakText } from './InteractiveExamLab';

const EXAM_NIGHT_KEY = 'alidrisi_exam_night_ready_v1';

interface ExamNightPanelProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  gradeId: string;
}

function loadReadyMap(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(EXAM_NIGHT_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function ExamNightPanel({ grades, questions, gradeId }: ExamNightPanelProps) {
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [revealAll, setRevealAll] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [readyMap, setReadyMap] = useState<Record<string, boolean>>(() => loadReadyMap());
  const [hideMastered, setHideMastered] = useState<boolean>(false);

  const currentGrade = grades.find((g) => g.id === gradeId);

  useEffect(() => {
    setSubjectFilter('all');
    setRevealedIds({});
  }, [gradeId]);

  useEffect(() => {
    try {
      localStorage.setItem(EXAM_NIGHT_KEY, JSON.stringify(readyMap));
    } catch {
      // ignore storage errors
    }
  }, [readyMap]);

  const gradeTerm1Questions = useMemo(() => {
    return questions.filter(
      (q) => q.gradeId === gradeId && (q.term === 'term1' || q.isMidyear),
    );
  }, [questions, gradeId]);

  const availableSubjects = useMemo(() => {
    const set = new Set(gradeTerm1Questions.map((q) => q.subjectId));
    return Array.from(set);
  }, [gradeTerm1Questions]);

  const scopedQuestions = useMemo(() => {
    const base =
      subjectFilter === 'all'
        ? gradeTerm1Questions
        : gradeTerm1Questions.filter((q) => q.subjectId === subjectFilter);
    // Prioritize midyear / exam-night items first
    return [...base].sort((a, b) => {
      const aScore = (a.id.startsWith('en27-') ? 2 : 0) + (a.isMidyear ? 1 : 0);
      const bScore = (b.id.startsWith('en27-') ? 2 : 0) + (b.isMidyear ? 1 : 0);
      return bScore - aScore;
    });
  }, [gradeTerm1Questions, subjectFilter]);

  const readyCount = useMemo(
    () => scopedQuestions.filter((q) => readyMap[q.id]).length,
    [scopedQuestions, readyMap],
  );
  const readyPercent =
    scopedQuestions.length > 0 ? Math.round((readyCount / scopedQuestions.length) * 100) : 0;

  const visibleQuestions = useMemo(
    () => (hideMastered ? scopedQuestions.filter((q) => !readyMap[q.id]) : scopedQuestions),
    [scopedQuestions, hideMastered, readyMap],
  );

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleReady = (id: string) => {
    setReadyMap((prev) => {
      const nextVal = !prev[id];
      if (nextVal) playCorrectSound();
      return { ...prev, [id]: nextVal };
    });
  };

  const resetCurrentReady = () => {
    setReadyMap((prev) => {
      const next = { ...prev };
      scopedQuestions.forEach((q) => {
        delete next[q.id];
      });
      return next;
    });
  };

  return (
    <section id="exam-night-print-sheet" className="space-y-4">
      {/* Header & Readiness Bar */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-ink">
                ورقة إنقاذ ليلة الامتحان — {currentGrade?.shortName || ''} ({ACADEMIC_YEAR})
              </h2>
              <p className="text-xs text-ink-muted">
                مراجعة سريعة لأهم أسئلة الترم الأول: اضغط على السؤال لكشف الإجابة، وعلّم كل ما حفظته.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setRevealAll((r) => !r)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15489E] text-white text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              {revealAll ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {revealAll ? 'إخفاء الإجابات' : 'إظهار الكل للمراجعة'}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerSmartPrint({
                  elementId: 'exam-night-print-sheet',
                  title: `ورقة إنقاذ ليلة الامتحان — ${currentGrade?.shortName || ''}`,
                  filenameBase: 'alidrisi-exam-night-review',
                  delayMs: 180,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              طباعة الملخص
            </button>
          </div>
        </div>

        {/* Readiness Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink">
              نسبة استعدادك للمراجعة ({toArabicDigits(readyCount)} من {toArabicDigits(scopedQuestions.length)})
            </span>
            <span className="font-display font-extrabold text-accent tabular-nums">
              {toArabicDigits(readyPercent)}٪
            </span>
          </div>
          <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-transform origin-right duration-300"
              style={{ transform: `scaleX(${readyPercent / 100})` }}
            />
          </div>
        </div>

        {/* Subject Filter Pills (wrapped, no horizontal scroll) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-hairline/70 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-canvas border border-border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              كل المواد ({toArabicDigits(gradeTerm1Questions.length)})
            </button>
            {availableSubjects.map((sid) => {
              const cnt = gradeTerm1Questions.filter((q) => q.subjectId === sid).length;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setSubjectFilter(sid)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    subjectFilter === sid
                      ? 'bg-accent text-white'
                      : 'bg-canvas border border-border-hairline text-ink-muted hover:text-ink'
                  }`}
                >
                  {SUBJECT_MAP[sid]?.shortName || sid} ({toArabicDigits(cnt)})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideMastered((h) => !h)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer border ${
                hideMastered
                  ? 'bg-success-soft text-success border-success/40'
                  : 'bg-canvas text-ink-muted border-border-hairline'
              }`}
            >
              {hideMastered ? 'عرض الكل' : 'إخفاء المحفوظ فقط'}
            </button>
            {readyCount > 0 && (
              <button
                type="button"
                onClick={resetCurrentReady}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted hover:text-danger cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                تصفير
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Scroll-Contained Summary List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pl-1">
        {visibleQuestions.length === 0 ? (
          <div className="md:col-span-2 bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-success mx-auto" />
            <p className="text-sm font-bold text-ink">ممتاز! راجعت كل أسئلة هذا القسم بالكامل.</p>
          </div>
        ) : (
          visibleQuestions.map((q, idx) => {
            const isOpen = revealAll || Boolean(revealedIds[q.id]);
            const isReady = Boolean(readyMap[q.id]);
            const subName = SUBJECT_MAP[q.subjectId]?.shortName || q.subjectId;
            const english = q.subjectId === 'english';

            return (
              <article
                key={q.id}
                className={`rounded-xl border p-4 space-y-2.5 transition-colors ${
                  isReady
                    ? 'bg-success-soft/35 border-success/40'
                    : 'bg-surface border-border-hairline'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                    <span className="font-mono font-bold text-accent tabular-nums">
                      #{toArabicDigits(idx + 1)}
                    </span>
                    <span className="font-semibold">{subName}</span>
                    {q.id.startsWith('en27-') && (
                      <span className="text-gold font-bold">· متوقع</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 no-print shrink-0">
                    <button
                      type="button"
                      onClick={() => speakText(`${q.prompt} — ${q.answer}`, english ? 'en' : 'ar')}
                      title="استمع للسؤال والإجابة"
                      className="p-1.5 rounded-lg bg-canvas border border-border-hairline text-ink-muted hover:text-accent cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleReady(q.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        isReady
                          ? 'bg-success text-white'
                          : 'bg-canvas border border-border-hairline text-ink-muted hover:border-success hover:text-success'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {isReady ? 'حفظته' : 'حفظت'}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleReveal(q.id)}
                  dir={english ? 'ltr' : 'rtl'}
                  className={`w-full text-sm font-bold text-ink leading-snug cursor-pointer ${
                    english ? 'text-left' : 'text-right'
                  }`}
                >
                  {q.prompt}
                </button>

                {isOpen ? (
                  <div className="pt-2 border-t border-border-hairline/70 space-y-1 text-xs">
                    <p
                      dir={english ? 'ltr' : 'rtl'}
                      className={`font-bold text-success ${english ? 'text-left' : 'text-right'}`}
                    >
                      الإجابة: {q.answer}
                    </p>
                    {q.explanation && (
                      <p className="text-ink-muted leading-relaxed">{q.explanation}</p>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    className="text-[11px] font-semibold text-accent hover:underline cursor-pointer no-print"
                  >
                    اضغط لإظهار الإجابة
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
