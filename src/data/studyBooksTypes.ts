import type { StudyTerm } from '../types';

export interface BookKeyPoint {
  title: string;
  body: string;
  highlight?: string;
}

export interface SolvedExampleStep {
  stepTitle: string;
  detail: string;
}

export interface SolvedExample {
  problem: string;
  given?: string;
  steps: SolvedExampleStep[];
  finalAnswer: string;
  tip?: string;
}

export interface BookExerciseItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  howSolvedSteps: string[];
}

export interface ExternalComparison {
  topic: string;
  leftTitle: string;
  leftText: string;
  rightTitle: string;
  rightText: string;
}

export interface ExamQaFlashcard {
  tag: 'علل' | 'بم تفسر' | 'ما النتائج' | 'ماذا يحدث لو' | 'تكة الامتحان' | 'قانون';
  question: string;
  answer: string;
}

export interface VocabBankItem {
  term: string;
  meaning: string;
  extra?: string;
}

export interface FillRuleChallenge {
  title: string;
  before: string;
  blankAnswer: string;
  after: string;
  options: string[];
}

export interface StudyBookLesson {
  id: string;
  gradeId: string;
  subjectId: string;
  term: StudyTerm;
  lessonNumber: number;
  title: string;
  subtitle: string;
  readingMinutes: number;
  storyIntro: string;
  keyPoints: BookKeyPoint[];
  rememberRule: string;
  workedExamples: SolvedExample[];
  exercises: BookExerciseItem[];
  comparisons?: ExternalComparison[];
  examQaBank?: ExamQaFlashcard[];
  vocabBank?: VocabBankItem[];
  fillRulePrompt?: FillRuleChallenge;
  isCustom?: boolean;
  isTermSummary?: boolean;
  unitCount?: number;
}
