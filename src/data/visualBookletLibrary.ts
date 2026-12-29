import { SUBJECT_MAP, TERM_LABELS } from './grades';
import type { StudyBookLesson } from './studyBooksTypes';
import { VISUAL_BOOKLETS_AR_MATH } from './visualBookletLibraryPart1';
import { VISUAL_BOOKLETS_OTHER_SUBJECTS } from './visualBookletLibraryPart2';
import { VISUAL_BOOKLETS_EXAM_EXPANSION } from './visualBookletLibraryPart3';
import type {
  VisualBooklet,
  VisualBreakdownRow,
  VisualQuickQuizItem,
  VisualSheetPage,
  VisualStageId,
  VisualTone,
} from './visualBookletTypes';

export const CURATED_VISUAL_BOOKLETS: VisualBooklet[] = [
  ...VISUAL_BOOKLETS_EXAM_EXPANSION,
  ...VISUAL_BOOKLETS_AR_MATH,
  ...VISUAL_BOOKLETS_OTHER_SUBJECTS,
];

const SUBJECT_BANNER_TONE: Record<string, VisualTone> = {
  arabic: 'teal',
  math: 'blue',
  english: 'purple',
  science: 'emerald',
  discover: 'emerald',
  social: 'gold',
  religion: 'teal',
  christian_religion: 'purple',
  ict: 'blue',
  skills: 'orange',
  quran: 'emerald',
  sira: 'emerald',
  fiqh: 'teal',
  usul_din: 'teal',
  arabic_azhar: 'teal',
};

const ROW_TONES: VisualTone[] = ['teal', 'orange', 'blue', 'red', 'purple', 'emerald'];

export function getStageForGrade(gradeId: string): VisualStageId {
  if (gradeId === 'grade-1p' || gradeId === 'grade-2p' || gradeId === 'grade-3p') {
    return 'lower_primary';
  }
  if (gradeId === 'grade-4p' || gradeId === 'grade-5p' || gradeId === 'grade-6p') {
    return 'upper_primary';
  }
  return 'preparatory';
}

function getToneForSubject(subjectId: string): VisualTone {
  return SUBJECT_BANNER_TONE[subjectId] || 'teal';
}

/**
 * Finds the best curated visual booklet strictly matching this lesson's grade & subject.
 */
export function findCuratedVisualBookletForLesson(
  lesson: StudyBookLesson,
): VisualBooklet | null {
  const haystack = `${lesson.title} ${lesson.subtitle} ${lesson.keyPoints.map((k) => k.title).join(' ')}`.toLowerCase();

  // First try exact grade match + keyword match
  for (const vb of CURATED_VISUAL_BOOKLETS) {
    if (vb.subjectId !== lesson.subjectId) continue;
    const gradeMatch = !vb.gradeIds || vb.gradeIds.includes(lesson.gradeId);
    if (!gradeMatch) continue;
    const kwHit = vb.matchKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
    if (kwHit) return vb;
  }
  return null;
}

/**
 * Converts ANY textbook lesson (`StudyBookLesson`) into a gorgeous multi-page visual infographic booklet
 * matching the warm cream / teal / orange poster style.
 */
