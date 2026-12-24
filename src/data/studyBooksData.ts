import { PRIMARY_STUDY_BOOKS } from './studyBooksPrimary';
import { PREP_STUDY_BOOKS } from './studyBooksPrep';
import { SOCIAL_AND_EXTRA_STUDY_BOOKS } from './studyBooksSocialAndExtra';
import { TERM1_EXTRA_STUDY_BOOKS } from './studyBooksTerm1Extras';
import { enrichStudyBookWithExternalContent } from './studyBooksExternalPacks';
import type { StudyBookLesson } from './studyBooksTypes';

export type {
  BookExerciseItem,
  BookKeyPoint,
  ExamQaFlashcard,
  ExternalComparison,
  FillRuleChallenge,
  SolvedExample,
  SolvedExampleStep,
  StudyBookLesson,
  VocabBankItem,
} from './studyBooksTypes';

export const BUILT_IN_STUDY_BOOKS: StudyBookLesson[] = [
  ...PRIMARY_STUDY_BOOKS,
  ...PREP_STUDY_BOOKS,
  ...SOCIAL_AND_EXTRA_STUDY_BOOKS,
  ...TERM1_EXTRA_STUDY_BOOKS,
].map(enrichStudyBookWithExternalContent);

const CUSTOM_BOOKS_KEY = 'alidrisi_custom_study_books_v1';
const COMPLETED_BOOKS_PREFIX = 'alidrisi_studybook_done_v1_';

export function loadCustomStudyBooks(): StudyBookLesson[] {
  try {
    const raw = localStorage.getItem(CUSTOM_BOOKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is StudyBookLesson =>
        Boolean(b) &&
        typeof b === 'object' &&
        typeof b.id === 'string' &&
        typeof b.title === 'string' &&
        Array.isArray(b.keyPoints),
    );
  } catch {
    return [];
  }
}

export function saveCustomStudyBooks(books: StudyBookLesson[]): void {
  try {
    localStorage.setItem(CUSTOM_BOOKS_KEY, JSON.stringify(books));
  } catch {
    // ignore quota errors
  }
}

export function loadCompletedStudyBookIds(studentId?: string): string[] {
  try {
    const key = `${COMPLETED_BOOKS_PREFIX}${studentId || 'guest'}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function markStudyBookCompleted(bookId: string, studentId?: string): {
  completedIds: string[];
  newlyCompleted: boolean;
} {
  const existing = loadCompletedStudyBookIds(studentId);
  if (existing.includes(bookId)) {
    return { completedIds: existing, newlyCompleted: false };
  }
  const next = [...existing, bookId];
  try {
    const key = `${COMPLETED_BOOKS_PREFIX}${studentId || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // ignore
  }
  return { completedIds: next, newlyCompleted: true };
}
