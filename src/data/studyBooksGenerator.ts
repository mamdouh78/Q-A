import { SUBJECT_MAP, TERM_LABELS, toArabicDigits } from './grades';
import { enrichStudyBookWithExternalContent } from './studyBooksExternalPacks';
import type {
  BookExerciseItem,
  BookKeyPoint,
  ExamQaFlashcard,
  SolvedExample,
  StudyBookLesson,
} from './studyBooksTypes';
import type { GradeDefinition, StudyQuestion, StudyTerm } from '../types';

function detectExamQaTag(prompt: string, subjectId: string): ExamQaFlashcard['tag'] {
  if (/بم تفسر/.test(prompt)) return 'بم تفسر';
  if (/ما النتائج/.test(prompt)) return 'ما النتائج';
  if (/ماذا يحدث/.test(prompt)) return 'ماذا يحدث لو';
  if (/علل|لماذا/.test(prompt)) return 'علل';
  if (subjectId === 'math' || /قانون|محيط|مساحة|نظرية|قاعدة/.test(prompt)) return 'قانون';
  return 'تكة الامتحان';
}

function extractExamQaFromQuestions(
  pool: StudyQuestion[],
  subjectId: string,
  limit = 5,
): ExamQaFlashcard[] {
  const ranked = [...pool].sort((a, b) => {
    const score = (q: StudyQuestion) =>
      (/علل|بم تفسر|ما النتائج|ماذا يحدث|ما المقصود/.test(q.prompt) ? 4 : 0) +
      (q.type === 'qa' ? 2 : 0) +
      (q.explanation ? 1 : 0);
    return score(b) - score(a);
  });

  const result: ExamQaFlashcard[] = [];
  const seen = new Set<string>();
  for (const q of ranked) {
    if (result.length >= limit) break;
    const key = q.prompt.trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);

    const ans =
      q.type === 'mcq' && q.options && typeof q.correctOptionIndex === 'number'
        ? q.options[q.correctOptionIndex] || q.answer
        : q.answer;
    const fullAnswer = q.explanation && q.explanation !== ans ? `${ans} — ${q.explanation}` : ans;
    if (!fullAnswer) continue;

    result.push({
      tag: detectExamQaTag(q.prompt, subjectId),
      question: q.prompt,
      answer: fullAnswer,
    });
  }
  return result;
}

function cleanUnitName(raw?: string): string {
  const base = (raw || '').trim();
  if (!base) return '';
  return base
    .replace(/^(ليلة الامتحان\s*[—–-]\s*|Exam Night\s*[—–-]\s*|مراجعة ليلة الامتحان\s*[—–-]\s*|مراجعة\s*[—–-]\s*)/i, '')
    .trim();
}

function normalizeMatchKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\u0621-\u064Aa-z0-9]+/g, ' ')
    .trim();
}

function questionToExercise(
  q: StudyQuestion,
  fallbackPool: StudyQuestion[],
  idPrefix: string,
): BookExerciseItem | null {
  const howSolvedSteps: string[] = [];
  if (q.explanation) howSolvedSteps.push(q.explanation);
  if (q.hint) howSolvedSteps.push(`تلميح: ${q.hint}`);
  if (howSolvedSteps.length === 0 && q.answer) {
    howSolvedSteps.push(`الإجابة الصحيحة هي: ${q.answer}`);
  }

  if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length >= 2) {
    const idx = typeof q.correctOptionIndex === 'number' ? q.correctOptionIndex : 0;
    return {
      id: `${idPrefix}-${q.id}`,
      prompt: q.prompt,
      options: q.options.slice(0, 4),
      correctIndex: Math.min(Math.max(0, idx), Math.min(3, q.options.length - 1)),
      howSolvedSteps,
    };
  }

  if (q.type === 'true_false') {
    const isTrue = q.booleanAnswer !== false;
    return {
      id: `${idPrefix}-${q.id}`,
      prompt: `صح أم خطأ: ${q.prompt}`,
      options: ['صح ✓', 'خطأ ✗'],
      correctIndex: isTrue ? 0 : 1,
      howSolvedSteps,
    };
  }

  const cleanAns = (q.answer || '').trim();
  if (!cleanAns) return null;
  const distractors = fallbackPool
    .filter((other) => other.id !== q.id && other.answer && other.answer.trim() !== cleanAns)
    .map((other) => other.answer.trim())
    .filter((val, idx, arr) => arr.indexOf(val) === idx && val.length <= 95)
    .slice(0, 3);

  if (cleanAns.length > 95 || distractors.length < 2) {
    return null;
  }

  const combined = [cleanAns, ...distractors];
  const shift = q.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % combined.length;
  const rotated = [...combined.slice(shift), ...combined.slice(0, shift)];
  const correctIndex = rotated.indexOf(cleanAns);

  return {
    id: `${idPrefix}-${q.id}`,
    prompt: q.prompt,
    options: rotated,
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
    howSolvedSteps,
  };
}

