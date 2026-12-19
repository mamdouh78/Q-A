import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamCenterView } from './components/ExamCenterView';
import { GradesView } from './components/GradesView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { GradeModal, QuestionModal } from './components/Modals';
import { OfflineBanner } from './components/OfflineBanner';
import { OfflineCenterModal, PrintableQuestionSheet } from './components/OfflineCenterModal';
import { ProgressView } from './components/ProgressView';
import { StudyWorkspace } from './components/StudyWorkspace';
import { EXTRA_CURRICULUM_QUESTIONS } from './data/examQuestionsExtra';
import { BUILT_IN_GRADES } from './data/grades';
import { BUILT_IN_QUESTIONS } from './data/questions';
import { saveOfflineSnapshot, type ImportedQuestionInput } from './lib/offlineExport';
import {
  auth,
  ensureUserProfile,
  loadUserStudyData,
  recordQuizAttempt,
  removeCustomGrade,
  removeCustomQuestion,
  saveCustomGrade,
  saveCustomQuestion,
  signInWithGoogle,
  signOutUser,
  testConnection,
  updateUserPreferences,
  upsertQuestionProgress,
} from './lib/firebase';
import {
  type ActiveView,
  type GradeDefinition,
  type MasteryStatus,
  type QuestionProgress,
  type QuizAttempt,
  type StudyQuestion,
  type TermFilter,
  generateDocId,
} from './types';

const GUEST_STORAGE_KEY = 'mishkah_egypt_2026_guest_v1';

interface GuestStore {
  customGrades: GradeDefinition[];
  customQuestions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  quizAttempts: QuizAttempt[];
  selectedGradeId: string;
  selectedTerm: TermFilter;
}

function loadGuestStore(): GuestStore {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) {
      return {
        customGrades: [],
        customQuestions: [],
        progressMap: {},
        quizAttempts: [],
        selectedGradeId: 'grade-4p',
        selectedTerm: 'all',
      };
    }
    const parsed = JSON.parse(raw) as Partial<GuestStore>;
    return {
      customGrades: Array.isArray(parsed.customGrades) ? parsed.customGrades : [],
      customQuestions: Array.isArray(parsed.customQuestions) ? parsed.customQuestions : [],
      progressMap: parsed.progressMap && typeof parsed.progressMap === 'object' ? parsed.progressMap : {},
      quizAttempts: Array.isArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
      selectedGradeId: typeof parsed.selectedGradeId === 'string' ? parsed.selectedGradeId : 'grade-4p',
      selectedTerm:
        parsed.selectedTerm === 'term1' || parsed.selectedTerm === 'term2' ? parsed.selectedTerm : 'all',
    };
  } catch {
    return {
      customGrades: [],
      customQuestions: [],
      progressMap: {},
      quizAttempts: [],
      selectedGradeId: 'grade-4p',
      selectedTerm: 'all',
    };
  }
}