export function buildVisualBookletFromLesson(lesson: StudyBookLesson): VisualBooklet {
  const bannerTone = getToneForSubject(lesson.subjectId);
  const subjectName = SUBJECT_MAP[lesson.subjectId]?.name || 'مادة دراسية';
  const stageId = getStageForGrade(lesson.gradeId);

  const kp = lesson.keyPoints || [];
  const firstCmp = lesson.comparisons?.[0];

  // Page 1: Branching comparison (from `comparisons` if available, else first 2 key points) + breakdown rows
  let branches: VisualSheetPage['branches'];
  if (firstCmp) {
    branches = [
      {
        title: firstCmp.leftTitle,
        tone: bannerTone === 'orange' ? 'teal' : bannerTone,
        definition: firstCmp.leftText.slice(0, 110),
        pills: kp
          .slice(0, 2)
          .map((p) => ({
            text: p.highlight || p.title,
            explain: p.body,
          })),
      },
      {
        title: firstCmp.rightTitle,
        tone: 'orange',
        definition: firstCmp.rightText.slice(0, 110),
        pills: kp
          .slice(2, 4)
          .map((p) => ({
            text: p.highlight || p.title,
            explain: p.body,
          })),
        nextHint: lesson.exercises.length > 0 ? 'تدرّب في الصفحة التالية ←' : undefined,
      },
    ];
  } else if (kp.length >= 2) {
    branches = [
      {
        title: kp[0].title,
        tone: bannerTone === 'orange' ? 'teal' : bannerTone,
        definition: kp[0].body.slice(0, 130),
        pills: kp[0].highlight
          ? [{ text: kp[0].highlight, explain: kp[0].body }]
          : [{ text: 'فكرة أساسية', explain: kp[0].body }],
      },
      {
        title: kp[1].title,
        tone: 'orange',
        definition: kp[1].body.slice(0, 130),
        pills: kp[1].highlight
          ? [{ text: kp[1].highlight, explain: kp[1].body }]
          : [{ text: 'نقطة مهمة', explain: kp[1].body }],
        nextHint: lesson.exercises.length > 0 ? 'تدرّب في الصفحة التالية ←' : undefined,
      },
    ];
  }

  const remainingPoints = kp.slice(branches ? 2 : 0, 6);
  const breakdownRows: VisualBreakdownRow[] = remainingPoints.map((point, idx) => ({
    label: point.title.length > 22 ? `${point.title.slice(0, 20)}…` : point.title,
    tone: ROW_TONES[idx % ROW_TONES.length],
    items: [
      {
        text: point.highlight || point.body.slice(0, 68),
        explain: point.body,
      },
    ],
  }));

  const pages: VisualSheetPage[] = [
    {
      pageNumber: 1,
      bannerTitle: lesson.title,
      bannerSubtitle: `${subjectName} · ${TERM_LABELS[lesson.term]}`,
      bannerTone,
      branches,
      breakdownTitle: breakdownRows.length > 0 ? 'أهم النقاط والمفاهيم في الدرس' : undefined,
      breakdownRows: breakdownRows.length > 0 ? breakdownRows : undefined,
      goldenRule: lesson.rememberRule
        ? {
            title: 'القاعدة الذهبية للدرس',
            body: lesson.rememberRule,
          }
        : undefined,
    },
  ];

  // Page 2: Vocabulary / Exam QA + Quick Quiz if available
  const quickQuiz: VisualQuickQuizItem[] = (lesson.exercises || []).slice(0, 3).map((ex) => ({
    prompt: ex.prompt,
    options: ex.options.slice(0, 4),
    correctIndex: ex.correctIndex,
    explanation: ex.howSolvedSteps[0] || 'إجابة صحيحة وفق قاعدة الدرس.',
  }));

  const extraRows: VisualBreakdownRow[] = [];
  if (lesson.vocabBank && lesson.vocabBank.length > 0) {
    lesson.vocabBank.slice(0, 4).forEach((v, idx) => {
      extraRows.push({
        label: v.term,
        tone: ROW_TONES[idx % ROW_TONES.length],
        items: [{ text: v.meaning, explain: v.extra || v.meaning }],
      });
    });
  } else if (lesson.examQaBank && lesson.examQaBank.length > 0) {
    lesson.examQaBank.slice(0, 4).forEach((qa, idx) => {
      extraRows.push({
        label: qa.tag,
        tone: ROW_TONES[idx % ROW_TONES.length],
        items: [{ text: qa.question, explain: qa.answer }],
      });
    });
  }

  if (extraRows.length > 0 || quickQuiz.length > 0) {
    pages.push({
      pageNumber: 2,
      bannerTitle: extraRows.length > 0 ? 'مفردات وتكات الامتحان' : 'اختبر فهمك للدرس',
      bannerSubtitle: lesson.title,
      bannerTone: bannerTone === 'teal' ? 'orange' : 'teal',
      breakdownTitle: extraRows.length > 0 ? 'ملخص سريع قبل الاختبار (اضغط لقراءة الإجابة)' : undefined,
      breakdownRows: extraRows.length > 0 ? extraRows : undefined,
      quickQuiz: quickQuiz.length > 0 ? quickQuiz : undefined,
    });
  }

  return {
    id: `auto-vb-${lesson.id}`,
    title: lesson.title,
    subtitle: `${subjectName} · ${TERM_LABELS[lesson.term]}`,
    subjectId: lesson.subjectId,
    stageIds: [stageId],
    gradeIds: [lesson.gradeId],
    term: lesson.term,
    matchKeywords: [],
    pages,
    isGenerated: true,
  };
}

/**
 * Resolves the exact visual booklet to show inside an open StudyBookLesson.
 */
export function resolveVisualBookletForLesson(lesson: StudyBookLesson): VisualBooklet {
  return findCuratedVisualBookletForLesson(lesson) || buildVisualBookletFromLesson(lesson);
}

/**
 * Returns a complete grade-specific shelf of visual booklets:
 * 1) Curated poster booklets belonging to THIS EXACT grade (never mixing other grades!).
 * 2) Auto-generated visual booklets for EVERY textbook lesson in this grade that isn't already covered by a curated poster.
 */
export function getVisualBookletsForGrade(
  gradeId: string,
  allStudyBooks: StudyBookLesson[],
  subjectFilter: string = 'all',
  termFilter: 'all' | 'term1' | 'term2' = 'all',
): VisualBooklet[] {
  const curated = CURATED_VISUAL_BOOKLETS.filter((vb) => {
    const matchesGrade = !vb.gradeIds || vb.gradeIds.includes(gradeId);
    const matchesSubj = subjectFilter === 'all' || vb.subjectId === subjectFilter;
    const matchesTerm = termFilter === 'all' || vb.term === 'all' || vb.term === termFilter;
    return matchesGrade && matchesSubj && matchesTerm;
  });

  const gradeLessons = allStudyBooks.filter((lesson) => {
    const matchesGrade = lesson.gradeId === gradeId;
    const matchesSubj = subjectFilter === 'all' || lesson.subjectId === subjectFilter;
    const matchesTerm = termFilter === 'all' || lesson.term === termFilter;
    return matchesGrade && matchesSubj && matchesTerm;
  });

  const usedCuratedIds = new Set<string>();
  const autoList: VisualBooklet[] = [];

  for (const lesson of gradeLessons) {
    const hit = findCuratedVisualBookletForLesson(lesson);
    if (hit) {
      usedCuratedIds.add(hit.id);
      continue;
    }
    autoList.push(buildVisualBookletFromLesson(lesson));
  }

  return [...curated, ...autoList];
}
