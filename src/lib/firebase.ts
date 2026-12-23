import { initializeApp } from 'firebase/app';
import {
  browserPopupRedirectResolver,
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  type ExamCategory,
  type GradeDefinition,
  type MasteryStatus,
  type QuestionProgress,
  type QuizAttempt,
  type StudentProfile,
  type StudentReligion,
  type StudyQuestion,
  type TermFilter,
  type UserProfile,
  VALIDATION,
  generateDocId,
  getProgressDocKey,
  sanitizeId,
} from '../types';

// Suppress noisy internal offline-mode retry logs from Firestore SDK when proxies block
// Listen/channel; real read/write errors are still explicitly logged via handleFirestoreError().
setLogLevel('silent');

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  },
  firebaseConfig.firestoreDatabaseId,
);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export class FirestoreOfflineError extends Error {
  constructor(message = 'Firestore backend is currently unreachable (offline mode).') {
    super(message);
    this.name = 'FirestoreOfflineError';
  }
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (error instanceof FirestoreOfflineError) return true;
  const code = (error as { code?: string } | null)?.code;
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('Failed to get document because the client is offline')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  if (isFirestoreOfflineError(error)) {
    throw new FirestoreOfflineError();
  }
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }
  if (!auth.currentUser) {
    return;
  }
  if (!firebaseConfig?.projectId || !firebaseConfig?.firestoreDatabaseId) {
    console.error('Please check your Firebase configuration.');
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const code = (error as { code?: string } | null)?.code;
    // Permission denied confirms the Firestore backend is reachable and enforcing rules.
    // Unavailable happens temporarily when offline or behind restrictive proxies; app runs cleanly offline.
    if (code === 'permission-denied' || code === 'unavailable') {
      return;
    }
    if (error instanceof Error && error.message.includes('the client is offline')) {
      return;
    }
    console.warn('Firestore connection check note:', error);
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
  return result.user;
}

export function getAuthErrorMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code || '';
  if (code === 'auth/unauthorized-domain' || code === 'auth/operation-not-allowed') {
    return 'التطبيق يعمل بكامل مميزاته (إضافة الأبناء، الامتحانات، كتب الوزارة، حفظ التقدم) محلياً على جهازك دون الحاجة لتسجيل الدخول السحابي.';
  }
  if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'تم إلغاء نافذة تسجيل الدخول. يمكنك متابعة المذاكرة وإدارة ملفات الأبناء محلياً بكل أمان.';
  }
  return 'يمكنك استخدام جميع مميزات التطبيق، إضافة الأبناء، أداء امتحانات منتصف العام والوزارة وحفظ النتائج محلياً على جهازك.';
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

