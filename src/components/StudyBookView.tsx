import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Flame,
  Hand,
  Headphones,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Pause,
  PenLine,
  Play,
  Printer,
  RotateCcw,
  Scale,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { type ChangeEvent, type TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import {
  BUILT_IN_STUDY_BOOKS,
  type StudyBookLesson,
  loadCompletedStudyBookIds,
  loadCustomStudyBooks,
  markStudyBookCompleted,
  saveCustomStudyBooks,
} from '../data/studyBooksData';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playPageTurnSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { downloadPrintableHtml, triggerSmartPrint } from '../lib/printAndExport';
import { speakSmart, stopAllSpeech } from '../lib/speech';
import {
  type StudentStudyTracker,
  computeStudentStreakDays,
  getLast7DaysStrip,
  loadStudentStudyTracker,
  recordStudentReadingActivity,
  toggleBookMasteredManual,
} from '../lib/studyTracker';
import { buildGeneratedStudyBooks } from '../data/studyBooksGenerator';
import type { GradeDefinition, StudentProfile, StudyQuestion, StudyTerm, TermFilter } from '../types';
import { CelebrationOverlay } from './CelebrationOverlay';
import { ExamNightMegaBooklet } from './ExamNightMegaBooklet';
import { speakText, stopSpeaking } from './InteractiveExamLab';
import { LessonDiagram } from './LessonDiagram';
import { resolveVisualBookletForLesson } from '../data/visualBookletLibrary';
import { VisualBookletLibraryView, VisualBookletViewer } from './VisualBookletViewer';

export interface StudyBookTarget {
  gradeId: string;
  subjectId: string;
  unitTitle?: string;
  openVisualLibrary?: boolean;
}

interface StudyBookViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  defaultGradeId: string;
  activeStudent: StudentProfile | null;
  initialTarget?: StudyBookTarget | null;
  onClearTarget?: () => void;
  onChangeGrade: (gradeId: string) => void;
  onOpenStudents: () => void;
}

const ARABIC_LETTERS = ['أ', 'ب', 'ج', 'د'];
const PAGE_LABELS = ['١. ملخص الدرس', '٢. إزاي اتحلّت؟', '٣. تدريبات وحلول'] as const;
const BOOK_ZOOM_STORAGE_KEY = 'alidrisi_studybook_zoom_v1';
const FAV_BOOKS_PREFIX = 'alidrisi_studybook_fav_v1_';
const LAST_BOOK_PREFIX = 'alidrisi_studybook_last_v1_';
const MIN_BOOK_ZOOM = 0.8;
const MAX_BOOK_ZOOM = 1.65;

function loadFavoriteIds(studentId?: string): string[] {
  try {
    const raw = localStorage.getItem(`${FAV_BOOKS_PREFIX}${studentId || 'guest'}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveFavoriteIds(ids: string[], studentId?: string): void {
  try {
    localStorage.setItem(`${FAV_BOOKS_PREFIX}${studentId || 'guest'}`, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

interface LastOpenedBook {
  bookId: string;
  pageIdx: number;
}

function loadLastOpenedBook(studentId?: string): LastOpenedBook | null {
  try {
    const raw = localStorage.getItem(`${LAST_BOOK_PREFIX}${studentId || 'guest'}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastOpenedBook>;
    if (typeof parsed.bookId !== 'string') return null;
    return {
      bookId: parsed.bookId,
      pageIdx: typeof parsed.pageIdx === 'number' ? Math.max(0, Math.min(2, parsed.pageIdx)) : 0,
    };
  } catch {
    return null;
  }
}

function saveLastOpenedBook(info: LastOpenedBook, studentId?: string): void {
  try {
    localStorage.setItem(`${LAST_BOOK_PREFIX}${studentId || 'guest'}`, JSON.stringify(info));
  } catch {
    // ignore storage errors
  }
}

function cleanDictationPhrase(raw: string): string {
  return raw
    .replace(/^[\d٠-٩]+[\.\-\:\)]\s*/g, '')
    .replace(/^(نقطة امتحان|قاعدة ذهبية|أهم نقطة|احفظ هذه الإجابة|تنبّه للخدعة)\s*(\([^)]*\))?\s*[:\-]?\s*/g, '')
    .replace(/[«»"']/g, '')
    .trim();
}

function buildDictationItems(book: StudyBookLesson): string[] {
  const candidates: string[] = [];
  const pushClean = (val?: string) => {
    if (!val) return;
    const cleaned = cleanDictationPhrase(val).split(/[·،؛\n]/)[0].trim();
    if (cleaned.length >= 3 && cleaned.length <= 55 && !candidates.includes(cleaned)) {
      candidates.push(cleaned);
    }
  };

  pushClean(book.title.split('—')[0]);
  for (const kp of book.keyPoints.slice(0, 5)) {
    pushClean(kp.title);
    if (kp.highlight) pushClean(kp.highlight);
  }
  if (book.rememberRule) pushClean(book.rememberRule);
  return candidates.slice(0, 6);
}

function normalizeDictationText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const FLASH_MASTERY_PREFIX = 'alidrisi_flash_mastery_v1_';

function loadFlashMastery(bookId: string, studentId?: string): Record<number, boolean> {
  try {
    const raw = localStorage.getItem(`${FLASH_MASTERY_PREFIX}${studentId || 'guest'}_${bookId}`);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<number, boolean>) : {};
  } catch {
    return {};
  }
}

