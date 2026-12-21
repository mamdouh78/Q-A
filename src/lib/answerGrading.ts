import type { StudyQuestion } from '../types';

export type ExamAnswerValue = number | boolean | string;
export type WrittenGradeStatus = 'empty' | 'correct' | 'partial' | 'wrong';

export interface WrittenGradeResult {
  status: WrittenGradeStatus;
  matchNote?: string;
}

const ARABIC_DIGIT_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

const STOP_WORDS = new Set([
  'في', 'من', 'الي', 'إلي', 'على', 'علي', 'عن', 'مع', 'او', 'أو', 'ثم', 'ان', 'أن',
  'لأن', 'لان', 'هي', 'هو', 'هم', 'التي', 'الذي', 'الذين', 'هذا', 'هذه', 'تلك', 'ذلك',
  'كل', 'بعض', 'عند', 'بين', 'حيث', 'كما', 'لكن', 'وقد', 'فان', 'فإن', 'كان', 'تكون',
  'يكون', 'the', 'is', 'are', 'a', 'an', 'of', 'to', 'in', 'and', 'for', 'it', 'that',
]);

export function normalizeAnswerText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => ARABIC_DIGIT_MAP[d] ?? d)
    // Remove Arabic tashkeel / diacritics
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    // Normalize hamzas & letters
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    // Remove punctuation & brackets
    .replace(/[«»"'`()[\]{}.,،؛;:؟?!_—–\-/\\|+*=]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripLeadingAl(word: string): string {
  if (word.length > 3 && word.startsWith('ال')) {
    return word.slice(2);
  }
  return word;
}

function stripParenthetical(text: string): string {
  return text.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
}

function extractCoreTokens(text: string): string[] {
  const norm = normalizeAnswerText(stripParenthetical(text));
  return norm
    .split(' ')
    .map((w) => stripLeadingAl(w))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function matchesSingleCandidate(userNorm: string, candidateRaw: string): boolean {
  const candNorm = normalizeAnswerText(candidateRaw);
  if (!candNorm) return false;
  if (userNorm === candNorm) return true;

  // Compare without leading "ال" for concise 1-2 word answers
  const userNoAl = userNorm.split(' ').map(stripLeadingAl).join(' ');
  const candNoAl = candNorm.split(' ').map(stripLeadingAl).join(' ');
  if (userNoAl === candNoAl) return true;

  // Allow numeric exact equivalence (e.g., "20 سم" vs "20")
  if (/^\d+(\.\d+)?$/.test(candNorm) && userNorm.startsWith(`${candNorm} `)) return true;
  if (/^\d+(\.\d+)?$/.test(userNoAl) && candNoAl.startsWith(`${userNoAl} `)) return true;

  return false;
}

export function gradeWrittenAnswer(q: StudyQuestion, rawInput: string | undefined): WrittenGradeResult {
  const trimmed = (rawInput ?? '').trim();
  if (!trimmed) return { status: 'empty' };

  const userNorm = normalizeAnswerText(trimmed);
  if (!userNorm) return { status: 'empty' };

  // 1) Exact match against explicit acceptedAnswers or main answer (full & without parentheses)
  const candidates: string[] = [
    ...(q.acceptedAnswers ?? []),
    q.answer,
    stripParenthetical(q.answer),
  ];

  for (const cand of candidates) {
    if (matchesSingleCandidate(userNorm, cand)) {
      return { status: 'correct', matchNote: 'مطابقة نموذجية للإجابة الصحيحة.' };
    }
  }

  // 2) Short answers contained cleanly in a concise model answer or vice versa
  const userTokens = new Set(extractCoreTokens(trimmed));
  if (q.keywords && q.keywords.length > 0) {
    const matched = q.keywords.filter((kw) => {
      const kwNorm = normalizeAnswerText(kw);
      const kwNoAl = kwNorm.split(' ').map(stripLeadingAl).join(' ');
      if (userNorm.includes(kwNorm)) return true;
      if (userNorm.split(' ').map(stripLeadingAl).join(' ').includes(kwNoAl)) return true;
      return false;
    });
    const ratio = matched.length / q.keywords.length;
    if (ratio >= 0.65) {
      return { status: 'correct', matchNote: 'إجابة صحيحة تتضمن العناصر الأساسية المطلوبة.' };
    }
    if (ratio >= 0.34) {
      return { status: 'partial', matchNote: 'إجابة جزئية — قارنها بالإجابة النموذجية للتأكد.' };
    }
    return { status: 'wrong', matchNote: 'راجع الإجابة النموذجية بالأسفل.' };
  }

  // 3) Fallback keyword overlap against core tokens of q.answer
  const answerTokens = extractCoreTokens(q.answer);
  if (answerTokens.length > 0 && userTokens.size > 0) {
    const hitCount = answerTokens.filter((t) => userTokens.has(t)).length;
    const ratio = hitCount / answerTokens.length;
    if (ratio >= 0.7) {
      return { status: 'correct', matchNote: 'إجابة صحيحة قريبة جداً من النموذج الرسمي.' };
    }
    if (ratio >= 0.35) {
      return { status: 'partial', matchNote: 'تحتوي على جزء من الإجابة — يمكنك اعتمادها أو تصحيحها.' };
    }
  }

  return { status: 'wrong', matchNote: 'راجع الإجابة النموذجية بالأسفل.' };
}

export function isAnswerProvided(value: ExamAnswerValue | undefined): boolean {
  if (value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

export function evaluateExamAnswer(
  q: StudyQuestion,
  value: ExamAnswerValue | undefined,
  selfOverrides?: Record<string, boolean>,
): { isCorrect: boolean; writtenStatus?: WrittenGradeStatus; matchNote?: string } {
  if (!isAnswerProvided(value)) {
    return { isCorrect: false, writtenStatus: q.type === 'qa' ? 'empty' : undefined };
  }

  if (q.type === 'mcq' && typeof value === 'number') {
    return { isCorrect: value === q.correctOptionIndex };
  }

  if (q.type === 'true_false' && typeof value === 'boolean') {
    return { isCorrect: value === q.booleanAnswer };
  }

  if (q.type === 'qa' && typeof value === 'string') {
    const graded = gradeWrittenAnswer(q, value);
    if (selfOverrides && q.id in selfOverrides) {
      return {
        isCorrect: selfOverrides[q.id],
        writtenStatus: selfOverrides[q.id] ? 'correct' : 'wrong',
        matchNote: selfOverrides[q.id] ? 'اعتُمدت إجابة صحيحة بمراجعة الطالب/ولي الأمر.' : 'صُنّفت كإجابة تحتاج مراجعة.',
      };
    }
    return {
      isCorrect: graded.status === 'correct',
      writtenStatus: graded.status,
      matchNote: graded.matchNote,
    };
  }

  return { isCorrect: false };
}

export function formatUserAnswer(q: StudyQuestion, value: ExamAnswerValue | undefined): string {
  if (!isAnswerProvided(value)) return 'لم تتم الإجابة';
  if (q.type === 'mcq' && typeof value === 'number') {
    return q.options?.[value] || '—';
  }
  if (q.type === 'true_false' && typeof value === 'boolean') {
    return value ? 'صح (✓)' : 'خطأ (✗)';
  }
  if (typeof value === 'string') {
    return value.trim();
  }
  return '—';
}

export const WRITTEN_STYLE_LABELS: Record<NonNullable<StudyQuestion['writtenStyle']>, string> = {
  complete: 'أكمل العبارة',
  term: 'اكتب المصطلح',
  correct: 'صوّب الخطأ',
  explain: 'علّل / بم تفسّر',
  solve: 'احسب / أجب',
};

export const ARABIC_OPTION_LETTERS = ['أ', 'ب', 'ج', 'د'];
export const ENGLISH_OPTION_LETTERS = ['A', 'B', 'C', 'D'];