function questionToWorkedExample(q: StudyQuestion): SolvedExample {
  const answerText =
    q.type === 'mcq' && q.options && typeof q.correctOptionIndex === 'number'
      ? q.options[q.correctOptionIndex] || q.answer
      : q.type === 'true_false'
        ? q.booleanAnswer
          ? 'صح ✓'
          : 'خطأ ✗'
        : q.answer;

  return {
    problem: q.prompt,
    given: q.unitTitle ? `الدرس: ${cleanUnitName(q.unitTitle)}` : undefined,
    steps: [
      {
        stepTitle: 'الخطوة ١: فهم الفكرة والقاعدة',
        detail: q.hint || q.explanation || 'نقرأ السؤال بدقة ونربطه بقاعدة الدرس.',
      },
      {
        stepTitle: 'الخطوة ٢: استنتاج الحل الصحيح',
        detail: q.explanation || q.answer,
      },
    ],
    finalAnswer: answerText,
    tip: q.hint,
  };
}

/**
 * Synthesizes:
 * 1) Comprehensive Term 1 & Term 2 Summary Books covering ALL units (up to 16 sections)
 * 2) Dedicated «مراجعة ليلة امتحان الترم الأول وأهم النقاط» Key-Points books for every subject
 * 3) Extra Lesson Books for every distinct curriculum unit not covered by hand-crafted flagship books
 */