function saveFlashMastery(bookId: string, map: Record<number, boolean>, studentId?: string): void {
  try {
    localStorage.setItem(`${FLASH_MASTERY_PREFIX}${studentId || 'guest'}_${bookId}`, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function StudyBookView({
  grades,
  questions,
  defaultGradeId,
  activeStudent,
  initialTarget,
  onClearTarget,
  onChangeGrade,
  onOpenStudents,
}: StudyBookViewProps) {
  const [gradeId, setGradeId] = useState<string>(() => {
    const valid = grades.some((g) => g.id === defaultGradeId);
    return valid ? defaultGradeId : grades[0]?.id || 'grade-4p';
  });
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [termFilter, setTermFilter] = useState<TermFilter>('all');
  const [bookKindFilter, setBookKindFilter] = useState<'all' | 'term_summary' | 'lesson' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [customBooks, setCustomBooks] = useState<StudyBookLesson[]>(() => loadCustomStudyBooks());
  const [completedIds, setCompletedIds] = useState<string[]>(() =>
    loadCompletedStudyBookIds(activeStudent?.id),
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadFavoriteIds(activeStudent?.id),
  );
  const [lastOpened, setLastOpened] = useState<LastOpenedBook | null>(() =>
    loadLastOpenedBook(activeStudent?.id),
  );

  // Open flipbook state
  const [openBookId, setOpenBookId] = useState<string | null>(null);
  const [pageIdx, setPageIdx] = useState<number>(0); // 0 = summary, 1 = worked examples, 2 = exercises
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<number>(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchAxisRef = useRef<'x' | 'y' | null>(null);
  const pinchStartRef = useRef<{ dist: number; startZoom: number } | null>(null);
  const [bookZoom, setBookZoom] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(BOOK_ZOOM_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= MIN_BOOK_ZOOM && saved <= MAX_BOOK_ZOOM ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [revealedStepsMap, setRevealedStepsMap] = useState<Record<number, number>>({});
  const [answersMap, setAnswersMap] = useState<Record<string, number>>({});
  const [speakingPage, setSpeakingPage] = useState(false);
  const [speakingPointKey, setSpeakingPointKey] = useState<string | null>(null);
  const [printAllMode, setPrintAllMode] = useState(false);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  // Quick dictation mode inside summary page
  const [dictationOpen, setDictationOpen] = useState(false);
  const [dictationIdx, setDictationIdx] = useState(0);
  const [dictationInput, setDictationInput] = useState('');
  const [dictationStatus, setDictationStatus] = useState<'idle' | 'ok' | 'retry'>('idle');

  // External-book interactive study states
  const [revealedFlashcards, setRevealedFlashcards] = useState<Record<number, boolean>>({});
  const [masteredFlashcards, setMasteredFlashcards] = useState<Record<number, boolean>>({});
  const [pickedFillRuleOption, setPickedFillRuleOption] = useState<string | null>(null);
  const [mistakeBannerTopic, setMistakeBannerTopic] = useState<string | null>(null);

  // Per-student unit mastery checklist & daily reading streak tracker
  const [studyTracker, setStudyTracker] = useState<StudentStudyTracker>(() =>
    loadStudentStudyTracker(activeStudent?.id),
  );
  const [megaBookletOpen, setMegaBookletOpen] = useState(false);
  const [visualLibraryOpen, setVisualLibraryOpen] = useState(false);
  const [showVisualInLesson, setShowVisualInLesson] = useState(false);

  // Hands-free Auto-Play Audio Flashcards state
  const [autoPlayActive, setAutoPlayActive] = useState(false);
  const [autoPlayIdx, setAutoPlayIdx] = useState(0);
  const [autoPlayPhase, setAutoPlayPhase] = useState<'idle' | 'question' | 'thinking' | 'answer'>('idle');
  const [autoPlayDelaySec, setAutoPlayDelaySec] = useState<3 | 5 | 8>(3);
  const [autoPlayCountdown, setAutoPlayCountdown] = useState(0);
  const autoPlayRunIdRef = useRef(0);
  const autoPlayTimerRef = useRef<number | null>(null);

  const [celebrationKey, setCelebrationKey] = useState(0);
  const [celebrationMsg, setCelebrationMsg] = useState('');

  // Custom book creator / file importer modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState('arabic');
  const [newTerm, setNewTerm] = useState<StudyTerm>('term1');
  const [newSummary, setNewSummary] = useState('');
  const [newExampleProblem, setNewExampleProblem] = useState('');
  const [newExampleSteps, setNewExampleSteps] = useState('');
  const [newExampleAnswer, setNewExampleAnswer] = useState('');
  const [newQuizPrompt, setNewQuizPrompt] = useState('');
  const [newQuizOptA, setNewQuizOptA] = useState('');
  const [newQuizOptB, setNewQuizOptB] = useState('');
  const [newQuizOptC, setNewQuizOptC] = useState('');
  const [newQuizCorrect, setNewQuizCorrect] = useState(0);
  const [newQuizHow, setNewQuizHow] = useState('');
  const [formNotice, setFormNotice] = useState('');

  useEffect(() => {
    if (defaultGradeId && defaultGradeId !== 'all' && grades.some((g) => g.id === defaultGradeId)) {
      setGradeId(defaultGradeId);
    } else if (!grades.some((g) => g.id === gradeId) && grades[0]) {
      setGradeId(grades[0].id);
    }
  }, [defaultGradeId, grades, gradeId]);

  // Keep «ذاكرلي» automatically synced to the active student's profile & grade level
  useEffect(() => {
    if (!activeStudent) return;
    if (activeStudent.gradeId && grades.some((g) => g.id === activeStudent.gradeId)) {
      setGradeId(activeStudent.gradeId);
      setSubjectFilter('all');
    }
    setOpenBookId((currOpenId) => {
      if (!currOpenId) return null;
      const openItem = allBooks.find((b) => b.id === currOpenId);
      if (openItem && openItem.gradeId !== activeStudent.gradeId) {
        return null;
      }
      return currOpenId;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStudent?.id, activeStudent?.gradeId, grades]);

  const stopAutoPlay = () => {
    autoPlayRunIdRef.current += 1;
    if (autoPlayTimerRef.current !== null) {
      window.clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
    stopAllSpeech();
    setAutoPlayActive(false);
    setAutoPlayPhase('idle');
    setAutoPlayCountdown(0);
  };

  useEffect(() => {
    setCompletedIds(loadCompletedStudyBookIds(activeStudent?.id));
    setFavoriteIds(loadFavoriteIds(activeStudent?.id));
    setLastOpened(loadLastOpenedBook(activeStudent?.id));
    setStudyTracker(loadStudentStudyTracker(activeStudent?.id));
    if (openBookId) {
      setMasteredFlashcards(loadFlashMastery(openBookId, activeStudent?.id));
    }
  }, [activeStudent?.id, openBookId]);

  useEffect(() => {
    const syncTracker = () => setStudyTracker(loadStudentStudyTracker(activeStudent?.id));
    window.addEventListener('alidrisi:study-tracker-updated', syncTracker);
    return () => window.removeEventListener('alidrisi:study-tracker-updated', syncTracker);
  }, [activeStudent?.id]);

  useEffect(() => {
    return () => {
      autoPlayRunIdRef.current += 1;
      if (autoPlayTimerRef.current !== null) {
        window.clearTimeout(autoPlayTimerRef.current);
      }
      stopAllSpeech();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOOK_ZOOM_STORAGE_KEY, String(bookZoom));
    } catch {
      // ignore storage errors
    }
  }, [bookZoom]);

  const adjustBookZoom = (delta: number) => {
    setBookZoom((prev) => {
      const next = Math.round((prev + delta) * 100) / 100;
      return Math.min(MAX_BOOK_ZOOM, Math.max(MIN_BOOK_ZOOM, next));
    });
  };

  const activeGrade = useMemo(
    () => grades.find((g) => g.id === gradeId) || grades[0],
    [grades, gradeId],
  );

  const generatedBooks = useMemo(
    () => buildGeneratedStudyBooks(grades, questions, BUILT_IN_STUDY_BOOKS),
    [grades, questions],
  );

  const allBooks = useMemo(() => {
    const handTermSummaries = BUILT_IN_STUDY_BOOKS.filter((b) => b.isTermSummary);
    const handLessonBooks = BUILT_IN_STUDY_BOOKS.filter((b) => !b.isTermSummary);
    const termSummaries = generatedBooks.filter((b) => b.isTermSummary);
    const extraUnitBooks = generatedBooks.filter((b) => !b.isTermSummary);
    return [...customBooks, ...handTermSummaries, ...termSummaries, ...handLessonBooks, ...extraUnitBooks];
  }, [customBooks, generatedBooks]);

  const gradeSubjectIds = useMemo(() => {
    const allowed = new Set(activeGrade?.subjectIds || []);
    const present = new Set(
      allBooks
        .filter((b) => b.gradeId === gradeId && (allowed.size === 0 || allowed.has(b.subjectId)))
        .map((b) => b.subjectId),
    );
    return Array.from(present);
  }, [allBooks, gradeId, activeGrade]);

  const baseGradeFiltered = useMemo(() => {
    const allowed = new Set(activeGrade?.subjectIds || []);
    const q = searchQuery.trim().toLowerCase();
    return allBooks.filter((b) => {
      if (b.gradeId !== gradeId) return false;
      if (allowed.size > 0 && !allowed.has(b.subjectId)) return false;
      if (subjectFilter !== 'all' && b.subjectId !== subjectFilter) return false;
      if (termFilter !== 'all' && b.term !== termFilter) return false;
      if (q) {
        const subName = SUBJECT_MAP[b.subjectId]?.name || '';
        const haystack = `${b.title} ${b.subtitle} ${b.storyIntro} ${subName} ${b.keyPoints.map((kp) => kp.title).join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allBooks, gradeId, subjectFilter, termFilter, activeGrade, searchQuery]);

  const filteredBooks = useMemo(() => {
    if (bookKindFilter === 'term_summary') {
      return baseGradeFiltered.filter((b) => Boolean(b.isTermSummary));
    }
    if (bookKindFilter === 'lesson') {
      return baseGradeFiltered.filter((b) => !b.isTermSummary);
    }
    if (bookKindFilter === 'favorites') {
      return baseGradeFiltered.filter((b) => favoriteIds.includes(b.id));
    }
    return baseGradeFiltered;
  }, [baseGradeFiltered, bookKindFilter, favoriteIds]);

  const openBook = useMemo(
    () => allBooks.find((b) => b.id === openBookId) || null,
    [allBooks, openBookId],
  );

  const lastOpenedBook = useMemo(
    () => (lastOpened ? allBooks.find((b) => b.id === lastOpened.bookId) || null : null),
    [allBooks, lastOpened],
  );

  const toggleFavoriteBook = (bookId: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(bookId) ? prev.filter((id) => id !== bookId) : [bookId, ...prev];
      saveFavoriteIds(next, activeStudent?.id);
      return next;
    });
  };

  const isBookMastered = (bookId: string) =>
    completedIds.includes(bookId) || studyTracker.masteredBookIds.includes(bookId);

  const handleToggleUnitMastery = (bookId: string) => {
    const res = toggleBookMasteredManual(bookId, activeStudent?.id);
    setStudyTracker(res.tracker);
    if (res.isMastered) {
      playCorrectSound();
    }
  };

  const runAutoPlayCard = (
    cards: NonNullable<StudyBookLesson['examQaBank']>,
    idx: number,
    lang: 'ar' | 'en',
    delaySec: 3 | 5 | 8,
    runId: number,
  ) => {
    if (autoPlayRunIdRef.current !== runId) return;
    if (idx >= cards.length) {
      stopAutoPlay();
      setCelebrationMsg('أحسنت! أنهيت الاستماع التلقائي لجميع بطاقات الدرس!');
      setCelebrationKey((k) => k + 1);
      return;
    }

    const card = cards[idx];
    setAutoPlayActive(true);
    setAutoPlayIdx(idx);
    setAutoPlayPhase('question');
    setAutoPlayCountdown(0);
    setRevealedFlashcards((prev) => ({ ...prev, [idx]: false }));

    const domEl = document.getElementById(`flashcard-item-${idx}`);
    domEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const startThinkingPhase = () => {
      if (autoPlayRunIdRef.current !== runId) return;
      setAutoPlayPhase('thinking');
      let remaining = delaySec;
      setAutoPlayCountdown(remaining);

      const tick = () => {
        if (autoPlayRunIdRef.current !== runId) return;
        remaining -= 1;
        if (remaining > 0) {
          setAutoPlayCountdown(remaining);
          autoPlayTimerRef.current = window.setTimeout(tick, 1000);
        } else {
          setAutoPlayCountdown(0);
          setAutoPlayPhase('answer');
          setRevealedFlashcards((prev) => ({ ...prev, [idx]: true }));

          let answerHandled = false;
          const finishAnswer = () => {
            if (answerHandled || autoPlayRunIdRef.current !== runId) return;
            answerHandled = true;
            if (autoPlayTimerRef.current !== null) {
              window.clearTimeout(autoPlayTimerRef.current);
              autoPlayTimerRef.current = null;
            }
            autoPlayTimerRef.current = window.setTimeout(() => {
              runAutoPlayCard(cards, idx + 1, lang, delaySec, runId);
            }, 900);
          };

          const answerText = lang === 'en' ? `Answer: ${card.answer}` : `الإجابة: ${card.answer}`;
          const ok = speakSmart(answerText, {
            lang,
            onEnd: finishAnswer,
            onError: finishAnswer,
          });
          // Fallback timeout in case TTS engine never fires onEnd
          const estMs = ok ? Math.min(18000, Math.max(3500, answerText.length * 110)) : 2800;
          autoPlayTimerRef.current = window.setTimeout(finishAnswer, estMs);
        }
      };

      autoPlayTimerRef.current = window.setTimeout(tick, 1000);
    };

    let questionHandled = false;
    const finishQuestion = () => {
      if (questionHandled || autoPlayRunIdRef.current !== runId) return;
      questionHandled = true;
      if (autoPlayTimerRef.current !== null) {
        window.clearTimeout(autoPlayTimerRef.current);
        autoPlayTimerRef.current = null;
      }
      startThinkingPhase();
    };

    const qText = card.question;
    const qOk = speakSmart(qText, {
      lang,
      onEnd: finishQuestion,
      onError: finishQuestion,
    });
    const estQMs = qOk ? Math.min(16000, Math.max(3000, qText.length * 110)) : 2200;
    autoPlayTimerRef.current = window.setTimeout(finishQuestion, estQMs);
  };

  const handleStartAutoPlay = (startIdx = 0) => {
    if (!openBook?.examQaBank?.length) return;
    stopSpeaking();
    setSpeakingPage(false);
    setSpeakingPointKey(null);
    autoPlayRunIdRef.current += 1;
    if (autoPlayTimerRef.current !== null) {
      window.clearTimeout(autoPlayTimerRef.current);
      autoPlayTimerRef.current = null;
    }
    const nextRunId = autoPlayRunIdRef.current;
    const safeIdx = ((startIdx % openBook.examQaBank.length) + openBook.examQaBank.length) % openBook.examQaBank.length;
    const lang = openBook.subjectId === 'english' ? 'en' : 'ar';
    runAutoPlayCard(openBook.examQaBank, safeIdx, lang, autoPlayDelaySec, nextRunId);
  };

  const openLessonBook = (book: StudyBookLesson, initialPage = 0, fromTopicBanner?: string | null) => {
    stopAutoPlay();
    stopSpeaking();
    setSpeakingPage(false);
    setSpeakingPointKey(null);
    setOpenBookId(book.id);
    setShowVisualInLesson(false);
    setFlipDir(null);
    setSwipeOffset(0);
    setPageIdx(initialPage);
    setRevealedStepsMap({});
    setAnswersMap({});
    setDictationOpen(false);
    setDictationIdx(0);
    setDictationInput('');
    setDictationStatus('idle');
    setRevealedFlashcards({});
    setMasteredFlashcards(loadFlashMastery(book.id, activeStudent?.id));
    setPickedFillRuleOption(null);
    setMistakeBannerTopic(fromTopicBanner ?? null);
    const updatedTracker = recordStudentReadingActivity(activeStudent?.id, 2);
    setStudyTracker(updatedTracker);
    const lastInfo: LastOpenedBook = { bookId: book.id, pageIdx: initialPage };
    setLastOpened(lastInfo);
    saveLastOpenedBook(lastInfo, activeStudent?.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (!initialTarget) return;
    const { gradeId: tGradeId, subjectId: tSubjectId, unitTitle, openVisualLibrary } = initialTarget;
    if (tGradeId && grades.some((g) => g.id === tGradeId)) {
      setGradeId(tGradeId);
    }
    if (openVisualLibrary) {
      setVisualLibraryOpen(true);
      onClearTarget?.();
      return;
    }
    setSubjectFilter(tSubjectId || 'all');
    setBookKindFilter('all');

    const candidates = allBooks.filter(
      (b) => b.gradeId === tGradeId && b.subjectId === tSubjectId,
    );
    const pool = candidates.length > 0 ? candidates : allBooks.filter((b) => b.gradeId === tGradeId);
    if (pool.length > 0) {
      let best = pool[0];
      if (unitTitle) {
        const keywords = normalizeDictationText(unitTitle)
          .split(' ')
          .filter((w) => w.length >= 3);
        let bestScore = -1;
        for (const item of pool) {
          const hay = normalizeDictationText(
            `${item.title} ${item.subtitle} ${item.keyPoints.map((kp) => kp.title).join(' ')}`,
          );
          let score = 0;
          for (const kw of keywords) {
            if (hay.includes(kw)) score += 2;
          }
          if (!item.isTermSummary && score > 0) score += 1;
          if (score > bestScore) {
            bestScore = score;
            best = item;
          }
        }
      } else {
        best = pool.find((b) => !b.isTermSummary) || pool[0];
      }
      openLessonBook(
        best,
        0,
        unitTitle || SUBJECT_MAP[tSubjectId]?.name || best.title,
      );
    }
    onClearTarget?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTarget]);

  const flipToPage = (nextPage: number) => {
    if (nextPage === pageIdx || nextPage < 0 || nextPage > 2) return;
    setShowVisualInLesson(false);
    stopAutoPlay();
    stopSpeaking();
    setSpeakingPage(false);
    setSpeakingPointKey(null);
    setFlipDir(nextPage > pageIdx ? 'next' : 'prev');
    setSwipeOffset(0);
    setPageIdx(nextPage);
    if (openBookId) {
      const lastInfo: LastOpenedBook = { bookId: openBookId, pageIdx: nextPage };
      setLastOpened(lastInfo);
      saveLastOpenedBook(lastInfo, activeStudent?.id);
    }
    playPageTurnSound();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrintBook = (allPages: boolean) => {
    setPrintAllMode(allPages);
    setPrintNotice(null);
    const title = openBook
      ? `${openBook.title}${allPages ? ' — الملزمة الكاملة' : ` — ${PAGE_LABELS[pageIdx]}`}`
      : 'ملزمة ذاكرلي — الإدريسي';
    triggerSmartPrint({
      bodyClass: 'printing-studybook',
      elementId: 'studybook-print-sheet',
      title,
      filenameBase: openBook ? `alidrisi-${openBook.title}` : 'alidrisi-studybook',
      delayMs: 180,
      onCleanup: () => setPrintAllMode(false),
      onNotice: (msg) => {
        setPrintNotice(msg);
        window.setTimeout(() => setPrintNotice(null), 7000);
      },
    });
  };

  const handleSpeakPoint = (pointKey: string, text: string, lang: 'ar' | 'en') => {
    if (speakingPointKey === pointKey) {
      stopSpeaking();
      setSpeakingPointKey(null);
      return;
    }
    stopSpeaking();
    setSpeakingPage(false);
    setSpeakingPointKey(pointKey);
    speakText(text, lang);
  };

  const handleBookTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      pinchStartRef.current = { dist: Math.max(dist, 1), startZoom: bookZoom };
      touchStartRef.current = null;
      touchAxisRef.current = null;
      setSwipeOffset(0);
      return;
    }
    if (e.touches.length !== 1 || pinchStartRef.current) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    touchAxisRef.current = null;
  };

  const handleBookTouchMove = (e: TouchEvent<HTMLElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
      const ratio = dist / pinchStartRef.current.dist;
      const next = Math.round(pinchStartRef.current.startZoom * ratio * 100) / 100;
      setBookZoom(Math.min(MAX_BOOK_ZOOM, Math.max(MIN_BOOK_ZOOM, next)));
      return;
    }

    const start = touchStartRef.current;
    if (!start || e.touches.length !== 1 || pinchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (!touchAxisRef.current) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      touchAxisRef.current = Math.abs(dx) > Math.abs(dy) * 1.15 ? 'x' : 'y';
    }

    if (touchAxisRef.current === 'x') {
      const clamped = Math.max(-78, Math.min(78, dx * 0.42));
      setSwipeOffset(clamped);
    }
  };

  const handleBookTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (pinchStartRef.current) {
      if (e.touches.length < 2) {
        pinchStartRef.current = null;
      }
      touchStartRef.current = null;
      touchAxisRef.current = null;
      setSwipeOffset(0);
      return;
    }

    const start = touchStartRef.current;
    const axis = touchAxisRef.current;
    touchStartRef.current = null;
    touchAxisRef.current = null;
    setSwipeOffset(0);

    if (!start || axis !== 'x' || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - start.x;

    // Arabic RTL book: swiping right-to-left advances forward; left-to-right flips back
    if (dx <= -48 && pageIdx < 2) {
      flipToPage(pageIdx + 1);
    } else if (dx >= 48 && pageIdx > 0) {
      flipToPage(pageIdx - 1);
    }
  };

  const handleToggleSpeakCurrentPage = () => {
    if (!openBook) return;
    if (speakingPage) {
      stopSpeaking();
      setSpeakingPage(false);
      return;
    }

    let textToSpeak = '';
    if (pageIdx === 0) {
      const pointsText = openBook.keyPoints.map((kp) => `${kp.title}. ${kp.body}`).join(' ');
      textToSpeak = `${openBook.title}. ${openBook.storyIntro}. ${pointsText}. تذكّر: ${openBook.rememberRule}`;
    } else if (pageIdx === 1) {
      const exText = openBook.workedExamples
        .map(
          (ex, idx) =>
            `مثال ${idx + 1}: ${ex.problem}. ${ex.steps
              .map((st) => `${st.stepTitle}: ${st.detail}`)
              .join(' ')}. الإجابة النهائية: ${ex.finalAnswer}`,
        )
        .join(' ');
      textToSpeak = exText || openBook.title;
    } else {
      textToSpeak = openBook.exercises
        .map((q, idx) => `تدريب ${idx + 1}: ${q.prompt}`)
        .join(' ');
    }

    setSpeakingPage(true);
    speakText(textToSpeak, openBook.subjectId === 'english' ? 'en' : 'ar');
  };

  const handlePickExerciseOption = (exerciseId: string, optionIdx: number, correctIdx: number) => {
    if (!openBook) return;
    if (answersMap[exerciseId] !== undefined) return;

    const nextAnswers = { ...answersMap, [exerciseId]: optionIdx };
    setAnswersMap(nextAnswers);

    const isCorrect = optionIdx === correctIdx;
    if (isCorrect) {
      playCorrectSound();
    } else {
      playWrongSound();
    }

    // Check if all exercises in the book are now answered
    const allAnswered = openBook.exercises.every((ex) => nextAnswers[ex.id] !== undefined);
    if (allAnswered && openBook.exercises.length > 0) {
      const rightCount = openBook.exercises.filter((ex) => nextAnswers[ex.id] === ex.correctIndex).length;
      const res = markStudyBookCompleted(openBook.id, activeStudent?.id);
      setCompletedIds(res.completedIds);
      if (res.newlyCompleted) {
        addBonusStars(3, activeStudent?.id);
      }
      playCelebrationSound();
      const praise = pickPraisePhrase('big');
      speakEncouragement(praise);
      setCelebrationMsg(
        res.newlyCompleted
          ? `${praise} أنهيت الدرس (${toArabicDigits(rightCount)}/${toArabicDigits(openBook.exercises.length)}) +٣ نجوم!`
          : `${praise} نتيجة التدريبات: ${toArabicDigits(rightCount)} من ${toArabicDigits(openBook.exercises.length)}`,
      );
      setCelebrationKey((k) => k + 1);
    }
  };

  const handleImportTxtOrJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(text);
        const list: Partial<StudyBookLesson>[] = Array.isArray(parsed) ? parsed : [parsed];
        const valid = list
          .filter((item): item is Partial<StudyBookLesson> => Boolean(item && typeof item === 'object' && typeof item.title === 'string' && item.title.trim().length > 0))
          .slice(0, 50)
          .map(
            (item, idx): StudyBookLesson => ({
              id: `custom-book-${Date.now()}-${idx}`,
              gradeId: item.gradeId && grades.some((g) => g.id === item.gradeId) ? item.gradeId : gradeId,
              subjectId: typeof item.subjectId === 'string' && item.subjectId.trim() ? item.subjectId.slice(0, 32) : 'arabic',
              term: item.term === 'term2' ? 'term2' : 'term1',
              lessonNumber: customBooks.length + idx + 1,
              title: String(item.title).trim().slice(0, 140),
              subtitle: String(item.subtitle || 'ملخص درس مستورد').trim().slice(0, 200),
              readingMinutes: Math.min(60, Math.max(1, Number(item.readingMinutes) || 4)),
              storyIntro: typeof item.storyIntro === 'string' ? item.storyIntro.slice(0, 1500) : '',
              keyPoints: Array.isArray(item.keyPoints)
                ? item.keyPoints
                    .filter((kp): kp is { title: string; body: string } => Boolean(kp && typeof kp === 'object' && typeof kp.title === 'string' && typeof kp.body === 'string'))
                    .slice(0, 20)
                    .map((kp) => ({ title: kp.title.slice(0, 160), body: kp.body.slice(0, 1000) }))
                : [],
              rememberRule: typeof item.rememberRule === 'string' ? item.rememberRule.slice(0, 600) : '',
              workedExamples: Array.isArray(item.workedExamples)
                ? item.workedExamples
                    .filter((ex): ex is StudyBookLesson['workedExamples'][number] =>
                      Boolean(
                        ex &&
                          typeof ex === 'object' &&
                          typeof ex.problem === 'string' &&
                          typeof ex.finalAnswer === 'string',
                      ),
                    )
                    .slice(0, 15)
                    .map((ex) => ({
                      problem: ex.problem.slice(0, 400),
                      ...(typeof ex.given === 'string' ? { given: ex.given.slice(0, 300) } : {}),
                      steps: Array.isArray(ex.steps)
                        ? ex.steps
                            .filter((s) =>
                              Boolean(
                                s &&
                                  typeof s === 'object' &&
                                  typeof s.stepTitle === 'string' &&
                                  typeof s.detail === 'string',
                              ),
                            )
                            .slice(0, 10)
                            .map((s) => ({
                              stepTitle: s.stepTitle.slice(0, 160),
                              detail: s.detail.slice(0, 400),
                            }))
                        : [],
                      finalAnswer: ex.finalAnswer.slice(0, 400),
                      ...(typeof ex.tip === 'string' ? { tip: ex.tip.slice(0, 300) } : {}),
                    }))
                : [],
              exercises: Array.isArray(item.exercises)
                ? item.exercises
                    .filter((ex): ex is StudyBookLesson['exercises'][number] => Boolean(ex && typeof ex === 'object' && typeof ex.prompt === 'string' && Array.isArray(ex.options) && typeof ex.correctIndex === 'number'))
                    .slice(0, 25)
                : [],
              isCustom: true,
            }),
          );
        if (valid.length > 0) {
          const next = [...valid, ...customBooks];
          setCustomBooks(next);
          saveCustomStudyBooks(next);
          setAddModalOpen(false);
          return;
        }
      }

      // Plain TXT file: prefill the editor cleanly so the parent can review & save
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length > 0 && !newTitle) {
        setNewTitle(lines[0].slice(0, 80));
        setNewSummary(lines.slice(1).join('\n'));
      } else {
        setNewSummary(text);
      }
      setFormNotice('تم تحميل محتوى الملف النصي — راجع الحقول ثم اضغط «حفظ في كتاب ذاكرلي».');
    } catch {
      setFormNotice('تعذّر قراءة الملف — تأكد أنه ملف نصي .txt أو .json صحيح.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveCustomBook = () => {
    if (!newTitle.trim() || !newSummary.trim()) {
      setFormNotice('من فضلك اكتب عنوان الدرس والملخص أولاً.');
      return;
    }
    const paragraphs = newSummary
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const stepLines = newExampleSteps
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const options = [newQuizOptA.trim(), newQuizOptB.trim(), newQuizOptC.trim()].filter(Boolean);

    const created: StudyBookLesson = {
      id: `custom-book-${Date.now()}`,
      gradeId,
      subjectId: newSubjectId,
      term: newTerm,
      lessonNumber: customBooks.length + 1,
      title: newTitle.trim(),
      subtitle: newSubtitle.trim() || 'ملخص درس مضاف بواسطة ولي الأمر',
      readingMinutes: 4,
      storyIntro: paragraphs[0] || newSummary.trim(),
      keyPoints: paragraphs.slice(1).length > 0
        ? paragraphs.slice(1).map((p, idx) => ({
            title: `نقطة ${toArabicDigits(idx + 1)}`,
            body: p,
          }))
        : [{ title: 'ملخص الفكرة', body: paragraphs[0] || newSummary.trim() }],
      rememberRule: newSubtitle.trim() || paragraphs[paragraphs.length - 1] || newTitle.trim(),
      workedExamples: newExampleProblem.trim()
        ? [
            {
              problem: newExampleProblem.trim(),
              steps:
                stepLines.length > 0
                  ? stepLines.map((line, i) => ({
                      stepTitle: `الخطوة ${toArabicDigits(i + 1)}`,
                      detail: line,
                    }))
                  : [{ stepTitle: 'الخطوة ١', detail: newExampleAnswer.trim() || 'تطبيق القاعدة المذكورة بالدرس.' }],
              finalAnswer: newExampleAnswer.trim() || 'راجع الخطوات السابقة',
            },
          ]
        : [],
      exercises:
        newQuizPrompt.trim() && options.length >= 2
          ? [
              {
                id: `custom-ex-${Date.now()}`,
                prompt: newQuizPrompt.trim(),
                options,
                correctIndex: Math.min(newQuizCorrect, options.length - 1),
                howSolvedSteps: newQuizHow.trim()
                  ? newQuizHow
                      .split(/\n+/)
                      .map((l) => l.trim())
                      .filter(Boolean)
                  : [`الإجابة الصحيحة هي: ${options[Math.min(newQuizCorrect, options.length - 1)]}`],
              },
            ]
          : [],
      isCustom: true,
    };

    const next = [created, ...customBooks];
    setCustomBooks(next);
    saveCustomStudyBooks(next);
    setNewTitle('');
    setNewSubtitle('');
    setNewSummary('');
    setNewExampleProblem('');
    setNewExampleSteps('');
    setNewExampleAnswer('');
    setNewQuizPrompt('');
    setNewQuizOptA('');
    setNewQuizOptB('');
    setNewQuizOptC('');
    setNewQuizHow('');
    setFormNotice('');
    setAddModalOpen(false);
    openLessonBook(created);
  };

  const handleDeleteCustomBook = (id: string) => {
    const next = customBooks.filter((b) => b.id !== id);
    setCustomBooks(next);
    saveCustomStudyBooks(next);
    if (openBookId === id) {
      setOpenBookId(null);
    }
  };

  // ===================== READER MODE (OPEN FLIPBOOK) =====================
  if (openBook) {
    const subject = SUBJECT_MAP[openBook.subjectId];
    const bookGrade = grades.find((g) => g.id === openBook.gradeId);
    const totalPages = 3;
    const isCompleted = completedIds.includes(openBook.id);
    const currentIndexInList = filteredBooks.findIndex((b) => b.id === openBook.id);
    const nextLesson =
      currentIndexInList >= 0 && currentIndexInList + 1 < filteredBooks.length
        ? filteredBooks[currentIndexInList + 1]
        : null;

    return (
      <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4">
        <CelebrationOverlay triggerKey={celebrationKey} mode="big" message={celebrationMsg} />

        {/* Book Top Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-surface border border-border-hairline rounded-2xl p-3 sm:p-4">
          <button
            type="button"
            onClick={() => {
              stopAutoPlay();
              stopSpeaking();
              setSpeakingPage(false);
              setOpenBookId(null);
              setMistakeBannerTopic(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent-soft text-accent text-xs sm:text-sm font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            مكتبة ذاكرلي
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Content Zoom Controls */}
            <div
              className="inline-flex items-center rounded-xl bg-canvas border border-border-hairline p-0.5"
              role="group"
              aria-label="تكبير وتصغير محتوى الكتاب"
            >
              <button
                type="button"
                onClick={() => adjustBookZoom(-0.1)}
                disabled={bookZoom <= MIN_BOOK_ZOOM}
                title="تصغير المحتوى"
                aria-label="تصغير المحتوى"
                className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-ink hover:bg-accent-soft hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setBookZoom(1)}
                title="إعادة الحجم الطبيعي ١٠٠٪"
                aria-label="إعادة الحجم الطبيعي"
                className="px-2 py-1 text-[11px] sm:text-xs font-extrabold text-ink hover:text-accent tabular-nums cursor-pointer min-w-[44px] text-center"
              >
                {toArabicDigits(Math.round(bookZoom * 100))}٪
              </button>
              <button
                type="button"
                onClick={() => adjustBookZoom(0.1)}
                disabled={bookZoom >= MAX_BOOK_ZOOM}
                title="تكبير المحتوى"
                aria-label="تكبير المحتوى"
                className="p-1.5 sm:px-2 sm:py-1.5 rounded-lg text-ink hover:bg-accent-soft hover:text-accent disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => toggleFavoriteBook(openBook.id)}
              title={favoriteIds.includes(openBook.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
              className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                favoriteIds.includes(openBook.id)
                  ? 'bg-[#FFFBEB] text-[#B45309] border-[#F59E0B]/60'
                  : 'bg-canvas text-ink-muted border-border-hairline hover:border-accent hover:text-ink'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 shrink-0 ${favoriteIds.includes(openBook.id) ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{favoriteIds.includes(openBook.id) ? 'بالمفضلة' : 'تفضيل'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSpeakCurrentPage}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                speakingPage
                  ? 'bg-danger-soft text-danger border-danger/30'
                  : 'bg-canvas text-ink border-border-hairline hover:border-accent hover:text-accent'
              }`}
            >
              {speakingPage ? (
                <>
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                  إيقاف الصوت
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  اقرأ الصفحة
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => handlePrintBook(false)}
              aria-label="طباعة الصفحة الحالية"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink-muted hover:text-ink hover:border-accent transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              طباعة الصفحة
            </button>

            <button
              type="button"
              onClick={() => handlePrintBook(true)}
              aria-label="طباعة الكتيب بالكامل في ملزمة واحدة"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EEF4FF] border border-[#C7DAFA] text-xs font-extrabold text-[#15489E] hover:bg-[#15489E] hover:text-white transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              طباعة الملزمة كاملة
            </button>

            <button
              type="button"
              onClick={() => {
                setPrintAllMode(true);
                window.requestAnimationFrame(() => {
                  window.setTimeout(() => {
                    void downloadPrintableHtml(
                      'studybook-print-sheet',
                      `${openBook.title} — ${activeStudent ? activeStudent.name : 'ملزمة كاملة'}`,
                      `alidrisi-${openBook.title}`,
                    ).then((ok) => {
                      setPrintAllMode(false);
                      if (ok) {
                        setPrintNotice('تم حفظ الملزمة كملف جاهز للطباعة (.html) ✓');
                        window.setTimeout(() => setPrintNotice(null), 5000);
                      }
                    });
                  }, 180);
                });
              }}
              title="حفظ نسخة جاهزة للطباعة أو المذاكرة بدون إنترنت"
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink-muted hover:text-accent hover:border-accent transition-colors cursor-pointer"
            >
              حفظ للطباعة
            </button>
          </div>
        </div>

        {printNotice && (
          <div className="no-print bg-[#EEF4FF] border border-[#93C5FD] rounded-2xl px-4 py-2.5 text-xs font-bold text-[#1E3A8A]">
            {printNotice}
          </div>
        )}

        {/* Clickable Book Chapter Tabs */}
        <div className="no-print grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-surface-muted border border-border-hairline rounded-2xl">
          {PAGE_LABELS.map((label, idx) => {
            const active = !showVisualInLesson && pageIdx === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setShowVisualInLesson(false);
                  flipToPage(idx);
                }}
                className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-sm font-bold transition-all text-center cursor-pointer ${
                  active
                    ? 'bg-[#15489E] text-white shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-surface/60'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              stopAutoPlay();
              stopSpeaking();
              setSpeakingPage(false);
              setShowVisualInLesson(true);
              playPageTurnSound();
            }}
            className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-sm font-bold transition-all text-center cursor-pointer inline-flex items-center justify-center gap-1 ${
              showVisualInLesson
                ? 'bg-[#0F6A5B] text-white shadow-sm'
                : 'text-[#0F6A5B] hover:bg-surface/60'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>٤. الملزمة المصوّرة</span>
          </button>
        </div>

        {/* Inline Visual Infographic Booklet View when 4th tab is active */}
        {showVisualInLesson ? (
          <VisualBookletViewer
            booklet={resolveVisualBookletForLesson(openBook)}
            gradeLabel={bookGrade?.shortName}
            studentName={activeStudent?.name}
            compact
          />
        ) : (
        <>
        {/* Mistake Deep-Link Banner */}
        {mistakeBannerTopic && (
          <div className="no-print bg-[#ECFDF5] border border-[#6EE7B7] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#065F46]">
            <span>تم فتح هذا الملخص من كراسة الأخطاء لمراجعة موضوع: «{mistakeBannerTopic}»</span>
            <button
              type="button"
              onClick={() => setMistakeBannerTopic(null)}
              aria-label="إغلاق التنبيه"
              className="p-1 rounded-lg hover:bg-white/60 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Touch Swipe Guidance Bar */}
        <div className="no-print flex items-center justify-center gap-2 text-[11px] sm:text-xs font-bold text-ink-muted">
          <Hand className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
          <span>اسحب الصفحة بإصبعك يميناً أو يساراً للتقليب مثل الكتاب الحقيقي</span>
        </div>

        {/* Open Book Sheet */}
        <article
          id="studybook-print-sheet"
          key={`${openBook.id}-page-${pageIdx}`}
          onTouchStart={handleBookTouchStart}
          onTouchMove={handleBookTouchMove}
          onTouchEnd={handleBookTouchEnd}
          onTouchCancel={() => {
            touchStartRef.current = null;
            touchAxisRef.current = null;
            setSwipeOffset(0);
          }}
          style={
            swipeOffset !== 0
              ? {
                  transform: `translate3d(${swipeOffset}px, 0, 0) rotate(${(swipeOffset * 0.015).toFixed(2)}deg)`,
                  transition: 'none',
                }
              : undefined
          }
          className={`relative touch-pan-y select-text bg-[#FFFDF8] text-[#111827] border-2 border-[#E2D6BE] rounded-3xl shadow-[0_6px_0_#EDE2CA,0_12px_0_#DFD1B4,0_18px_32px_rgba(15,23,42,0.12)] overflow-hidden mb-3 ${
            flipDir === 'next' ? 'book-flip-next' : flipDir === 'prev' ? 'book-flip-prev' : ''
          }`}
        >
          {/* Decorative Colored Book Spine */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 right-0 w-2.5 sm:w-3.5 shadow-inner"
            style={{ backgroundColor: subject?.accentHex || '#15489E' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-2.5 sm:right-3.5 w-4 bg-gradient-to-l from-black/8 to-transparent"
          />

          {/* Clickable Curled Bottom Book Corners */}
          {pageIdx < totalPages - 1 && (
            <button
              type="button"
              onClick={() => flipToPage(pageIdx + 1)}
              title="اقلب للصفحة التالية"
              aria-label="اقلب للصفحة التالية"
              className="no-print group absolute bottom-0 left-0 z-10 w-10 h-10 sm:w-12 sm:h-12 cursor-pointer focus:outline-none"
            >
              <span
                aria-hidden="true"
                className="block w-full h-full bg-gradient-to-tr from-[#E7DEC8] via-[#F5EFE0] to-transparent border-t border-r border-[#D6C8AC] rounded-tr-2xl shadow-sm group-hover:from-[#DBEAFE] group-hover:via-[#EFF6FF] transition-colors"
              />
            </button>
          )}
          {pageIdx > 0 && (
            <button
              type="button"
              onClick={() => flipToPage(pageIdx - 1)}
              title="ارجع للصفحة السابقة"
              aria-label="ارجع للصفحة السابقة"
              className="no-print group absolute bottom-0 right-2.5 sm:right-3.5 z-10 w-10 h-10 sm:w-12 sm:h-12 cursor-pointer focus:outline-none"
            >
              <span
                aria-hidden="true"
                className="block w-full h-full bg-gradient-to-tl from-[#E7DEC8] via-[#F5EFE0] to-transparent border-t border-l border-[#D6C8AC] rounded-tl-2xl shadow-sm group-hover:from-[#DBEAFE] group-hover:via-[#EFF6FF] transition-colors"
              />
            </button>
          )}

          <div
            className="p-4 sm:p-8 pr-6 sm:pr-11 pb-8 space-y-5"
            style={bookZoom !== 1 ? { zoom: bookZoom } : undefined}
          >
            {/* Page Header */}
            <header className="border-b border-[#E7DEC8] pb-3.5 space-y-2">
              {activeStudent && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EEF4FF] border border-[#C7DAFA] rounded-xl px-3 py-1.5 text-[11px] sm:text-xs font-bold text-[#1E3A8A]">
                  <span>
                    ملزمة الطالب/ـة: <strong>{activeStudent.name}</strong> ·{' '}
                    {grades.find((g) => g.id === activeStudent.gradeId)?.name || bookGrade?.name || ''}
                  </span>
                  {activeStudent.educationTrack === 'azhar' && (
                    <span className="text-[#047857] font-extrabold">تعليم أزهري</span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] sm:text-xs font-bold text-[#15489E]">
                    {subject?.name || 'مادة دراسية'} · {bookGrade?.shortName || ''} · {TERM_LABELS[openBook.term]}
                  </p>
                  <h1 className="font-display text-lg sm:text-2xl font-extrabold text-[#0F172A] leading-snug">
                    {openBook.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#475569]">{openBook.subtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleToggleUnitMastery(openBook.id)}
                    className={`no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer ${
                      isBookMastered(openBook.id)
                        ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]'
                        : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#047857] hover:text-[#047857]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {isBookMastered(openBook.id) ? 'وحدة متقَنة ✓' : 'تحديد كمُتقَنة'}
                  </button>
                  {isCompleted && (
                    <span className="hidden print:inline-flex items-center gap-1 text-[#047857]">
                      مكتمل
                    </span>
                  )}
                  <span className="text-[#64748B] tabular-nums">
                    صفحة {toArabicDigits(pageIdx + 1)} / {toArabicDigits(totalPages)}
                  </span>
                </div>
              </div>
            </header>

            {/* PAGE 1: SUMMARY & KEY CONCEPTS */}
            {(pageIdx === 0 || printAllMode) && (
              <div className="space-y-4">
                {printAllMode && (
                  <h2 className="font-display text-base font-extrabold text-[#15489E] border-b border-[#E7DEC8] pb-1">
                    القسم الأول: ملخص الدرس وأهم النقاط
                  </h2>
                )}
                {/* Friendly story intro */}
                <div className="bg-[#EEF4FF] border border-[#C7DAFA] rounded-2xl p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15489E]">
                      <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                      فكرة الدرس ببساطة
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeakPoint(
                          'intro',
                          openBook.storyIntro,
                          openBook.subjectId === 'english' ? 'en' : 'ar',
                        )
                      }
                      className="no-print inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#C7DAFA] text-[11px] font-bold text-[#15489E] hover:bg-[#15489E] hover:text-white transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      {speakingPointKey === 'intro' ? 'إيقاف' : 'استمع'}
                    </button>
                  </div>
                  <p className="text-sm sm:text-base text-[#1E293B] leading-relaxed font-medium">
                    {openBook.storyIntro}
                  </p>
                </div>

                {/* Illustrated Diagram / Interactive Science Reaction */}
                <LessonDiagram
                  lessonId={openBook.id}
                  page={0}
                  subjectId={openBook.subjectId}
                  title={openBook.title}
                  isTermSummary={openBook.isTermSummary}
                />

                {/* Organized numbered points with point-by-point listen buttons */}
                <div className="space-y-3">
                  {openBook.keyPoints.map((kp, i) => {
                    const pKey = `kp-${i}`;
                    const isSpeakingThis = speakingPointKey === pKey;
                    return (
                      <div
                        key={i}
                        className="bg-white border border-[#E7DEC8] rounded-2xl p-4 space-y-2 shadow-2xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A]">
                            {kp.title}
                          </h2>
                          <button
                            type="button"
                            onClick={() =>
                              handleSpeakPoint(
                                pKey,
                                `${kp.title}. ${kp.body}${kp.highlight ? `. ${kp.highlight}` : ''}`,
                                openBook.subjectId === 'english' ? 'en' : 'ar',
                              )
                            }
                            aria-label={`استمع إلى ${kp.title}`}
                            className={`no-print shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                              isSpeakingThis
                                ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                                : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#15489E] hover:bg-[#EEF4FF]'
                            }`}
                          >
                            {isSpeakingThis ? (
                              <>
                                <VolumeX className="w-3 h-3" aria-hidden="true" />
                                إيقاف
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3 h-3" aria-hidden="true" />
                                استمع
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                          {kp.body}
                        </p>
                        {kp.highlight && (
                          <div className="bg-[#FEF9C3] border border-[#FDE047] rounded-xl px-3 py-2 text-xs sm:text-sm font-bold text-[#713F12]">
                            {kp.highlight}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Golden remember box */}
                {openBook.rememberRule && (
                  <div className="bg-[#FFFBEB] border-2 border-[#F59E0B]/60 rounded-2xl p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#F59E0B] text-white flex items-center justify-center shrink-0">
                        <Lightbulb className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="text-xs font-extrabold text-[#B45309]">الخلاصة الذهبية (احفظها!)</p>
                        <p className="text-xs sm:text-sm font-bold text-[#78350F] leading-relaxed">
                          {openBook.rememberRule}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleSpeakPoint(
                          'remember',
                          `الخلاصة الذهبية: ${openBook.rememberRule}`,
                          openBook.subjectId === 'english' ? 'en' : 'ar',
                        )
                      }
                      className="no-print shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#F59E0B]/50 text-[11px] font-bold text-[#B45309] hover:bg-[#FEF3C7] cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      {speakingPointKey === 'remember' ? 'إيقاف' : 'استمع'}
                    </button>
                  </div>
                )}

                {/* EXTERNAL BOOK SECTION 1: Golden Comparisons Table */}
                {openBook.comparisons && openBook.comparisons.length > 0 && (
                  <section className="bg-white border-2 border-[#C7D2FE] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center shrink-0">
                        <Scale className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-[#1E1B4B]">
                          جداول المقارنات الذهبية (أسلوب الكتب الخارجية)
                        </h3>
                        <p className="text-[11px] text-[#4338CA]">
                          قارن بين المفاهيم المتشابهة حتى لا تخلط بينها في الامتحان
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {openBook.comparisons.map((cmp, cIdx) => (
                        <div key={cIdx} className="rounded-xl border border-[#E0E7FF] overflow-hidden">
                          <div className="bg-[#EEF2FF] px-3 py-1.5 text-xs font-extrabold text-[#312E81]">
                            {cmp.topic}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[#E0E7FF]">
                            <div className="p-3 bg-[#F8FAFF] space-y-1">
                              <p className="text-xs font-extrabold text-[#1D4ED8]">{cmp.leftTitle}</p>
                              <p className="text-xs text-[#334155] leading-relaxed">{cmp.leftText}</p>
                            </div>
                            <div className="p-3 bg-[#FFFDF7] space-y-1">
                              <p className="text-xs font-extrabold text-[#B45309]">{cmp.rightTitle}</p>
                              <p className="text-xs text-[#334155] leading-relaxed">{cmp.rightText}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* EXTERNAL BOOK SECTION 2: Exam Q&A Reveal-to-Test Flashcards */}
                {openBook.examQaBank && openBook.examQaBank.length > 0 && (() => {
                  const totalCards = openBook.examQaBank.length;
                  const masteredCount = openBook.examQaBank.filter((_, idx) => masteredFlashcards[idx]).length;
                  const allShown = openBook.examQaBank.every((_, idx) => revealedFlashcards[idx]);
                  return (
                    <section className="bg-white border-2 border-[#BAE6FD] rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                            <HelpCircle className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <div>
                            <h3 className="text-xs sm:text-sm font-extrabold text-[#0C4A6E]">
                              بنك «علل / بم تفسر / ما النتائج / القوانين» — اضغط لتكشف الإجابة
                            </h3>
                            <p className="text-[11px] font-bold text-[#0369A1] tabular-nums">
                              تم حفظ {toArabicDigits(masteredCount)} من {toArabicDigits(totalCards)} بطاقة
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (allShown) {
                              setRevealedFlashcards({});
                            } else {
                              const next: Record<number, boolean> = {};
                              openBook.examQaBank?.forEach((_, i) => {
                                next[i] = true;
                              });
                              setRevealedFlashcards(next);
                            }
                          }}
                          className="no-print inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#E0F2FE] text-[#0369A1] text-[11px] font-extrabold hover:bg-[#BAE6FD] cursor-pointer"
                        >
                          {allShown ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              إخفاء الإجابات
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              كشف الكل
                            </>
                          )}
                        </button>
                      </div>

                      {/* Hands-Free Auto-Play Audio Flashcards Bar */}
                      <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl px-3 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => (autoPlayActive ? stopAutoPlay() : handleStartAutoPlay(autoPlayIdx))}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                              autoPlayActive
                                ? 'bg-[#DC2626] text-white'
                                : 'bg-[#0284C7] text-white hover:opacity-95'
                            }`}
                          >
                            {autoPlayActive ? (
                              <>
                                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                                إيقاف الاستماع التلقائي
                              </>
                            ) : (
                              <>
                                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                                استماع تلقائي للبطاقات
                              </>
                            )}
                          </button>

                          {autoPlayActive && (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartAutoPlay(autoPlayIdx - 1)}
                                aria-label="البطاقة السابقة"
                                className="p-1.5 rounded-lg bg-white border border-[#BAE6FD] text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartAutoPlay(autoPlayIdx + 1)}
                                aria-label="البطاقة التالية"
                                className="p-1.5 rounded-lg bg-white border border-[#BAE6FD] text-[#0369A1] hover:bg-[#E0F2FE] cursor-pointer"
                              >
                                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          )}

                          <span className="text-[11px] font-bold text-[#0C4A6E]">
                            {autoPlayPhase === 'question' && `بطاقة ${toArabicDigits(autoPlayIdx + 1)}: جاري قراءة السؤال...`}
                            {autoPlayPhase === 'thinking' && `فكّر في الإجابة... (${toArabicDigits(autoPlayCountdown)} ث)`}
                            {autoPlayPhase === 'answer' && `جاري قراءة الإجابة النموذجية...`}
                            {autoPlayPhase === 'idle' && 'يقرأ السؤال، ينتظرك تفكر، ثم يكشف ويقرأ الإجابة'}
                          </span>
                        </div>

                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0369A1]">
                          <span>مهلة التفكير:</span>
                          {([3, 5, 8] as const).map((sec) => (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => setAutoPlayDelaySec(sec)}
                              className={`px-2 py-0.5 rounded-md cursor-pointer ${
                                autoPlayDelaySec === sec
                                  ? 'bg-[#0284C7] text-white'
                                  : 'bg-white border border-[#BAE6FD] text-[#0369A1]'
                              }`}
                            >
                              {toArabicDigits(sec)}ث
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {openBook.examQaBank.map((card, fIdx) => {
                          const isShown = Boolean(revealedFlashcards[fIdx]) || printAllMode;
                          const isMastered = Boolean(masteredFlashcards[fIdx]);
                          const isAutoCurrent = autoPlayActive && autoPlayIdx === fIdx;
                          return (
                            <div
                              id={`flashcard-item-${fIdx}`}
                              key={fIdx}
                              className={`rounded-xl border p-3.5 space-y-2.5 transition-all ${
                                isAutoCurrent
                                  ? 'bg-[#E0F2FE]/60 border-[#0284C7] ring-2 ring-[#0284C7]/40'
                                  : isMastered
                                    ? 'bg-[#ECFDF5] border-[#6EE7B7]'
                                    : 'bg-[#F8FAFC] border-[#CBD5E1]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span className="inline-block px-2 py-0.5 rounded-md bg-[#0284C7] text-white text-[10px] font-extrabold">
                                  {card.tag}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = { ...masteredFlashcards, [fIdx]: !isMastered };
                                    setMasteredFlashcards(next);
                                    saveFlashMastery(openBook.id, next, activeStudent?.id);
                                  }}
                                  className={`no-print inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold cursor-pointer ${
                                    isMastered
                                      ? 'bg-[#059669] text-white'
                                      : 'bg-white border border-[#CBD5E1] text-[#475569] hover:border-[#059669] hover:text-[#059669]'
                                  }`}
                                >
                                  <Check className="w-3 h-3" aria-hidden="true" />
                                  {isMastered ? 'تم الحفظ' : 'احفظ كمتقن'}
                                </button>
                              </div>

                              <p className="text-xs sm:text-sm font-extrabold text-[#0F172A] leading-relaxed">
                                {card.question}
                              </p>

                              {isShown ? (
                                <div className="rounded-lg bg-white border border-[#E2E8F0] px-3 py-2 space-y-1">
                                  <p className="text-xs font-bold text-[#065F46] leading-relaxed">
                                    الإجابة النموذجية: {card.answer}
                                  </p>
                                  {!printAllMode && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setRevealedFlashcards((prev) => ({ ...prev, [fIdx]: false }))
                                      }
                                      className="no-print text-[10px] font-bold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                                    >
                                      إخفاء للتسميع مرة أخرى
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedFlashcards((prev) => ({ ...prev, [fIdx]: true }))
                                  }
                                  className="no-print w-full py-2 px-3 rounded-lg bg-[#E0F2FE] hover:bg-[#BAE6FD] text-xs font-extrabold text-[#0369A1] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  اضغط لتكشف الإجابة
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })()}

                {/* EXTERNAL BOOK SECTION 3: Vocabulary & Terms Glossary with Audio */}
                {openBook.vocabBank && openBook.vocabBank.length > 0 && (
                  <section className="bg-white border-2 border-[#DDD6FE] rounded-2xl p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-lg bg-[#7C3AED] text-white flex items-center justify-center shrink-0">
                        <BookMarked className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-xs sm:text-sm font-extrabold text-[#4C1D95]">
                          معجم مفردات ومصطلحات الكتب الخارجية
                        </h3>
                        <p className="text-[11px] text-[#6D28D9]">
                          كلمات ومعانٍ ومصطلحات مهمة بالاستماع الصوتي
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {openBook.vocabBank.map((item, vIdx) => (
                        <div
                          key={vIdx}
                          className="rounded-xl border border-[#EDE9FE] bg-[#FAF5FF] p-3 flex items-start justify-between gap-2"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-[#4C1D95]">
                              {item.term}
                            </p>
                            <p className="text-xs text-[#334155] leading-relaxed">{item.meaning}</p>
                            {item.extra && (
                              <p className="text-[11px] font-bold text-[#6D28D9]">{item.extra}</p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              speakText(
                                item.term,
                                openBook.subjectId === 'english' ? 'en' : 'ar',
                              )
                            }
                            aria-label={`استمع لنطق ${item.term}`}
                            className="no-print shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-[#DDD6FE] text-[11px] font-bold text-[#6D28D9] hover:bg-[#EDE9FE] cursor-pointer"
                          >
                            <Volume2 className="w-3 h-3" aria-hidden="true" />
                            استمع
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* EXTERNAL BOOK SECTION 4: Interactive Fill-the-Rule Challenge */}
                {openBook.fillRulePrompt && (() => {
                  const challenge = openBook.fillRulePrompt;
                  const isCorrectPick =
                    pickedFillRuleOption !== null && pickedFillRuleOption === challenge.blankAnswer;
                  return (
                    <section className="no-print bg-[#ECFDF5] border-2 border-[#6EE7B7] rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-[#065F46]">
                          أكمل القانون / القاعدة التفاعلي: {challenge.title}
                        </span>
                        {pickedFillRuleOption && (
                          <button
                            type="button"
                            onClick={() => setPickedFillRuleOption(null)}
                            className="text-[11px] font-bold text-[#047857] hover:underline cursor-pointer"
                          >
                            أعد المحاولة
                          </button>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-relaxed bg-white rounded-xl border border-[#A7F3D0] px-3.5 py-2.5">
                        {challenge.before}{' '}
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md font-extrabold ${
                            pickedFillRuleOption === null
                              ? 'bg-[#FEF3C7] text-[#B45309] border border-dashed border-[#F59E0B]'
                              : isCorrectPick
                                ? 'bg-[#D1FAE5] text-[#065F46]'
                                : 'bg-[#FEE2E2] text-[#991B1B]'
                          }`}
                        >
                          {pickedFillRuleOption || '........'}
                        </span>{' '}
                        {challenge.after}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {challenge.options.map((opt) => {
                          const picked = pickedFillRuleOption === opt;
                          const rightOpt = opt === challenge.blankAnswer;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setPickedFillRuleOption(opt);
                                if (rightOpt) {
                                  playCorrectSound();
                                } else {
                                  playWrongSound();
                                }
                              }}
                              className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition-colors cursor-pointer ${
                                picked
                                  ? rightOpt
                                    ? 'bg-[#059669] text-white border-[#059669]'
                                    : 'bg-[#DC2626] text-white border-[#DC2626]'
                                  : 'bg-white text-[#065F46] border-[#A7F3D0] hover:bg-[#D1FAE5]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {pickedFillRuleOption && (
                        <p
                          className={`text-xs font-extrabold ${
                            isCorrectPick ? 'text-[#065F46]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {isCorrectPick
                            ? `أحسنت! الإجابة الصحيحة هي «${challenge.blankAnswer}» ✓`
                            : `قريب جداً! الإجابة الصحيحة هي «${challenge.blankAnswer}»`}
                        </p>
                      )}
                    </section>
                  );
                })()}

                {/* Quick Dictation & Audio Recall Box */}
                {(() => {
                  const dictItems = buildDictationItems(openBook);
                  if (dictItems.length === 0) return null;
                  const targetPhrase = dictItems[dictationIdx % dictItems.length] || dictItems[0];
                  const speechLang = openBook.subjectId === 'english' ? 'en' : 'ar';

                  return (
                    <div className="no-print bg-[#F8FAFC] border border-[#CBD5E1] rounded-2xl p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#0F172A]">
                          <Headphones className="w-4 h-4 text-[#15489E]" aria-hidden="true" />
                          تدريب الإملاء والحفظ بالاستماع ({toArabicDigits(dictItems.length)} جمل)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDictationOpen((v) => !v);
                            setDictationInput('');
                            setDictationStatus('idle');
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#15489E] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                        >
                          <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
                          {dictationOpen ? 'إخفاء الإملاء' : 'ابدأ اختبار الإملاء'}
                        </button>
                      </div>

                      {dictationOpen && (
                        <div className="space-y-3 pt-2 border-t border-[#E2E8F0]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#475569] tabular-nums">
                              العبارة {toArabicDigits((dictationIdx % dictItems.length) + 1)} من {toArabicDigits(dictItems.length)}
                            </span>
                            <button
                              type="button"
                              onClick={() => speakText(targetPhrase, speechLang)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EEF4FF] border border-[#93C5FD] text-xs font-extrabold text-[#15489E] hover:bg-[#DBEAFE] cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4" aria-hidden="true" />
                              اسمع العبارة للنقل والإملاء
                            </button>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={dictationInput}
                              onChange={(e) => {
                                setDictationInput(e.target.value);
                                if (dictationStatus !== 'idle') setDictationStatus('idle');
                              }}
                              placeholder="استمع ثم اكتب الكلمة أو القاعدة هنا..."
                              className="flex-1 px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white text-xs sm:text-sm text-[#0F172A] focus:border-[#15489E] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const userNorm = normalizeDictationText(dictationInput);
                                const targetNorm = normalizeDictationText(targetPhrase);
                                if (!userNorm) return;
                                if (userNorm === targetNorm || (targetNorm.length > 10 && targetNorm.includes(userNorm) && userNorm.length >= targetNorm.length * 0.6)) {
                                  playCorrectSound();
                                  setDictationStatus('ok');
                                } else {
                                  playWrongSound();
                                  setDictationStatus('retry');
                                }
                              }}
                              className="px-4 py-2 rounded-xl bg-[#047857] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
                            >
                              تحقق من الإملاء
                            </button>
                          </div>

                          {dictationStatus !== 'idle' && (
                            <div
                              className={`rounded-xl border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                                dictationStatus === 'ok'
                                  ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]'
                                  : 'bg-[#FFF7ED] border-[#FDBA74] text-[#9A3412]'
                              }`}
                            >
                              <div>
                                <p className="font-extrabold">
                                  {dictationStatus === 'ok' ? 'أحسنت! كتابة ممتازة وصحيحة ✓' : 'جرّب مرة أخرى أو راجع الكتابة الصحيحة:'}
                                </p>
                                <p className="font-bold mt-0.5">النص الصحيح: «{targetPhrase}»</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setDictationIdx((i) => (i + 1) % dictItems.length);
                                  setDictationInput('');
                                  setDictationStatus('idle');
                                }}
                                className="px-3 py-1 rounded-lg bg-white border border-current/30 text-xs font-extrabold cursor-pointer"
                              >
                                العبارة التالية ←
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* PAGE 2: HOW THE PROBLEM WAS SOLVED STEP BY STEP */}
            {(pageIdx === 1 || printAllMode) && (
              <div className={`space-y-4 ${printAllMode ? 'pt-5 border-t-2 border-[#D6C8AC]' : ''}`}>
                {printAllMode && (
                  <h2 className="font-display text-base font-extrabold text-[#15489E] border-b border-[#E7DEC8] pb-1">
                    القسم الثاني: أمثلة محلولة — إزاي المسألة اتحلّت؟
                  </h2>
                )}
                {/* Visual Illustration Supporting the Worked Problem */}
                {!printAllMode && (
                  <LessonDiagram
                    lessonId={openBook.id}
                    page={1}
                    subjectId={openBook.subjectId}
                    title={openBook.title}
                    isTermSummary={openBook.isTermSummary}
                  />
                )}

                {openBook.workedExamples.length === 0 ? (
                  <div className="bg-white border border-[#E7DEC8] rounded-2xl p-6 text-center space-y-2">
                    <p className="text-sm font-bold text-[#334155]">
                      لا توجد أمثلة حسابية لهذا الدرس — انتقل مباشرة إلى صفحة التدريبات!
                    </p>
                  </div>
                ) : (
                  openBook.workedExamples.map((ex, exIdx) => {
                    const revealedCount = printAllMode ? ex.steps.length : (revealedStepsMap[exIdx] ?? ex.steps.length);
                    const allShown = revealedCount >= ex.steps.length;
                    return (
                      <section
                        key={exIdx}
                        className="bg-white border border-[#E7DEC8] rounded-2xl p-4 sm:p-5 space-y-4 shadow-2xs"
                      >
                        <div className="space-y-1.5 border-b border-[#F1EAE0] pb-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#15489E]">
                              مثال محلول ({toArabicDigits(exIdx + 1)}) — إزاي المسألة اتحلّت؟
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedStepsMap((prev) => ({
                                    ...prev,
                                    [exIdx]: allShown ? 1 : Math.min(ex.steps.length, revealedCount + 1),
                                  }))
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF4FF] text-[#15489E] text-[11px] font-bold hover:bg-[#15489E] hover:text-white transition-colors cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                {allShown ? 'تدريب خطوة بخطوة' : 'اكشف الخطوة التالية'}
                              </button>
                              {!allShown && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevealedStepsMap((prev) => ({ ...prev, [exIdx]: ex.steps.length }))
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#334155] text-[11px] font-bold hover:bg-[#E2E8F0] transition-colors cursor-pointer"
                                >
                                  إظهار الكل
                                </button>
                              )}
                            </div>
                          </div>

                          <p className="font-display text-sm sm:text-lg font-extrabold text-[#0F172A] leading-relaxed">
                            {ex.problem}
                          </p>
                          {ex.given && (
                            <p className="text-xs text-[#64748B]">
                              <strong className="text-[#334155]">المعطيات:</strong> {ex.given}
                            </p>
                          )}
                        </div>

                        {/* Numbered Solution Steps */}
                        <div className="space-y-2.5">
                          {ex.steps.slice(0, revealedCount).map((step, stIdx) => (
                            <div
                              key={stIdx}
                              className="flex items-start gap-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3"
                            >
                              <span className="w-6 h-6 rounded-full bg-[#15489E] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                {toArabicDigits(stIdx + 1)}
                              </span>
                              <div className="min-w-0 space-y-0.5">
                                <p className="text-xs sm:text-sm font-extrabold text-[#15489E]">
                                  {step.stepTitle}
                                </p>
                                <p className="text-xs sm:text-sm text-[#1E293B] leading-relaxed">
                                  {step.detail}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Final Answer & Tip */}
                        {allShown && (
                          <div className="space-y-2 pt-1">
                            <div className="bg-[#ECFDF5] border border-[#6EE7B7] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#065F46]">الإجابة النهائية:</span>
                              <span className="font-display text-sm sm:text-base font-extrabold text-[#047857]">
                                {ex.finalAnswer}
                              </span>
                            </div>
                            {ex.tip && (
                              <p className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FDBA74] rounded-xl px-3.5 py-2 leading-relaxed">
                                <strong>تنبّه للخدعة:</strong> {ex.tip}
                              </p>
                            )}
                          </div>
                        )}
                      </section>
                    );
                  })
                )}
              </div>
            )}

            {/* PAGE 3: INTERACTIVE EXERCISES WITH STEP-BY-STEP SOLUTIONS */}
            {(pageIdx === 2 || printAllMode) && (
              <div className={`space-y-4 ${printAllMode ? 'pt-5 border-t-2 border-[#D6C8AC]' : ''}`}>
                {printAllMode && (
                  <h2 className="font-display text-base font-extrabold text-[#15489E] border-b border-[#E7DEC8] pb-1">
                    القسم الثالث: تدريبات الملزمة
                  </h2>
                )}
                {openBook.exercises.length === 0 ? (
                  <div className="bg-white border border-[#E7DEC8] rounded-2xl p-6 text-center text-sm font-bold text-[#334155]">
                    لا توجد تدريبات إضافية لهذا الملخص بعد.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#EEF4FF] border border-[#C7DAFA] rounded-xl px-3.5 py-2.5 text-xs">
                      <span className="font-bold text-[#15489E]">
                        أجب عن التدريبات لتظهر لك طريقة الحل خطوة بخطوة وتكسب +٣ نجوم!
                      </span>
                      {Object.keys(answersMap).length > 0 && (
                        <button
                          type="button"
                          onClick={() => setAnswersMap({})}
                          className="inline-flex items-center gap-1 text-[#15489E] font-bold hover:underline cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                          إعادة الحل
                        </button>
                      )}
                    </div>

                    {openBook.exercises.map((q, qIdx) => {
                      const picked = answersMap[q.id];
                      const answered = picked !== undefined;
                      const isCorrect = picked === q.correctIndex;

                      return (
                        <section
                          key={q.id}
                          className="bg-white border border-[#E7DEC8] rounded-2xl p-4 space-y-3 shadow-2xs"
                        >
                          <p className="font-display text-sm sm:text-base font-extrabold text-[#0F172A] leading-relaxed">
                            <span className="text-[#15489E] ml-1.5">
                              تدريب {toArabicDigits(qIdx + 1)}:
                            </span>
                            {q.prompt}
                          </p>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt, optIdx) => {
                              const isPicked = picked === optIdx;
                              const isRightOpt = optIdx === q.correctIndex;

                              let btnStyle =
                                'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] hover:border-[#15489E] hover:bg-[#EEF4FF]';
                              if (answered) {
                                if (isRightOpt) {
                                  btnStyle = 'bg-[#ECFDF5] border-[#10B981] text-[#065F46] font-bold';
                                } else if (isPicked) {
                                  btnStyle = 'bg-[#FEF2F2] border-[#EF4444] text-[#991B1B] font-bold';
                                } else {
                                  btnStyle = 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8]';
                                }
                              }

                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  disabled={answered}
                                  onClick={() => handlePickExerciseOption(q.id, optIdx, q.correctIndex)}
                                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-right text-xs sm:text-sm transition-colors flex items-center gap-2 cursor-pointer disabled:cursor-default ${btnStyle}`}
                                >
                                  <span className="w-6 h-6 rounded-full bg-white border border-current/30 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                                    {ARABIC_LETTERS[optIdx] || optIdx + 1}
                                  </span>
                                  <span className="flex-1 leading-snug">{opt}</span>
                                </button>
                              );
                            })}
                          </div>

                          {answered && (
                            <div
                              className={`rounded-xl border p-3.5 space-y-2 ${
                                isCorrect
                                  ? 'bg-[#ECFDF5] border-[#6EE7B7]'
                                  : 'bg-[#FFF7ED] border-[#FDBA74]'
                              }`}
                            >
                              <p
                                className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${
                                  isCorrect ? 'text-[#047857]' : 'text-[#C2410C]'
                                }`}
                              >
                                {isCorrect ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    أحسنت! إجابة صحيحة — وهذه طريقة الحل للتثبيت:
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                                    قريبة! الإجابة الصحيحة ({ARABIC_LETTERS[q.correctIndex]}): {q.options[q.correctIndex]}
                                  </>
                                )}
                              </p>

                              <div className="space-y-1">
                                <p className="text-[11px] font-extrabold text-[#1E293B]">
                                  شرح المسألة إزاي اتحلّت:
                                </p>
                                <ol className="list-decimal list-inside space-y-1 text-xs text-[#334155] leading-relaxed">
                                  {q.howSolvedSteps.map((st, idx) => (
                                    <li key={idx}>{st}</li>
                                  ))}
                                </ol>
                              </div>
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {printAllMode && (
              <div className="pt-4 mt-4 border-t border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                <span>
                  {activeStudent
                    ? `أُعدّت هذه الملزمة للطالب/ـة: ${activeStudent.name} (${grades.find((g) => g.id === activeStudent.gradeId)?.shortName || ''})`
                    : 'سؤال وجواب - الإدريسي · العام الدراسي ٢٠٢٦/٢٠٢٧'}
                </span>
                <span>توقيع ولي الأمر: ..............................</span>
              </div>
            )}

            {/* Book Footer Page-Flip Controls */}
            <footer className="no-print pt-4 border-t border-[#E7DEC8] flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={pageIdx === 0}
                onClick={() => flipToPage(Math.max(0, pageIdx - 1))}
                className="inline-flex items-center gap-1 px-3 sm:px-4 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-xs sm:text-sm font-bold text-[#0F172A] hover:border-[#15489E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                السابقة
              </button>

              <div className="flex items-center gap-1.5">
                {[0, 1, 2].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`الانتقال إلى صفحة ${idx + 1}`}
                    onClick={() => flipToPage(idx)}
                    className={`h-2.5 rounded-full transition-all cursor-pointer ${
                      pageIdx === idx ? 'w-7 bg-[#15489E]' : 'w-2.5 bg-[#CBD5E1] hover:bg-[#94A3B8]'
                    }`}
                  />
                ))}
              </div>

              {pageIdx < totalPages - 1 ? (
                <button
                  type="button"
                  onClick={() => flipToPage(Math.min(totalPages - 1, pageIdx + 1))}
                  className="inline-flex items-center gap-1 px-3 sm:px-4 py-2.5 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
                >
                  الصفحة التالية
                  <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : nextLesson ? (
                <button
                  type="button"
                  onClick={() => openLessonBook(nextLesson)}
                  className="inline-flex items-center gap-1 px-3 sm:px-4 py-2.5 rounded-xl bg-[#047857] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
                >
                  الدرس التالي
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpenBookId(null)}
                  className="inline-flex items-center gap-1 px-3 sm:px-4 py-2.5 rounded-xl bg-[#047857] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
                >
                  رجوع للمكتبة ✓
                </button>
              )}
            </footer>
          </div>
        </article>
        </>
        )}
      </div>
    );
  }

  // ===================== VISUAL BOOKLET LIBRARY VIEW (PER GRADE & SUBJECT) =====================
  if (visualLibraryOpen) {
    return (
      <VisualBookletLibraryView
        grades={grades}
        allStudyBooks={allBooks}
        defaultGradeId={gradeId}
        studentName={activeStudent?.name}
        onChangeGrade={(gId) => {
          setGradeId(gId);
          onChangeGrade(gId);
        }}
        onClose={() => setVisualLibraryOpen(false)}
      />
    );
  }

  // ===================== SHELF VIEW (ALL LESSON BOOKS) =====================
  const completedInGradeCount = filteredBooks.filter((b) => isBookMastered(b.id)).length;
  const readingStreakDays = computeStudentStreakDays(studyTracker);
  const last7Strip = getLast7DaysStrip(studyTracker);

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-ink flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-accent shrink-0" aria-hidden="true" />
            ذاكرلي — كتاب ملخصات الدروس
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            ملخص كل درس في صفحات مقسّمة سهلة الفهم · أمثلة «إزاي المسألة اتحلّت» خطوة بخطوة · وتدريبات فورية · {ACADEMIC_YEAR}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setVisualLibraryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F6A5B] text-white text-xs sm:text-sm font-extrabold hover:bg-[#0B5246] transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            الملزمة المصوّرة (كل صف)
          </button>

          <button
            type="button"
            onClick={() => setMegaBookletOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D97706] text-white text-xs sm:text-sm font-extrabold hover:bg-[#B45309] transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            ملزمة ليلة الامتحان الشاملة
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            أضف / استورد ملخص درس
          </button>

          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-surface border border-border-hairline hover:border-accent transition-colors text-right cursor-pointer"
          >
            <Users className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-ink">
              {activeStudent ? activeStudent.name.split(/\s+/)[0] : 'اختر الطالب'}
            </span>
          </button>
        </div>
      </div>

      {/* Personalized Student Binding Banner */}
      {(() => {
        const studentGrade = activeStudent
          ? grades.find((g) => g.id === activeStudent.gradeId)
          : null;
        const isViewingOwnGrade = activeStudent ? gradeId === activeStudent.gradeId : true;
        const totalInStudentGrade = studentGrade
          ? allBooks.filter((b) => b.gradeId === studentGrade.id).length
          : 0;
        const doneInStudentGrade = studentGrade
          ? allBooks.filter((b) => b.gradeId === studentGrade.id && isBookMastered(b.id)).length
          : 0;
        const progressPct =
          totalInStudentGrade > 0 ? Math.round((doneInStudentGrade / totalInStudentGrade) * 100) : 0;

        if (!activeStudent) {
          return (
            <div className="bg-[#EEF4FF] border border-[#BFDBFE] rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#15489E] text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-[#1E3A8A]">
                    اربط «ذاكرلي» باسم الطالب وصفه الدراسي
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#334155]">
                    عند اختيار ملف الطالب تُفتح كتب صفه تلقائياً، وتُطبع الملازم باسمه، ويُحفظ تقدمه ومفضلاته بشكل منفصل.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenStudents}
                className="px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer shrink-0"
              >
                اختر أو أضف طالباً
              </button>
            </div>
          );
        }

        return (
          <div className="bg-surface border border-accent/30 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-extrabold text-ink">
                  مكتبة الطالب/ـة: <span className="text-accent">{activeStudent.name}</span>
                </span>
                <span className="text-xs font-bold text-ink-muted">
                  · {studentGrade?.name || activeGrade?.name || ''}
                  {activeStudent.educationTrack === 'azhar' ? ' · تعليم أزهري' : ''}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 max-w-2xl">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <div className="flex-1 h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all"
                      style={{ width: `${Math.max(progressPct > 0 ? 4 : 0, progressPct)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-ink-muted tabular-nums whitespace-nowrap">
                    أتقنت {toArabicDigits(doneInStudentGrade)} من {toArabicDigits(totalInStudentGrade)} ({toArabicDigits(progressPct)}٪)
                  </span>
                </div>

                {/* Daily Reading Streak & 7-Day Activity Strip */}
                <div className="inline-flex items-center gap-2 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-2.5 py-1">
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#B45309] tabular-nums">
                    <Flame className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                    سلسلة القراءة: {toArabicDigits(readingStreakDays)} يوم
                  </span>
                  <div className="inline-flex items-center gap-1" aria-label="نشاط القراءة لآخر ٧ أيام">
                    {last7Strip.days.map((d) => (
                      <span
                        key={d.iso}
                        title={`${d.iso}${d.active ? ' — تمت المذاكرة' : ''}`}
                        className={`w-4 h-4 rounded text-[9px] font-extrabold flex items-center justify-center ${
                          d.active
                            ? 'bg-[#059669] text-white'
                            : d.isToday
                              ? 'bg-white border border-[#D97706] text-[#B45309]'
                              : 'bg-[#E2E8F0] text-[#64748B]'
                        }`}
                      >
                        {d.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isViewingOwnGrade && studentGrade && (
                <button
                  type="button"
                  onClick={() => {
                    setGradeId(studentGrade.id);
                    setSubjectFilter('all');
                    onChangeGrade(studentGrade.id);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/60 text-[#B45309] text-xs font-extrabold hover:bg-[#FEF3C7] cursor-pointer"
                >
                  العودة إلى {studentGrade.shortName}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenStudents}
                className="px-3 py-1.5 rounded-xl bg-accent-soft text-accent text-xs font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer"
              >
                تغيير الطالب / الصف
              </button>
            </div>
          </div>
        );
      })()}

      {/* Filters Card + Instant Search */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Search input */}
          <label className="relative flex items-center">
            <Search className="w-4 h-4 text-ink-muted absolute right-3 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن درس أو قاعدة..."
              aria-label="ابحث في ذاكرلي"
              className="w-full pr-9 pl-8 py-2 rounded-xl border border-border-hairline bg-canvas text-xs sm:text-sm font-semibold text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute left-2.5 text-ink-muted hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </label>

          <label className="flex items-center gap-2">
            <span className="text-xs font-bold text-ink-muted whitespace-nowrap">الصف:</span>
            <div className="relative flex-1 min-w-0">
              <select
                value={gradeId}
                onChange={(e) => {
                  const next = e.target.value;
                  setGradeId(next);
                  setSubjectFilter('all');
                  onChangeGrade(next);
                }}
                className="w-full appearance-none pl-7 pr-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs sm:text-sm font-bold text-ink focus:border-accent focus:outline-none cursor-pointer"
              >
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </label>

          <label className="flex items-center gap-2">
            <span className="text-xs font-bold text-ink-muted whitespace-nowrap">المادة:</span>
            <div className="relative flex-1 min-w-0">
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full appearance-none pl-7 pr-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs sm:text-sm font-bold text-ink focus:border-accent focus:outline-none cursor-pointer"
              >
                <option value="all">كل المواد المتاحة ({toArabicDigits(gradeSubjectIds.length)})</option>
                {gradeSubjectIds.map((sid) => (
                  <option key={sid} value={sid}>
                    {SUBJECT_MAP[sid]?.name || sid}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </label>

          <div className="flex items-center gap-1 p-1 bg-surface-muted rounded-xl">
            {(
              [
                { id: 'all' as TermFilter, label: 'الترمين' },
                { id: 'term1' as TermFilter, label: 'الترم ١' },
                { id: 'term2' as TermFilter, label: 'الترم ٢' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTermFilter(t.id)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  termFilter === t.id
                    ? 'bg-accent text-white shadow-2xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Book Kind Switcher: All / Term Summaries / Individual Lessons / Favorites */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-hairline/70">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-xl">
              {(
                [
                  {
                    id: 'all' as const,
                    label: `الكل (${toArabicDigits(baseGradeFiltered.length)})`,
                  },
                  {
                    id: 'term_summary' as const,
                    label: `ملخصات ومراجعات الترم (${toArabicDigits(baseGradeFiltered.filter((b) => b.isTermSummary).length)})`,
                  },
                  {
                    id: 'lesson' as const,
                    label: `كتب الدروس (${toArabicDigits(baseGradeFiltered.filter((b) => !b.isTermSummary).length)})`,
                  },
                  {
                    id: 'favorites' as const,
                    label: `المفضلة (${toArabicDigits(baseGradeFiltered.filter((b) => favoriteIds.includes(b.id)).length)})`,
                  },
                ] as const
              ).map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => setBookKindFilter(kind.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    bookKindFilter === kind.id
                      ? 'bg-[#15489E] text-white shadow-2xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {kind.label}
                </button>
              ))}
            </div>

            {!(termFilter === 'term1' && bookKindFilter === 'term_summary') && (
              <button
                type="button"
                onClick={() => {
                  setTermFilter('term1');
                  setBookKindFilter('term_summary');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFBEB] border border-[#F59E0B]/60 text-[#B45309] text-xs font-extrabold hover:bg-[#FEF3C7] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                مراجعة الترم الأول وأهم النقاط
              </button>
            )}
          </div>

          <span className="text-xs text-ink-muted tabular-nums">
            تمت مذاكرته: <strong className="text-success">{toArabicDigits(completedInGradeCount)}</strong> من{' '}
            {toArabicDigits(filteredBooks.length)}
          </span>
        </div>
      </div>

      {/* Continue Reading Banner */}
      {lastOpenedBook && (
        <div className="bg-surface border border-[#93C5FD] rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EEF4FF] text-[#15489E] flex items-center justify-center shrink-0">
              <Bookmark className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold text-[#15489E]">
                واصل القراءة من حيث توقفت · {SUBJECT_MAP[lastOpenedBook.subjectId]?.shortName || 'درس'} · صفحة {toArabicDigits((lastOpened?.pageIdx ?? 0) + 1)}
              </p>
              <p className="text-xs sm:text-sm font-bold text-ink truncate">
                {lastOpenedBook.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openLessonBook(lastOpenedBook, lastOpened?.pageIdx ?? 0)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            متابعة المذاكرة
          </button>
        </div>
      )}

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
          <p className="text-base font-bold text-ink">
            لا توجد ملخصات دروس مطابقة لهذا الاختيار في هذا الترم بعد.
          </p>
          <p className="text-xs sm:text-sm text-ink-muted">
            جرّب اختيار «الترمين» أو «كل المواد»، أو أضف ملخص درس خاصاً بك من الزر بالأعلى!
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSubjectFilter('all');
                setTermFilter('all');
                setBookKindFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              عرض كل ملخصات الصف
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-bold text-ink cursor-pointer"
            >
              + إضافة ملخص درس
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.map((book) => {
            const sub = SUBJECT_MAP[book.subjectId];
            const done = isBookMastered(book.id);
            return (
              <div
                key={book.id}
                className={`relative bg-surface border rounded-2xl overflow-hidden flex flex-col transition-all hover:-translate-y-0.5 shadow-2xs hover:shadow-md ${
                  book.isTermSummary
                    ? 'border-[#F59E0B]/60 hover:border-[#D97706]'
                    : 'border-border-hairline hover:border-accent'
                }`}
              >
                {/* Book cover top strip */}
                <div
                  className="h-2 w-full"
                  style={{
                    backgroundColor: book.isTermSummary ? '#D97706' : sub?.accentHex || '#15489E',
                  }}
                />

                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                      <span style={{ color: book.isTermSummary ? '#B45309' : sub?.accentHex || '#15489E' }}>
                        {book.isTermSummary
                          ? book.id.includes('t1rev') || book.id.includes('t1keypoints')
                            ? '★ مراجعة الترم ١ وأهم النقاط · '
                            : '★ ملخص الترم الشامل · '
                          : ''}
                        {sub?.shortName || 'درس'} · {TERM_LABELS[book.term]}
                      </span>
                      <span className="inline-flex items-center gap-1 text-ink-muted tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {toArabicDigits(book.readingMinutes)} د
                      </span>
                    </div>

                    <h2 className="font-display text-base sm:text-lg font-extrabold text-ink leading-snug">
                      {book.title}
                    </h2>
                    <p className="text-xs text-ink-muted leading-relaxed line-clamp-2">
                      {book.subtitle}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-border-hairline/70">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted font-semibold tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        {toArabicDigits(book.workedExamples.length)} مثال محلول
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ListChecks className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                        {toArabicDigits(book.exercises.length)} تدريبات · رسومات
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-success font-bold mr-auto">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          تمت المذاكرة
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openLessonBook(book)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                        افتح كتاب الدرس وقلّب صفحاته
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleUnitMastery(book.id)}
                        title={done ? 'إزالة علامة الإتقان' : 'تحديد الوحدة كمُتقَنة'}
                        aria-label={done ? 'إزالة علامة الإتقان' : 'تحديد الوحدة كمُتقَنة'}
                        className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          done
                            ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]'
                            : 'border-border-hairline text-ink-muted hover:border-[#047857] hover:text-[#047857]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleFavoriteBook(book.id)}
                        title={favoriteIds.includes(book.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                        aria-label={favoriteIds.includes(book.id) ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                        className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                          favoriteIds.includes(book.id)
                            ? 'bg-[#FFFBEB] border-[#F59E0B]/60 text-[#B45309]'
                            : 'border-border-hairline text-ink-muted hover:border-accent hover:text-ink'
                        }`}
                      >
                        <Star
                          className={`w-4 h-4 ${favoriteIds.includes(book.id) ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      {book.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomBook(book.id)}
                          aria-label="حذف الملخص المخصص"
                          className="p-2.5 rounded-xl border border-danger/30 text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Custom Lesson Summary Creator / Importer Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="إضافة أو استيراد ملخص درس"
        >
          <div className="bg-surface border border-border-hairline rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-border-hairline pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-ink">
                  إضافة أو استيراد ملخص درس لكتاب «ذاكرلي»
                </h2>
                <p className="text-xs text-ink-muted">
                  أنشئ ملخصاً منظماً أو ارفع ملف نصي (.txt / .json) ليُعرض ككتاب تفاعلي للطفل.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                aria-label="إغلاق"
                className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-accent/40 bg-accent-soft/40 text-accent text-xs sm:text-sm font-bold hover:bg-accent-soft transition-colors cursor-pointer">
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
              استيراد ملف ملخص جاهز (.txt أو .json)
              <input
                type="file"
                accept=".txt,.json,text/plain,application/json"
                onChange={handleImportTxtOrJson}
                className="sr-only"
              />
            </label>

            {formNotice && (
              <p className="text-xs font-bold text-[#15489E] bg-[#EEF4FF] border border-[#C7DAFA] rounded-xl px-3 py-2">
                {formNotice}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">عنوان الدرس *</span>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="مثال: القسمة المطولة بخطوات سهلة"
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">المادة</span>
                <select
                  value={newSubjectId}
                  onChange={(e) => setNewSubjectId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {(activeGrade?.subjectIds || ['arabic', 'math', 'english', 'science', 'social']).map(
                    (sid) => (
                      <option key={sid} value={sid}>
                        {SUBJECT_MAP[sid]?.name || sid}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">الترم الدراسي</span>
                <select
                  value={newTerm}
                  onChange={(e) => setNewTerm(e.target.value as StudyTerm)}
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="term1">الترم الأول</option>
                  <option value="term2">الترم الثاني</option>
                </select>
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">ملخص الفكرة والقواعد (كل نقطة في سطر) *</span>
                <textarea
                  rows={4}
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="اشرح فكرة الدرس ببساطة في عدة سطور..."
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">مثال محلول — رأس المسألة (اختياري)</span>
                <input
                  type="text"
                  value={newExampleProblem}
                  onChange={(e) => setNewExampleProblem(e.target.value)}
                  placeholder="مثال: أوجد ناتج ٣٤ × ١٢"
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">خطوات الحل (كل خطوة في سطر)</span>
                <textarea
                  rows={3}
                  value={newExampleSteps}
                  onChange={(e) => setNewExampleSteps(e.target.value)}
                  placeholder={'نضرب أولاً...\nثم نجمع الناتج...'}
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">الإجابة النهائية للمثال</span>
                <input
                  type="text"
                  value={newExampleAnswer}
                  onChange={(e) => setNewExampleAnswer(e.target.value)}
                  placeholder="٤٠٨"
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-bold text-ink">تدريب اختياري على الدرس (اختياري)</span>
                <input
                  type="text"
                  value={newQuizPrompt}
                  onChange={(e) => setNewQuizPrompt(e.target.value)}
                  placeholder="اكتب سؤالاً للتدريب..."
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:col-span-2">
                <input
                  type="text"
                  value={newQuizOptA}
                  onChange={(e) => setNewQuizOptA(e.target.value)}
                  placeholder="اختيار أ"
                  className="px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs text-ink"
                />
                <input
                  type="text"
                  value={newQuizOptB}
                  onChange={(e) => setNewQuizOptB(e.target.value)}
                  placeholder="اختيار ب"
                  className="px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs text-ink"
                />
                <input
                  type="text"
                  value={newQuizOptC}
                  onChange={(e) => setNewQuizOptC(e.target.value)}
                  placeholder="اختيار ج"
                  className="px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs text-ink"
                />
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">الإجابة الصحيحة للتدريب</span>
                <select
                  value={newQuizCorrect}
                  onChange={(e) => setNewQuizCorrect(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink"
                >
                  <option value={0}>الاختيار أ</option>
                  <option value={1}>الاختيار ب</option>
                  <option value={2}>الاختيار ج</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-ink">شرح الحل للتدريب</span>
                <input
                  type="text"
                  value={newQuizHow}
                  onChange={(e) => setNewQuizHow(e.target.value)}
                  placeholder="كيف توصلنا للإجابة..."
                  className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border-hairline">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border-hairline text-xs sm:text-sm font-bold text-ink-muted hover:text-ink cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveCustomBook}
                className="px-5 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
              >
                حفظ في كتاب ذاكرلي
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Comprehensive Exam-Night Mega Booklet Modal */}
      <ExamNightMegaBooklet
        open={megaBookletOpen}
        onClose={() => setMegaBookletOpen(false)}
        grade={activeGrade}
        books={allBooks}
        activeStudent={activeStudent}
        masteredBookIds={Array.from(new Set([...completedIds, ...studyTracker.masteredBookIds]))}
        defaultTerm={termFilter}
      />
    </div>
  );
}
