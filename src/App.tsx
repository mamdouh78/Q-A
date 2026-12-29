import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AboutModal, DEVELOPER_INFO } from './components/AboutModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { type ExamCenterTarget, ExamCenterView } from './components/ExamCenterView';
import { GradesView } from './components/GradesView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { GradeModal, QuestionModal } from './components/Modals';
import { OfflineBanner } from './components/OfflineBanner';
import { OfflineCenterModal, PrintableQuestionSheet } from './components/OfflineCenterModal';
import { type ProgressTab, ProgressView } from './components/ProgressView';
import { StudentSwitcherModal } from './components/StudentModal';
import { useStudentShowcaseRevision } from './components/StudentBadgeHalo';
import { StudentShowcaseModal } from './components/StudentShowcaseModal';
import { StudyBookView } from './components/StudyBookView';
import { StudyWorkspace } from './components/StudyWorkspace';
import { UpdatePromptBanner } from './components/UpdatePromptBanner';
import { useAppUpdate } from './hooks/useAppUpdate';
import { AZHAR_BANK_2027 } from './data/azharBank2027';
import { CHRISTIAN_RELIGION_BANK_2027 } from './data/christianReligionBank2027';
import { BOOK_STYLE_QUESTIONS } from './data/bookStyleExams';
import { COMPREHENSIVE_MIDYEAR_2027 } from './data/comprehensiveMidyear2027';
import { EXAM_NIGHT_BANK_2027 } from './data/examNightBank2027';
import { EXTRA_CURRICULUM_QUESTIONS } from './data/examQuestionsExtra';
import { EXTERNAL_BOOKS_PREP_1_3 } from './data/externalBooksPrep1to3';
import { EXTERNAL_BOOKS_PRIMARY_1_3 } from './data/externalBooksPrimary1to3';
import { EXTERNAL_BOOKS_PRIMARY_4_6 } from './data/externalBooksPrimary4to6';
import { EXTERNAL_BOOKS_TERM1_BOOST } from './data/externalBooksTerm1Boost';
import { TERM1_EXTERNAL_LOWER_PRIMARY } from './data/term1ExternalLowerPrimary';
import { TERM1_EXTERNAL_PREP } from './data/term1ExternalPrep';
import { TERM1_EXTERNAL_UPPER_PRIMARY } from './data/term1ExternalUpperPrimary';
import { BUILT_IN_GRADES } from './data/grades';
import { MIDYEAR_EXAM_QUESTIONS } from './data/midyearExams';
import { BUILT_IN_QUESTIONS } from './data/questions';
import { RELIGION_AND_PRACTICAL_BANK_2027 } from './data/religionAndPracticalBank2027';
import { recordDailyActivity } from './lib/achievements';
import { resolveStudentShowcase } from './lib/studentBadgeShowcase';
import { dedupeQuestions } from './lib/questionRotation';
import {
  type DisplayPrefs,
  applyDisplayPrefs,
  loadDisplayPrefs,
  saveDisplayPrefs,
} from './lib/displayPrefs';
import { saveOfflineSnapshot, type ImportedQuestionInput } from './lib/offlineExport';
import { triggerSmartPrint } from './lib/printAndExport';
import {
  auth,
  ensureUserProfile,
  getAuthErrorMessage,
  isFirestoreOfflineError,
  loadUserStudyData,
  recordQuizAttempt,
  removeCustomGrade,
  removeCustomQuestion,
  removeStudentProfile,
  saveCustomGrade,
  saveCustomQuestion,
  saveStudentProfile,
  signInWithGoogle,
  signOutUser,
  testConnection,
  updateUserPreferences,
  upsertQuestionProgress,
} from './lib/firebase';
import {
  type ActiveView,
  type EducationTrack,
  type ExamCategory,
  type GradeDefinition,
  type MasteryStatus,
  type QuestionProgress,
  type QuizAttempt,
  type StudentProfile,
  type StudentReligion,
  type StudyQuestion,
  type TermFilter,
  generateDocId,
  getProgressDocKey,
} from './types';

const GUEST_STORAGE_KEY = 'mishkah_egypt_2026_guest_v1';

