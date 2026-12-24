export type TermFilter = 'all' | 'term1' | 'term2';
export type StudyTerm = 'term1' | 'term2';
export type QuestionType = 'mcq' | 'true_false' | 'qa';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type MasteryStatus = 'new' | 'review' | 'learning' | 'mastered';
export type StageId = 'lower_primary' | 'upper_primary' | 'preparatory' | 'custom';
export type ActiveView = 'home' | 'grades' | 'studybook' | 'bank' | 'exams' | 'progress';
export type StudyMode = 'qa' | 'flashcards' | 'quiz';
export type ExamCategory = 'custom' | 'midyear' | 'ministry';

export interface GradeDefinition {
  id: string;
  name: string;
  shortName: string;
  stageId: StageId;
  stageLabel: string;
  yearLabel: string;
  description: string;
  subjectIds: string[];
  isCustom?: boolean;
  order: number;
}

export interface SubjectDefinition {
  id: string;
  name: string;
  shortName: string;
  code: string;
  accentHex: string;
  softBgHex: string;
  textHex: string;
}

export type WrittenQuestionStyle = 'complete' | 'term' | 'explain' | 'solve' | 'correct';

export interface StudyQuestion {
  id: string;
  gradeId: string;
  subjectId: string;
  term: StudyTerm;
  unitTitle?: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  booleanAnswer?: boolean;
  answer: string;
  explanation?: string;
  hint?: string;
  writtenStyle?: WrittenQuestionStyle;
  acceptedAnswers?: string[];
  keywords?: string[];
  sourceStyle?: string;
  marks?: number;
  isCustom?: boolean;
  isMidyear?: boolean;
  ownerId?: string;
  createdAt?: string | number;
  updatedAt?: string | number;
}

export interface ExamPaperDefinition {
  id: string;
  title: string;
  subtitle: string;
  gradeId: string;
  subjectId: string; // 'all' for comprehensive multi-subject mid-year exam
  term: StudyTerm;
  category: ExamCategory;
  durationMinutes: number;
  totalMarks: number;
  questionIds?: string[]; // explicit curated question set when provided
  targetCount: number;
}

export type StudentReligion = 'islam' | 'christian';
export type EducationTrack = 'general' | 'azhar';

export interface StudentProfile {
  id: string;
  ownerId: string;
  name: string;
  gradeId: string;
  religion?: StudentReligion;
  educationTrack?: EducationTrack;
  note?: string;
  createdAt: number;
  updatedAt: number;
}

export interface QuestionProgress {
  ownerId: string;
  questionId: string;
  studentId?: string;
  gradeId: string;
  subjectId: string;
  bookmarked: boolean;
  mastery: MasteryStatus;
  attemptsCount: number;
  correctCount: number;
  updatedAt?: string | number;
}

export interface QuizAttempt {
  id: string;
  ownerId: string;
  studentId?: string;
  studentName?: string;
  examTitle?: string;
  examCategory?: ExamCategory;
  gradeId: string;
  subjectId: string;
  term: TermFilter;
  totalQuestions: number;
  correctAnswers: number;
  scorePercent: number;
  createdAt: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  selectedGradeId: string;
  selectedTerm: TermFilter;
  activeStudentId?: string;
}

/**
 * Validation constants synced verbatim with firebase-blueprint.json & firestore.rules.
 */
export const VALIDATION = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  maxIdLen: 128,
  maxShortIdLen: 64,
  displayNameMin: 1,
  displayNameMax: 80,
  studentNameMin: 1,
  studentNameMax: 60,
  studentNoteMax: 120,
  examTitleMax: 120,
  gradeNameMin: 2,
  gradeNameMax: 80,
  stageLabelMin: 2,
  stageLabelMax: 60,
  yearLabelMin: 4,
  yearLabelMax: 30,
  gradeDescriptionMax: 200,
  unitTitleMax: 100,
  promptMin: 4,
  promptMax: 500,
  optionMax: 200,
  answerMin: 1,
  answerMax: 1000,
  explanationMax: 800,
  hintMax: 300,
  maxQuizQuestions: 200,
} as const;

export function sanitizeId(raw: string, maxLen: number = VALIDATION.maxIdLen): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

export function generateDocId(prefix: string): string {
  const cleanPrefix = sanitizeId(prefix, 24);
  const rand = Math.random().toString(36).slice(2, 10);
  return `${cleanPrefix}_${Date.now().toString(36)}_${rand}`;
}

export function getProgressDocKey(questionId: string, studentId?: string): string {
  const cleanQ = sanitizeId(questionId, 80);
  if (!studentId) return cleanQ;
  const cleanS = sanitizeId(studentId, 40);
  return `${cleanS}__${cleanQ}`.slice(0, VALIDATION.maxIdLen);
}