function toMillis(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

/**
 * Ensures the root /users/{uid} document exists before subcollection writes (Master Gate).
 */
export async function ensureUserProfile(user: User, defaultGradeId = 'grade-4p'): Promise<UserProfile> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new FirestoreOfflineError();
  }
  const uid = user.uid;
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: data.uid,
        displayName: data.displayName,
        selectedGradeId: data.selectedGradeId,
        selectedTerm: data.selectedTerm,
        activeStudentId: typeof data.activeStudentId === 'string' ? data.activeStudentId : undefined,
      };
    }

    const displayName = clampStr(user.displayName || user.email?.split('@')[0] || 'طالب الإدريسي', VALIDATION.displayNameMax) || 'طالب الإدريسي';
    const selectedGradeId = sanitizeId(defaultGradeId, VALIDATION.maxShortIdLen);
    await setDoc(ref, {
      uid,
      displayName,
      selectedGradeId,
      selectedTerm: 'all' as TermFilter,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      displayName,
      selectedGradeId,
      selectedTerm: 'all',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: {
    displayName?: string;
    selectedGradeId?: string;
    selectedTerm?: TermFilter;
    activeStudentId?: string | null;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.displayName !== undefined) {
      payload.displayName = clampStr(updates.displayName, VALIDATION.displayNameMax) || 'طالب';
    }
    if (updates.selectedGradeId !== undefined) {
      payload.selectedGradeId = sanitizeId(updates.selectedGradeId, VALIDATION.maxShortIdLen);
    }
    if (updates.selectedTerm !== undefined) {
      payload.selectedTerm = updates.selectedTerm;
    }
    if (updates.activeStudentId !== undefined) {
      payload.activeStudentId = updates.activeStudentId
        ? sanitizeId(updates.activeStudentId, VALIDATION.maxShortIdLen)
        : deleteField();
    }
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadUserStudyData(uid: string): Promise<{
  students: StudentProfile[];
  customGrades: GradeDefinition[];
  customQuestions: StudyQuestion[];
  progressMap: Record<string, QuestionProgress>;
  quizAttempts: QuizAttempt[];
}> {
  const basePath = `users/${uid}`;
  try {
    const [studentsSnap, gradesSnap, questionsSnap, progressSnap, attemptsSnap] = await Promise.all([
      getDocs(query(collection(db, basePath, 'students'), where('ownerId', '==', uid), limit(30))),
      getDocs(query(collection(db, basePath, 'customGrades'), where('ownerId', '==', uid), limit(40))),
      getDocs(query(collection(db, basePath, 'questions'), where('ownerId', '==', uid), limit(250))),
      getDocs(query(collection(db, basePath, 'progress'), where('ownerId', '==', uid), limit(800))),
      getDocs(
        query(
          collection(db, basePath, 'quizAttempts'),
          where('ownerId', '==', uid),
          orderBy('createdAt', 'desc'),
          limit(100),
        ),
      ),
    ]);

    const students: StudentProfile[] = studentsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          name: String(data.name || ''),
          gradeId: String(data.gradeId || 'grade-4p'),
          religion:
            data.religion === 'islam' || data.religion === 'christian'
              ? (data.religion as StudentReligion)
              : undefined,
          educationTrack:
            data.educationTrack === 'azhar' || data.educationTrack === 'general'
              ? data.educationTrack
              : undefined,
          note: typeof data.note === 'string' && data.note ? data.note : undefined,
          createdAt: toMillis(data.createdAt),
          updatedAt: toMillis(data.updatedAt),
        };
      })
      .sort((a, b) => a.createdAt - b.createdAt);

    const customGrades: GradeDefinition[] = gradesSnap.docs.map((d, idx) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        shortName: String(data.name || '').slice(0, 20),
        stageId: 'custom',
        stageLabel: String(data.stageLabel || 'صف مخصص'),
        yearLabel: String(data.yearLabel || '٢٠٢٦/٢٠٢٧'),
        description: String(data.description || 'صف دراسي مضاف يدوياً'),
        subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'religion', 'ict', 'skills'],
        isCustom: true,
        order: 100 + idx,
      };
    });

    const customQuestions: StudyQuestion[] = questionsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        gradeId: data.gradeId,
        subjectId: data.subjectId,
        term: data.term,
        unitTitle: data.unitTitle || undefined,
        type: data.type,
        difficulty: data.difficulty,
        prompt: data.prompt,
        options: Array.isArray(data.options) ? data.options : undefined,
        correctOptionIndex: typeof data.correctOptionIndex === 'number' ? data.correctOptionIndex : undefined,
        booleanAnswer: typeof data.booleanAnswer === 'boolean' ? data.booleanAnswer : undefined,
        answer: data.answer,
        explanation: data.explanation || undefined,
        hint: data.hint || undefined,
        isCustom: true,
        ownerId: data.ownerId,
        createdAt: toMillis(data.createdAt),
        updatedAt: toMillis(data.updatedAt),
      };
    });

    const progressMap: Record<string, QuestionProgress> = {};
    progressSnap.docs.forEach((d) => {
      const data = d.data();
      progressMap[d.id] = {
        ownerId: data.ownerId,
        questionId: data.questionId,
        studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
        gradeId: data.gradeId,
        subjectId: data.subjectId,
        bookmarked: Boolean(data.bookmarked),
        mastery: data.mastery as MasteryStatus,
        attemptsCount: Number(data.attemptsCount || 0),
        correctCount: Number(data.correctCount || 0),
        updatedAt: toMillis(data.updatedAt),
      };
    });

    const quizAttempts: QuizAttempt[] = attemptsSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: data.ownerId,
        studentId: typeof data.studentId === 'string' ? data.studentId : undefined,
        studentName: typeof data.studentName === 'string' ? data.studentName : undefined,
        examTitle: typeof data.examTitle === 'string' ? data.examTitle : undefined,
        examCategory: data.examCategory === 'midyear' || data.examCategory === 'custom' ? data.examCategory : undefined,
        gradeId: data.gradeId,
        subjectId: data.subjectId,
        term: data.term,
        totalQuestions: Number(data.totalQuestions || 0),
        correctAnswers: Number(data.correctAnswers || 0),
        scorePercent: Number(data.scorePercent || 0),
        createdAt: toMillis(data.createdAt),
      };
    });

    return { students, customGrades, customQuestions, progressMap, quizAttempts };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, basePath);
  }
}