export function buildGeneratedStudyBooks(
  grades: GradeDefinition[],
  questions: StudyQuestion[],
  handCraftedBooks: StudyBookLesson[],
): StudyBookLesson[] {
  const termSummaries: StudyBookLesson[] = [];
  const extraUnitBooks: StudyBookLesson[] = [];

  const handCraftedIndex = new Map<string, string[]>();
  const hasHandTerm1Rev = new Set<string>();
  for (const b of handCraftedBooks) {
    const key = `${b.gradeId}|${b.subjectId}`;
    const list = handCraftedIndex.get(key) || [];
    list.push(normalizeMatchKey(`${b.title} ${b.subtitle}`));
    handCraftedIndex.set(key, list);
    if (b.isTermSummary && b.term === 'term1') {
      hasHandTerm1Rev.add(key);
    }
  }

  for (const grade of grades) {
    const allowedSubjects = new Set(grade.subjectIds);
    const gradeQuestions = questions.filter(
      (q) => q.gradeId === grade.id && allowedSubjects.has(q.subjectId),
    );

    for (const subjectId of grade.subjectIds) {
      const subject = SUBJECT_MAP[subjectId];
      const subjectName = subject?.name || subjectId;
      const subjectQuestions = gradeQuestions.filter((q) => q.subjectId === subjectId);
      if (subjectQuestions.length === 0) continue;

      for (const term of ['term1', 'term2'] as StudyTerm[]) {
        const termQuestions = subjectQuestions.filter((q) => q.term === term);
        if (termQuestions.length === 0) continue;

        const unitBuckets = new Map<string, StudyQuestion[]>();
        for (const q of termQuestions) {
          const unit = cleanUnitName(q.unitTitle) || 'موضوعات وأساسيات المنهج';
          const arr = unitBuckets.get(unit) || [];
          arr.push(q);
          unitBuckets.set(unit, arr);
        }

        const unitEntries = Array.from(unitBuckets.entries());
        const existingHandTitles = handCraftedIndex.get(`${grade.id}|${subjectId}`) || [];

        // ---------- 1. COMPREHENSIVE TERM SUMMARY BOOK (ALL UNITS) ----------
        const termPoints: BookKeyPoint[] = unitEntries.slice(0, 16).map(([unitName, uqs], idx) => {
          const snippets: string[] = [];
          for (const candidate of uqs.slice(0, 3)) {
            const line = candidate.explanation || candidate.answer;
            if (line && !snippets.includes(line)) snippets.push(line);
          }
          const hintItem = uqs.find((x) => x.hint);

          return {
            title: `${toArabicDigits(idx + 1)}. ${unitName}`,
            body: snippets.join(' · ') || `مراجعة المفاهيم الأساسية لدرس ${unitName}.`,
            highlight:
              hintItem?.hint ||
              (uqs[0]?.answer && uqs[0].answer.length <= 90 ? `أهم نقطة: ${uqs[0].answer}` : undefined),
          };
        });

        const termExamples: SolvedExample[] = unitEntries
          .slice(0, 4)
          .map(([, uqs]) => questionToWorkedExample(uqs[0]));

        const termExercises: BookExerciseItem[] = [];
        const usedExIds = new Set<string>();
        for (const [, uqs] of unitEntries) {
          if (termExercises.length >= 6) break;
          for (const candidate of uqs) {
            if (usedExIds.has(candidate.id)) continue;
            const ex = questionToExercise(candidate, subjectQuestions, `term-${grade.id}-${subjectId}-${term}`);
            if (ex) {
              usedExIds.add(candidate.id);
              termExercises.push(ex);
              break;
            }
          }
        }

        const firstHint = termQuestions.find((q) => q.hint)?.hint;
        const unitNamesPreview = unitEntries
          .slice(0, 4)
          .map(([name]) => name)
          .join('، ');

        termSummaries.push(
          enrichStudyBookWithExternalContent({
            id: `sb-term-${grade.id}-${subjectId}-${term}`,
            gradeId: grade.id,
            subjectId,
            term,
            lessonNumber: 0,
            title: `ملخص ${TERM_LABELS[term]} الشامل — ${subjectName}`,
            subtitle: `يشمل ${toArabicDigits(unitEntries.length)} دروس/وحدات في ${TERM_LABELS[term]} (${grade.shortName}): ${unitNamesPreview}`,
            readingMinutes: Math.min(9, Math.max(4, Math.ceil(unitEntries.length / 2) + 3)),
            storyIntro: `هذا الكتيّب يجمع لك كل دروس ${subjectName} في ${TERM_LABELS[term]} ل${grade.name} في مكان واحد منظم: ${toArabicDigits(unitEntries.length)} وحدات ودروس مع أهم القواعد والمسائل المحلولة وتدريبات التثبيت!`,
            keyPoints: termPoints,
            rememberRule:
              firstHint ||
              `راجع هذه الوحدات الـ ${toArabicDigits(unitEntries.length)} بالترتيب وحلّ التدريبات لتضمن التفوق في امتحان ${TERM_LABELS[term]}!`,
            workedExamples: termExamples,
            exercises: termExercises,
            examQaBank: extractExamQaFromQuestions(termQuestions, subjectId, 5),
            isTermSummary: true,
            unitCount: unitEntries.length,
          }),
        );

        // ---------- 2. DEDICATED TERM 1 KEY-POINTS & EXAM NIGHT REVISION BOOK ----------
        if (
          term === 'term1' &&
          termQuestions.length >= 3 &&
          !hasHandTerm1Rev.has(`${grade.id}|${subjectId}`)
        ) {
          const keyQuestions = termQuestions
            .filter((q) => Boolean(q.hint || q.explanation))
            .slice(0, 8);
          const revPool = keyQuestions.length >= 2 ? keyQuestions : termQuestions.slice(0, 6);

          const revPoints: BookKeyPoint[] = revPool.map((q, idx) => ({
            title: `نقطة امتحان (${toArabicDigits(idx + 1)}): ${cleanUnitName(q.unitTitle) || subjectName}`,
            body: `${q.prompt} ⬅ ${q.explanation || q.answer}`,
            highlight: q.hint || (q.answer.length <= 90 ? `احفظ هذه الإجابة: ${q.answer}` : undefined),
          }));

          const revExamples: SolvedExample[] = termQuestions
            .slice(Math.min(1, termQuestions.length - 1), 4)
            .map(questionToWorkedExample);

          const revExercises: BookExerciseItem[] = [];
          const usedRevEx = new Set<string>();
          for (const candidate of [...termQuestions].reverse()) {
            if (revExercises.length >= 5) break;
            if (usedRevEx.has(candidate.id)) continue;
            const ex = questionToExercise(candidate, subjectQuestions, `t1key-${grade.id}-${subjectId}`);
            if (ex) {
              usedRevEx.add(candidate.id);
              revExercises.push(ex);
            }
          }

          termSummaries.push(
            enrichStudyBookWithExternalContent({
              id: `sb-t1keypoints-${grade.id}-${subjectId}`,
              gradeId: grade.id,
              subjectId,
              term: 'term1',
              lessonNumber: 0,
              title: `أهم نقاط ومراجعة ليلة امتحان الترم الأول — ${subjectName}`,
              subtitle: `تجميع أهم أسئلة ونقاط الامتحان المتوقعة في الترم الأول كامل ل${grade.shortName}`,
              readingMinutes: 5,
              storyIntro: `مراجعة سريعة ومركّزة على أهم النقاط والتكات التي تتكرر في امتحانات الترم الأول لمادة ${subjectName} (${grade.shortName}) قبل دخول اللجنة!`,
              keyPoints: revPoints,
              rememberRule:
                keyQuestions.find((k) => k.hint)?.hint ||
                `تأكّد من حل كل التدريبات في الصفحة الثالثة وقراءة التوضيحات خطوة بخطوة قبل اختبار الترم الأول!`,
              workedExamples: revExamples,
              exercises: revExercises,
              examQaBank: extractExamQaFromQuestions(termQuestions, subjectId, 6),
              isTermSummary: true,
              unitCount: unitEntries.length,
            }),
          );
        }

        // ---------- 3. EXTRA LESSON BOOKS PER CURRICULUM UNIT ----------
        let lessonSeq = 1;
        for (const [unitName, uqs] of unitEntries) {
          const normUnit = normalizeMatchKey(unitName);
          if (!normUnit || normUnit === 'موضوعات واساسيات المنهج') continue;

          const coveredByHandCrafted = existingHandTitles.some((handTitle) => {
            const words = normUnit.split(' ').filter((w) => w.length >= 3);
            if (words.length === 0) return false;
            const matchCount = words.filter((w) => handTitle.includes(w)).length;
            return matchCount >= Math.max(1, Math.ceil(words.length * 0.65));
          });
          if (coveredByHandCrafted) continue;

          const unitKeyPoints: BookKeyPoint[] = uqs.slice(0, 6).map((q, idx) => ({
            title: `${toArabicDigits(idx + 1)}. ${q.prompt}`,
            body: q.explanation || q.answer,
            highlight: q.hint || (q.answer.length <= 90 ? `الإجابة المعتمدة: ${q.answer}` : undefined),
          }));

          const unitExamples: SolvedExample[] = uqs.slice(0, 3).map(questionToWorkedExample);

          const unitExercises: BookExerciseItem[] = [];
          for (const candidate of uqs) {
            if (unitExercises.length >= 4) break;
            const ex = questionToExercise(candidate, subjectQuestions, `unit-${grade.id}-${subjectId}-${term}-${lessonSeq}`);
            if (ex) unitExercises.push(ex);
          }

          if (unitExercises.length === 0) {
            for (const sibling of termQuestions) {
              if (unitExercises.length >= 2) break;
              const ex = questionToExercise(sibling, subjectQuestions, `unit-rel-${grade.id}-${subjectId}-${term}-${lessonSeq}`);
              if (ex) unitExercises.push(ex);
            }
          }

          extraUnitBooks.push(
            enrichStudyBookWithExternalContent({
              id: `sb-auto-${grade.id}-${subjectId}-${term}-${lessonSeq}`,
              gradeId: grade.id,
              subjectId,
              term,
              lessonNumber: lessonSeq,
              title: unitName,
              subtitle: `ملخص درس «${unitName}» — ${subjectName} · ${grade.shortName}`,
              readingMinutes: 3,
              storyIntro: `نتعلم في هذا الكتيّب درس «${unitName}» في مادة ${subjectName} ل${grade.name} بأفكار مبسطة وأمثلة محلولة خطوة بخطوة وتدريبات فورية.`,
              keyPoints: unitKeyPoints,
              rememberRule:
                uqs.find((q) => q.hint)?.hint ||
                uqs[0]?.explanation ||
                `تذكّر القواعد الأساسية في درس «${unitName}» وتدرّب عليها في الصفحة الثالثة.`,
              workedExamples: unitExamples,
              exercises: unitExercises,
              examQaBank: extractExamQaFromQuestions(uqs, subjectId, 4),
            }),
          );
          lessonSeq += 1;
        }
      }
    }
  }

  return [...termSummaries, ...extraUnitBooks];
}
