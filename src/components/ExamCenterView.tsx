import {
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  Flag,
  LayoutList,
  MessageCircle,
  MinusCircle,
  PenLine,
  Play,
  Printer,
  RotateCcw,
  Sparkles,
  Square,
  Star,
  Trophy,
  Users,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MONTHLY_EXAM_BLUEPRINTS,
  type MonthlyExamDefinition,
} from '../data/interactiveExamActivities';
import { MIDYEAR_EXAM_PAPERS, MINISTRY_EXAM_PAPERS } from '../data/midyearExams';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';
import { ClockTrainerPanel } from './ClockTrainerPanel';
import { ExamCertificateModal } from './ExamCertificateModal';
import { ExamNightPanel } from './ExamNightPanel';
import { FamilyDuelPanel } from './FamilyDuelPanel';
import { FocusTimerPanel } from './FocusTimerPanel';
import { GAME_STAGE_STYLES, GameArtwork, type GameArtworkId } from './GameArtwork';
import { HandwritingBoardPanel } from './HandwritingBoardPanel';
import { InteractiveExamLab, speakText, stopSpeaking } from './InteractiveExamLab';
import { KnowledgeLadderPanel } from './KnowledgeLadderPanel';
import { MemoryMatchPanel } from './MemoryMatchPanel';
import { MentalMathPanel } from './MentalMathPanel';
import { MiniStoriesPanel } from './MiniStoriesPanel';
import { MistakeNotebookPanel } from './MistakeNotebookPanel';
import { SentenceOrderPanel } from './SentenceOrderPanel';
import { SpeedChallengePanel } from './SpeedChallengeView';
import { SpinWheelPanel } from './SpinWheelPanel';
import { SpotMistakePanel } from './SpotMistakePanel';
import { TalkingDictionaryPanel } from './TalkingDictionaryPanel';
import { TreasureBoxPanel } from './TreasureBoxPanel';
import { UnitConverterPanel } from './UnitConverterPanel';
import { VoiceDictationPanel } from './VoiceDictationPanel';
import { WordScramblePanel } from './WordScramblePanel';
import { EgyptMapQuizPanel } from './EgyptMapQuizPanel';
import { GrammarLabPanel } from './GrammarLabPanel';
import { MultiplicationTrainerPanel } from './MultiplicationTrainerPanel';
import { SelfCheckPrepPanel } from './SelfCheckPrepPanel';
import { SmartDictationPanel } from './SmartDictationPanel';
import { CustomFlashcardsPanel } from './CustomFlashcardsPanel';
import { DailyHabitsTrackerPanel } from './DailyHabitsTrackerPanel';
import { EgyptTimelinePanel } from './EgyptTimelinePanel';
import { GeometryLabPanel } from './GeometryLabPanel';
import { HomeRewardsStorePanel } from './HomeRewardsStorePanel';
import { SpeedReadingLabPanel } from './SpeedReadingLabPanel';
import { VirtualScienceLabPanel } from './VirtualScienceLabPanel';
import { MemorizationStudioPanel } from './MemorizationStudioPanel';
import { EnglishPhonicsVerbsPanel } from './EnglishPhonicsVerbsPanel';
import { TeamTournamentPanel } from './TeamTournamentPanel';
import {
  buildExamWhatsAppText,
  buildWhatsAppShareUrl,
} from '../lib/achievements';
import {
  ARABIC_OPTION_LETTERS,
  ENGLISH_OPTION_LETTERS,
  type ExamAnswerValue,
  WRITTEN_STYLE_LABELS,
  evaluateExamAnswer,
  formatUserAnswer,
  isAnswerProvided,
} from '../lib/answerGrading';
import type { ReligionTrack } from '../lib/displayPrefs';
import { triggerSmartPrint } from '../lib/printAndExport';
import {
  getFreshnessStats,
  getRotationScopeKey,
  markQuestionsSeen,
  orderFreshFirst,
  resetSeenHistory,
  shuffleQuestionOptions,
} from '../lib/questionRotation';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import type {
  ExamCategory,
  ExamPaperDefinition,
  GradeDefinition,
  QuestionProgress,
  StudentProfile,
  StudyQuestion,
  TermFilter,
} from '../types';

export type ExamSetupTab = 'midyear' | 'ministry' | 'monthly' | 'examnight' | 'lab' | 'speed' | 'ladder' | 'dictation' | 'scramble' | 'board' | 'treasure' | 'clock' | 'duel' | 'tournament' | 'stories' | 'spot' | 'units' | 'wheel' | 'memory' | 'math' | 'dictionary' | 'phonics' | 'memorize' | 'order' | 'timer' | 'mistakes' | 'tables' | 'grammar' | 'smartdict' | 'egyptmap' | 'selfcheck' | 'habits' | 'sciencelab' | 'speedread' | 'flashcards' | 'geometry' | 'rewards' | 'timeline' | 'custom';
type SetupTab = ExamSetupTab;

export interface ExamCenterTarget {
  tab: ExamSetupTab;
  openHub?: boolean;
}

interface ExamCenterViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  progressMap?: Record<string, QuestionProgress>;
  defaultGradeId: string;
  religionTrack?: ReligionTrack;
  onChangeReligionTrack?: (track: ReligionTrack) => void;
  activeStudent: StudentProfile | null;
  initialTarget?: ExamCenterTarget | null;
  onClearTarget?: () => void;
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
type GradingMode = 'end' | 'instant';
type PaperViewMode = 'paper' | 'single';
type QuestionMixMode = 'full_paper' | 'objective_only';
type ReviewFilter = 'all' | 'wrong' | 'unanswered' | 'correct' | 'written';

interface ActiveExamMeta {
  title: string;
  subtitle: string;
  category: ExamCategory;
  subjectScope: string;
  term: TermFilter;
  totalMarks: number;
  durationMinutes: number;
}

interface PaperSection {
  id: string;
  heading: string;
  instruction: string;
  items: { q: StudyQuestion; globalIdx: number }[];
}

const ARABIC_ORDINALS = ['أولاً', 'ثانياً', 'ثالثاً', 'رابعاً', 'خامساً', 'سادساً'];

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

function getTodayArabic(): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(new Date());
  } catch {
    return ACADEMIC_YEAR;
  }
}