export async function saveStudentProfile(
  uid: string,
  input: {
    name: string;
    gradeId: string;
    religion?: StudentReligion;
    educationTrack?: 'general' | 'azhar';
    note?: string;
  },
  existingId?: string,
): Promise<StudentProfile> {
  const studentId = existingId ? sanitizeId(existingId, VALIDATION.maxShortIdLen) : generateDocId('st');
  const path = `users/${uid}/students/${studentId}`;
  const name = clampStr(input.name, VALIDATION.studentNameMax);
  const gradeId = sanitizeId(input.gradeId, VALIDATION.maxShortIdLen);
  const religion: StudentReligion | undefined =
    input.religion === 'islam' || input.religion === 'christian' ? input.religion : undefined;
  const educationTrack: 'general' | 'azhar' | undefined =
    input.educationTrack === 'azhar' || input.educationTrack === 'general'
      ? input.educationTrack
      : undefined;
  const note = clampStr(input.note, VALIDATION.studentNoteMax);

  const payload: Record<string, unknown> = {
    name,
    gradeId,
    updatedAt: serverTimestamp(),
  };
  if (religion) payload.religion = religion;
  if (educationTrack) payload.educationTrack = educationTrack;
  if (note) payload.note = note;

  try {
    const ref = doc(db, 'users', uid, 'students', studentId);
    if (existingId) {
      if (!note) payload.note = deleteField();
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
    return {
      id: studentId,
      ownerId: uid,
      name,
      gradeId,
      religion,
      educationTrack,
      note: note || undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeStudentProfile(uid: string, studentId: string): Promise<void> {
  const cleanId = sanitizeId(studentId, VALIDATION.maxShortIdLen);
  const path = `users/${uid}/students/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'students', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCustomGrade(
  uid: string,
  input: { name: string; stageLabel: string; yearLabel: string; description?: string },
): Promise<GradeDefinition> {
  const gradeId = generateDocId('cg');
  const path = `users/${uid}/customGrades/${gradeId}`;
  const name = clampStr(input.name, VALIDATION.gradeNameMax);
  const stageLabel = clampStr(input.stageLabel, VALIDATION.stageLabelMax);
  const yearLabel = clampStr(input.yearLabel, VALIDATION.yearLabelMax);
  const description = clampStr(input.description, VALIDATION.gradeDescriptionMax);

  const payload: Record<string, unknown> = {
    ownerId: uid,
    name,
    stageLabel,
    yearLabel,
    createdAt: serverTimestamp(),
  };
  if (description) {
    payload.description = description;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'customGrades', gradeId), payload);
    return {
      id: gradeId,
      name,
      shortName: name.slice(0, 20),
      stageId: 'custom',
      stageLabel,
      yearLabel,
      description: description || 'صف دراسي مضاف يدوياً',
      subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'religion', 'ict', 'skills'],
      isCustom: true,
      order: 100,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeCustomGrade(uid: string, gradeId: string): Promise<void> {
  const cleanId = sanitizeId(gradeId, VALIDATION.maxIdLen);
  const path = `users/${uid}/customGrades/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customGrades', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCustomQuestion(
  uid: string,
  input: Omit<StudyQuestion, 'id' | 'isCustom' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
): Promise<StudyQuestion> {
  const qId = existingId ? sanitizeId(existingId, VALIDATION.maxIdLen) : generateDocId('cq');
  const path = `users/${uid}/questions/${qId}`;
  const gradeId = sanitizeId(input.gradeId, VALIDATION.maxShortIdLen);
  const subjectId = sanitizeId(input.subjectId, VALIDATION.maxShortIdLen);
  const prompt = clampStr(input.prompt, VALIDATION.promptMax);
  const answer = clampStr(input.answer, VALIDATION.answerMax);
  const explanation = clampStr(input.explanation, VALIDATION.explanationMax);
  const hint = clampStr(input.hint, VALIDATION.hintMax);
  const unitTitle = clampStr(input.unitTitle, VALIDATION.unitTitleMax);

  const payload: Record<string, unknown> = {
    gradeId,
    subjectId,
    term: input.term,
    type: input.type,
    difficulty: input.difficulty,
    prompt,
    answer,
    updatedAt: serverTimestamp(),
  };

  if (unitTitle) payload.unitTitle = unitTitle;
  if (explanation) payload.explanation = explanation;
  if (hint) payload.hint = hint;

  let cleanOptions: string[] | undefined;
  let cleanCorrectIdx: number | undefined;
  let cleanBool: boolean | undefined;

  if (input.type === 'mcq' && Array.isArray(input.options)) {
    cleanOptions = input.options
      .map((o) => clampStr(o, VALIDATION.optionMax))
      .filter((o) => o.length > 0)
      .slice(0, 4);
    if (cleanOptions.length >= 2) {
      cleanCorrectIdx = Math.min(Math.max(0, input.correctOptionIndex ?? 0), cleanOptions.length - 1);
      payload.options = cleanOptions;
      payload.correctOptionIndex = cleanCorrectIdx;
    }
  } else if (input.type === 'true_false') {
    cleanBool = Boolean(input.booleanAnswer);
    payload.booleanAnswer = cleanBool;
  }

  try {
    const ref = doc(db, 'users', uid, 'questions', qId);
    if (existingId) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }

    return {
      id: qId,
      gradeId,
      subjectId,
      term: input.term,
      unitTitle: unitTitle || undefined,
      type: input.type,
      difficulty: input.difficulty,
      prompt,
      options: cleanOptions,
      correctOptionIndex: cleanCorrectIdx,
      booleanAnswer: cleanBool,
      answer,
      explanation: explanation || undefined,
      hint: hint || undefined,
      isCustom: true,
      ownerId: uid,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeCustomQuestion(uid: string, questionId: string): Promise<void> {
  const cleanId = sanitizeId(questionId, VALIDATION.maxIdLen);
  const path = `users/${uid}/questions/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'questions', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertQuestionProgress(
  uid: string,
  progress: QuestionProgress,
  isNew: boolean,
): Promise<void> {
  const qId = sanitizeId(progress.questionId, 80);
  const studentId = progress.studentId ? sanitizeId(progress.studentId, 40) : undefined;
  const docKey = getProgressDocKey(qId, studentId);
  const path = `users/${uid}/progress/${docKey}`;
  const attemptsCount = Math.min(Math.max(0, Math.floor(progress.attemptsCount)), 100000);
  const correctCount = Math.min(Math.max(0, Math.floor(progress.correctCount)), attemptsCount);

  const ref = doc(db, 'users', uid, 'progress', docKey);
  try {
    const basePayload: Record<string, unknown> = {
      gradeId: sanitizeId(progress.gradeId, VALIDATION.maxShortIdLen),
      subjectId: sanitizeId(progress.subjectId, VALIDATION.maxShortIdLen),
      bookmarked: Boolean(progress.bookmarked),
      mastery: progress.mastery,
      attemptsCount,
      correctCount,
      updatedAt: serverTimestamp(),
    };
    if (studentId) {
      basePayload.studentId = studentId;
    }

    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        ownerId: uid,
        questionId: qId,
      });
    } else {
      await updateDoc(ref, basePayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function recordQuizAttempt(
  uid: string,
  input: {
    gradeId: string;
    subjectId: string;
    term: TermFilter;
    totalQuestions: number;
    correctAnswers: number;
    studentId?: string;
    studentName?: string;
    examTitle?: string;
    examCategory?: ExamCategory;
  },
): Promise<QuizAttempt> {
  const attemptId = generateDocId('qa');
  const path = `users/${uid}/quizAttempts/${attemptId}`;
  const totalQuestions = Math.min(Math.max(1, Math.floor(input.totalQuestions)), VALIDATION.maxQuizQuestions);
  const correctAnswers = Math.min(Math.max(0, Math.floor(input.correctAnswers)), totalQuestions);
  const scorePercent = Math.round((correctAnswers / totalQuestions) * 100);
  const gradeId = sanitizeId(input.gradeId, VALIDATION.maxShortIdLen);
  const subjectId = sanitizeId(input.subjectId, VALIDATION.maxShortIdLen);
  const studentId = input.studentId ? sanitizeId(input.studentId, VALIDATION.maxShortIdLen) : undefined;
  const studentName = input.studentName ? clampStr(input.studentName, VALIDATION.studentNameMax) : undefined;
  const examTitle = input.examTitle ? clampStr(input.examTitle, VALIDATION.examTitleMax) : undefined;

  const payload: Record<string, unknown> = {
    ownerId: uid,
    gradeId,
    subjectId,
    term: input.term,
    totalQuestions,
    correctAnswers,
    scorePercent,
    createdAt: serverTimestamp(),
  };
  if (studentId) payload.studentId = studentId;
  if (studentName) payload.studentName = studentName;
  if (examTitle) payload.examTitle = examTitle;
  if (input.examCategory) {
    payload.examCategory = input.examCategory === 'ministry' ? 'midyear' : input.examCategory;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'quizAttempts', attemptId), payload);
    return {
      id: attemptId,
      ownerId: uid,
      studentId,
      studentName,
      examTitle,
      examCategory: input.examCategory,
      gradeId,
      subjectId,
      term: input.term,
      totalQuestions,
      correctAnswers,
      scorePercent,
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
