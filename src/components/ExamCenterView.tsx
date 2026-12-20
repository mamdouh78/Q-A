import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Flag,
  MinusCircle,
  Play,
  RotateCcw,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MIDYEAR_EXAM_PAPERS, MINISTRY_EXAM_PAPERS } from '../data/midyearExams';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import type {
  ExamCategory,
  ExamPaperDefinition,
  GradeDefinition,
  StudentProfile,
  StudyQuestion,
  TermFilter,
} from '../types';

interface ExamCenterViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  defaultGradeId: string;
  activeStudent: StudentProfile | null;
  onOpenStudents: () => void;
  onChangeGrade: (gradeId: string) => void;
  onRecordAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
  onFinishExam: (
    gradeId: string,
    subjectId: string,
    term: TermFilter,
    total: number,
    correct: number,
    meta: { examTitle: string; examCategory: ExamCategory },
  ) => void;
  onOpenProgress: () => void;
  onOpenAddQuestion: (gradeId: string, subjectId?: string) => void;
}

type ExamPhase = 'setup' | 'active' | 'result';
type SetupTab = 'midyear' | 'ministry' | 'custom';
type GradingMode = 'end' | 'instant';
type ReviewFilter = 'all' | 'wrong' | 'unanswered' | 'correct';

interface ActiveExamMeta {
  title: string;
  subtitle: string;
  category: ExamCategory;
  subjectScope: string;
  term: TermFilter;
  totalMarks: number;
  durationMinutes: number;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getEgyptianRating(percent: number): { label: string; toneClass: string } {
  if (percent >= 85) return { label: 'ممتاز', toneClass: 'text-success bg-success-soft' };
  if (percent >= 75) return { label: 'جيد جداً', toneClass: 'text-accent bg-accent-soft' };
  if (percent >= 65) return { label: 'جيد', toneClass: 'text-accent bg-accent-soft' };
  if (percent >= 50) return { label: 'مقبول', toneClass: 'text-gold bg-gold-soft' };
  return { label: 'يحتاج مراجعة', toneClass: 'text-danger bg-danger-soft' };
}

function isEnglishPrompt(text: string): boolean {
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
  return latin > arabic * 1.4 && latin > 6;
}

function checkAnswer(q: StudyQuestion, value: number | boolean | undefined): boolean {
  if (value === undefined) return false;
  if (q.type === 'mcq' && typeof value === 'number') {
    return value === q.correctOptionIndex;
  }
  if (q.type === 'true_false' && typeof value === 'boolean') {
    return value === q.booleanAnswer;
  }
  return false;
}

function formatUserSelection(q: StudyQuestion, value: number | boolean | undefined): string {
  if (value === undefined) return 'لم تتم الإجابة';
  if (q.type === 'mcq' && typeof value === 'number') {
    return q.options?.[value] || '—';
  }
  if (q.type === 'true_false' && typeof value === 'boolean') {
    return value ? 'صح' : 'خطأ';
  }
  return '—';
}

function buildBalancedList(source: StudyQuestion[], target: number, scope: string): StudyQuestion[] {
  // Prioritize official mid-year exam style questions first
  const midyearFirst = [...shuffle(source.filter((q) => q.isMidyear)), ...shuffle(source.filter((q) => !q.isMidyear))];
  if (scope !== 'all') {
    return midyearFirst.slice(0, target);
  }
  const bySub: Record<string, StudyQuestion[]> = {};
  midyearFirst.forEach((q) => {
    if (!bySub[q.subjectId]) bySub[q.subjectId] = [];
    bySub[q.subjectId].push(q);
  });
  const buckets = Object.values(bySub);
  const picked: StudyQuestion[] = [];
  let round = 0;
  while (picked.length < target && round < 50) {
    let added = false;
    for (const bucket of buckets) {
      if (bucket[round] && picked.length < target) {
        picked.push(bucket[round]);
        added = true;
      }
    }
    if (!added) break;
    round += 1;
  }
  return picked;
}

export function ExamCenterView({
  grades,
  questions,
  defaultGradeId,
  activeStudent,
  onOpenStudents,
  onChangeGrade,
  onRecordAnswer,
  onFinishExam,
  onOpenProgress,
  onOpenAddQuestion,
}: ExamCenterViewProps) {
  const safeDefaultGrade = grades.some((g) => g.id === defaultGradeId)
    ? defaultGradeId
    : grades[3]?.id || grades[0]?.id || 'grade-4p';

  const [phase, setPhase] = useState<ExamPhase>('setup');
  const [setupTab, setSetupTab] = useState<SetupTab>('midyear');
  const [gradeId, setGradeId] = useState<string>(safeDefaultGrade);
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [term, setTerm] = useState<TermFilter>('term1');
  const [desiredCount, setDesiredCount] = useState<number>(15);
  const [gradingMode, setGradingMode] = useState<GradingMode>('end');
  const [useTimer, setUseTimer] = useState<boolean>(true);

  useEffect(() => {
    if (activeStudent && grades.some((g) => g.id === activeStudent.gradeId) && phase === 'setup') {
      setGradeId(activeStudent.gradeId);
      setSubjectScope('all');
    }
  }, [activeStudent, grades, phase]);

  // Active exam state
  const [examItems, setExamItems] = useState<StudyQuestion[]>([]);
  const [activeMeta, setActiveMeta] = useState<ActiveExamMeta>({
    title: 'اختبار عام',
    subtitle: '',
    category: 'custom',
    subjectScope: 'all',
    term: 'term1',
    totalMarks: 20,
    durationMinutes: 15,
  });
  const [answers, setAnswers] = useState<Record<string, number | boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [confirmSubmit, setConfirmSubmit] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const activeGrade = grades.find((g) => g.id === gradeId) || grades[0];

  // Auto-gradable pool in grade & term
  const autoGradableInGrade = useMemo(
    () =>
      questions.filter(
        (q) =>
          q.gradeId === gradeId &&
          (q.type === 'mcq' || q.type === 'true_false') &&
          (term === 'all' || q.term === term),
      ),
    [questions, gradeId, term],
  );

  // Mid-year ready-made official-style papers for current grade
  const gradeMidyearPapers = useMemo(
    () => MIDYEAR_EXAM_PAPERS.filter((p) => p.gradeId === gradeId),
    [gradeId],
  );

  const gradeMinistryPapers = useMemo(
    () => MINISTRY_EXAM_PAPERS.filter((p) => p.gradeId === gradeId),
    [gradeId],
  );

  const subjectCoverage = useMemo(() => {
    const ids = activeGrade?.subjectIds || [];
    return ids.map((sid) => ({
      id: sid,
      subject: SUBJECT_MAP[sid],
      autoCount: autoGradableInGrade.filter((q) => q.subjectId === sid).length,
      totalCount: questions.filter(
        (q) => q.gradeId === gradeId && q.subjectId === sid && (term === 'all' || q.term === term),
      ).length,
    }));
  }, [activeGrade, autoGradableInGrade, questions, gradeId, term]);

  const pool = useMemo(() => {
    if (subjectScope === 'all') return autoGradableInGrade;
    return autoGradableInGrade.filter((q) => q.subjectId === subjectScope);
  }, [autoGradableInGrade, subjectScope]);

  const countOptions = useMemo(() => {
    const opts = [5, 10, 15, 20].filter((n) => n < pool.length);
    if (pool.length > 0) opts.push(pool.length);
    return opts;
  }, [pool.length]);

  const finalizeExam = useCallback(
    (items: StudyQuestion[], currentAnswers: Record<string, number | boolean>, meta: ActiveExamMeta) => {
      let correctTotal = 0;
      items.forEach((q) => {
        const val = currentAnswers[q.id];
        const isCorrect = checkAnswer(q, val);
        if (isCorrect) correctTotal += 1;
        if (val !== undefined) {
          onRecordAnswer(q, isCorrect);
        }
      });
      setConfirmSubmit(false);
      setReviewFilter('all');
      setPhase('result');
      onFinishExam(gradeId, meta.subjectScope, meta.term, items.length, correctTotal, {
        examTitle: meta.title,
        examCategory: meta.category,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [gradeId, onFinishExam, onRecordAnswer],
  );

  const latestState = useMemo(
    () => ({ examItems, answers, activeMeta, finalizeExam }),
    [examItems, answers, activeMeta, finalizeExam],
  );
  const [timerSnapshot, setTimerSnapshot] = useState(latestState);
  useEffect(() => {
    setTimerSnapshot(latestState);
  }, [latestState]);

  useEffect(() => {
    if (phase !== 'active') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      if (useTimer) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            timerSnapshot.finalizeExam(
              timerSnapshot.examItems,
              timerSnapshot.answers,
              timerSnapshot.activeMeta,
            );
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, useTimer, timerSnapshot]);

  const launchExam = (items: StudyQuestion[], meta: ActiveExamMeta, enableTimer: boolean, mode: GradingMode) => {
    if (items.length === 0) return;
    setExamItems(items);
    setActiveMeta(meta);
    setUseTimer(enableTimer);
    setGradingMode(mode);
    setAnswers({});
    setFlagged({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setSecondsLeft(Math.max(120, meta.durationMinutes * 60));
    setConfirmSubmit(false);
    setPhase('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPaperQuestions = (paper: ExamPaperDefinition): StudyQuestion[] => {
    const allAutoForGrade = questions.filter(
      (q) => q.gradeId === paper.gradeId && (q.type === 'mcq' || q.type === 'true_false'),
    );
    const term1Match = allAutoForGrade.filter(
      (q) => q.term === 'term1' && (paper.subjectId === 'all' || q.subjectId === paper.subjectId),
    );
    const picked = buildBalancedList(term1Match, paper.targetCount, paper.subjectId);
    if (picked.length < Math.min(6, paper.targetCount)) {
      const seen = new Set(picked.map((q) => q.id));
      const extras = shuffle(
        allAutoForGrade.filter(
          (q) =>
            !seen.has(q.id) &&
            (paper.subjectId === 'all' || q.subjectId === paper.subjectId),
        ),
      );
      for (const ex of extras) {
        if (picked.length >= paper.targetCount) break;
        picked.push(ex);
      }
    }
    return picked;
  };

  const handleStartMidyearPaper = (paper: ExamPaperDefinition) => {
    const items = getPaperQuestions(paper);
    launchExam(
      items,
      {
        title: paper.title,
        subtitle: paper.subtitle,
        category: 'midyear',
        subjectScope: paper.subjectId,
        term: paper.term,
        totalMarks: paper.totalMarks,
        durationMinutes: paper.durationMinutes,
      },
      true,
      'end', // Real exam simulation: graded upon submission
    );
  };

  const handleStartFromCustom = () => {
    if (pool.length === 0) return;
    const target = Math.min(desiredCount, pool.length);
    const items = buildBalancedList(pool, target, subjectScope);
    const subLabel = subjectScope === 'all' ? 'شامل لجميع المواد' : SUBJECT_MAP[subjectScope]?.name || subjectScope;
    launchExam(
      items,
      {
        title: `اختبار ${subLabel} — ${activeGrade?.shortName || ''}`,
        subtitle: `${TERM_LABELS[term]} · ${toArabicDigits(items.length)} سؤال`,
        category: term === 'term1' ? 'midyear' : 'custom',
        subjectScope,
        term,
        totalMarks: items.length * 2,
        durationMinutes: Math.max(5, items.length),
      },
      useTimer,
      gradingMode,
    );
  };

  const handleSelectAnswer = (q: StudyQuestion, val: number | boolean) => {
    if (gradingMode === 'instant' && answers[q.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [q.id]: val }));
    setConfirmSubmit(false);
  };

  const currentQuestion = examItems[currentIdx];

  useEffect(() => {
    if (phase !== 'active' || !currentQuestion) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'ArrowLeft' && currentIdx + 1 < examItems.length) {
        setCurrentIdx((i) => i + 1);
      } else if (e.code === 'ArrowRight' && currentIdx > 0) {
        setCurrentIdx((i) => i - 1);
      } else if (currentQuestion.type === 'mcq' && currentQuestion.options) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < currentQuestion.options.length) {
          handleSelectAnswer(currentQuestion, idx);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ===================== PHASE 1: SETUP =====================
  if (phase === 'setup') {
    const effectiveCount = Math.min(desiredCount, pool.length);
    const totalMinutes = Math.max(5, effectiveCount);

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-border-hairline pb-6">
          <div>
            <p className="text-xs font-semibold text-accent mb-1.5">
              امتحانات منتصف العام والاختبارات الرسمية · {ACADEMIC_YEAR}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              مركز الاختبارات بنظام الورقة الامتحانية الحقيقية
            </h1>
            <p className="text-sm sm:text-base text-ink-muted mt-1.5 max-w-2xl">
              اختبر نفسك بنماذج امتحانات منتصف العام الجاهزة بمؤقّت وتصحيح تلقائي وشهادة نتيجة باسم الطالب، أو أنشئ اختباراً مخصصاً لأي مادة.
            </p>
          </div>

          {/* Active Student Strip */}
          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-surface border border-border-hairline hover:border-accent transition-colors text-right shrink-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">الطالب المؤدّي للاختبار</p>
              <p className="text-sm font-bold text-ink">
                {activeStudent ? activeStudent.name : 'اختر اسم الطالب أو أضف ابناً'}
              </p>
            </div>
          </button>
        </div>

        {/* Grade Picker + Setup Mode Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl self-start overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setSetupTab('midyear')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                setupTab === 'midyear' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              نماذج منتصف العام ({toArabicDigits(gradeMidyearPapers.length)})
            </button>
            <button
              type="button"
              onClick={() => setSetupTab('ministry')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                setupTab === 'ministry' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              اختبارات كتب الوزارة والملازم ({toArabicDigits(gradeMinistryPapers.length)})
            </button>
            <button
              type="button"
              onClick={() => setSetupTab('custom')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                setupTab === 'custom' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              بناء اختبار مخصص
            </button>
          </div>

          <label className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-ink-muted whitespace-nowrap">الصف الدراسي:</span>
            <select
              value={gradeId}
              onChange={(e) => {
                const next = e.target.value;
                setGradeId(next);
                setSubjectScope('all');
                onChangeGrade(next);
              }}
              className="px-3.5 py-2 rounded-lg border border-border-hairline bg-surface text-sm text-ink font-semibold focus:border-accent focus:outline-none cursor-pointer"
            >
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {setupTab === 'midyear' ? (
          <div className="space-y-6">
            {gradeMidyearPapers.length === 0 ? (
              <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
                <p className="text-base font-bold text-ink">لا توجد نماذج منتصف عام جاهزة لهذا الصف المخصص.</p>
                <p className="text-sm text-ink-muted">يمكنك الانتقال لتبويب «بناء اختبار مخصص» أو إضافة أسئلة خاصة بالصف.</p>
                <button
                  type="button"
                  onClick={() => setSetupTab('custom')}
                  className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover cursor-pointer"
                >
                  بناء اختبار مخصص
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {gradeMidyearPapers.map((paper, idx) => {
                  const availableCount = getPaperQuestions(paper).length;
                  const isFull = paper.subjectId === 'all';
                  return (
                    <article
                      key={paper.id}
                      className={`flex flex-col rounded-2xl border p-6 space-y-4 ${
                        idx === 0
                          ? 'bg-[#F0F5FC] border-[#15489E]/30'
                          : 'bg-surface border-border-hairline'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isFull ? 'bg-[#15489E] text-white' : 'bg-accent-soft text-accent'
                          }`}
                        >
                          {isFull ? (
                            <Award className="w-5 h-5" aria-hidden="true" />
                          ) : (
                            <FileText className="w-5 h-5" aria-hidden="true" />
                          )}
                        </div>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {toArabicDigits(paper.totalMarks)} درجة · {toArabicDigits(paper.durationMinutes)} دقيقة
                        </span>
                      </div>

                      <div className="space-y-1.5 flex-1">
                        <h2 className="font-display text-base sm:text-lg font-bold text-ink leading-snug">
                          {paper.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                          {paper.subtitle}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border-hairline flex items-center justify-between gap-3 mt-auto">
                        <span className="text-xs text-ink-muted tabular-nums">
                          {toArabicDigits(availableCount)} سؤال موضوعي
                        </span>
                        <button
                          type="button"
                          disabled={availableCount === 0}
                          onClick={() => handleStartMidyearPaper(paper)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ابدأ الامتحان
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : setupTab === 'ministry' ? (
          <div className="space-y-6">
            {gradeMinistryPapers.length === 0 ? (
              <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
                <p className="text-base font-bold text-ink">لا توجد اختبارات وزارة وملازم مسجلة لهذا الصف حالياً.</p>
                <button
                  type="button"
                  onClick={() => setSetupTab('custom')}
                  className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover cursor-pointer"
                >
                  بناء اختبار مخصص
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {gradeMinistryPapers.map((paper, idx) => {
                  const availableCount = getPaperQuestions(paper).length;
                  return (
                    <article
                      key={paper.id}
                      className={`flex flex-col rounded-2xl border p-6 space-y-4 ${
                        idx === 0
                          ? 'bg-[#EAF5F0] border-emerald-600/30'
                          : 'bg-surface border-border-hairline'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                          <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <span className="text-xs text-ink-muted tabular-nums">
                          {toArabicDigits(paper.totalMarks)} درجة · {toArabicDigits(paper.durationMinutes)} دقيقة
                        </span>
                      </div>

                      <div className="space-y-1.5 flex-1">
                        <h2 className="font-display text-base sm:text-lg font-bold text-ink leading-snug">
                          {paper.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                          {paper.subtitle}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-border-hairline flex items-center justify-between gap-3 mt-auto">
                        <span className="text-xs text-ink-muted tabular-nums">
                          {toArabicDigits(availableCount)} سؤال وزاري
                        </span>
                        <button
                          type="button"
                          disabled={availableCount === 0}
                          onClick={() => handleStartMidyearPaper(paper)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ابدأ اختبار الوزارة والملازم
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Custom Exam Builder Form */}
            <section className="lg:col-span-7 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-xl font-bold text-ink">إعدادات الاختبار المخصص</h2>

              <label className="block space-y-1.5 max-w-xs">
                <span className="text-xs font-semibold text-ink">الفصل الدراسي</span>
                <select
                  value={term}
                  onChange={(e) => setTerm(e.target.value as TermFilter)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
                >
                  <option value="term1">{TERM_LABELS.term1} (منتصف العام)</option>
                  <option value="term2">{TERM_LABELS.term2}</option>
                  <option value="all">{TERM_LABELS.all} معاً</option>
                </select>
              </label>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-ink block">نطاق الاختبار (المادة)</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSubjectScope('all')}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      subjectScope === 'all'
                        ? 'bg-accent text-white'
                        : 'bg-surface-muted text-ink-muted hover:text-ink'
                    }`}
                  >
                    اختبار شامل لجميع المواد ({toArabicDigits(autoGradableInGrade.length)})
                  </button>
                  {subjectCoverage.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSubjectScope(item.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        subjectScope === item.id
                          ? 'bg-accent text-white'
                          : 'bg-surface-muted text-ink-muted hover:text-ink'
                      }`}
                    >
                      {item.subject?.shortName || item.id} ({toArabicDigits(item.autoCount)})
                    </button>
                  ))}
                </div>
              </div>

              {pool.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-ink block">عدد الأسئلة</span>
                  <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-surface-muted rounded-lg">
                    {countOptions.map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setDesiredCount(cnt)}
                        className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                          effectiveCount === cnt
                            ? 'bg-surface text-ink shadow-sm'
                            : 'text-ink-muted hover:text-ink'
                        }`}
                      >
                        {cnt === pool.length ? `الكل (${toArabicDigits(cnt)})` : toArabicDigits(cnt)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-ink block">نمط التصحيح</span>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setGradingMode('end')}
                      className={`text-right px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                        gradingMode === 'end'
                          ? 'border-accent bg-accent-soft text-accent font-semibold'
                          : 'border-border-hairline bg-canvas text-ink hover:border-accent/40'
                      }`}
                    >
                      تصحيح تلقائي عند التسليم (رسمي)
                    </button>
                    <button
                      type="button"
                      onClick={() => setGradingMode('instant')}
                      className={`text-right px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                        gradingMode === 'instant'
                          ? 'border-accent bg-accent-soft text-accent font-semibold'
                          : 'border-border-hairline bg-canvas text-ink hover:border-accent/40'
                      }`}
                    >
                      تصحيح فوري بعد كل سؤال
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-ink block">المؤقّت الزمني</span>
                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setUseTimer(true)}
                      className={`text-right px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                        useTimer
                          ? 'border-accent bg-accent-soft text-accent font-semibold'
                          : 'border-border-hairline bg-canvas text-ink hover:border-accent/40'
                      }`}
                    >
                      مؤقّت تلقائي ({toArabicDigits(totalMinutes)} دقيقة)
                    </button>
                    <button
                      type="button"
                      onClick={() => setUseTimer(false)}
                      className={`text-right px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                        !useTimer
                          ? 'border-accent bg-accent-soft text-accent font-semibold'
                          : 'border-border-hairline bg-canvas text-ink hover:border-accent/40'
                      }`}
                    >
                      بدون وقت محدد
                    </button>
                  </div>
                </div>
              </div>

              {pool.length === 0 ? (
                <div className="bg-gold-soft/70 rounded-xl p-5 space-y-3">
                  <p className="text-sm font-semibold text-ink">
                    لا توجد أسئلة اختيار من متعدد أو صح/خطأ متاحة حالياً لهذا الاختيار.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenAddQuestion(gradeId, subjectScope === 'all' ? undefined : subjectScope)}
                    className="px-4 py-2 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
                  >
                    أضف سؤالاً لهذا الاختبار
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-border-hairline">
                  <p className="text-xs text-ink-muted tabular-nums">
                    سيتم سحب {toArabicDigits(effectiveCount)} سؤال موضوعي قابل للتصحيح التلقائي
                    {subjectScope === 'all' ? ' موزّعة بتوازن بين جميع المواد.' : '.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleStartFromCustom}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-accent text-white text-sm sm:text-base font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                    بدء الاختبار
                  </button>
                </div>
              )}
            </section>

            {/* Subject Coverage Matrix */}
            <aside className="lg:col-span-5 bg-surface border border-border-hairline rounded-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-border-hairline">
                <h2 className="font-display text-lg font-bold text-ink">
                  تغطية مواد {activeGrade?.shortName}
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  {TERM_LABELS[term]} · أسئلة التصحيح التلقائي مقارنةً بإجمالي بنك الصف
                </p>
              </div>
              <div className="divide-y divide-border-hairline">
                {subjectCoverage.map((row) => (
                  <div key={row.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">{row.subject?.name || row.id}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {toArabicDigits(row.autoCount)} للتصحيح التلقائي · {toArabicDigits(row.totalCount)} إجمالي
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={row.autoCount === 0}
                      onClick={() => {
                        const subItems = shuffle(autoGradableInGrade.filter((q) => q.subjectId === row.id));
                        if (subItems.length > 0) {
                          launchExam(
                            subItems,
                            {
                              title: `اختبار سريع — ${row.subject?.name || row.id} (${activeGrade?.shortName || ''})`,
                              subtitle: TERM_LABELS[term],
                              category: 'custom',
                              subjectScope: row.id,
                              term,
                              totalMarks: subItems.length * 2,
                              durationMinutes: Math.max(5, subItems.length),
                            },
                            true,
                            'end',
                          );
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-surface-muted text-ink text-xs font-semibold hover:bg-accent hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                    >
                      اختبار سريع
                    </button>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}
      </div>
    );
  }

  // ===================== PHASE 2: OFFICIAL EXAM PAPER =====================
  if (phase === 'active' && currentQuestion) {
    const answeredCount = examItems.filter((q) => answers[q.id] !== undefined).length;
    const unansweredCount = examItems.length - answeredCount;
    const flaggedCount = examItems.filter((q) => flagged[q.id]).length;
    const currentAnswer = answers[currentQuestion.id];
    const isAnswered = currentAnswer !== undefined;
    const isCurrentCorrect = isAnswered && checkAnswer(currentQuestion, currentAnswer);
    const subject = SUBJECT_MAP[currentQuestion.subjectId];
    const english = isEnglishPrompt(currentQuestion.prompt);
    const timerUrgent = useTimer && secondsLeft <= 60;

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Authentic Official Exam Paper Header */}
        <div className="bg-surface border border-border-hairline rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-3.5">
            <div>
              <p className="text-[11px] font-semibold text-accent">
                محاكاة ورقة الامتحان الرسمية · إدارة الإدريسي التعليمية · العام الدراسي {ACADEMIC_YEAR}
              </p>
              <h1 className="font-display text-lg sm:text-xl font-extrabold text-ink mt-0.5">
                {activeMeta.title}
              </h1>
            </div>

            <div className="flex items-center gap-3">
              {useTimer && (
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3.5 py-1.5 rounded-lg ${
                    timerUrgent ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink'
                  }`}
                >
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {formatClock(secondsLeft)}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (unansweredCount > 0 && !confirmSubmit) {
                    setConfirmSubmit(true);
                  } else {
                    finalizeExam(examItems, answers, activeMeta);
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                تسليم الورقة والتصحيح
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-ink-muted">
            <span>
              اسم الطالب:{' '}
              <strong className="text-ink">{activeStudent?.name || 'طالب زائر'}</strong>
            </span>
            <span>
              الصف: <strong className="text-ink">{activeGrade?.name}</strong>
            </span>
            <span className="tabular-nums">
              الدرجة الكلية: <strong className="text-ink">{toArabicDigits(activeMeta.totalMarks)} درجة</strong>
            </span>
            <span className="tabular-nums">
              أُجيب عن <strong className="text-ink">{toArabicDigits(answeredCount)}</strong> من{' '}
              <strong className="text-ink">{toArabicDigits(examItems.length)}</strong>
            </span>
            {flaggedCount > 0 && (
              <span className="text-gold font-semibold tabular-nums">
                معلّم للمراجعة: {toArabicDigits(flaggedCount)}
              </span>
            )}
          </div>
        </div>

        {/* Inline Unanswered Warning */}
        {confirmSubmit && unansweredCount > 0 && (
          <div className="bg-gold-soft border border-gold/30 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-ink">
              لديك {toArabicDigits(unansweredCount)} سؤال بدون إجابة. هل تريد تسليم ورقة الامتحان والتصحيح الآن؟
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="px-4 py-2 rounded-lg bg-surface text-ink text-xs font-semibold border border-border-hairline hover:bg-surface-muted transition-colors cursor-pointer"
              >
                متابعة الحل
              </button>
              <button
                type="button"
                onClick={() => finalizeExam(examItems, answers, activeMeta)}
                className="px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                نعم، تسليم الآن
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Body */}
          <article className="lg:col-span-8 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                <span className="font-mono font-semibold text-ink tabular-nums">
                  السؤال {toArabicDigits(currentIdx + 1)} / {toArabicDigits(examItems.length)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-ink">{subject?.name || currentQuestion.subjectId}</span>
                <span aria-hidden="true">·</span>
                <span>{TYPE_LABELS[currentQuestion.type]}</span>
                {currentQuestion.unitTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.unitTitle}</span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  setFlagged((prev) => ({ ...prev, [currentQuestion.id]: !prev[currentQuestion.id] }))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  flagged[currentQuestion.id]
                    ? 'bg-gold-soft text-gold'
                    : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
                }`}
              >
                <Flag
                  className="w-3.5 h-3.5"
                  fill={flagged[currentQuestion.id] ? 'currentColor' : 'none'}
                  aria-hidden="true"
                />
                {flagged[currentQuestion.id] ? 'معلّم للمراجعة' : 'تعليم للمراجعة'}
              </button>
            </div>

            <h2
              dir={english ? 'ltr' : 'rtl'}
              className={`font-display text-xl sm:text-2xl font-bold text-ink leading-relaxed ${
                english ? 'text-left' : 'text-right'
              }`}
            >
              {currentQuestion.prompt}
            </h2>

            {currentQuestion.type === 'mcq' && currentQuestion.options && (
              <div dir={english ? 'ltr' : 'rtl'} className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const selected = currentAnswer === idx;
                  const showInstant = gradingMode === 'instant' && isAnswered;
                  const isCorrectOpt = idx === currentQuestion.correctOptionIndex;

                  let cls = selected
                    ? 'bg-accent-soft border-accent text-accent font-semibold'
                    : 'bg-canvas border-border-hairline text-ink hover:border-accent/50';
                  if (showInstant) {
                    if (isCorrectOpt) cls = 'bg-success-soft border-success text-success font-semibold';
                    else if (selected) cls = 'bg-danger-soft border-danger text-danger font-semibold';
                    else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-70';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={showInstant}
                      onClick={() => handleSelectAnswer(currentQuestion, idx)}
                      className={`w-full px-4 py-3.5 rounded-xl border text-sm sm:text-base flex items-center justify-between gap-3 transition-colors ${
                        english ? 'text-left' : 'text-right'
                      } ${cls} ${showInstant ? 'cursor-default' : 'cursor-pointer'}`}
                    >
                      <span>
                        {toArabicDigits(idx + 1)}. {opt}
                      </span>
                      {showInstant && isCorrectOpt && (
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                      {showInstant && selected && !isCorrectOpt && (
                        <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {currentQuestion.type === 'true_false' && (
              <div className="grid grid-cols-2 gap-4">
                {[
                  { val: true, label: 'صح' },
                  { val: false, label: 'خطأ' },
                ].map(({ val, label }) => {
                  const selected = currentAnswer === val;
                  const showInstant = gradingMode === 'instant' && isAnswered;
                  const isCorrectOpt = val === currentQuestion.booleanAnswer;

                  let cls = selected
                    ? 'bg-accent-soft border-accent text-accent'
                    : 'bg-canvas border-border-hairline text-ink hover:border-accent/50';
                  if (showInstant) {
                    if (isCorrectOpt) cls = 'bg-success-soft border-success text-success';
                    else if (selected) cls = 'bg-danger-soft border-danger text-danger';
                    else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-70';
                  }

                  return (
                    <button
                      key={String(val)}
                      type="button"
                      disabled={showInstant}
                      onClick={() => handleSelectAnswer(currentQuestion, val)}
                      className={`py-4 px-5 rounded-xl border text-base font-bold flex items-center justify-center gap-2 transition-colors ${cls} ${
                        showInstant ? 'cursor-default' : 'cursor-pointer'
                      }`}
                    >
                      <span>{label}</span>
                      {showInstant && isCorrectOpt && <CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
                      {showInstant && selected && !isCorrectOpt && (
                        <XCircle className="w-5 h-5" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {gradingMode === 'instant' && isAnswered && (
              <div
                className={`rounded-xl p-4 border space-y-1.5 ${
                  isCurrentCorrect
                    ? 'bg-success-soft/70 border-success/30'
                    : 'bg-danger-soft/70 border-danger/30'
                }`}
              >
                <p className={`text-sm font-bold ${isCurrentCorrect ? 'text-success' : 'text-danger'}`}>
                  {isCurrentCorrect ? 'إجابة صحيحة!' : 'إجابة خاطئة'}
                </p>
                <p className="text-sm text-ink font-medium">الإجابة الصحيحة: {currentQuestion.answer}</p>
                {currentQuestion.explanation && (
                  <p className="text-sm text-ink-muted leading-relaxed">{currentQuestion.explanation}</p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-border-hairline">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                السؤال السابق
              </button>

              {currentIdx + 1 < examItems.length ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
                >
                  السؤال التالي
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (unansweredCount > 0 && !confirmSubmit) setConfirmSubmit(true);
                    else finalizeExam(examItems, answers, activeMeta);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
                >
                  تسليم الورقة والتصحيح
                </button>
              )}
            </div>
          </article>

          {/* Numbered Exam Map */}
          <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-2xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-ink">ورقة الإجابة (خريطة الأسئلة)</h3>
            <div className="grid grid-cols-5 gap-2">
              {examItems.map((q, idx) => {
                const answered = answers[q.id] !== undefined;
                const isFlagged = Boolean(flagged[q.id]);
                const isActive = idx === currentIdx;

                let cellClass = 'bg-canvas border-border-hairline text-ink-muted hover:border-accent';
                if (isFlagged) cellClass = 'bg-gold-soft border-gold text-gold font-bold';
                else if (answered) cellClass = 'bg-accent-soft border-accent/40 text-accent font-bold';
                if (isActive) cellClass += ' ring-2 ring-accent ring-offset-1';

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    aria-label={`الانتقال إلى السؤال ${idx + 1}`}
                    className={`h-10 rounded-lg border text-sm font-mono tabular-nums transition-colors cursor-pointer ${cellClass}`}
                  >
                    {toArabicDigits(idx + 1)}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-border-hairline flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-muted">
              <span>ملوّن بالأخضر: تمّت الإجابة</span>
              <span>ملوّن بالذهبي: للمراجعة</span>
              <span>فارغ: لم يُجب</span>
            </div>

            <button
              type="button"
              onClick={() => setPhase('setup')}
              className="w-full py-2 rounded-lg text-xs font-semibold text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
            >
              إلغاء الامتحان والعودة للنماذج
            </button>
          </aside>
        </div>
      </div>
    );
  }

  // ===================== PHASE 3: OFFICIAL RESULT CERTIFICATE =====================
  const total = examItems.length;
  const correctCount = examItems.filter((q) => checkAnswer(q, answers[q.id])).length;
  const unansweredList = examItems.filter((q) => answers[q.id] === undefined);
  const wrongList = examItems.filter((q) => answers[q.id] !== undefined && !checkAnswer(q, answers[q.id]));
  const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const earnedMarks = Math.round(((percent / 100) * activeMeta.totalMarks) * 2) / 2;
  const rating = getEgyptianRating(percent);

  const breakdownMap: Record<string, { total: number; correct: number }> = {};
  examItems.forEach((q) => {
    if (!breakdownMap[q.subjectId]) breakdownMap[q.subjectId] = { total: 0, correct: 0 };
    breakdownMap[q.subjectId].total += 1;
    if (checkAnswer(q, answers[q.id])) breakdownMap[q.subjectId].correct += 1;
  });
  const subjectBreakdown = Object.entries(breakdownMap).map(([sid, stat]) => ({
    sid,
    name: SUBJECT_MAP[sid]?.name || sid,
    total: stat.total,
    correct: stat.correct,
    percent: Math.round((stat.correct / stat.total) * 100),
  }));

  const displayedReviewItems = examItems.filter((q) => {
    const val = answers[q.id];
    const isCorrect = checkAnswer(q, val);
    if (reviewFilter === 'correct') return isCorrect;
    if (reviewFilter === 'wrong') return val !== undefined && !isCorrect;
    if (reviewFilter === 'unanswered') return val === undefined;
    return true;
  });

  const retryItems = [...wrongList, ...unansweredList];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Formal Certificate Header */}
      <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-accent-soft text-accent flex items-center justify-center mx-auto">
          <Trophy className="w-7 h-7" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-accent">
            شهادة نتيجة الاختبار · {activeMeta.title}
          </p>
          <p className="text-sm font-semibold text-ink">
            اسم الطالب: {activeStudent?.name || 'طالب زائر'} · {activeGrade?.name}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tabular-nums pt-1">
            {toArabicDigits(earnedMarks)} / {toArabicDigits(activeMeta.totalMarks)} درجة ({toArabicDigits(percent)}٪)
          </h1>
          <p className="text-xs text-ink-muted tabular-nums">
            أجبت بشكل صحيح عن {toArabicDigits(correctCount)} من {toArabicDigits(total)} سؤال
          </p>
          <div className="pt-1">
            <span className={`inline-block px-4 py-1.5 rounded-lg text-sm font-bold ${rating.toneClass}`}>
              التقدير: {rating.label}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-border-hairline py-4 gap-4">
          <div>
            <p className="font-display text-xl font-bold text-success tabular-nums">
              {toArabicDigits(correctCount)}
            </p>
            <p className="text-xs text-ink-muted">إجابة صحيحة</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold text-danger tabular-nums">
              {toArabicDigits(wrongList.length)}
            </p>
            <p className="text-xs text-ink-muted">إجابة خاطئة</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold text-gold tabular-nums">
              {toArabicDigits(unansweredList.length)}
            </p>
            <p className="text-xs text-ink-muted">لم يُجب عنها</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold text-ink font-mono tabular-nums">
              {formatClock(elapsedSeconds)}
            </p>
            <p className="text-xs text-ink-muted">الوقت المستغرق</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          {retryItems.length > 0 && (
            <button
              type="button"
              onClick={() =>
                launchExam(
                  shuffle(retryItems),
                  {
                    ...activeMeta,
                    title: `إعادة الأخطاء — ${activeMeta.title}`,
                    totalMarks: retryItems.length * 2,
                    durationMinutes: Math.max(5, retryItems.length),
                  },
                  true,
                  'instant',
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              إعادة الأخطاء وغير المجاب عنها ({toArabicDigits(retryItems.length)})
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="px-5 py-2.5 rounded-lg bg-surface-muted text-ink text-sm font-semibold hover:bg-border-hairline transition-colors whitespace-nowrap cursor-pointer"
          >
            العودة لنماذج الامتحانات
          </button>
          <button
            type="button"
            onClick={onOpenProgress}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-accent hover:bg-accent-soft transition-colors whitespace-nowrap cursor-pointer"
          >
            لوحة متابعة ولي الأمر
          </button>
        </div>
      </section>

      {/* Subject Performance Breakdown */}
      {subjectBreakdown.length > 1 && (
        <section className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-border-hairline">
            <h2 className="font-display text-lg font-bold text-ink">تحليل الدرجات حسب المادة</h2>
          </div>
          <div className="divide-y divide-border-hairline">
            {subjectBreakdown.map((row) => (
              <div key={row.sid} className="px-6 py-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-ink">{row.name}</span>
                  <span className="text-ink-muted tabular-nums">
                    {toArabicDigits(row.correct)} / {toArabicDigits(row.total)} · {toArabicDigits(row.percent)}٪
                  </span>
                </div>
                <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-transform origin-right ${
                      row.percent >= 70 ? 'bg-success' : row.percent >= 50 ? 'bg-gold' : 'bg-danger'
                    }`}
                    style={{ transform: `scaleX(${row.percent / 100})` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Full Auto-Correction Answer Sheet */}
      <section className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-ink">نموذج الإجابة والتصحيح التلقائي</h2>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg">
            {[
              { id: 'all' as const, label: `الكل (${toArabicDigits(total)})` },
              { id: 'wrong' as const, label: `الخاطئة (${toArabicDigits(wrongList.length)})` },
              { id: 'unanswered' as const, label: `غير مجاب (${toArabicDigits(unansweredList.length)})` },
              { id: 'correct' as const, label: `الصحيحة (${toArabicDigits(correctCount)})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setReviewFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                  reviewFilter === tab.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {displayedReviewItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink-muted">لا توجد أسئلة ضمن هذا التصنيف.</div>
        ) : (
          <div className="divide-y divide-border-hairline">
            {displayedReviewItems.map((q) => {
              const originalIndex = examItems.findIndex((item) => item.id === q.id);
              const val = answers[q.id];
              const isUnanswered = val === undefined;
              const isCorrect = checkAnswer(q, val);
              const subject = SUBJECT_MAP[q.subjectId];
              const english = isEnglishPrompt(q.prompt);

              return (
                <article key={q.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                      <span className="font-mono font-semibold text-ink tabular-nums">
                        {String(originalIndex + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{subject?.name || q.subjectId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{TERM_LABELS[q.term]}</span>
                    </div>

                    {isUnanswered ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold">
                        <MinusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        لم يُجب
                      </span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إجابة صحيحة
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-danger">
                        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إجابة خاطئة
                      </span>
                    )}
                  </div>

                  <p
                    dir={english ? 'ltr' : 'rtl'}
                    className={`text-base font-semibold text-ink leading-relaxed ${
                      english ? 'text-left' : 'text-right'
                    }`}
                  >
                    {q.prompt}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div
                      className={`px-4 py-2.5 rounded-lg border ${
                        isUnanswered
                          ? 'bg-gold-soft/60 border-gold/25 text-ink'
                          : isCorrect
                            ? 'bg-success-soft/70 border-success/30 text-success'
                            : 'bg-danger-soft/70 border-danger/30 text-danger'
                      }`}
                    >
                      <span className="font-semibold ml-1">إجابتك:</span>
                      <span>{formatUserSelection(q, val)}</span>
                    </div>
                    <div className="px-4 py-2.5 rounded-lg border bg-accent-soft/60 border-accent/20 text-accent font-medium">
                      <span className="font-semibold ml-1">الإجابة الصحيحة:</span>
                      <span>{q.answer}</span>
                    </div>
                  </div>

                  {q.explanation && (
                    <p className="text-sm text-ink-muted leading-relaxed">الشرح: {q.explanation}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