function orderAsOfficialPaper(items: StudyQuestion[]): StudyQuestion[] {
  const rank = (q: StudyQuestion): number => {
    if (q.type === 'mcq') return 1;
    if (q.type === 'true_false') return 2;
    if (q.writtenStyle === 'complete') return 3;
    if (q.writtenStyle === 'term') return 4;
    if (q.writtenStyle === 'correct') return 5;
    return 6;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

function groupIntoOfficialSections(items: StudyQuestion[]): PaperSection[] {
  const buckets: { id: string; title: string; instruction: string; items: { q: StudyQuestion; globalIdx: number }[] }[] = [
    {
      id: 'mcq',
      title: 'اختر الإجابة الصحيحة مما بين القوسين',
      instruction: 'انقر على الاختيار الصحيح لكل فقرة من الفقرات الآتية:',
      items: [],
    },
    {
      id: 'tf',
      title: 'ضع علامة (✓) أمام العبارة الصحيحة وعلامة (✗) أمام العبارة غير الصحيحة',
      instruction: 'اختر (✓ صح) أو (✗ خطأ) لكل عبارة مما يأتي:',
      items: [],
    },
    {
      id: 'complete',
      title: 'أكمل العبارات الآتية بما يناسبها',
      instruction: 'اكتب الكلمة أو العدد المناسب مكان النقط:',
      items: [],
    },
    {
      id: 'term',
      title: 'اكتب المصطلح العلمي / المفهوم الدال على كل عبارة',
      instruction: 'اكتب المصطلح الصحيح في المربع المخصص أمام كل عبارة:',
      items: [],
    },
    {
      id: 'correct',
      title: 'صوّب الخطأ / أكمل بالشكل الصحيح',
      instruction: 'اكتب التصويب الصحيح مكان الخطأ في كل عبارة:',
      items: [],
    },
    {
      id: 'open',
      title: 'أجب عما يأتي (علّل / بم تفسّر / احسب)',
      instruction: 'اكتب إجابتك بخط واضح في الأسطر المخصّصة أسفل كل سؤال:',
      items: [],
    },
  ];

  items.forEach((q, idx) => {
    const entry = { q, globalIdx: idx };
    if (q.type === 'mcq') buckets[0].items.push(entry);
    else if (q.type === 'true_false') buckets[1].items.push(entry);
    else if (q.writtenStyle === 'complete') buckets[2].items.push(entry);
    else if (q.writtenStyle === 'term') buckets[3].items.push(entry);
    else if (q.writtenStyle === 'correct') buckets[4].items.push(entry);
    else buckets[5].items.push(entry);
  });

  return buckets
    .filter((b) => b.items.length > 0)
    .map((b, sIdx) => ({
      id: b.id,
      heading: `${ARABIC_ORDINALS[sIdx] || `${toArabicDigits(sIdx + 1)}-`}: ${b.title}`,
      instruction: b.instruction,
      items: b.items,
    }));
}

function buildBalancedList(
  source: StudyQuestion[],
  target: number,
  scope: string,
  preferMixedPaper: boolean,
  rotationScopeKey: string,
): StudyQuestion[] {
  // Always prioritize UNSEEN questions first inside each bucket so exams stay fresh & never repeat the same batch!
  const freshBucket = (items: StudyQuestion[]) => orderFreshFirst(items, rotationScopeKey);

  const orderedPool = preferMixedPaper
    ? [
        ...freshBucket(source.filter((q) => q.type === 'qa' && (q.writtenStyle || q.acceptedAnswers || q.keywords))),
        ...freshBucket(source.filter((q) => q.type === 'mcq')),
        ...freshBucket(source.filter((q) => q.type === 'true_false')),
        ...freshBucket(source.filter((q) => q.type === 'qa' && !q.writtenStyle && !q.acceptedAnswers && !q.keywords)),
      ]
    : freshBucket(source);

  let picked: StudyQuestion[] = [];
  if (scope !== 'all') {
    if (preferMixedPaper) {
      // Balanced mix inside a single subject paper: ~45% MCQ, ~20% T/F, ~35% Written
      const written = freshBucket(source.filter((q) => q.type === 'qa'));
      const tf = freshBucket(source.filter((q) => q.type === 'true_false'));
      const mcq = freshBucket(source.filter((q) => q.type === 'mcq'));
      const wCap = Math.min(written.length, Math.max(2, Math.round(target * 0.35)));
      const tCap = Math.min(tf.length, Math.max(1, Math.round(target * 0.2)));
      const mCap = Math.min(mcq.length, target - wCap - tCap);
      picked = [...mcq.slice(0, mCap), ...tf.slice(0, tCap), ...written.slice(0, wCap)];
      if (picked.length < target) {
        const seen = new Set(picked.map((q) => q.id));
        for (const item of orderedPool) {
          if (picked.length >= target) break;
          if (!seen.has(item.id)) {
            picked.push(item);
            seen.add(item.id);
          }
        }
      }
    } else {
      picked = orderedPool.slice(0, target);
    }
  } else {
    const bySub: Record<string, StudyQuestion[]> = {};
    orderedPool.forEach((q) => {
      if (!bySub[q.subjectId]) bySub[q.subjectId] = [];
      bySub[q.subjectId].push(q);
    });
    const buckets = shuffle(Object.values(bySub));
    let round = 0;
    while (picked.length < target && round < 100) {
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
  }

  return orderAsOfficialPaper(picked);
}

function triggerExamPrint() {
  triggerSmartPrint({
    bodyClass: 'printing-exam',
    elementId: 'exam-paper-sheet',
    title: 'ورقة الامتحان — سؤال وجواب - الإدريسي',
    filenameBase: 'alidrisi-exam-paper',
    delayMs: 140,
  });
}

export function ExamCenterView({
  grades,
  questions,
  progressMap = {},
  defaultGradeId,
  religionTrack = 'both',
  onChangeReligionTrack,
  activeStudent,
  initialTarget,
  onClearTarget,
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
  const [interactiveHubOpen, setInteractiveHubOpen] = useState<boolean>(true);
  const [gameCategory, setGameCategory] = useState<'all' | 'games' | 'lang' | 'math' | 'tools'>('all');
  const [gradeId, setGradeId] = useState<string>(safeDefaultGrade);

  useEffect(() => {
    if (!initialTarget) return;
    setPhase('setup');
    setSetupTab(initialTarget.tab);
    setInteractiveHubOpen(Boolean(initialTarget.openHub));
    onClearTarget?.();
  }, [initialTarget, onClearTarget]);
  const [subjectScope, setSubjectScope] = useState<string>('all');
  const [term, setTerm] = useState<TermFilter>('term1');
  const [desiredCount, setDesiredCount] = useState<number>(15);
  const [questionMix, setQuestionMix] = useState<QuestionMixMode>('full_paper');
  const [gradingMode, setGradingMode] = useState<GradingMode>('end');
  const [useTimer, setUseTimer] = useState<boolean>(true);
  const [paperViewMode, setPaperViewMode] = useState<PaperViewMode>('paper');
  const [studentNameDraft, setStudentNameDraft] = useState<string>(activeStudent?.name || '');
  const [reportCopied, setReportCopied] = useState<boolean>(false);
  const [freshnessRev, setFreshnessRev] = useState<number>(0);
  const [combinedReligion, setCombinedReligion] = useState<'islam' | 'christian'>(
    religionTrack === 'christian' ? 'christian' : 'islam',
  );
  const [pendingCombined, setPendingCombined] = useState<{
    title: string;
    onPick: (choice: 'islam' | 'christian') => void;
  } | null>(null);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'big', message: '' });
  const [certOpen, setCertOpen] = useState(false);

  const triggerCelebration = useCallback(
    (mode: CelebrationMode, customMessage?: string, speak = false) => {
      const msg = customMessage || pickPraisePhrase(mode);
      setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
      if (speak) {
        speakEncouragement(msg);
      }
    },
    [],
  );

  useEffect(() => {
    if (religionTrack === 'islam' || religionTrack === 'christian') {
      setCombinedReligion(religionTrack);
    }
  }, [religionTrack]);

  const filterForSingleReligion = (items: StudyQuestion[], choice: 'islam' | 'christian') => {
    const excluded = choice === 'christian' ? 'religion' : 'christian_religion';
    return items.filter((q) => q.subjectId !== excluded);
  };

  const handleSelectCombinedReligion = (choice: 'islam' | 'christian') => {
    setCombinedReligion(choice);
    onChangeReligionTrack?.(choice);
  };

  useEffect(() => {
    if (activeStudent && phase === 'setup') {
      setStudentNameDraft(activeStudent.name);
      if (grades.some((g) => g.id === activeStudent.gradeId)) {
        setGradeId(activeStudent.gradeId);
        setSubjectScope('all');
      }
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
  const [answers, setAnswers] = useState<Record<string, ExamAnswerValue>>({});
  const [selfOverrides, setSelfOverrides] = useState<Record<string, boolean>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [confirmSubmit, setConfirmSubmit] = useState<boolean>(false);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');

  const activeGrade = grades.find((g) => g.id === gradeId) || grades[0];

  const questionsInGradeTerm = useMemo(
    () =>
      questions.filter(
        (q) =>
          q.gradeId === gradeId &&
          (term === 'all' || q.term === term) &&
          (questionMix === 'full_paper' || q.type === 'mcq' || q.type === 'true_false'),
      ),
    [questions, gradeId, term, questionMix],
  );

  const gradeMidyearPapers = useMemo(
    () =>
      MIDYEAR_EXAM_PAPERS.filter((p) => {
        if (p.gradeId !== gradeId) return false;
        if (religionTrack === 'islam' && p.subjectId === 'christian_religion') return false;
        if (religionTrack === 'christian' && p.subjectId === 'religion') return false;
        return true;
      }),
    [gradeId, religionTrack],
  );

  const gradeMinistryPapers = useMemo(
    () =>
      MINISTRY_EXAM_PAPERS.filter((p) => {
        if (p.gradeId !== gradeId) return false;
        if (religionTrack === 'islam' && p.subjectId === 'christian_religion') return false;
        if (religionTrack === 'christian' && p.subjectId === 'religion') return false;
        return true;
      }),
    [gradeId, religionTrack],
  );

  const subjectCoverage = useMemo(() => {
    const ids = activeGrade?.subjectIds || [];
    return ids.map((sid) => {
      const subAll = questions.filter(
        (q) => q.gradeId === gradeId && q.subjectId === sid && (term === 'all' || q.term === term),
      );
      return {
        id: sid,
        subject: SUBJECT_MAP[sid],
        objectiveCount: subAll.filter((q) => q.type === 'mcq' || q.type === 'true_false').length,
        writtenCount: subAll.filter((q) => q.type === 'qa').length,
        totalCount: subAll.length,
      };
    });
  }, [activeGrade, questions, gradeId, term]);

  const pool = useMemo(() => {
    if (subjectScope === 'all') return questionsInGradeTerm;
    return questionsInGradeTerm.filter((q) => q.subjectId === subjectScope);
  }, [questionsInGradeTerm, subjectScope]);

  const countOptions = useMemo(() => {
    const opts = [8, 12, 16, 20].filter((n) => n < pool.length);
    if (pool.length > 0) opts.push(pool.length);
    return opts;
  }, [pool.length]);

  const finalizeExam = useCallback(
    (
      items: StudyQuestion[],
      currentAnswers: Record<string, ExamAnswerValue>,
      meta: ActiveExamMeta,
      overrides: Record<string, boolean>,
    ) => {
      let correctTotal = 0;
      items.forEach((q) => {
        const val = currentAnswers[q.id];
        const result = evaluateExamAnswer(q, val, overrides);
        if (result.isCorrect) correctTotal += 1;
        if (isAnswerProvided(val)) {
          onRecordAnswer(q, result.isCorrect);
        }
      });
      setConfirmSubmit(false);
      setReviewFilter('all');
      setReportCopied(false);
      setPhase('result');
      const pct = items.length > 0 ? Math.round((correctTotal / items.length) * 100) : 0;
      if (pct >= 60) {
        playCelebrationSound(true);
        const msg =
          pct >= 85
            ? 'ممتاز يا بطل! تفوّق يستحق التصفيق!'
            : pickPraisePhrase('big');
        triggerCelebration('big', msg, true);
      } else {
        playCorrectSound();
      }
      onFinishExam(gradeId, meta.subjectScope, meta.term, items.length, correctTotal, {
        examTitle: meta.title,
        examCategory: meta.category,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [gradeId, onFinishExam, onRecordAnswer, triggerCelebration],
  );

  const latestState = useMemo(
    () => ({ examItems, answers, activeMeta, selfOverrides, finalizeExam }),
    [examItems, answers, activeMeta, selfOverrides, finalizeExam],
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
              timerSnapshot.selfOverrides,
            );
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, useTimer, timerSnapshot]);

  const examRotationKey = useMemo(
    () => getRotationScopeKey(activeStudent?.id, `exams-${gradeId}`),
    [activeStudent?.id, gradeId],
  );

  const gradeFreshness = useMemo(() => {
    const gradePool = questions.filter((q) => q.gradeId === gradeId);
    return getFreshnessStats(gradePool, examRotationKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, gradeId, examRotationKey, freshnessRev]);

  const handleResetExamHistory = () => {
    resetSeenHistory(examRotationKey);
    setFreshnessRev((n) => n + 1);
  };

  const launchExam = (
    items: StudyQuestion[],
    meta: ActiveExamMeta,
    enableTimer: boolean,
    mode: GradingMode,
    viewMode: PaperViewMode = 'paper',
  ) => {
    if (items.length === 0) return;
    markQuestionsSeen(
      items.map((q) => q.id),
      examRotationKey,
    );
    setFreshnessRev((n) => n + 1);
    const prepared = orderAsOfficialPaper(items).map((q) => shuffleQuestionOptions(q));
    setExamItems(prepared);
    setActiveMeta(meta);
    setUseTimer(enableTimer);
    setGradingMode(mode);
    setPaperViewMode(viewMode);
    setAnswers({});
    setSelfOverrides({});
    setFlagged({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setSecondsLeft(Math.max(180, meta.durationMinutes * 60));
    setConfirmSubmit(false);
    setPhase('active');
    stopSpeaking();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => () => stopSpeaking(), []);

  const getPaperQuestions = (
    paper: ExamPaperDefinition,
    overrideReligion?: 'islam' | 'christian',
  ): StudyQuestion[] => {
    const rawForGrade = questions.filter((q) => q.gradeId === paper.gradeId);
    const allForGrade =
      paper.subjectId === 'all'
        ? filterForSingleReligion(rawForGrade, overrideReligion || combinedReligion)
        : rawForGrade;
    const isPractical = paper.id.includes('-practical-');
    const practicalMatch = isPractical
      ? allForGrade.filter(
          (q) =>
            (paper.subjectId === 'all' || q.subjectId === paper.subjectId) &&
            (q.unitTitle?.includes('العملي') || q.unitTitle?.includes('عملي') || q.prompt.includes('عملياً')),
        )
      : [];
    const term1Match = allForGrade.filter(
      (q) => q.term === 'term1' && (paper.subjectId === 'all' || q.subjectId === paper.subjectId),
    );
    const sourcePool = practicalMatch.length > 0 ? practicalMatch : term1Match;
    const picked = buildBalancedList(sourcePool, paper.targetCount, paper.subjectId, true, examRotationKey);
    if (picked.length < Math.min(8, paper.targetCount)) {
      const seen = new Set(picked.map((q) => q.id));
      const extras = orderFreshFirst(
        allForGrade.filter(
          (q) =>
            !seen.has(q.id) && (paper.subjectId === 'all' || q.subjectId === paper.subjectId),
        ),
        examRotationKey,
      );
      for (const ex of extras) {
        if (picked.length >= paper.targetCount) break;
        picked.push(ex);
      }
    }
    return orderAsOfficialPaper(picked);
  };

  const launchPaperWithReligion = (
    paper: ExamPaperDefinition,
    choice?: 'islam' | 'christian',
  ) => {
    const items = getPaperQuestions(paper, choice);
    launchExam(
      items,
      {
        title: paper.title,
        subtitle: paper.subtitle,
        category: paper.category,
        subjectScope: paper.subjectId,
        term: paper.term,
        totalMarks: paper.totalMarks,
        durationMinutes: paper.durationMinutes,
      },
      true,
      'end',
      'paper',
    );
  };

  const handleStartPaper = (paper: ExamPaperDefinition) => {
    if (paper.subjectId === 'all' && religionTrack === 'both') {
      setPendingCombined({
        title: paper.title,
        onPick: (choice) => {
          handleSelectCombinedReligion(choice);
          launchPaperWithReligion(paper, choice);
        },
      });
      return;
    }
    launchPaperWithReligion(paper);
  };

  const getMonthlyQuestions = (
    bp: MonthlyExamDefinition,
    overrideReligion?: 'islam' | 'christian',
  ): StudyQuestion[] => {
    const allForGrade = filterForSingleReligion(
      questions.filter((q) => q.gradeId === gradeId),
      overrideReligion || combinedReligion,
    );
    const termMatch = allForGrade.filter((q) => q.term === bp.term);
    const picked = buildBalancedList(termMatch, bp.targetCount, 'all', true, examRotationKey);
    if (picked.length < Math.min(6, bp.targetCount)) {
      const seen = new Set(picked.map((q) => q.id));
      const extras = orderFreshFirst(
        allForGrade.filter((q) => !seen.has(q.id)),
        examRotationKey,
      );
      for (const ex of extras) {
        if (picked.length >= bp.targetCount) break;
        picked.push(ex);
      }
    }
    return orderAsOfficialPaper(picked);
  };

  const launchMonthlyWithReligion = (
    bp: MonthlyExamDefinition,
    choice?: 'islam' | 'christian',
  ) => {
    const items = getMonthlyQuestions(bp, choice);
    launchExam(
      items,
      {
        title: `${bp.monthLabel} — ${activeGrade?.shortName || ''}`,
        subtitle: bp.description,
        category: bp.term === 'term1' ? 'midyear' : 'custom',
        subjectScope: 'all',
        term: bp.term,
        totalMarks: bp.totalMarks,
        durationMinutes: bp.durationMinutes,
      },
      true,
      'end',
      'paper',
    );
  };

  const handleStartMonthly = (bp: MonthlyExamDefinition) => {
    if (religionTrack === 'both') {
      setPendingCombined({
        title: `${bp.monthLabel} — ${activeGrade?.shortName || ''}`,
        onPick: (choice) => {
          handleSelectCombinedReligion(choice);
          launchMonthlyWithReligion(bp, choice);
        },
      });
      return;
    }
    launchMonthlyWithReligion(bp);
  };

  const launchCustomWithReligion = (choice?: 'islam' | 'christian') => {
    const activePool =
      subjectScope === 'all'
        ? filterForSingleReligion(pool, choice || combinedReligion)
        : pool;
    if (activePool.length === 0) return;
    const target = Math.min(desiredCount, activePool.length);
    const items = buildBalancedList(activePool, target, subjectScope, questionMix === 'full_paper', examRotationKey);
    const subLabel =
      subjectScope === 'all' ? 'شامل لجميع المواد' : SUBJECT_MAP[subjectScope]?.name || subjectScope;
    launchExam(
      items,
      {
        title: `امتحان ${subLabel} — ${activeGrade?.shortName || ''}`,
        subtitle: `${TERM_LABELS[term]} · ${toArabicDigits(items.length)} سؤال`,
        category: term === 'term1' ? 'midyear' : 'custom',
        subjectScope,
        term,
        totalMarks: items.length * 2,
        durationMinutes: Math.max(8, Math.round(items.length * 1.5)),
      },
      useTimer,
      gradingMode,
      'paper',
    );
  };

  const handleStartFromCustom = () => {
    if (pool.length === 0) return;
    if (subjectScope === 'all' && religionTrack === 'both') {
      setPendingCombined({
        title: `امتحان شامل لجميع المواد — ${activeGrade?.shortName || ''}`,
        onPick: (choice) => {
          handleSelectCombinedReligion(choice);
          launchCustomWithReligion(choice);
        },
      });
      return;
    }
    launchCustomWithReligion();
  };

  const handleSelectAnswer = (q: StudyQuestion, val: ExamAnswerValue) => {
    if (gradingMode === 'instant' && q.type !== 'qa' && isAnswerProvided(answers[q.id])) return;
    setAnswers((prev) => ({ ...prev, [q.id]: val }));
    setConfirmSubmit(false);
    if (gradingMode === 'instant' && q.type !== 'qa') {
      const ok = evaluateExamAnswer(q, val, selfOverrides).isCorrect;
      if (ok) {
        playCorrectSound();
        triggerCelebration('mini');
      } else {
        playWrongSound();
      }
    }
  };

  const currentQuestion = examItems[currentIdx];

  useEffect(() => {
    if (phase !== 'active' || paperViewMode !== 'single' || !currentQuestion) return;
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

  const renderInteractiveQuestionBody = (q: StudyQuestion, displayNum: number, compact = false) => {
    const english = isEnglishPrompt(q.prompt);
    const val = answers[q.id];
    const answered = isAnswerProvided(val);
    const showInstant = gradingMode === 'instant' && answered && q.type !== 'qa';
    const evalRes = evaluateExamAnswer(q, val, selfOverrides);
    const letters = english ? ENGLISH_OPTION_LETTERS : ARABIC_OPTION_LETTERS;
    const subject = SUBJECT_MAP[q.subjectId];
    const isShortWritten =
      q.writtenStyle === 'complete' || q.writtenStyle === 'term' || q.writtenStyle === 'correct';

    return (
      <div
        key={q.id}
        className={`space-y-3 ${compact ? 'py-4 border-b border-border-hairline/80 last:border-b-0' : ''}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5 flex-1 min-w-0">
            <span className="font-mono font-bold text-ink tabular-nums text-sm mt-0.5 shrink-0">
              {toArabicDigits(displayNum)})
            </span>
            <div className="flex-1 min-w-0 space-y-1">
              <p
                dir={english ? 'ltr' : 'rtl'}
                className={`font-semibold text-ink leading-relaxed ${
                  compact ? 'text-sm sm:text-base' : 'font-display text-lg sm:text-xl'
                } ${english ? 'text-left' : 'text-right'}`}
              >
                {q.prompt}
              </p>
              <p className="text-[11px] text-ink-muted">
                {subject?.name || q.subjectId}
                {q.writtenStyle ? ` · ${WRITTEN_STYLE_LABELS[q.writtenStyle]}` : ''}
                {q.sourceStyle ? ` · ${q.sourceStyle}` : ''}
              </p>
            </div>
          </div>

          <div className="no-print flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => speakText(q.prompt, english ? 'en' : 'ar')}
              aria-label="استمع للسؤال بالصوت"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-ink-muted hover:text-accent hover:bg-accent-soft transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              استمع
            </button>
            <button
              type="button"
              onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                flagged[q.id]
                  ? 'bg-gold-soft text-gold'
                  : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
              }`}
            >
              <Flag
                className="w-3 h-3"
                fill={flagged[q.id] ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
              {flagged[q.id] ? 'للمراجعة' : 'علّمها'}
            </button>
          </div>
        </div>

        {/* MCQ Options styled like classic exam paper choices */}
        {q.type === 'mcq' && q.options && (
          <div
            dir={english ? 'ltr' : 'rtl'}
            className={`grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-2 pr-6' : 'grid-cols-1'}`}
          >
            {q.options.map((opt, idx) => {
              const selected = val === idx;
              const isCorrectOpt = idx === q.correctOptionIndex;

              let cls = selected
                ? 'bg-accent-soft border-accent text-accent font-semibold'
                : 'bg-canvas/70 border-border-hairline text-ink hover:border-accent/60';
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
                  onClick={() => handleSelectAnswer(q, idx)}
                  className={`w-full px-3.5 py-2.5 rounded-lg border text-sm flex items-center justify-between gap-2 transition-colors ${
                    english ? 'text-left' : 'text-right'
                  } ${cls} ${showInstant ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold shrink-0">
                      ({letters[idx] || idx + 1})
                    </span>
                    <span className="break-words">{opt}</span>
                  </span>
                  {showInstant && isCorrectOpt && (
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  {showInstant && selected && !isCorrectOpt && (
                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* True / False styled like exam sheet ( ✓ / ✗ ) */}
        {q.type === 'true_false' && (
          <div className={`flex flex-wrap gap-3 ${compact ? 'pr-6' : ''}`}>
            {[
              { v: true, label: '( ✓ )  عبارة صحيحة' },
              { v: false, label: '( ✗ )  عبارة خطأ' },
            ].map(({ v, label }) => {
              const selected = val === v;
              const isCorrectOpt = v === q.booleanAnswer;
              let cls = selected
                ? 'bg-accent-soft border-accent text-accent font-bold'
                : 'bg-canvas/70 border-border-hairline text-ink hover:border-accent/60';
              if (showInstant) {
                if (isCorrectOpt) cls = 'bg-success-soft border-success text-success font-bold';
                else if (selected) cls = 'bg-danger-soft border-danger text-danger font-bold';
                else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-70';
              }

              return (
                <button
                  key={String(v)}
                  type="button"
                  disabled={showInstant}
                  onClick={() => handleSelectAnswer(q, v)}
                  className={`px-5 py-2.5 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${cls} ${
                    showInstant ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span>{label}</span>
                  {showInstant && isCorrectOpt && (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  )}
                  {showInstant && selected && !isCorrectOpt && (
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Interactive Written Answer Input (Complete / Term / Correct / Explain / Solve) */}
        {q.type === 'qa' && (
          <div className={`space-y-2 ${compact ? 'pr-6' : ''}`}>
            <label className="block space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                {isShortWritten ? 'اكتب الإجابة هنا:' : 'اكتب إجابتك في السطور التالية:'}
              </span>
              {isShortWritten ? (
                <input
                  type="text"
                  dir={english ? 'ltr' : 'rtl'}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => handleSelectAnswer(q, e.target.value)}
                  placeholder={english ? 'Type your answer here...' : 'اكتب الإجابة المختصرة هنا...'}
                  className={`w-full px-4 py-2.5 border-b-2 border-t-0 border-x-0 border-dashed border-ink/40 bg-canvas/50 focus:bg-surface focus:border-accent focus:outline-none text-sm sm:text-base font-medium text-ink transition-colors rounded-t-md ${
                    english ? 'text-left' : 'text-right'
                  }`}
                />
              ) : (
                <textarea
                  rows={3}
                  dir={english ? 'ltr' : 'rtl'}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => handleSelectAnswer(q, e.target.value)}
                  placeholder={
                    english
                      ? 'Write your full answer here...'
                      : 'اكتب إجابتك هنا كما في ورقة الامتحان...'
                  }
                  className={`w-full px-4 py-1.5 border border-border-hairline rounded-lg bg-surface notebook-lines text-sm sm:text-base text-ink focus:border-accent focus:outline-none resize-y ${
                    english ? 'text-left' : 'text-right'
                  }`}
                />
              )}
            </label>
            {q.hint && !answered && (
              <p className="text-[11px] text-ink-muted no-print">تلميح: {q.hint}</p>
            )}
          </div>
        )}

        {showInstant && (
          <div
            className={`rounded-lg p-3.5 border space-y-1 text-xs sm:text-sm ${
              evalRes.isCorrect
                ? 'bg-success-soft/70 border-success/30'
                : 'bg-danger-soft/70 border-danger/30'
            }`}
          >
            <p className={`font-bold ${evalRes.isCorrect ? 'text-success' : 'text-danger'}`}>
              {evalRes.isCorrect ? 'إجابة صحيحة!' : 'إجابة خاطئة'}
            </p>
            <p className="text-ink font-medium">الإجابة الصحيحة: {q.answer}</p>
            {q.explanation && <p className="text-ink-muted leading-relaxed">{q.explanation}</p>}
          </div>
        )}
      </div>
    );
  };

  // ===================== PHASE 1: SETUP =====================
  if (phase === 'setup') {
    const effectiveCount = Math.min(desiredCount, pool.length);
    const totalMinutes = Math.max(8, Math.round(effectiveCount * 1.5));

    const isInteractiveMode =
      setupTab === 'examnight' ||
      setupTab === 'lab' ||
      setupTab === 'speed' ||
      setupTab === 'ladder' ||
      setupTab === 'dictation' ||
      setupTab === 'scramble' ||
      setupTab === 'board' ||
      setupTab === 'treasure' ||
      setupTab === 'clock' ||
      setupTab === 'duel' ||
      setupTab === 'stories' ||
      setupTab === 'spot' ||
      setupTab === 'units' ||
      setupTab === 'wheel' ||
      setupTab === 'memory' ||
      setupTab === 'math' ||
      setupTab === 'dictionary' ||
      setupTab === 'order' ||
      setupTab === 'timer' ||
      setupTab === 'mistakes' ||
      setupTab === 'tables' ||
      setupTab === 'grammar' ||
      setupTab === 'smartdict' ||
      setupTab === 'egyptmap' ||
      setupTab === 'selfcheck' ||
      setupTab === 'habits' ||
      setupTab === 'sciencelab' ||
      setupTab === 'speedread' ||
      setupTab === 'flashcards' ||
      setupTab === 'geometry' ||
      setupTab === 'rewards' ||
      setupTab === 'timeline' ||
      setupTab === 'memorize' ||
      setupTab === 'phonics' ||
      setupTab === 'tournament';

    const masteredCountForStars = Object.values(progressMap).filter(
      (p) => p.mastery === 'mastered',
    ).length;

    const mistakesCountForGrade = questions.filter((q) => {
      const p = progressMap[q.id];
      if (!p || q.gradeId !== gradeId) return false;
      return (
        p.mastery === 'review' ||
        (p.attemptsCount > 0 && p.correctCount < p.attemptsCount && p.mastery !== 'mastered')
      );
    }).length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
              مركز الاختبارات والألعاب التفاعلية
            </h1>
            <p className="text-xs sm:text-sm text-ink-muted">
              أوراق تدريب منزلية قابلة للطباعة والكتابة · ألعاب وتحديات ذكية · {ACADEMIC_YEAR}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline hover:border-accent transition-colors text-right shrink-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">الطالب النشط</p>
              <p className="text-xs sm:text-sm font-bold text-ink">
                {activeStudent ? activeStudent.name : 'اختر اسم الطالب'}
              </p>
            </div>
          </button>
        </div>

        {/* Clean 2-Category Switcher + Grade Picker */}
        <div className="bg-surface border border-border-hairline rounded-2xl p-3.5 sm:p-4 space-y-3 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  if (isInteractiveMode) setSetupTab('midyear');
                }}
                className={`px-2 sm:px-4 py-2 rounded-lg text-[11px] sm:text-sm font-bold transition-colors leading-tight text-center cursor-pointer ${
                  !isInteractiveMode
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="sm:hidden">أوراق الامتحانات</span>
                <span className="hidden sm:inline">أوراق التدريب والامتحانات</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isInteractiveMode) {
                    setSetupTab('speed');
                    setInteractiveHubOpen(true);
                  } else {
                    setInteractiveHubOpen(true);
                  }
                }}
                className={`px-2 sm:px-4 py-2 rounded-lg text-[11px] sm:text-sm font-bold transition-colors leading-tight text-center cursor-pointer ${
                  isInteractiveMode
                    ? 'bg-[#15489E] text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="sm:hidden">الألعاب (٢٠)</span>
                <span className="hidden sm:inline">الألعاب والتدريبات التفاعلية (٢٠)</span>
              </button>
            </div>

            <label className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
              <span className="text-xs font-semibold text-ink-muted whitespace-nowrap">الصف:</span>
              <select
                value={gradeId}
                onChange={(e) => {
                  const next = e.target.value;
                  setGradeId(next);
                  setSubjectScope('all');
                  onChangeGrade(next);
                }}
                className="flex-1 sm:flex-initial min-w-0 px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs sm:text-sm text-ink font-semibold focus:border-accent focus:outline-none cursor-pointer"
              >
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {!isInteractiveMode && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-hairline/70 text-xs">
              <span className="text-ink-muted tabular-nums leading-relaxed">
                التجديد التلقائي مفعّل: متاح{' '}
                <strong className="text-accent font-bold">
                  {toArabicDigits(gradeFreshness.unseen)}
                </strong>{' '}
                سؤالاً جديداً من أصل{' '}
                <strong className="text-ink">{toArabicDigits(gradeFreshness.total)}</strong>
              </span>
              {gradeFreshness.seen > 0 && (
                <button
                  type="button"
                  onClick={handleResetExamHistory}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-hairline bg-canvas text-[11px] font-semibold text-ink-muted hover:text-ink hover:border-accent transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  تصفير سجل التكرار
                </button>
              )}
            </div>
          )}

          {!isInteractiveMode ? (
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 pt-2 border-t border-border-hairline/70">
              <button
                type="button"
                onClick={() => setSetupTab('midyear')}
                className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors text-center cursor-pointer ${
                  setupTab === 'midyear'
                    ? 'bg-accent-soft text-accent border border-accent/30'
                    : 'bg-canvas text-ink-muted hover:text-ink border border-border-hairline'
                }`}
              >
                منتصف العام ({toArabicDigits(gradeMidyearPapers.length)})
              </button>
              <button
                type="button"
                onClick={() => setSetupTab('ministry')}
                className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors text-center cursor-pointer ${
                  setupTab === 'ministry'
                    ? 'bg-accent-soft text-accent border border-accent/30'
                    : 'bg-canvas text-ink-muted hover:text-ink border border-border-hairline'
                }`}
              >
                كتب الوزارة ({toArabicDigits(gradeMinistryPapers.length)})
              </button>
              <button
                type="button"
                onClick={() => setSetupTab('monthly')}
                className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors text-center cursor-pointer ${
                  setupTab === 'monthly'
                    ? 'bg-accent-soft text-accent border border-accent/30'
                    : 'bg-canvas text-ink-muted hover:text-ink border border-border-hairline'
                }`}
              >
                الشهور ({toArabicDigits(MONTHLY_EXAM_BLUEPRINTS.length)})
              </button>
              <button
                type="button"
                onClick={() => setSetupTab('custom')}
                className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-sm font-semibold transition-colors text-center cursor-pointer ${
                  setupTab === 'custom'
                    ? 'bg-accent-soft text-accent border border-accent/30'
                    : 'bg-canvas text-ink-muted hover:text-ink border border-border-hairline'
                }`}
              >
                ورقة مخصّصة
              </button>
            </div>
          ) : !interactiveHubOpen ? (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-hairline/70">
              <button
                type="button"
                onClick={() => setInteractiveHubOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-[#EEF2FC] text-[#15489E] text-xs sm:text-sm font-bold hover:bg-[#15489E] hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                كل الألعاب والتدريبات (٢٠)
              </button>
              <div className="inline-flex items-center gap-1.5 min-w-0">
                <GameArtwork id={setupTab} className="w-7 h-7 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold text-ink-muted truncate">
                  {activeGrade?.shortName}
                </span>
              </div>
            </div>
          ) : null}
        </div>

        {pendingCombined && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="combined-religion-title"
            className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setPendingCombined(null)}
          >
            <div
              className="bg-surface border border-border-hairline rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-1">
                <h3 id="combined-religion-title" className="font-display text-lg font-extrabold text-ink">
                  اختر مادة التربية الدينية للامتحان المجمّع
                </h3>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {pendingCombined.title} — سيتم عرض أسئلة المادة التي تختارها فقط ولن تظهر المادة الأخرى داخل الورقة.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const run = pendingCombined.onPick;
                    setPendingCombined(null);
                    run('islam');
                  }}
                  className="px-4 py-3.5 rounded-xl bg-[#0F766E] text-white font-bold text-sm hover:opacity-95 transition-opacity cursor-pointer"
                >
                  التربية الدينية الإسلامية
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const run = pendingCombined.onPick;
                    setPendingCombined(null);
                    run('christian');
                  }}
                  className="px-4 py-3.5 rounded-xl bg-[#4F46E5] text-white font-bold text-sm hover:opacity-95 transition-opacity cursor-pointer"
                >
                  التربية الدينية المسيحية
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPendingCombined(null)}
                className="w-full py-2 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {(setupTab === 'midyear' || setupTab === 'monthly' || setupTab === 'custom') && (
          <div className="bg-surface border border-border-hairline rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-ink">
              التربية الدينية في الامتحانات المجمّعة:
              <span className="text-ink-muted font-normal mr-1">
                (لا تظهر المادة الأخرى داخل نفس الورقة)
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectCombinedReligion('islam')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  combinedReligion === 'islam' && religionTrack !== 'both'
                    ? 'bg-[#0F766E] text-white border-[#0F766E]'
                    : combinedReligion === 'islam'
                      ? 'bg-[#0F766E]/10 text-[#0F766E] border-[#0F766E]/40'
                      : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                إسلامي فقط
              </button>
              <button
                type="button"
                onClick={() => handleSelectCombinedReligion('christian')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  combinedReligion === 'christian' && religionTrack !== 'both'
                    ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                    : combinedReligion === 'christian'
                      ? 'bg-[#4F46E5]/10 text-[#4F46E5] border-[#4F46E5]/40'
                      : 'bg-canvas border-border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                مسيحي فقط
              </button>
            </div>
          </div>
        )}

        {setupTab === 'midyear' ? (
          <div className="space-y-6">
            {gradeMidyearPapers.length === 0 ? (
              <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
                <p className="text-base font-bold text-ink">لا توجد نماذج منتصف عام جاهزة لهذا الصف المخصص.</p>
                <p className="text-sm text-ink-muted">انتقل لتبويب «بناء ورقة امتحان» أو أضف أسئلة خاصة بالصف.</p>
                <button
                  type="button"
                  onClick={() => setSetupTab('custom')}
                  className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover cursor-pointer"
                >
                  بناء ورقة امتحان
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {gradeMidyearPapers.map((paper, idx) => {
                  const paperQs = getPaperQuestions(paper);
                  const writtenCnt = paperQs.filter((q) => q.type === 'qa').length;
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
                          {toArabicDigits(paperQs.length)} سؤال
                          {writtenCnt > 0 ? ` · منها ${toArabicDigits(writtenCnt)} كتابي` : ''}
                        </span>
                        <button
                          type="button"
                          disabled={paperQs.length === 0}
                          onClick={() => handleStartPaper(paper)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          فتح الورقة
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
                  بناء ورقة امتحان
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
                {gradeMinistryPapers.map((paper, idx) => {
                  const paperQs = getPaperQuestions(paper);
                  const writtenCnt = paperQs.filter((q) => q.type === 'qa').length;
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
                          {toArabicDigits(paperQs.length)} سؤال
                          {writtenCnt > 0 ? ` · ${toArabicDigits(writtenCnt)} تكميل ومقالي` : ''}
                        </span>
                        <button
                          type="button"
                          disabled={paperQs.length === 0}
                          onClick={() => handleStartPaper(paper)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-semibold hover:bg-emerald-800 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
                        >
                          <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ابدأ الورقة
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : setupTab === 'monthly' ? (
          <div className="space-y-5">
            <div className="bg-surface border border-border-hairline rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  اختبارات الشهور الرسمية — {activeGrade?.shortName}
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                  تقييمات شهرية جاهزة (أكتوبر / نوفمبر / فبراير / مارس / أبريل) بنظام الورقة الامتحانية والطباعة.
                </p>
              </div>
              <span className="text-xs text-ink-muted whitespace-nowrap">
                {TERM_LABELS.term1} و{TERM_LABELS.term2}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
              {MONTHLY_EXAM_BLUEPRINTS.map((bp) => {
                const monthQs = getMonthlyQuestions(bp);
                const writtenCnt = monthQs.filter((q) => q.type === 'qa').length;
                const isTerm1 = bp.term === 'term1';
                return (
                  <article
                    key={bp.id}
                    className={`flex flex-col rounded-2xl border p-6 space-y-4 ${
                      isTerm1
                        ? 'bg-surface border-border-hairline'
                        : 'bg-[#F3F8F6] border-accent/25'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isTerm1 ? 'bg-gold-soft text-gold' : 'bg-accent-soft text-accent'
                        }`}
                      >
                        <CalendarDays className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs text-ink-muted tabular-nums">
                        {TERM_LABELS[bp.term]} · {toArabicDigits(bp.totalMarks)} درجة
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <h3 className="font-display text-base sm:text-lg font-bold text-ink leading-snug">
                        {bp.monthLabel}
                      </h3>
                      <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                        {bp.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-border-hairline flex items-center justify-between gap-3 mt-auto">
                      <span className="text-xs text-ink-muted tabular-nums">
                        {toArabicDigits(monthQs.length)} سؤال · {toArabicDigits(bp.durationMinutes)} د
                        {writtenCnt > 0 ? ` · ${toArabicDigits(writtenCnt)} كتابي` : ''}
                      </span>
                      <button
                        type="button"
                        disabled={monthQs.length === 0}
                        onClick={() => handleStartMonthly(bp)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default"
                      >
                        <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ابدأ الاختبار
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : isInteractiveMode && interactiveHubOpen ? (
          <div className="space-y-5">
            {/* Clean Category Filter Bar for 20 Games */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-surface border border-border-hairline rounded-xl w-fit max-w-full overflow-x-auto">
              {[
                { id: 'all' as const, label: 'الكل (٣٢)' },
                { id: 'games' as const, label: 'ألعاب وتحديات' },
                { id: 'lang' as const, label: 'اللغات والقراءة' },
                { id: 'math' as const, label: 'الرياضيات والعلوم' },
                { id: 'tools' as const, label: 'المراجعة والأدوات' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setGameCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    gameCategory === cat.id
                      ? 'bg-[#15489E] text-white shadow-xs'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-muted'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {(
              [
                {
                  catId: 'games' as const,
                  title: 'تحديات وألعاب ممتعة',
                  items: [
                    { id: 'speed' as GameArtworkId, title: 'تحدي السرعة', sub: 'أجب قبل انتهاء الوقت' },
                    { id: 'tournament' as GameArtworkId, title: 'بطولة الفرق (٢–٤)', sub: 'تحدٍ حي على نفس الجهاز وكأس فوز' },
                    { id: 'duel' as GameArtworkId, title: 'تحدّي العائلة', sub: 'لاعبان على نفس الجهاز' },
                    { id: 'ladder' as GameArtworkId, title: 'سلّم المعرفة', sub: 'اصعد للقمّة بالأسئلة' },
                    { id: 'wheel' as GameArtworkId, title: 'عجلة الحظ', sub: 'نجوم وتحديات ومعلومات' },
                    { id: 'memory' as GameArtworkId, title: 'لعبة الذاكرة', sub: 'طابق البطاقات بسرعة' },
                  ],
                },
                {
                  catId: 'lang' as const,
                  title: 'اللغات والقراءة والإملاء',
                  items: [
                    { id: 'memorize' as GameArtworkId, title: 'مساعد الحفظ (قرآن وأناشيد)', sub: 'إخفاء تدريجي للتسميع وتكرار' },
                    { id: 'phonics' as GameArtworkId, title: 'الصوتيات والأفعال الشاذة', sub: '١٥ قاعدة + ٤٩ فعلاً لكل صف وترمين' },
                    { id: 'dictionary' as GameArtworkId, title: 'القاموس الناطق', sub: '٢٨٨ كلمة مقسّمة لكل صف وترمين' },
                    { id: 'grammar' as GameArtworkId, title: 'القواعد والإعراب والجرامر', sub: 'قاعدة ومثال محلول وتدريب فوري' },
                    { id: 'smartdict' as GameArtworkId, title: 'إملاء يومي ذكي', sub: 'مستويات وتصحيح حرف بحرف' },
                    { id: 'dictation' as GameArtworkId, title: 'إملاء صوتي', sub: 'يتضمن كلمات ولي الأمر' },
                    { id: 'scramble' as GameArtworkId, title: 'الحروف المبعثرة', sub: 'كوّن الكلمة عربي/إنجليزي' },
                    { id: 'stories' as GameArtworkId, title: 'قصص الاستعداد للترم ٢', sub: 'استمع وحل أسئلة الفهم' },
                    { id: 'speedread' as GameArtworkId, title: 'القراءة السريعة والطلاقة', sub: 'قياس السرعة وأسئلة الفهم' },
                    { id: 'order' as GameArtworkId, title: 'رتّب الجملة', sub: 'تركيب الجمل السليم' },
                    { id: 'board' as GameArtworkId, title: 'سبورة الخط والتنقيط', sub: 'تتبّع منقّط ورسم وحفظ صورة' },
                  ],
                },
                {
                  catId: 'math' as const,
                  title: 'الرياضيات والعلوم والدراسات',
                  items: [
                    { id: 'tables' as GameArtworkId, title: 'جدول الضرب (٦٠ ثانية)', sub: 'استكشاف بصري وتركيز على أخطائك' },
                    { id: 'geometry' as GameArtworkId, title: 'مختبر الهندسة والمساحة', sub: 'اسحب الأبعاد وشاهد الخطوات' },
                    { id: 'sciencelab' as GameArtworkId, title: 'مختبر العلوم الافتراضي', sub: '٤٠ تجربة و١٢ محاكاة لكل صف وترمين' },
                    { id: 'math' as GameArtworkId, title: 'الحساب الذهني والضرب الناطق', sub: 'نطق كامل وشارات إتقان' },
                    { id: 'clock' as GameArtworkId, title: 'الساعة الذكية', sub: 'اسحب العقارب بمرونة وسهولة' },
                    { id: 'egyptmap' as GameArtworkId, title: 'خريطة مصر التفاعلية', sub: 'اضغط على المعلم الصح على الخريطة' },
                    { id: 'timeline' as GameArtworkId, title: 'الخط الزمني لتاريخ مصر', sub: 'رتّب الأحداث من الأقدم للأحدث' },
                    { id: 'units' as GameArtworkId, title: 'محوّل الوحدات', sub: 'طول وكتلة ووقت وسعة' },
                    { id: 'spot' as GameArtworkId, title: 'المصحّح الصغير', sub: 'اكتشف الخطأ وصحّحه' },
                    { id: 'lab' as GameArtworkId, title: 'توصيل وخرائط وقطع', sub: 'أنشطة تفاعلية متنوعة' },
                  ],
                },
                {
                  catId: 'tools' as const,
                  title: 'الجوائز وأدوات المذاكرة والأسرة',
                  items: [
                    { id: 'habits' as GameArtworkId, title: 'متتبع الصلاة والأذكار', sub: 'عادات يومية وتقرير ٧ أيام' },
                    { id: 'rewards' as GameArtworkId, title: 'متجر مكافآت البيت', sub: 'استبدل النجوم بمكافآت حقيقية' },
                    { id: 'flashcards' as GameArtworkId, title: 'صانع البطاقات المخصص', sub: 'أضف وقلّب واطبع بطاقاتك' },
                    { id: 'selfcheck' as GameArtworkId, title: 'صحّح لنفسك (وقت هادئ)', sub: 'نصائح الدرجة النهائية والفخاخ' },
                    { id: 'treasure' as GameArtworkId, title: 'صندوق الكنز', sub: 'افتح الملصقات بالنجوم' },
                    { id: 'examnight' as GameArtworkId, title: 'ليلة الامتحان', sub: 'ورقة إنقاذ ومراجعة مركّزة' },
                    { id: 'mistakes' as GameArtworkId, title: `كراسة الأخطاء (${toArabicDigits(mistakesCountForGrade)})`, sub: 'راجع ما أخطأت فيه' },
                    { id: 'timer' as GameArtworkId, title: 'مؤقت التركيز', sub: 'جلسات مذاكرة ٢٥ دقيقة' },
                  ],
                },
              ]
            )
              .filter((g) => gameCategory === 'all' || g.catId === gameCategory)
              .map((group) => (
              <section key={group.title} className="space-y-2.5">
                <h2 className="font-display text-sm sm:text-base font-extrabold text-ink px-1">
                  {group.title}
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSetupTab(item.id);
                        setInteractiveHubOpen(false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="group text-right bg-surface border border-border-hairline hover:border-accent rounded-2xl p-2 sm:p-2.5 flex flex-col gap-2 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs hover:shadow-md cursor-pointer overflow-hidden"
                    >
                      <div
                        className={`relative w-full h-20 sm:h-24 rounded-xl border bg-gradient-to-br flex items-center justify-center overflow-hidden ${GAME_STAGE_STYLES[item.id]}`}
                      >
                        <div
                          aria-hidden="true"
                          className="absolute -top-4 -right-4 w-14 h-14 rounded-full bg-white/45 pointer-events-none"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute -bottom-5 -left-3 w-12 h-12 rounded-full bg-white/35 pointer-events-none"
                        />
                        <GameArtwork
                          id={item.id}
                          className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 drop-shadow-xs transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>
                      <div className="min-w-0 px-1 pb-1 space-y-0.5">
                        <p className="font-display text-xs sm:text-sm font-extrabold text-ink leading-snug truncate">
                          {item.title}
                        </p>
                        <p className="text-[10px] sm:text-xs text-ink-muted leading-snug line-clamp-2">
                          {item.sub}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : setupTab === 'examnight' ? (
          <ExamNightPanel grades={grades} questions={questions} gradeId={gradeId} />
        ) : setupTab === 'lab' ? (
          <InteractiveExamLab gradeId={gradeId} />
        ) : setupTab === 'speed' ? (
          <SpeedChallengePanel
            grades={grades}
            questions={questions}
            gradeId={gradeId}
            activeStudent={activeStudent}
            onRecordAnswer={onRecordAnswer}
            onFinishExam={onFinishExam}
          />
        ) : setupTab === 'ladder' ? (
          <KnowledgeLadderPanel
            grades={grades}
            questions={questions}
            gradeId={gradeId}
            studentId={activeStudent?.id}
            onRecordAnswer={onRecordAnswer}
          />
        ) : setupTab === 'dictation' ? (
          <VoiceDictationPanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'scramble' ? (
          <WordScramblePanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'board' ? (
          <HandwritingBoardPanel />
        ) : setupTab === 'treasure' ? (
          <TreasureBoxPanel masteredCount={masteredCountForStars} studentId={activeStudent?.id} />
        ) : setupTab === 'clock' ? (
          <ClockTrainerPanel studentId={activeStudent?.id} />
        ) : setupTab === 'duel' ? (
          <FamilyDuelPanel
            questions={questions}
            gradeId={gradeId}
            defaultPlayerOneName={activeStudent?.name}
            studentId={activeStudent?.id}
          />
        ) : setupTab === 'stories' ? (
          <MiniStoriesPanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'spot' ? (
          <SpotMistakePanel studentId={activeStudent?.id} />
        ) : setupTab === 'units' ? (
          <UnitConverterPanel studentId={activeStudent?.id} />
        ) : setupTab === 'wheel' ? (
          <SpinWheelPanel studentId={activeStudent?.id} />
        ) : setupTab === 'memory' ? (
          <MemoryMatchPanel />
        ) : setupTab === 'math' ? (
          <MentalMathPanel studentId={activeStudent?.id} />
        ) : setupTab === 'dictionary' ? (
          <TalkingDictionaryPanel gradeId={gradeId} grades={grades} studentId={activeStudent?.id} />
        ) : setupTab === 'order' ? (
          <SentenceOrderPanel />
        ) : setupTab === 'timer' ? (
          <FocusTimerPanel />
        ) : setupTab === 'mistakes' ? (
          <MistakeNotebookPanel
            questions={questions}
            progressMap={progressMap}
            gradeId={gradeId}
            onRecordAnswer={onRecordAnswer}
          />
        ) : setupTab === 'tables' ? (
          <MultiplicationTrainerPanel studentId={activeStudent?.id} />
        ) : setupTab === 'grammar' ? (
          <GrammarLabPanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'smartdict' ? (
          <SmartDictationPanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'egyptmap' ? (
          <EgyptMapQuizPanel studentId={activeStudent?.id} />
        ) : setupTab === 'selfcheck' ? (
          <SelfCheckPrepPanel
            gradeId={gradeId}
            questions={questions}
            studentId={activeStudent?.id}
            onRecordAnswer={onRecordAnswer}
          />
        ) : setupTab === 'habits' ? (
          <DailyHabitsTrackerPanel studentId={activeStudent?.id} />
        ) : setupTab === 'sciencelab' ? (
          <VirtualScienceLabPanel gradeId={gradeId} grades={grades} studentId={activeStudent?.id} />
        ) : setupTab === 'speedread' ? (
          <SpeedReadingLabPanel gradeId={gradeId} studentId={activeStudent?.id} />
        ) : setupTab === 'flashcards' ? (
          <CustomFlashcardsPanel studentId={activeStudent?.id} />
        ) : setupTab === 'geometry' ? (
          <GeometryLabPanel studentId={activeStudent?.id} />
        ) : setupTab === 'rewards' ? (
          <HomeRewardsStorePanel
            masteredCount={masteredCountForStars}
            studentId={activeStudent?.id}
          />
        ) : setupTab === 'timeline' ? (
          <EgyptTimelinePanel studentId={activeStudent?.id} />
        ) : setupTab === 'memorize' ? (
          <MemorizationStudioPanel studentId={activeStudent?.id} />
        ) : setupTab === 'phonics' ? (
          <EnglishPhonicsVerbsPanel gradeId={gradeId} grades={grades} studentId={activeStudent?.id} />
        ) : setupTab === 'tournament' ? (
          <TeamTournamentPanel grades={grades} questions={questions} defaultGradeId={gradeId} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <section className="lg:col-span-7 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
              <h2 className="font-display text-xl font-bold text-ink">إعدادات ورقة الامتحان المخصصة</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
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

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-ink">تشكيلة الأسئلة</span>
                  <select
                    value={questionMix}
                    onChange={(e) => setQuestionMix(e.target.value as QuestionMixMode)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
                  >
                    <option value="full_paper">ورقة كاملة (اختياري + صح/خطأ + كتابة وأكمل)</option>
                    <option value="objective_only">موضوعي فقط (اختياري وصح/خطأ)</option>
                  </select>
                </label>
              </div>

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
                    شامل لجميع المواد ({toArabicDigits(questionsInGradeTerm.length)})
                  </button>
                  {subjectCoverage.map((item) => {
                    const cnt = questionMix === 'full_paper' ? item.totalCount : item.objectiveCount;
                    return (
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
                        {item.subject?.shortName || item.id} ({toArabicDigits(cnt)})
                      </button>
                    );
                  })}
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
                      تصحيح عند تسليم الورقة (امتحان رسمي)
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
                    لا توجد أسئلة متاحة حالياً لهذا الاختيار.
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
                    ورقة من {toArabicDigits(effectiveCount)} سؤال
                    {questionMix === 'full_paper' ? ' موزّعة إلى أقسام رسمية (اختر / صح أو خطأ / كتابة).' : ' موضوعي للتصحيح الآلي.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleStartFromCustom}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-accent text-white text-sm sm:text-base font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                    فتح ورقة الامتحان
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
                  {TERM_LABELS[term]} · موضوعي وكتابي (أسلوب الوزارة والأضواء والأستاذ)
                </p>
              </div>
              <div className="divide-y divide-border-hairline">
                {subjectCoverage.map((row) => (
                  <div key={row.id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">{row.subject?.name || row.id}</p>
                      <p className="text-xs text-ink-muted tabular-nums">
                        {toArabicDigits(row.objectiveCount)} موضوعي · {toArabicDigits(row.writtenCount)} كتابي/مقالي
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={row.totalCount === 0}
                      onClick={() => {
                        const subItems = questions.filter(
                          (q) => q.gradeId === gradeId && q.subjectId === row.id && (term === 'all' || q.term === term),
                        );
                        if (subItems.length > 0) {
                          launchExam(
                            orderAsOfficialPaper(subItems),
                            {
                              title: `ورقة امتحان — ${row.subject?.name || row.id} (${activeGrade?.shortName || ''})`,
                              subtitle: TERM_LABELS[term],
                              category: 'custom',
                              subjectScope: row.id,
                              term,
                              totalMarks: subItems.length * 2,
                              durationMinutes: Math.max(8, Math.round(subItems.length * 1.5)),
                            },
                            true,
                            'end',
                            'paper',
                          );
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-surface-muted text-ink text-xs font-semibold hover:bg-accent hover:text-white disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default"
                    >
                      امتحان المادة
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

  // ===================== PHASE 2: REAL INTERACTIVE EXAM PAPER =====================
  if (phase === 'active') {
    const answeredCount = examItems.filter((q) => isAnswerProvided(answers[q.id])).length;
    const unansweredCount = examItems.length - answeredCount;
    const flaggedCount = examItems.filter((q) => flagged[q.id]).length;
    const timerUrgent = useTimer && secondsLeft <= 60;
    const sections = groupIntoOfficialSections(examItems);
    const displayStudentName = studentNameDraft.trim() || activeStudent?.name || '';

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        <CelebrationOverlay
          triggerKey={celebration.key}
          mode={celebration.mode}
          message={celebration.message}
        />
        {/* Compact Sticky Exam Toolbar (hidden on print) */}
        <div className="no-print sticky top-16 z-30 bg-surface/95 backdrop-blur-sm border border-border-hairline rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
              <button
                type="button"
                onClick={() => setPaperViewMode('paper')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  paperViewMode === 'paper'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
                ورقة كاملة
              </button>
              <button
                type="button"
                onClick={() => setPaperViewMode('single')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  paperViewMode === 'single'
                    ? 'bg-surface text-ink shadow-sm'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Square className="w-3.5 h-3.5" aria-hidden="true" />
                سؤال بسؤال
              </button>
            </div>

            <span className="text-xs text-ink-muted tabular-nums whitespace-nowrap">
              تم الحل: <strong className="text-ink">{toArabicDigits(answeredCount)}</strong> /{' '}
              {toArabicDigits(examItems.length)}
              {flaggedCount > 0 ? ` · للمراجعة: ${toArabicDigits(flaggedCount)}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {useTimer && (
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold tabular-nums px-3 py-1.5 rounded-lg ${
                  timerUrgent ? 'bg-danger-soft text-danger' : 'bg-surface-muted text-ink'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                {formatClock(secondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={triggerExamPrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border-hairline bg-surface text-ink text-xs font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              طباعة الورقة
            </button>
            <button
              type="button"
              onClick={() => {
                if (unansweredCount > 0 && !confirmSubmit) setConfirmSubmit(true);
                else finalizeExam(examItems, answers, activeMeta, selfOverrides);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              تسليم وتصحيح
            </button>
          </div>
        </div>

        {/* Inline Unanswered Warning */}
        {confirmSubmit && unansweredCount > 0 && (
          <div className="no-print bg-gold-soft border border-gold/30 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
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
                onClick={() => finalizeExam(examItems, answers, activeMeta, selfOverrides)}
                className="px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                نعم، تسليم الآن
              </button>
            </div>
          </div>
        )}

        {paperViewMode === 'paper' ? (
          /* ================= AUTHENTIC FULL PRINTABLE EXAM SHEET ================= */
          <article
            id="exam-paper-sheet"
            className="bg-surface border-2 border-ink/75 rounded-2xl p-5 sm:p-10 shadow-sm space-y-8"
          >
            {/* Practice Worksheet Masthead */}
            <header className="border-2 border-ink/60 rounded-xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-ink/30 pb-3">
                <div className="space-y-0.5 text-center sm:text-right">
                  <p className="text-xs font-bold text-ink">ورقة تدريبية للمراجعة المنزلية</p>
                  <p className="text-xs text-ink-muted">
                    تطبيق سؤال وجواب - الإدريسي · تدريب غير رسمي
                  </p>
                </div>
                <div className="text-center flex-1">
                  <h1 className="font-display text-lg sm:text-2xl font-extrabold text-ink">
                    {activeMeta.title}
                  </h1>
                  <p className="text-xs text-ink-muted mt-0.5">{activeGrade?.name}</p>
                </div>
                <div className="text-center sm:text-left text-xs text-ink space-y-0.5 tabular-nums shrink-0">
                  <p>
                    الزمن: <strong>{toArabicDigits(activeMeta.durationMinutes)} دقيقة</strong>
                  </p>
                  <p>
                    الدرجة الكلية: <strong>{toArabicDigits(activeMeta.totalMarks)} درجة</strong>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs sm:text-sm items-center">
                <label className="sm:col-span-2 flex items-center gap-2">
                  <span className="font-bold text-ink whitespace-nowrap">اسم الطالب/ـة:</span>
                  <input
                    type="text"
                    value={displayStudentName}
                    onChange={(e) => setStudentNameDraft(e.target.value)}
                    placeholder="........................................"
                    className="flex-1 min-w-0 px-2 py-1 border-b border-dashed border-ink/50 bg-transparent text-ink font-semibold focus:border-accent focus:outline-none"
                  />
                </label>
                <div className="flex items-center justify-between sm:justify-end gap-4 text-xs text-ink-muted">
                  <span>التاريخ: {getTodayArabic()}</span>
                  <span className="font-bold text-ink border border-ink/50 px-2.5 py-1 rounded">
                    الدرجة: &nbsp;&nbsp; / {toArabicDigits(activeMeta.totalMarks)}
                  </span>
                </div>
              </div>
            </header>

            <p className="text-xs text-ink-muted text-center border-b border-dashed border-ink/25 pb-3">
              أجب عن جميع الأسئلة الآتية بدقة (الورقة تشمل أسئلة موضوعية وكتابية بنمط كتب الوزارة والأضواء والأستاذ).
            </p>

            {/* Official Numbered Sections (أولاً / ثانياً / ثالثاً / رابعاً...) */}
            <div className="space-y-8">
              {sections.map((section) => (
                <section key={section.id} className="space-y-3">
                  <div className="bg-surface-muted/80 border border-ink/20 rounded-xl px-4 py-3">
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-ink">
                      {section.heading}
                    </h2>
                    <p className="text-xs text-ink-muted mt-0.5">{section.instruction}</p>
                  </div>

                  <div className="px-1 sm:px-2">
                    {section.items.map(({ q, globalIdx }) =>
                      renderInteractiveQuestionBody(q, globalIdx + 1, true),
                    )}
                  </div>
                </section>
              ))}
            </div>

            {/* Classic Exam Paper Footer */}
            <footer className="pt-6 border-t-2 border-dashed border-ink/30 text-center space-y-5">
              <p className="font-display text-sm sm:text-base font-bold text-ink">
                *** انتهت الأسئلة مع أطيب التمنيات بالنجاح والتوفيق ***
              </p>

              <div className="no-print flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (unansweredCount > 0 && !confirmSubmit) setConfirmSubmit(true);
                    else finalizeExam(examItems, answers, activeMeta, selfOverrides);
                  }}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-lg bg-accent text-white text-sm sm:text-base font-bold hover:bg-accent-hover transition-colors cursor-pointer"
                >
                  <ClipboardCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                  تسليم الورقة وتصحيح الإجابات
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="px-5 py-3 rounded-lg text-sm font-semibold text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                >
                  إلغاء والعودة للنماذج
                </button>
              </div>
            </footer>
          </article>
        ) : (
          /* ================= FOCUS MODE: ONE QUESTION AT A TIME ================= */
          currentQuestion && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <article className="lg:col-span-8 bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted border-b border-border-hairline pb-3">
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    السؤال {toArabicDigits(currentIdx + 1)} / {toArabicDigits(examItems.length)}
                  </span>
                  <span>{TYPE_LABELS[currentQuestion.type]}</span>
                </div>

                {renderInteractiveQuestionBody(currentQuestion, currentIdx + 1, false)}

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
                        else finalizeExam(examItems, answers, activeMeta, selfOverrides);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
                    >
                      تسليم الورقة والتصحيح
                    </button>
                  )}
                </div>
              </article>

              <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-2xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-ink">خريطة الأسئلة</h3>
                <div className="grid grid-cols-5 gap-2">
                  {examItems.map((q, idx) => {
                    const answered = isAnswerProvided(answers[q.id]);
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
                <button
                  type="button"
                  onClick={() => setPhase('setup')}
                  className="w-full py-2 rounded-lg text-xs font-semibold text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                >
                  إلغاء الامتحان والعودة للنماذج
                </button>
              </aside>
            </div>
          )
        )}
      </div>
    );
  }

  // ===================== PHASE 3: OFFICIAL RESULT CERTIFICATE & SELF-REVIEW =====================
  const total = examItems.length;
  const evalMap = examItems.map((q) => ({
    q,
    val: answers[q.id],
    evalRes: evaluateExamAnswer(q, answers[q.id], selfOverrides),
  }));
  const correctCount = evalMap.filter((e) => e.evalRes.isCorrect).length;
  const unansweredList = evalMap.filter((e) => !isAnswerProvided(e.val)).map((e) => e.q);
  const wrongList = evalMap.filter((e) => isAnswerProvided(e.val) && !e.evalRes.isCorrect).map((e) => e.q);
  const writtenCount = examItems.filter((q) => q.type === 'qa').length;
  const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  const earnedMarks = Math.round(((percent / 100) * activeMeta.totalMarks) * 2) / 2;
  const rating = getEgyptianRating(percent);
  const studentDisplay = studentNameDraft.trim() || activeStudent?.name || 'طالب زائر';

  const breakdownMap: Record<string, { total: number; correct: number }> = {};
  evalMap.forEach(({ q, evalRes }) => {
    if (!breakdownMap[q.subjectId]) breakdownMap[q.subjectId] = { total: 0, correct: 0 };
    breakdownMap[q.subjectId].total += 1;
    if (evalRes.isCorrect) breakdownMap[q.subjectId].correct += 1;
  });
  const subjectBreakdown = Object.entries(breakdownMap).map(([sid, stat]) => ({
    sid,
    name: SUBJECT_MAP[sid]?.name || sid,
    total: stat.total,
    correct: stat.correct,
    percent: Math.round((stat.correct / stat.total) * 100),
  }));

  const displayedReviewItems = evalMap.filter(({ q, val, evalRes }) => {
    const provided = isAnswerProvided(val);
    if (reviewFilter === 'correct') return evalRes.isCorrect;
    if (reviewFilter === 'wrong') return provided && !evalRes.isCorrect;
    if (reviewFilter === 'unanswered') return !provided;
    if (reviewFilter === 'written') return q.type === 'qa';
    return true;
  });

  const retryItems = [...wrongList, ...unansweredList];

  return (
    <div id="exam-paper-sheet" className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      <ExamCertificateModal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        defaultStudentName={studentDisplay}
        gradeName={activeGrade?.name || ''}
        examTitle={activeMeta.title}
        earnedMarks={earnedMarks}
        totalMarks={activeMeta.totalMarks}
        percent={percent}
        ratingLabel={rating.label}
        stars={percent >= 85 ? 3 : percent >= 65 ? 2 : percent >= 50 ? 1 : 0}
      />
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
            اسم الطالب: {studentDisplay} · {activeGrade?.name}
          </p>
          <div className="flex items-center justify-center gap-1.5 pt-1" aria-label="نجوم التقدير">
            {[1, 2, 3].map((n) => {
              const earnedStars = percent >= 85 ? 3 : percent >= 65 ? 2 : percent >= 50 ? 1 : 0;
              return (
                <Star
                  key={n}
                  className={`w-7 h-7 transition-transform ${
                    n <= earnedStars ? 'text-gold fill-gold scale-105' : 'text-border-hairline'
                  }`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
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

        <div className="no-print flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              playCelebrationSound(true);
              triggerCelebration('big', pickPraisePhrase('big'), true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gold-soft text-gold border border-gold/40 text-sm font-bold hover:bg-gold hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            تصفيق واحتفال مرة أخرى
          </button>
          <button
            type="button"
            onClick={() => setCertOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#15489E] text-white text-sm font-bold hover:bg-[#103980] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
            شهادة التقدير الجاهزة
          </button>
          {retryItems.length > 0 && (
            <button
              type="button"
              onClick={() =>
                launchExam(
                  retryItems,
                  {
                    ...activeMeta,
                    title: `إعادة الأخطاء — ${activeMeta.title}`,
                    totalMarks: retryItems.length * 2,
                    durationMinutes: Math.max(8, Math.round(retryItems.length * 1.5)),
                  },
                  true,
                  'instant',
                  'paper',
                )
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              إعادة الأخطاء ({toArabicDigits(retryItems.length)})
            </button>
          )}
          <a
            href={buildWhatsAppShareUrl(
              buildExamWhatsAppText({
                studentName: studentDisplay,
                gradeName: activeGrade?.shortName || '',
                examTitle: activeMeta.title,
                earnedMarks,
                totalMarks: activeMeta.totalMarks,
                correctCount,
                totalQuestions: total,
                percent,
                ratingLabel: rating.label,
              }),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            مشاركة عبر واتساب
          </a>
          <button
            type="button"
            onClick={() => {
              const txt = buildExamWhatsAppText({
                studentName: studentDisplay,
                gradeName: activeGrade?.shortName || '',
                examTitle: activeMeta.title,
                earnedMarks,
                totalMarks: activeMeta.totalMarks,
                correctCount,
                totalQuestions: total,
                percent,
                ratingLabel: rating.label,
              });
              navigator.clipboard?.writeText(txt).catch(() => {});
              setReportCopied(true);
              window.setTimeout(() => setReportCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-border-hairline bg-surface text-ink text-sm font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
          >
            <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            {reportCopied ? 'تم النسخ!' : 'نسخ النتيجة'}
          </button>
          <button
            type="button"
            onClick={triggerExamPrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-border-hairline bg-surface text-ink text-sm font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            طباعة النتيجة ونموذج الإجابة
          </button>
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

      {/* Full Auto-Correction Answer Sheet with Self-Review for Written Answers */}
      <section className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">نموذج الإجابة والتصحيح التلقائي</h2>
            {writtenCount > 0 && (
              <p className="text-xs text-ink-muted mt-0.5">
                يمكن لولي الأمر مراجعة الأسئلة الكتابية واعتمادها يدوياً إن كانت مطابقة في المعنى.
              </p>
            )}
          </div>
          <div className="no-print inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg">
            {[
              { id: 'all' as const, label: `الكل (${toArabicDigits(total)})` },
              { id: 'wrong' as const, label: `الخاطئة (${toArabicDigits(wrongList.length)})` },
              { id: 'unanswered' as const, label: `غير مجاب (${toArabicDigits(unansweredList.length)})` },
              { id: 'correct' as const, label: `الصحيحة (${toArabicDigits(correctCount)})` },
              ...(writtenCount > 0
                ? [{ id: 'written' as const, label: `الكتابية (${toArabicDigits(writtenCount)})` }]
                : []),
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
            {displayedReviewItems.map(({ q, val, evalRes }) => {
              const originalIndex = examItems.findIndex((item) => item.id === q.id);
              const provided = isAnswerProvided(val);
              const isCorrect = evalRes.isCorrect;
              const isPartial = evalRes.writtenStatus === 'partial' && !(q.id in selfOverrides);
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
                      <span>
                        {q.writtenStyle ? WRITTEN_STYLE_LABELS[q.writtenStyle] : TYPE_LABELS[q.type]}
                      </span>
                      {q.sourceStyle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{q.sourceStyle}</span>
                        </>
                      )}
                    </div>

                    {!provided ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold">
                        <MinusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        لم يُجب
                      </span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إجابة صحيحة
                      </span>
                    ) : isPartial ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold">
                        <MinusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        إجابة جزئية — راجعها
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
                        !provided || isPartial
                          ? 'bg-gold-soft/60 border-gold/25 text-ink'
                          : isCorrect
                            ? 'bg-success-soft/70 border-success/30 text-success'
                            : 'bg-danger-soft/70 border-danger/30 text-danger'
                      }`}
                    >
                      <span className="font-semibold ml-1">إجابتك:</span>
                      <span>{formatUserAnswer(q, val)}</span>
                    </div>
                    <div className="px-4 py-2.5 rounded-lg border bg-accent-soft/60 border-accent/20 text-accent font-medium">
                      <span className="font-semibold ml-1">الإجابة النموذجية:</span>
                      <span>{q.answer}</span>
                    </div>
                  </div>

                  {q.type === 'qa' && provided && (
                    <div className="no-print flex flex-wrap items-center gap-2 pt-1">
                      {evalRes.matchNote && (
                        <span className="text-xs text-ink-muted ml-2">{evalRes.matchNote}</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelfOverrides((prev) => ({ ...prev, [q.id]: true }))}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          isCorrect
                            ? 'bg-success text-white border-success'
                            : 'bg-surface text-success border-success/40 hover:bg-success-soft'
                        }`}
                      >
                        اعتمدها صحيحة ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelfOverrides((prev) => ({ ...prev, [q.id]: false }))}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          !isCorrect && q.id in selfOverrides
                            ? 'bg-danger text-white border-danger'
                            : 'bg-surface text-danger border-danger/40 hover:bg-danger-soft'
                        }`}
                      >
                        اعتبرها خاطئة ✗
                      </button>
                    </div>
                  )}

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