interface GuestStore {
  students: StudentProfile[];
  activeStudentId: string | null;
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
        students: [],
        activeStudentId: null,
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
      students: Array.isArray(parsed.students)
        ? parsed.students.filter(
            (s): s is StudentProfile =>
              Boolean(s) && typeof s === 'object' && typeof s.id === 'string' && typeof s.name === 'string',
          )
        : [],
      activeStudentId: typeof parsed.activeStudentId === 'string' ? parsed.activeStudentId : null,
      customGrades: Array.isArray(parsed.customGrades)
        ? parsed.customGrades.filter((g) => Boolean(g) && typeof g === 'object' && typeof g.id === 'string')
        : [],
      customQuestions: Array.isArray(parsed.customQuestions)
        ? parsed.customQuestions.filter((q) => Boolean(q) && typeof q === 'object' && typeof q.id === 'string')
        : [],
      progressMap: parsed.progressMap && typeof parsed.progressMap === 'object' ? parsed.progressMap : {},
      quizAttempts: Array.isArray(parsed.quizAttempts)
        ? parsed.quizAttempts.filter((a) => Boolean(a) && typeof a === 'object' && typeof a.id === 'string')
        : [],
      selectedGradeId: typeof parsed.selectedGradeId === 'string' ? parsed.selectedGradeId : 'grade-4p',
      selectedTerm:
        parsed.selectedTerm === 'term1' || parsed.selectedTerm === 'term2' ? parsed.selectedTerm : 'all',
    };
  } catch {
    return {
      students: [],
      activeStudentId: null,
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
  const appUpdate = useAppUpdate();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [cloudOffline, setCloudOffline] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [selectedGradeId, setSelectedGradeId] = useState<string>('grade-4p');
  const [selectedTerm, setSelectedTerm] = useState<TermFilter>('all');
  const [presetBookmarkedOnly, setPresetBookmarkedOnly] = useState(false);
  const [presetReviewOnly, setPresetReviewOnly] = useState(false);
  const [workspaceKey, setWorkspaceKey] = useState(0);

  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [customGrades, setCustomGrades] = useState<GradeDefinition[]>([]);
  const [customQuestions, setCustomQuestions] = useState<StudyQuestion[]>([]);
  // Raw docs keyed by progressDocKey (studentId__questionId or questionId)
  const [allProgressDocs, setAllProgressDocs] = useState<Record<string, QuestionProgress>>({});
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);

  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [questionModalGradeId, setQuestionModalGradeId] = useState('grade-4p');
  const [questionModalSubjectId, setQuestionModalSubjectId] = useState<string | undefined>(undefined);
  const [editingQuestion, setEditingQuestion] = useState<StudyQuestion | null>(null);
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [showcaseModalOpen, setShowcaseModalOpen] = useState(false);
  const [showcaseStudentId, setShowcaseStudentId] = useState<string | null>(null);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [printPayload, setPrintPayload] = useState<{ questions: StudyQuestion[]; title: string }>({
    questions: [],
    title: '',
  });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [displayPrefs, setDisplayPrefs] = useState<DisplayPrefs>(() => loadDisplayPrefs());
  const [studyBookTarget, setStudyBookTarget] = useState<{
    gradeId: string;
    subjectId: string;
    unitTitle?: string;
    openVisualLibrary?: boolean;
  } | null>(null);
  const [progressInitialTab, setProgressInitialTab] = useState<ProgressTab | undefined>(undefined);
  const [examCenterTarget, setExamCenterTarget] = useState<ExamCenterTarget | null>(null);
  const clearExamCenterTarget = useCallback(() => setExamCenterTarget(null), []);

  useEffect(() => {
    applyDisplayPrefs(displayPrefs);
    saveDisplayPrefs(displayPrefs);
  }, [displayPrefs]);

  const showToast = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3500);
  }, []);

  // Auth listener & data hydration (never crashes into ErrorBoundary on offline/restricted WebViews)
  useEffect(() => {
    const hydrateGuest = () => {
      const guest = loadGuestStore();
      setStudents(guest.students);
      const guestActiveId =
        guest.activeStudentId && guest.students.some((s) => s.id === guest.activeStudentId)
          ? guest.activeStudentId
          : null;
      setActiveStudentId(guestActiveId);
      const guestStudent = guest.students.find((s) => s.id === guestActiveId);
      if (guestStudent) {
        const nextEd: EducationTrack = guestStudent.educationTrack === 'azhar' ? 'azhar' : 'general';
        setDisplayPrefs((prev) => {
          const nextRel = guestStudent.religion || (nextEd === 'azhar' ? 'islam' : prev.religionTrack);
          if (prev.religionTrack === nextRel && prev.educationTrack === nextEd) return prev;
          return { ...prev, religionTrack: nextRel, educationTrack: nextEd };
        });
      }
      setCustomGrades(guest.customGrades);
      setCustomQuestions(guest.customQuestions);
      setAllProgressDocs(guest.progressMap);
      setQuizAttempts(guest.quizAttempts);
      setSelectedGradeId(guest.selectedGradeId);
      setSelectedTerm(guest.selectedTerm);
    };

    try {
      const unsub = onAuthStateChanged(
        auth,
        async (currentUser) => {
          setUser(currentUser);
          setAuthLoading(false);

          if (currentUser) {
            testConnection();
            setDataLoading(true);
            try {
              const profile = await ensureUserProfile(currentUser);
              const data = await loadUserStudyData(currentUser.uid);
              setCloudOffline(false);
              setSelectedGradeId(profile.selectedGradeId || 'grade-4p');
              setSelectedTerm(profile.selectedTerm || 'all');
              setStudents(data.students);
              const validActive =
                profile.activeStudentId && data.students.some((s) => s.id === profile.activeStudentId)
                  ? profile.activeStudentId
                  : data.students[0]?.id || null;
              setActiveStudentId(validActive);
              const initialStudent = data.students.find((s) => s.id === validActive);
              if (initialStudent) {
                const nextEd: EducationTrack =
                  initialStudent.educationTrack === 'azhar' ? 'azhar' : 'general';
                setDisplayPrefs((prev) => {
                  const nextRel =
                    initialStudent.religion || (nextEd === 'azhar' ? 'islam' : prev.religionTrack);
                  if (prev.religionTrack === nextRel && prev.educationTrack === nextEd) return prev;
                  return { ...prev, religionTrack: nextRel, educationTrack: nextEd };
                });
              }
              setCustomGrades(data.customGrades);
              setCustomQuestions(data.customQuestions);
              setAllProgressDocs(data.progressMap);
              setQuizAttempts(data.quizAttempts);
            } catch (err) {
              if (isFirestoreOfflineError(err)) {
                setCloudOffline(true);
                hydrateGuest();
                showToast('الاتصال بالسحابة غير متاح حالياً — تم تشغيل بياناتك المحلية بأمان.');
              } else {
                console.error(err);
                hydrateGuest();
                showToast('تعذّر تحميل بيانات حسابك من السحابة مؤقتاً.', 'error');
              }
            } finally {
              setDataLoading(false);
            }
          } else {
            setCloudOffline(false);
            hydrateGuest();
          }
        },
        () => {
          setAuthLoading(false);
          setCloudOffline(true);
          hydrateGuest();
        },
      );
      return unsub;
    } catch {
      setAuthLoading(false);
      setCloudOffline(true);
      hydrateGuest();
      return undefined;
    }
  }, [showToast]);

  // Persist guest store when signed out or when Firestore is temporarily offline
  useEffect(() => {
    if (authLoading || (user && !cloudOffline)) return;
    saveGuestStore({
      students,
      activeStudentId,
      customGrades,
      customQuestions,
      progressMap: allProgressDocs,
      quizAttempts,
      selectedGradeId,
      selectedTerm,
    });
  }, [
    authLoading,
    user,
    cloudOffline,
    students,
    activeStudentId,
    customGrades,
    customQuestions,
    allProgressDocs,
    quizAttempts,
    selectedGradeId,
    selectedTerm,
  ]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === activeStudentId) || null,
    [students, activeStudentId],
  );

  // Derive progressMap keyed by questionId for the currently active student (or general account)
  const progressMap = useMemo(() => {
    const map: Record<string, QuestionProgress> = {};
    Object.values(allProgressDocs || {}).forEach((doc) => {
      if (!doc || typeof doc !== 'object' || typeof doc.questionId !== 'string') return;
      if (activeStudentId) {
        if (doc.studentId === activeStudentId) map[doc.questionId] = doc;
      } else if (!doc.studentId) {
        map[doc.questionId] = doc;
      }
    });
    return map;
  }, [allProgressDocs, activeStudentId]);

  const allGrades = useMemo(() => [...BUILT_IN_GRADES, ...customGrades], [customGrades]);
  const allQuestions = useMemo(
    () =>
      dedupeQuestions([
        ...customQuestions,
        ...TERM1_EXTERNAL_LOWER_PRIMARY,
        ...TERM1_EXTERNAL_UPPER_PRIMARY,
        ...TERM1_EXTERNAL_PREP,
        ...EXTERNAL_BOOKS_PRIMARY_1_3,
        ...EXTERNAL_BOOKS_PRIMARY_4_6,
        ...EXTERNAL_BOOKS_PREP_1_3,
        ...EXTERNAL_BOOKS_TERM1_BOOST,
        ...BOOK_STYLE_QUESTIONS,
        ...AZHAR_BANK_2027,
        ...CHRISTIAN_RELIGION_BANK_2027,
        ...RELIGION_AND_PRACTICAL_BANK_2027,
        ...EXAM_NIGHT_BANK_2027,
        ...COMPREHENSIVE_MIDYEAR_2027,
        ...MIDYEAR_EXAM_QUESTIONS,
        ...BUILT_IN_QUESTIONS,
        ...EXTRA_CURRICULUM_QUESTIONS,
      ]),
    [customQuestions],
  );

  const AZHAR_ONLY_SUBJECT_IDS = useMemo(
    () => new Set(['quran', 'sira', 'fiqh', 'usul', 'azhar_arabic']),
    [],
  );

  const visibleGrades = useMemo(() => {
    const track = displayPrefs.religionTrack;
    const isAzhar = displayPrefs.educationTrack === 'azhar';
    return allGrades.map((g) => ({
      ...g,
      subjectIds: g.subjectIds.filter((sid) => {
        if (isAzhar) {
          // Al-Azhar students see all shared core subjects + Al-Azhar subjects, excluding general religion & christian_religion
          return sid !== 'christian_religion' && sid !== 'religion';
        }
        // General students do not see Al-Azhar-only subjects
        if (AZHAR_ONLY_SUBJECT_IDS.has(sid)) return false;
        if (track === 'islam' && sid === 'christian_religion') return false;
        if (track === 'christian' && sid === 'religion') return false;
        return true;
      }),
    }));
  }, [allGrades, displayPrefs.religionTrack, displayPrefs.educationTrack, AZHAR_ONLY_SUBJECT_IDS]);

  const visibleQuestions = useMemo(() => {
    const track = displayPrefs.religionTrack;
    const isAzhar = displayPrefs.educationTrack === 'azhar';
    return allQuestions.filter((q) => {
      if (isAzhar) {
        return q.subjectId !== 'christian_religion' && q.subjectId !== 'religion';
      }
      if (AZHAR_ONLY_SUBJECT_IDS.has(q.subjectId)) return false;
      if (track === 'islam' && q.subjectId === 'christian_religion') return false;
      if (track === 'christian' && q.subjectId === 'religion') return false;
      return true;
    });
  }, [allQuestions, displayPrefs.religionTrack, displayPrefs.educationTrack, AZHAR_ONLY_SUBJECT_IDS]);
  const masteredCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.mastery === 'mastered').length,
    [progressMap],
  );
  const showcaseRev = useStudentShowcaseRevision();
  const activeStudentAttempts = useMemo(() => {
    if (!activeStudentId) return quizAttempts;
    return quizAttempts.filter((a) => a.studentId === activeStudentId);
  }, [quizAttempts, activeStudentId]);
  const activeStudentShowcase = useMemo(() => {
    void showcaseRev;
    return resolveStudentShowcase(
      activeStudentId,
      Object.values(progressMap),
      activeStudentAttempts,
    );
  }, [activeStudentId, progressMap, activeStudentAttempts, showcaseRev]);
  const openShowcaseFor = useCallback(
    (targetId?: string) => {
      setShowcaseStudentId(targetId ?? activeStudentId);
      setShowcaseModalOpen(true);
    },
    [activeStudentId],
  );
  const showcaseTargetStudent = useMemo(() => {
    if (!showcaseStudentId) return activeStudent;
    return students.find((s) => s.id === showcaseStudentId) || activeStudent;
  }, [showcaseStudentId, students, activeStudent]);
  const showcaseTargetProgress = useMemo(() => {
    const id = showcaseTargetStudent?.id;
    return Object.values(allProgressDocs).filter((p) => (id ? p.studentId === id : true));
  }, [allProgressDocs, showcaseTargetStudent]);
  const showcaseTargetAttempts = useMemo(() => {
    const id = showcaseTargetStudent?.id;
    return quizAttempts.filter((a) => (id ? a.studentId === id : true));
  }, [quizAttempts, showcaseTargetStudent]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      showToast('تم تسجيل دخول ولي الأمر وتفعيل الحفظ السحابي.');
    } catch (err) {
      console.error(err);
      showToast(getAuthErrorMessage(err), 'error');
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
    if (user && !cloudOffline && gradeId !== 'all') {
      updateUserPreferences(user.uid, { selectedGradeId: gradeId }).catch((err) => {
        if (isFirestoreOfflineError(err)) setCloudOffline(true);
      });
    }
  };

  const handleChangeTerm = (term: TermFilter) => {
    setSelectedTerm(term);
    if (user && !cloudOffline) {
      updateUserPreferences(user.uid, { selectedTerm: term }).catch((err) => {
        if (isFirestoreOfflineError(err)) setCloudOffline(true);
      });
    }
  };

  const handleSelectStudent = (studentId: string | null) => {
    setActiveStudentId(studentId);
    const chosen = students.find((s) => s.id === studentId);
    if (chosen) {
      setSelectedGradeId(chosen.gradeId);
      const nextEd: EducationTrack = chosen.educationTrack === 'azhar' ? 'azhar' : 'general';
      setDisplayPrefs((prev) => ({
        ...prev,
        educationTrack: nextEd,
        ...(chosen.religion
          ? { religionTrack: chosen.religion }
          : nextEd === 'azhar'
            ? { religionTrack: 'islam' as const }
            : {}),
      }));
      showToast(
        `تم الدخول باسم الطالب: ${chosen.name}${nextEd === 'azhar' ? ' (تعليم أزهري)' : ''}`,
      );
    } else {
      showToast('تم التبديل إلى وضع ولي الأمر العام.');
    }
    if (user && !cloudOffline) {
      updateUserPreferences(user.uid, {
        activeStudentId: studentId,
        ...(chosen ? { selectedGradeId: chosen.gradeId } : {}),
      }).catch((err) => {
        if (isFirestoreOfflineError(err)) setCloudOffline(true);
      });
    }
  };

  const handleSaveStudent = async (
    input: {
      name: string;
      gradeId: string;
      religion: StudentReligion;
      educationTrack: EducationTrack;
      note?: string;
    },
    existingId?: string,
  ): Promise<StudentProfile> => {
    setSaving(true);
    try {
      const syncPrefsIfActive = (saved: StudentProfile) => {
        if (!existingId || existingId === activeStudentId) {
          const nextEd: EducationTrack = saved.educationTrack === 'azhar' ? 'azhar' : 'general';
          setDisplayPrefs((prev) => ({
            ...prev,
            educationTrack: nextEd,
            ...(saved.religion
              ? { religionTrack: saved.religion }
              : nextEd === 'azhar'
                ? { religionTrack: 'islam' as const }
                : {}),
          }));
        }
        if (!existingId || existingId === activeStudentId) {
          setSelectedGradeId(saved.gradeId);
        }
      };

      if (user && !cloudOffline) {
        try {
          const saved = await saveStudentProfile(user.uid, input, existingId);
          setStudents((prev) =>
            existingId ? prev.map((s) => (s.id === existingId ? saved : s)) : [...prev, saved],
          );
          syncPrefsIfActive(saved);
          showToast(existingId ? 'تم تحديث بيانات الطالب.' : `تمت إضافة الطالب ${saved.name} بنجاح.`);
          return saved;
        } catch (err) {
          if (!isFirestoreOfflineError(err)) throw err;
          setCloudOffline(true);
        }
      }
      const localSt: StudentProfile = {
        id: existingId || generateDocId('st'),
        ownerId: user?.uid || 'guest',
        name: input.name,
        gradeId: input.gradeId,
        religion: input.religion,
        educationTrack: input.educationTrack,
        note: input.note,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      setStudents((prev) =>
        existingId ? prev.map((s) => (s.id === existingId ? localSt : s)) : [...prev, localSt],
      );
      syncPrefsIfActive(localSt);
      showToast(existingId ? 'تم تحديث بيانات الطالب.' : `تمت إضافة الطالب ${localSt.name} على جهازك.`);
      return localSt;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    if (activeStudentId === studentId) {
      setActiveStudentId(null);
      if (user && !cloudOffline) updateUserPreferences(user.uid, { activeStudentId: null }).catch(() => {});
    }
    if (user && !cloudOffline) {
      try {
        await removeStudentProfile(user.uid, studentId);
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          setCloudOffline(true);
        } else {
          console.error(err);
          showToast('تعذّر حذف ملف الطالب من السحابة.', 'error');
          return;
        }
      }
    }
    showToast('تم حذف ملف الطالب.');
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
    const docKey = getProgressDocKey(q.id, activeStudentId || undefined);
    const existing = allProgressDocs[docKey];
    const next = mutate(existing);
    if (activeStudentId) {
      next.studentId = activeStudentId;
    }
    setAllProgressDocs((prev) => ({ ...prev, [docKey]: next }));

    if (user && !cloudOffline) {
      try {
        await upsertQuestionProgress(user.uid, { ...next, ownerId: user.uid }, !existing);
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          setCloudOffline(true);
        } else {
          console.error(err);
          showToast('تعذّر مزامنة التقدم مع السحابة.', 'error');
        }
      }
    }
  };

  const handleToggleBookmark = (q: StudyQuestion) => {
    updateProgress(q, (prev) => ({
      ownerId: user?.uid || 'guest',
      questionId: q.id,
      studentId: activeStudentId || undefined,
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
      studentId: activeStudentId || undefined,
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
    recordDailyActivity();
    updateProgress(q, (prev) => {
      const attemptsCount = (prev?.attemptsCount || 0) + 1;
      const correctCount = (prev?.correctCount || 0) + (isCorrect ? 1 : 0);
      const mastery: MasteryStatus = isCorrect ? 'mastered' : 'review';
      return {
        ownerId: user?.uid || 'guest',
        questionId: q.id,
        studentId: activeStudentId || undefined,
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
    meta?: { examTitle?: string; examCategory?: ExamCategory },
  ) => {
    if (total <= 0) return;
    recordDailyActivity();
    const scorePercent = Math.round((correct / total) * 100);
    if (user && !cloudOffline) {
      try {
        const saved = await recordQuizAttempt(user.uid, {
          gradeId,
          subjectId,
          term,
          totalQuestions: total,
          correctAnswers: correct,
          studentId: activeStudent?.id,
          studentName: activeStudent?.name,
          examTitle: meta?.examTitle,
          examCategory: meta?.examCategory,
        });
        setQuizAttempts((prev) => [saved, ...prev]);
        return;
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          setCloudOffline(true);
        } else {
          console.error(err);
          return;
        }
      }
    }
    const localAttempt: QuizAttempt = {
      id: generateDocId('la'),
      ownerId: user?.uid || 'guest',
      studentId: activeStudent?.id,
      studentName: activeStudent?.name,
      examTitle: meta?.examTitle,
      examCategory: meta?.examCategory,
      gradeId,
      subjectId,
      term,
      totalQuestions: total,
      correctAnswers: correct,
      scorePercent,
      createdAt: Date.now(),
    };
    setQuizAttempts((prev) => [localAttempt, ...prev].slice(0, 100));
  };

  const handleSaveQuestion = async (
    data: Omit<StudyQuestion, 'id' | 'isCustom' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    setSaving(true);
    try {
      let savedRemotely = false;
      if (user && !cloudOffline) {
        try {
          const saved = await saveCustomQuestion(user.uid, data, existingId);
          setCustomQuestions((prev) =>
            existingId ? prev.map((q) => (q.id === existingId ? saved : q)) : [saved, ...prev],
          );
          savedRemotely = true;
        } catch (err) {
          if (!isFirestoreOfflineError(err)) throw err;
          setCloudOffline(true);
        }
      }
      if (!savedRemotely) {
        const localQ: StudyQuestion = {
          ...data,
          id: existingId || generateDocId('cq'),
          isCustom: true,
          ownerId: user?.uid || 'guest',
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
    if (user && !cloudOffline) {
      try {
        await removeCustomQuestion(user.uid, q.id);
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          setCloudOffline(true);
        } else {
          console.error(err);
          showToast('تعذّر حذف السؤال من السحابة.', 'error');
          return;
        }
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
      let savedRemotely = false;
      if (user && !cloudOffline) {
        try {
          const saved = await saveCustomGrade(user.uid, input);
          setCustomGrades((prev) => [...prev, saved]);
          savedRemotely = true;
        } catch (err) {
          if (!isFirestoreOfflineError(err)) throw err;
          setCloudOffline(true);
        }
      }
      if (!savedRemotely) {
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
    if (user && !cloudOffline) {
      try {
        await removeCustomGrade(user.uid, gradeId);
      } catch (err) {
        if (isFirestoreOfflineError(err)) {
          setCloudOffline(true);
        } else {
          console.error(err);
          showToast('تعذّر حذف الصف من السحابة.', 'error');
          return;
        }
      }
    }
    showToast('تم حذف الصف المخصص.');
  };

  const handleImportQuestions = async (items: ImportedQuestionInput[]) => {
    const added: StudyQuestion[] = [];
    let offlineHit = cloudOffline;
    for (const item of items) {
      if (user && !offlineHit) {
        try {
          const saved = await saveCustomQuestion(user.uid, item);
          added.push(saved);
          continue;
        } catch (err) {
          if (!isFirestoreOfflineError(err)) throw err;
          offlineHit = true;
          setCloudOffline(true);
        }
      }
      added.push({
        ...item,
        id: generateDocId('imp'),
        isCustom: true,
        ownerId: user?.uid || 'guest',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
    setCustomQuestions((prev) => [...added, ...prev]);
    saveOfflineSnapshot(allGrades, [...added, ...allQuestions]);
  };

  const handlePrintRequested = (items: StudyQuestion[], title: string) => {
    setPrintPayload({ questions: items, title });
    triggerSmartPrint({
      elementId: 'printable-question-sheet',
      title,
      filenameBase: 'alidrisi-questions-bank',
      delayMs: 240,
      onNotice: (msg) => showToast(msg),
    });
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
          activeStudent={activeStudent}
          studentsCount={students.length}
          displayPrefs={displayPrefs}
          onChangeDisplayPrefs={setDisplayPrefs}
          onOpenStudents={() => setStudentModalOpen(true)}
          onOpenShowcase={() => openShowcaseFor(activeStudent?.id)}
          showcaseSnapshot={activeStudentShowcase}
          onOpenAbout={() => setAboutModalOpen(true)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

        {dataLoading && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
            <p className="text-xs text-ink-muted">جارٍ تحميل بيانات حسابك والأبناء...</p>
          </div>
        )}

        <main className="flex-1">
          {activeView === 'home' && (
            <HomeView
              grades={visibleGrades}
              questions={visibleQuestions}
              masteredCount={masteredCount}
              selectedGradeId={selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId}
              selectedTerm={selectedTerm}
              activeStudent={activeStudent}
              showcaseSnapshot={activeStudentShowcase}
              onOpenStudents={() => setStudentModalOpen(true)}
              onOpenShowcase={() => openShowcaseFor(activeStudent?.id)}
              onSelectGradeAndStudy={openWorkspaceForGrade}
              onChangeGrade={handleChangeGrade}
              onChangeTerm={handleChangeTerm}
              onOpenGrades={() => setActiveView('grades')}
              onOpenStudyBook={() => {
                setActiveView('studybook');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenVisualLibrary={(gId) => {
                const targetGrade = gId || (selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId);
                handleChangeGrade(targetGrade);
                setStudyBookTarget({
                  gradeId: targetGrade,
                  subjectId: 'all',
                  openVisualLibrary: true,
                });
                setActiveView('studybook');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenStudyBookTarget={(gId, sId, term) => {
                if (gId) handleChangeGrade(gId);
                if (term) handleChangeTerm(term);
                setStudyBookTarget({
                  gradeId: gId || (selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId),
                  subjectId: sId || 'all',
                });
                setActiveView('studybook');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenExamCenterTarget={(gId, term) => {
                if (gId) handleChangeGrade(gId);
                if (term) handleChangeTerm(term);
                setExamCenterTarget({ tab: 'midyear', openHub: false });
                setActiveView('exams');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenExamTarget={(target, gId, term) => {
                if (gId) handleChangeGrade(gId);
                if (term) handleChangeTerm(term);
                setExamCenterTarget(target);
                setActiveView('exams');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenProgress={() => {
                setProgressInitialTab(undefined);
                setActiveView('progress');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenProgressTab={(tab) => {
                setProgressInitialTab(tab);
                setActiveView('progress');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenExams={() => {
                setExamCenterTarget(null);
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
              onOpenAbout={() => setAboutModalOpen(true)}
              onRecordAnswer={handleRecordQuizAnswer}
            />
          )}

          {activeView === 'grades' && (
            <GradesView
              grades={visibleGrades}
              questions={visibleQuestions}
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

          {activeView === 'studybook' && (
            <StudyBookView
              grades={visibleGrades}
              questions={visibleQuestions}
              defaultGradeId={selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId}
              activeStudent={activeStudent}
              initialTarget={studyBookTarget}
              onClearTarget={() => setStudyBookTarget(null)}
              onChangeGrade={handleChangeGrade}
              onOpenStudents={() => setStudentModalOpen(true)}
            />
          )}

          {activeView === 'exams' && (
            <ExamCenterView
              grades={visibleGrades}
              questions={visibleQuestions}
              progressMap={progressMap}
              defaultGradeId={selectedGradeId === 'all' ? 'grade-4p' : selectedGradeId}
              religionTrack={displayPrefs.religionTrack}
              onChangeReligionTrack={(track) =>
                setDisplayPrefs((prev) => ({ ...prev, religionTrack: track }))
              }
              activeStudent={activeStudent}
              initialTarget={examCenterTarget}
              onClearTarget={clearExamCenterTarget}
              onOpenStudents={() => setStudentModalOpen(true)}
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
              grades={visibleGrades}
              questions={visibleQuestions}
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
              grades={visibleGrades}
              questions={visibleQuestions}
              students={students}
              activeStudent={activeStudent}
              allProgressDocs={allProgressDocs}
              quizAttempts={quizAttempts}
              isSignedIn={Boolean(user)}
              onSignIn={handleSignIn}
              onOpenStudents={() => setStudentModalOpen(true)}
              onSelectStudent={handleSelectStudent}
              onOpenGrade={openWorkspaceForGrade}
              onOpenBookmarked={handleOpenBookmarked}
              onOpenReview={handleOpenReview}
              onOpenShowcase={(id) => openShowcaseFor(id)}
              initialTab={progressInitialTab}
              onRecordAnswer={handleRecordQuizAnswer}
              onReviewInStudyBook={(q) => {
                handleChangeGrade(q.gradeId);
                setStudyBookTarget({
                  gradeId: q.gradeId,
                  subjectId: q.subjectId,
                  unitTitle: q.unitTitle,
                });
                setActiveView('studybook');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </main>

        <footer className="border-t border-border-hairline mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-3 text-xs text-ink-muted">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <p>سؤال وجواب - الإدريسي · بنك أسئلة المنهج المصري للعام الدراسي ٢٠٢٦/٢٠٢٧</p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(true)}
                  className="font-semibold text-accent hover:text-accent-hover transition-colors cursor-pointer whitespace-nowrap"
                >
                  تثبيت التطبيق وأوفلاين
                </button>
                <button
                  type="button"
                  onClick={() => setAboutModalOpen(true)}
                  className="font-semibold text-ink hover:text-accent transition-colors cursor-pointer whitespace-nowrap"
                >
                  عن التطبيق والمطور · v{appUpdate.currentVersion}
                </button>
                <span>{user ? 'محفوظ في حساب ولي الأمر السحابي' : 'محفوظ محلياً على جهازك'}</span>
              </div>
            </div>

            <div className="border-t border-border-hairline/70 pt-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-ink-muted">
              <p className="font-semibold text-ink">
                تطوير {DEVELOPER_INFO.developerName} · {DEVELOPER_INFO.brand}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <a
                  href={DEVELOPER_INFO.phoneHref}
                  dir="ltr"
                  className="font-mono hover:text-accent transition-colors"
                >
                  {DEVELOPER_INFO.phoneDisplay}
                </a>
                <a
                  href={DEVELOPER_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#15803D] transition-colors font-semibold"
                >
                  واتساب
                </a>
                <a
                  href={DEVELOPER_INFO.facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#15489E] hover:underline font-semibold"
                >
                  صفحة فيسبوك
                </a>
              </div>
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

        <StudentSwitcherModal
          open={studentModalOpen}
          grades={allGrades}
          students={students}
          activeStudentId={activeStudentId}
          defaultReligion={displayPrefs.religionTrack === 'christian' ? 'christian' : 'islam'}
          defaultEducationTrack={displayPrefs.educationTrack}
          isParentSignedIn={Boolean(user)}
          saving={saving}
          onClose={() => setStudentModalOpen(false)}
          onSelectStudent={handleSelectStudent}
          onSaveStudent={handleSaveStudent}
          onDeleteStudent={handleDeleteStudent}
          onSignInParent={handleSignIn}
          onOpenShowcase={(id) => openShowcaseFor(id)}
          allProgressDocs={allProgressDocs}
          quizAttempts={quizAttempts}
        />

        <StudentShowcaseModal
          open={showcaseModalOpen}
          student={showcaseTargetStudent}
          gradeName={
            allGrades.find((g) => g.id === (showcaseTargetStudent?.gradeId || selectedGradeId))?.name ||
            'المنهج المصري'
          }
          progressList={showcaseTargetProgress}
          attempts={showcaseTargetAttempts}
          onClose={() => setShowcaseModalOpen(false)}
          onNotice={(msg) => showToast(msg)}
        />

        <AboutModal open={aboutModalOpen} update={appUpdate} onClose={() => setAboutModalOpen(false)} />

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
        <UpdatePromptBanner update={appUpdate} />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-semibold border transition-opacity ${
              displayPrefs.deviceFit === 'mobile'
                ? 'bottom-20 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-[408px] sm:right-auto'
                : 'bottom-20 md:bottom-5 left-4 right-4 sm:right-auto sm:left-5'
            } ${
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