function saveGuestStore(store: GuestStore): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function AlIdrisiApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedGradeId, setSelectedGradeId] = useState<string>('grade-4p');
  const [selectedTerm, setSelectedTerm] = useState<TermFilter>('all');
  const [presetBookmarkedOnly, setPresetBookmarkedOnly] = useState(false);
  const [presetReviewOnly, setPresetReviewOnly] = useState(false);
  const [workspaceKey, setWorkspaceKey] = useState(0);

  const [customGrades, setCustomGrades] = useState<GradeDefinition[]>([]);
  const [customQuestions, setCustomQuestions] = useState<StudyQuestion[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, QuestionProgress>>({});
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);

  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [questionModalGradeId, setQuestionModalGradeId] = useState('grade-4p');
  const [questionModalSubjectId, setQuestionModalSubjectId] = useState<string | undefined>(undefined);
  const [editingQuestion, setEditingQuestion] = useState<StudyQuestion | null>(null);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [printPayload, setPrintPayload] = useState<{ questions: StudyQuestion[]; title: string }>({
    questions: [],
    title: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  useEffect(() => {
    testConnection();
  }, []);

  // Auth listener & data hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser) {
        setDataLoading(true);
        try {
          const profile = await ensureUserProfile(currentUser);
          const data = await loadUserStudyData(currentUser.uid);
          setSelectedGradeId(profile.selectedGradeId || 'grade-4p');
          setSelectedTerm(profile.selectedTerm || 'all');
          setCustomGrades(data.customGrades);
          setCustomQuestions(data.customQuestions);
          setProgressMap(data.progressMap);
          setQuizAttempts(data.quizAttempts);
        } catch (err) {
          console.error(err);
          showToast('تعذّر تحميل بيانات حسابك من السحابة مؤقتاً.', 'error');
        } finally {
          setDataLoading(false);
        }
      } else {
        const guest = loadGuestStore();
        setCustomGrades(guest.customGrades);
        setCustomQuestions(guest.customQuestions);
        setProgressMap(guest.progressMap);
        setQuizAttempts(guest.quizAttempts);
        setSelectedGradeId(guest.selectedGradeId);
        setSelectedTerm(guest.selectedTerm);
      }
    });
    return unsub;
  }, [showToast]);

  // Persist guest store when signed out
  useEffect(() => {
    if (authLoading || user) return;
    saveGuestStore({
      customGrades,
      customQuestions,
      progressMap,
      quizAttempts,
      selectedGradeId,
      selectedTerm,
    });
  }, [authLoading, user, customGrades, customQuestions, progressMap, quizAttempts, selectedGradeId, selectedTerm]);

  const allGrades = useMemo(() => [...BUILT_IN_GRADES, ...customGrades], [customGrades]);
  const allQuestions = useMemo(
    () => [...customQuestions, ...BUILT_IN_QUESTIONS, ...EXTRA_CURRICULUM_QUESTIONS],
    [customQuestions],
  );
  const masteredCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.mastery === 'mastered').length,
    [progressMap],
  );

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول وتفعيل الحفظ السحابي بنجاح.');
    } catch (err) {
      console.error(err);
      showToast('تم إلغاء تسجيل الدخول أو تعذّر الاتصال.', 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      showToast('تم تسجيل الخروج.');
    } catch {
      showToast('تعذّر تسجيل الخروج.', 'error');
    }
  };

  const handleChangeGrade = (gradeId: string) => {
    setSelectedGradeId(gradeId);
    if (user && gradeId !== 'all') {
      updateUserPreferences(user.uid, { selectedGradeId: gradeId }).catch(() => {});
    }
  };

  const handleChangeTerm = (term: TermFilter) => {
    setSelectedTerm(term);
    if (user) {
      updateUserPreferences(user.uid, { selectedTerm: term }).catch(() => {});
    }
  };

  const openWorkspaceForGrade = (gradeId: string) => {
    setPresetBookmarkedOnly(false);
    setPresetReviewOnly(false);
    handleChangeGrade(gradeId);
    setWorkspaceKey((k) => k + 1);
    setActiveView('bank');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBookmarked = () => {
    setSelectedGradeId('all');
    setPresetBookmarkedOnly(true);
    setPresetReviewOnly(false);
    setWorkspaceKey((k) => k + 1);
    setActiveView('bank');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenReview = () => {
    setSelectedGradeId('all');
    setPresetBookmarkedOnly(false);
    setPresetReviewOnly(true);
    setWorkspaceKey((k) => k + 1);
    setActiveView('bank');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateProgress = async (
    q: StudyQuestion,
    mutate: (prev: QuestionProgress | undefined) => QuestionProgress,
  ) => {
    const existing = progressMap[q.id];
    const next = mutate(existing);
    setProgressMap((prev) => ({ ...prev, [q.id]: next }));

    if (user) {
      try {
        await upsertQuestionProgress(user.uid, { ...next, ownerId: user.uid }, !existing);
      } catch (err) {
        console.error(err);
        showToast('تعذّر مزامنة التقدم مع السحابة.', 'error');
      }
    }
  };

  const handleToggleBookmark = (q: StudyQuestion) => {
    updateProgress(q, (prev) => ({
      ownerId: user?.uid || 'guest',
      questionId: q.id,
      gradeId: q.gradeId,
      subjectId: q.subjectId,
      bookmarked: !prev?.bookmarked,
      mastery: prev?.mastery || 'new',
      attemptsCount: prev?.attemptsCount || 0,
      correctCount: prev?.correctCount || 0,
      updatedAt: Date.now(),
    }));
  };

  const handleSetMastery = (q: StudyQuestion, mastery: MasteryStatus) => {
    updateProgress(q, (prev) => ({
      ownerId: user?.uid || 'guest',
      questionId: q.id,
      gradeId: q.gradeId,
      subjectId: q.subjectId,
      bookmarked: prev?.bookmarked || false,
      mastery,
      attemptsCount: prev?.attemptsCount || 0,
      correctCount: prev?.correctCount || 0,
      updatedAt: Date.now(),
    }));
  };

  const handleRecordQuizAnswer = (q: StudyQuestion, isCorrect: boolean) => {
    updateProgress(q, (prev) => {
      const attemptsCount = (prev?.attemptsCount || 0) + 1;
      const correctCount = (prev?.correctCount || 0) + (isCorrect ? 1 : 0);
      const mastery: MasteryStatus = isCorrect ? 'mastered' : 'review';
      return {
        ownerId: user?.uid || 'guest',
        questionId: q.id,
        gradeId: q.gradeId,
        subjectId: q.subjectId,
        bookmarked: prev?.bookmarked || false,
        mastery,
        attemptsCount,
        correctCount,
        updatedAt: Date.now(),
      };
    });
  };

  const handleFinishQuiz = async (
    gradeId: string,
    subjectId: string,
    term: TermFilter,
    total: number,
    correct: number,
  ) => {
    if (total <= 0) return;
    const scorePercent = Math.round((correct / total) * 100);
    if (user) {
      try {
        const saved = await recordQuizAttempt(user.uid, {
          gradeId,
          subjectId,
          term,
          totalQuestions: total,
          correctAnswers: correct,
        });
        setQuizAttempts((prev) => [saved, ...prev]);
      } catch (err) {
        console.error(err);
      }
    } else {
      const localAttempt: QuizAttempt = {
        id: generateDocId('la'),
        ownerId: 'guest',
        gradeId,
        subjectId,
        term,
        totalQuestions: total,
        correctAnswers: correct,
        scorePercent,
        createdAt: Date.now(),
      };
      setQuizAttempts((prev) => [localAttempt, ...prev].slice(0, 50));
    }
  };

  const handleSaveQuestion = async (
    data: Omit<StudyQuestion, 'id' | 'isCustom' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    setSaving(true);
    try {
      if (user) {
        const saved = await saveCustomQuestion(user.uid, data, existingId);
        setCustomQuestions((prev) =>
          existingId ? prev.map((q) => (q.id === existingId ? saved : q)) : [saved, ...prev],
        );
      } else {
        const localQ: StudyQuestion = {
          ...data,
          id: existingId || generateDocId('cq'),
          isCustom: true,
          ownerId: 'guest',
          updatedAt: Date.now(),
          createdAt: Date.now(),
        };
        setCustomQuestions((prev) =>
          existingId ? prev.map((q) => (q.id === existingId ? localQ : q)) : [localQ, ...prev],
        );
      }
      showToast(existingId ? 'تم تحديث السؤال بنجاح.' : 'تمت إضافة السؤال إلى البنك بنجاح.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (q: StudyQuestion) => {
    if (!q.isCustom) return;
    setCustomQuestions((prev) => prev.filter((item) => item.id !== q.id));
    if (user) {
      try {
        await removeCustomQuestion(user.uid, q.id);
      } catch (err) {
        console.error(err);
        showToast('تعذّر حذف السؤال من السحابة.', 'error');
        return;
      }
    }
    showToast('تم حذف السؤال.');
  };

  const handleSaveGrade = async (input: {
    name: string;
    stageLabel: string;
    yearLabel: string;
    description?: string;
  }) => {
    setSaving(true);
    try {
      if (user) {
        const saved = await saveCustomGrade(user.uid, input);
        setCustomGrades((prev) => [...prev, saved]);
      } else {
        const localGrade: GradeDefinition = {
          id: generateDocId('cg'),
          name: input.name,
          shortName: input.name.slice(0, 20),
          stageId: 'custom',
          stageLabel: input.stageLabel,
          yearLabel: input.yearLabel,
          description: input.description || 'صف دراسي مضاف يدوياً',
          subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'religion', 'ict', 'skills'],
          isCustom: true,
          order: 100 + customGrades.length,
        };
        setCustomGrades((prev) => [...prev, localGrade]);
      }
      showToast('تمت إضافة الصف الدراسي الجديد.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCustomGrade = async (gradeId: string) => {
    setCustomGrades((prev) => prev.filter((g) => g.id !== gradeId));
    if (selectedGradeId === gradeId) {
      setSelectedGradeId('grade-4p');
    }
    if (user) {
      try {
        await removeCustomGrade(user.uid, gradeId);
      } catch (err) {
        console.error(err);
        showToast('تعذّر حذف الصف من السحابة.', 'error');
        return;
      }
    }
    showToast('تم حذف الصف المخصص.');
  };

  const handleImportQuestions = async (items: ImportedQuestionInput[]) => {
    const added: StudyQuestion[] = [];
    if (user) {
      for (const item of items) {
        const saved = await saveCustomQuestion(user.uid, item);
        added.push(saved);
      }
    } else {
      for (const item of items) {
        added.push({
          ...item,
          id: generateDocId('imp'),
          isCustom: true,
          ownerId: 'guest',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
      }
    }
    setCustomQuestions((prev) => [...added, ...prev]);
    saveOfflineSnapshot(allGrades, [...added, ...allQuestions]);
  };

  const handlePrintRequested = (items: StudyQuestion[], title: string) => {
    setPrintPayload({ questions: items, title });
    window.setTimeout(() => {
      window.print();
    }, 120);
  };

  return (
    <>
    <div id="app-shell" className="min-h-screen flex flex-col bg-canvas text-ink">
      <Header
        activeView={activeView}
        onNavigate={(v) => {
          setActiveView(v);
          if (v === 'bank') {
            setPresetBookmarkedOnly(false);
            setPresetReviewOnly(false);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {dataLoading && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <p className="text-xs text-ink-muted">جارٍ تحميل بياناتك المحفوظة...</p>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            grades={allGrades}
            questions={allQuestions}
            masteredCount={masteredCount}
            selectedGradeId={selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId}
            onSelectGradeAndStudy={openWorkspaceForGrade}
            onOpenGrades={() => setActiveView('grades')}
            onOpenExams={() => {
              setActiveView('exams');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenOfflineCenter={() => setOfflineModalOpen(true)}
            onOpenAddQuestion={() => {
              setEditingQuestion(null);
              setQuestionModalGradeId(selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId);
              setQuestionModalSubjectId(undefined);
              setQuestionModalOpen(true);
            }}
          />
        )}

        {activeView === 'grades' && (
          <GradesView
            grades={allGrades}
            questions={allQuestions}
            progressMap={progressMap}
            onSelectGrade={openWorkspaceForGrade}
            onStartGradeExam={(gradeId) => {
              handleChangeGrade(gradeId);
              setActiveView('exams');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAddGrade={() => setGradeModalOpen(true)}
            onDeleteCustomGrade={handleDeleteCustomGrade}
          />
        )}

        {activeView === 'exams' && (
          <ExamCenterView
            grades={allGrades}
            questions={allQuestions}
            defaultGradeId={selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId}
            onChangeGrade={handleChangeGrade}
            onRecordAnswer={handleRecordQuizAnswer}
            onFinishExam={handleFinishQuiz}
            onOpenProgress={() => {
              setActiveView('progress');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAddQuestion={(gId, sId) => {
              setEditingQuestion(null);
              setQuestionModalGradeId(gId);
              setQuestionModalSubjectId(sId);
              setQuestionModalOpen(true);
            }}
          />
        )}

        {activeView === 'bank' && (
          <StudyWorkspace
            key={workspaceKey}
            grades={allGrades}
            questions={allQuestions}
            progressMap={progressMap}
            selectedGradeId={selectedGradeId}
            selectedTerm={selectedTerm}
            initialBookmarkedOnly={presetBookmarkedOnly}
            initialReviewOnly={presetReviewOnly}
            onChangeGrade={handleChangeGrade}
            onChangeTerm={handleChangeTerm}
            onToggleBookmark={handleToggleBookmark}
            onSetMastery={handleSetMastery}
            onRecordQuizAnswer={handleRecordQuizAnswer}
            onFinishQuiz={handleFinishQuiz}
            onOpenAddQuestion={(gId, sId) => {
              setEditingQuestion(null);
              setQuestionModalGradeId(gId);
              setQuestionModalSubjectId(sId);
              setQuestionModalOpen(true);
            }}
            onOpenOfflineCenter={() => setOfflineModalOpen(true)}
            onEditQuestion={(q) => {
              setEditingQuestion(q);
              setQuestionModalGradeId(q.gradeId);
              setQuestionModalSubjectId(q.subjectId);
              setQuestionModalOpen(true);
            }}
            onDeleteQuestion={handleDeleteQuestion}
            onClearPresetFilters={() => {
              setPresetBookmarkedOnly(false);
              setPresetReviewOnly(false);
            }}
          />
        )}

        {activeView === 'progress' && (
          <ProgressView
            grades={allGrades}
            questions={allQuestions}
            progressMap={progressMap}
            quizAttempts={quizAttempts}
            isSignedIn={Boolean(user)}
            onSignIn={handleSignIn}
            onOpenGrade={openWorkspaceForGrade}
            onOpenBookmarked={handleOpenBookmarked}
            onOpenReview={handleOpenReview}
          />
        )}
      </main>

      <footer className="border-t border-border-hairline mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
          <p>سؤال وجواب - الإدريسي · بنك أسئلة المنهج المصري للعام الدراسي ٢٠٢٦/٢٠٢٧</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setOfflineModalOpen(true)}
              className="font-semibold text-accent hover:text-accent-hover transition-colors cursor-pointer whitespace-nowrap"
            >
              تثبيت التطبيق · تحميل الأسئلة وأوفلاين
            </button>
            <span>
              {user
                ? 'محفوظ في حسابك السحابي'
                : 'محفوظ محلياً على جهازك'}
            </span>
          </div>
        </div>
      </footer>

      <QuestionModal
        open={questionModalOpen}
        grades={allGrades}
        defaultGradeId={questionModalGradeId}
        defaultSubjectId={questionModalSubjectId}
        editingQuestion={editingQuestion}
        saving={saving}
        onClose={() => {
          setQuestionModalOpen(false);
          setEditingQuestion(null);
        }}
        onSave={handleSaveQuestion}
      />

      <GradeModal
        open={gradeModalOpen}
        saving={saving}
        onClose={() => setGradeModalOpen(false)}
        onSave={handleSaveGrade}
      />

      <OfflineCenterModal
        open={offlineModalOpen}
        grades={allGrades}
        questions={allQuestions}
        defaultGradeId={selectedGradeId}
        onClose={() => setOfflineModalOpen(false)}
        onImportQuestions={handleImportQuestions}
        onPrintRequested={handlePrintRequested}
      />

      <OfflineBanner />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 left-5 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold border transition-opacity ${
            toast.tone === 'error'
              ? 'bg-danger text-white border-danger'
              : 'bg-ink text-white border-ink'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
    <PrintableQuestionSheet
      questions={printPayload.questions}
      grades={allGrades}
      title={printPayload.title}
    />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AlIdrisiApp />
    </ErrorBoundary>
  );
}
