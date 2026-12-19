import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, TYPE_LABELS } from '../data/grades';
import {
  type DifficultyLevel,
  type GradeDefinition,
  type QuestionType,
  type StudyQuestion,
  type StudyTerm,
  VALIDATION,
  sanitizeId,
} from '../types';

export const OFFLINE_SNAPSHOT_KEY = 'mishkah_offline_snapshot_v1';

export interface OfflineSnapshotMeta {
  count: number;
  gradeCount: number;
  savedAt: number;
  sizeKB: number;
}

export function saveOfflineSnapshot(
  grades: GradeDefinition[],
  questions: StudyQuestion[],
): OfflineSnapshotMeta {
  const payload = {
    version: 1,
    year: ACADEMIC_YEAR,
    savedAt: Date.now(),
    grades,
    questions,
  };
  const serialized = JSON.stringify(payload);
  try {
    localStorage.setItem(OFFLINE_SNAPSHOT_KEY, serialized);
  } catch {
    // Fallback if storage is tight: store metadata + compact questions
    const compact = JSON.stringify({ version: 1, savedAt: Date.now(), count: questions.length });
    localStorage.setItem(OFFLINE_SNAPSHOT_KEY, compact);
  }
  const sizeKB = Math.max(1, Math.round((new Blob([serialized]).size) / 1024));
  return {
    count: questions.length,
    gradeCount: grades.length,
    savedAt: payload.savedAt,
    sizeKB,
  };
}

export function getOfflineSnapshotMeta(): OfflineSnapshotMeta | null {
  try {
    const raw = localStorage.getItem(OFFLINE_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      savedAt?: number;
      grades?: unknown[];
      questions?: unknown[];
      count?: number;
    };
    const count = Array.isArray(parsed.questions) ? parsed.questions.length : Number(parsed.count || 0);
    const gradeCount = Array.isArray(parsed.grades) ? parsed.grades.length : 9;
    return {
      count,
      gradeCount,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      sizeKB: Math.max(1, Math.round(new Blob([raw]).size / 1024)),
    };
  } catch {
    return null;
  }
}

function triggerBlobDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportQuestionsAsJSON(
  questions: StudyQuestion[],
  grades: GradeDefinition[],
  fileLabel: string,
): void {
  const data = {
    app: 'سؤال وجواب - الإدريسي — بنك الأسئلة للمنهج المصري',
    academicYear: ACADEMIC_YEAR,
    exportedAt: new Date().toISOString(),
    grades: grades.map((g) => ({
      id: g.id,
      name: g.name,
      stageLabel: g.stageLabel,
      yearLabel: g.yearLabel,
    })),
    questions: questions.map((q) => ({
      gradeId: q.gradeId,
      subjectId: q.subjectId,
      term: q.term,
      unitTitle: q.unitTitle,
      type: q.type,
      difficulty: q.difficulty,
      prompt: q.prompt,
      options: q.options,
      correctOptionIndex: q.correctOptionIndex,
      booleanAnswer: q.booleanAnswer,
      answer: q.answer,
      explanation: q.explanation,
      hint: q.hint,
    })),
  };
  triggerBlobDownload(
    JSON.stringify(data, null, 2),
    'application/json;charset=utf-8',
    `mishkah-${fileLabel}-2026-2027.json`,
  );
}

function csvCell(value: string | undefined): string {
  const safe = (value ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${safe}"`;
}

export function exportQuestionsAsCSV(
  questions: StudyQuestion[],
  grades: GradeDefinition[],
  fileLabel: string,
): void {
  const gradeMap = Object.fromEntries(grades.map((g) => [g.id, g.name]));
  const headers = [
    'الصف الدراسي',
    'المادة',
    'الفصل الدراسي',
    'الوحدة',
    'نوع السؤال',
    'السؤال',
    'الخيارات',
    'الإجابة النموذجية',
    'الشرح',
  ];
  const rows = questions.map((q) => [
    csvCell(gradeMap[q.gradeId] || q.gradeId),
    csvCell(SUBJECT_MAP[q.subjectId]?.name || q.subjectId),
    csvCell(TERM_LABELS[q.term]),
    csvCell(q.unitTitle),
    csvCell(TYPE_LABELS[q.type]),
    csvCell(q.prompt),
    csvCell(q.options ? q.options.join(' | ') : ''),
    csvCell(q.answer),
    csvCell(q.explanation),
  ]);

  // UTF-8 BOM ensures Excel renders Arabic letters properly
  const csv = '\uFEFF' + [headers.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerBlobDownload(csv, 'text/csv;charset=utf-8', `mishkah-${fileLabel}-2026-2027.csv`);
}

export type ImportedQuestionInput = Omit<
  StudyQuestion,
  'id' | 'isCustom' | 'ownerId' | 'createdAt' | 'updatedAt'
>;

export function parseImportedQuestionsJSON(
  rawText: string,
  validGradeIds: Set<string>,
  fallbackGradeId: string,
): ImportedQuestionInput[] {
  const parsed = JSON.parse(rawText) as { questions?: unknown[] } | unknown[];
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.questions)
      ? parsed.questions
      : [];

  const result: ImportedQuestionInput[] = [];
  for (const item of list.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const prompt = String(obj.prompt ?? '').trim().slice(0, VALIDATION.promptMax);
    const answer = String(obj.answer ?? '').trim().slice(0, VALIDATION.answerMax);
    if (prompt.length < VALIDATION.promptMin || answer.length < VALIDATION.answerMin) continue;

    const rawType = String(obj.type ?? 'qa');
    const type: QuestionType =
      rawType === 'mcq' || rawType === 'true_false' || rawType === 'qa' ? rawType : 'qa';
    const rawTerm = String(obj.term ?? 'term1');
    const term: StudyTerm = rawTerm === 'term2' ? 'term2' : 'term1';
    const rawDiff = String(obj.difficulty ?? 'medium');
    const difficulty: DifficultyLevel =
      rawDiff === 'easy' || rawDiff === 'hard' ? rawDiff : 'medium';

    const rawGrade = sanitizeId(String(obj.gradeId ?? fallbackGradeId), VALIDATION.maxShortIdLen);
    const gradeId = validGradeIds.has(rawGrade) ? rawGrade : fallbackGradeId;
    const rawSub = sanitizeId(String(obj.subjectId ?? 'arabic'), VALIDATION.maxShortIdLen);
    const subjectId = SUBJECT_MAP[rawSub] ? rawSub : 'arabic';

    let options: string[] | undefined;
    let correctOptionIndex: number | undefined;
    let booleanAnswer: boolean | undefined;

    if (type === 'mcq') {
      const cleaned = Array.isArray(obj.options)
        ? obj.options
            .map((o) => String(o ?? '').trim().slice(0, VALIDATION.optionMax))
            .filter((o) => o.length > 0)
            .slice(0, 4)
        : [];
      if (cleaned.length < 2) continue;
      options = cleaned;
      const rawIdx = Number(obj.correctOptionIndex ?? 0);
      correctOptionIndex = Number.isInteger(rawIdx)
        ? Math.min(Math.max(0, rawIdx), cleaned.length - 1)
        : 0;
    } else if (type === 'true_false') {
      booleanAnswer = Boolean(obj.booleanAnswer);
    }

    result.push({
      gradeId,
      subjectId,
      term,
      unitTitle: obj.unitTitle ? String(obj.unitTitle).trim().slice(0, VALIDATION.unitTitleMax) : undefined,
      type,
      difficulty,
      prompt,
      options,
      correctOptionIndex,
      booleanAnswer,
      answer,
      explanation: obj.explanation
        ? String(obj.explanation).trim().slice(0, VALIDATION.explanationMax)
        : undefined,
      hint: obj.hint ? String(obj.hint).trim().slice(0, VALIDATION.hintMax) : undefined,
    });
  }

  return result;
}
