import { BookOpen, CheckSquare, FileDown, Printer, Square, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import type { StudyBookLesson } from '../data/studyBooksData';
import { downloadPrintableHtml, triggerSmartPrint } from '../lib/printAndExport';
import type { GradeDefinition, StudentProfile, TermFilter } from '../types';

interface ExamNightMegaBookletProps {
  open: boolean;
  onClose: () => void;
  grade: GradeDefinition | undefined;
  books: StudyBookLesson[];
  activeStudent: StudentProfile | null;
  masteredBookIds: string[];
  defaultTerm?: TermFilter;
}

export function ExamNightMegaBooklet({
  open,
  onClose,
  grade,
  books,
  activeStudent,
  masteredBookIds,
  defaultTerm = 'term1',
}: ExamNightMegaBookletProps) {
  const [selectedTerm, setSelectedTerm] = useState<TermFilter>(
    defaultTerm === 'all' ? 'term1' : defaultTerm,
  );
  const [includeExamples, setIncludeExamples] = useState(true);
  const [includeExamQa, setIncludeExamQa] = useState(true);
  const [includeComparisons, setIncludeComparisons] = useState(true);
  const [studentNameOverride, setStudentNameOverride] = useState('');
  const [excludedSubjects, setExcludedSubjects] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const gradeBooks = useMemo(() => {
    if (!grade) return [];
    const allowed = new Set(grade.subjectIds || []);
    return books.filter((b) => {
      if (b.gradeId !== grade.id) return false;
      if (allowed.size > 0 && !allowed.has(b.subjectId)) return false;
      if (selectedTerm !== 'all' && b.term !== selectedTerm) return false;
      return true;
    });
  }, [books, grade, selectedTerm]);

  const subjectGroups = useMemo(() => {
    const map = new Map<string, StudyBookLesson[]>();
    for (const book of gradeBooks) {
      const list = map.get(book.subjectId) || [];
      list.push(book);
      map.set(book.subjectId, list);
    }
    const order = grade?.subjectIds || [];
    const keys = Array.from(map.keys()).sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      if (ia >= 0 && ib >= 0) return ia - ib;
      if (ia >= 0) return -1;
      if (ib >= 0) return 1;
      return a.localeCompare(b);
    });
    return keys.map((subjectId) => {
      const list = map.get(subjectId) || [];
      // Put term summary first, then lessons ordered by lessonNumber
      const sorted = [...list].sort((a, b) => {
        if (Boolean(a.isTermSummary) !== Boolean(b.isTermSummary)) {
          return a.isTermSummary ? -1 : 1;
        }
        return (a.lessonNumber || 0) - (b.lessonNumber || 0);
      });
      return { subjectId, books: sorted };
    });
  }, [gradeBooks, grade]);

  const activeGroups = useMemo(
    () => subjectGroups.filter((g) => !excludedSubjects.includes(g.subjectId)),
    [subjectGroups, excludedSubjects],
  );

  if (!open || !grade) return null;

  const displayName = studentNameOverride.trim() || activeStudent?.name || '';
  const termTitle =
    selectedTerm === 'all'
      ? 'الترمين (المراجعة الكاملة)'
      : TERM_LABELS[selectedTerm];
  const todayFormatted = (() => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date());
    } catch {
      return ACADEMIC_YEAR;
    }
  })();

  const toggleSubject = (subjectId: string) => {
    setExcludedSubjects((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId],
    );
  };

  const totalSelectedUnits = activeGroups.reduce((acc, g) => acc + g.books.length, 0);

  const handlePrint = () => {
    if (activeGroups.length === 0) {
      setNotice('اختر مادة واحدة على الأقل قبل الطباعة.');
      return;
    }
    setNotice(null);
    triggerSmartPrint({
      bodyClass: 'printing-studybook',
      elementId: 'exam-night-mega-sheet',
      title: `ملزمة ليلة الامتحان — ${grade.shortName}${displayName ? ` — ${displayName}` : ''}`,
      filenameBase: `alidrisi-exam-night-${grade.shortName}`,
      delayMs: 220,
      onNotice: (msg) => {
        setNotice(msg);
        window.setTimeout(() => setNotice(null), 6000);
      },
    });
  };

  const handleDownloadHtml = async () => {
    if (activeGroups.length === 0) {
      setNotice('اختر مادة واحدة على الأقل قبل الحفظ.');
      return;
    }
    setExporting(true);
    setNotice(null);
    const ok = await downloadPrintableHtml(
      'exam-night-mega-sheet',
      `ملزمة ليلة الامتحان — ${grade.shortName}${displayName ? ` — ${displayName}` : ''}`,
      `alidrisi-exam-night-${grade.shortName}`,
    );
    setExporting(false);
    if (ok) {
      setNotice('تم حفظ ملزمة ليلة الامتحان كملف جاهز للطباعة (.html) ✓');
      window.setTimeout(() => setNotice(null), 5000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ملزمة ليلة الامتحان الشاملة"
    >
      <div className="bg-surface border border-border-hairline rounded-2xl shadow-2xl w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Sticky Top Controls */}
        <div className="no-print px-4 sm:px-6 py-3.5 border-b border-border-hairline bg-surface space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#15489E] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-lg font-extrabold text-ink truncate">
                  ملزمة ليلة الامتحان الشاملة — {grade.name}
                </h2>
                <p className="text-[11px] sm:text-xs text-ink-muted">
                  تجمع ملخصات كل المواد المختارة في ملف طباعة واحد بغلاف باسم الطالب
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl">
              {(
                [
                  { id: 'term1' as TermFilter, label: 'الترم الأول' },
                  { id: 'term2' as TermFilter, label: 'الترم الثاني' },
                  { id: 'all' as TermFilter, label: 'الترمين' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTerm(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    selectedTerm === t.id
                      ? 'bg-[#15489E] text-white'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {!activeStudent && (
              <input
                type="text"
                value={studentNameOverride}
                onChange={(e) => setStudentNameOverride(e.target.value)}
                placeholder="اسم الطالب على الغلاف (اختياري)"
                className="px-3 py-1.5 rounded-xl border border-border-hairline bg-canvas text-xs font-semibold text-ink focus:border-accent focus:outline-none min-w-[180px]"
              />
            )}

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeComparisons}
                onChange={(e) => setIncludeComparisons(e.target.checked)}
                className="accent-[#15489E]"
              />
              المقارنات
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeExamQa}
                onChange={(e) => setIncludeExamQa(e.target.checked)}
                className="accent-[#15489E]"
              />
              أسئلة علل وبم تفسر
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={includeExamples}
                onChange={(e) => setIncludeExamples(e.target.checked)}
                className="accent-[#15489E]"
              />
              الأمثلة المحلولة
            </label>
          </div>

          {subjectGroups.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-ink-muted ml-1">المواد المضمّنة:</span>
              {subjectGroups.map((g) => {
                const included = !excludedSubjects.includes(g.subjectId);
                const subName = SUBJECT_MAP[g.subjectId]?.shortName || g.subjectId;
                return (
                  <button
                    key={g.subjectId}
                    type="button"
                    onClick={() => toggleSubject(g.subjectId)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                      included
                        ? 'bg-[#EEF4FF] border-[#93C5FD] text-[#1E3A8A]'
                        : 'bg-canvas border-border-hairline text-ink-muted opacity-60'
                    }`}
                  >
                    {included ? (
                      <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {subName} ({toArabicDigits(g.books.length)})
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border-hairline/70">
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              {toArabicDigits(activeGroups.length)} مواد · {toArabicDigits(totalSelectedUnits)} ملخص/درس جاهز للطباعة
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadHtml}
                disabled={exporting || activeGroups.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-accent hover:text-accent disabled:opacity-50 cursor-pointer"
              >
                <FileDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                {exporting ? 'جاري التجهيز...' : 'حفظ ملف للطباعة'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={activeGroups.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-extrabold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                طباعة الملزمة / PDF
              </button>
            </div>
          </div>

          {notice && (
            <div className="bg-[#EEF4FF] border border-[#93C5FD] rounded-xl px-3 py-2 text-xs font-bold text-[#1E3A8A]">
              {notice}
            </div>
          )}
        </div>

        {/* Scrollable Printable Preview Area */}
        <div className="flex-1 overflow-y-auto bg-[#F1F5F9] p-3 sm:p-6">
          {activeGroups.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#CBD5E1] p-10 text-center text-sm font-bold text-[#475569]">
              اختر مادة واحدة على الأقل أو غيّر الترم لعرض ملزمة ليلة الامتحان.
            </div>
          ) : (
            <article
              id="exam-night-mega-sheet"
              dir="rtl"
              className="bg-white text-[#0F172A] max-w-4xl mx-auto rounded-2xl border border-[#CBD5E1] p-5 sm:p-8 space-y-8 shadow-sm"
            >
              {/* COVER PAGE */}
              <section
                className="border-4 border-double border-[#15489E] rounded-2xl p-6 sm:p-10 text-center space-y-5 bg-[#FFFDF8]"
                style={{ pageBreakAfter: 'always', breakAfter: 'page' }}
              >
                <div className="inline-block px-4 py-1 rounded-full bg-[#15489E] text-white text-xs font-extrabold tracking-wide">
                  سؤال وجواب - الإدريسي · العام الدراسي {ACADEMIC_YEAR}
                </div>

                <div className="space-y-2 pt-2">
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-[#0F172A] leading-tight">
                    ملزمة ليلة الامتحان الشاملة
                  </h1>
                  <p className="text-base sm:text-xl font-extrabold text-[#15489E]">
                    {grade.name} · {termTitle}
                  </p>
                </div>

                <div className="max-w-md mx-auto bg-white border-2 border-[#C7DAFA] rounded-2xl p-4 space-y-2 text-right">
                  <p className="text-xs sm:text-sm font-bold text-[#1E3A8A]">
                    اسم الطالب/ـة:{' '}
                    <span className="font-extrabold text-[#0F172A]">
                      {displayName || '........................................'}
                    </span>
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-[#1E3A8A]">
                    الصف الدراسي:{' '}
                    <span className="font-extrabold text-[#0F172A]">{grade.name}</span>
                  </p>
                  {activeStudent?.educationTrack === 'azhar' && (
                    <p className="text-xs font-extrabold text-[#047857]">المسار: تعليم أزهري</p>
                  )}
                  <p className="text-xs text-[#64748B]">تاريخ الطباعة: {todayFormatted}</p>
                </div>

                {/* Exam-Night Subject Checklist */}
                <div className="max-w-xl mx-auto text-right space-y-2 pt-2">
                  <p className="text-xs sm:text-sm font-extrabold text-[#0F172A] border-b border-[#CBD5E1] pb-1">
                    فهرس المواد وقائمة مراجعة ليلة الامتحان (ضع ✓ عند الانتهاء):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeGroups.map((g, idx) => {
                      const sub = SUBJECT_MAP[g.subjectId];
                      const doneInSub = g.books.filter((b) => masteredBookIds.includes(b.id)).length;
                      return (
                        <div
                          key={g.subjectId}
                          className="flex items-center justify-between gap-2 border border-[#CBD5E1] rounded-xl px-3 py-2 bg-white text-xs"
                        >
                          <span className="font-extrabold text-[#0F172A]">
                            ☐ {toArabicDigits(idx + 1)}. {sub?.name || g.subjectId}
                          </span>
                          <span className="text-[11px] font-bold text-[#475569] tabular-nums">
                            {toArabicDigits(g.books.length)} دروس
                            {doneInSub > 0 ? ` (${toArabicDigits(doneInSub)}✓)` : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <p className="text-[11px] text-[#64748B] pt-4">
                  دعواتنا بالتوفيق والتفوق لجميع أبنائنا · توقيع ولي الأمر: ..............................
                </p>
              </section>

              {/* SUBJECT SECTIONS */}
              {activeGroups.map((group, gIdx) => {
                const sub = SUBJECT_MAP[group.subjectId];
                return (
                  <section
                    key={group.subjectId}
                    className="space-y-5"
                    style={
                      gIdx < activeGroups.length - 1
                        ? { pageBreakAfter: 'always', breakAfter: 'page' }
                        : undefined
                    }
                  >
                    <header
                      className="rounded-xl p-3.5 text-white flex flex-wrap items-center justify-between gap-2"
                      style={{ backgroundColor: sub?.accentHex || '#15489E' }}
                    >
                      <h2 className="font-display text-lg sm:text-xl font-extrabold">
                        {toArabicDigits(gIdx + 1)}. مادة {sub?.name || group.subjectId}
                      </h2>
                      <span className="text-xs font-bold opacity-95">
                        {grade.shortName} · {termTitle} · {toArabicDigits(group.books.length)} ملخص
                      </span>
                    </header>

                    {group.books.map((book) => (
                      <div
                        key={book.id}
                        className="border border-[#CBD5E1] rounded-2xl p-4 space-y-3 bg-[#FFFDF9]"
                        style={{ breakInside: 'avoid' }}
                      >
                        <div className="border-b border-[#E2E8F0] pb-2 flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0F172A]">
                            {book.isTermSummary ? '★ ' : '• '}
                            {book.title}
                          </h3>
                          <span className="text-[11px] font-bold text-[#64748B]">
                            {TERM_LABELS[book.term]}
                          </span>
                        </div>

                        {book.storyIntro && (
                          <p className="text-xs text-[#334155] leading-relaxed bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2">
                            {book.storyIntro}
                          </p>
                        )}

                        {book.keyPoints.length > 0 && (
                          <ul className="space-y-1.5 text-xs text-[#1E293B]">
                            {book.keyPoints.slice(0, 6).map((kp, kIdx) => (
                              <li key={kIdx} className="leading-relaxed">
                                <strong className="text-[#15489E]">{kp.title}:</strong> {kp.body}
                                {kp.highlight ? ` (${kp.highlight})` : ''}
                              </li>
                            ))}
                          </ul>
                        )}

                        {book.rememberRule && (
                          <div className="bg-[#FFFBEB] border border-[#F59E0B]/60 rounded-lg px-3 py-2 text-xs font-bold text-[#78350F]">
                            الخلاصة الذهبية: {book.rememberRule}
                          </div>
                        )}

                        {includeComparisons && book.comparisons && book.comparisons.length > 0 && (
                          <div className="space-y-1.5 pt-1">
                            <p className="text-[11px] font-extrabold text-[#312E81]">مقارنة هامة:</p>
                            {book.comparisons.slice(0, 2).map((cmp, cIdx) => (
                              <div
                                key={cIdx}
                                className="grid grid-cols-2 gap-2 text-[11px] border border-[#C7D2FE] rounded-lg p-2 bg-[#F8FAFF]"
                              >
                                <div>
                                  <strong className="text-[#1D4ED8]">{cmp.leftTitle}:</strong>{' '}
                                  {cmp.leftText}
                                </div>
                                <div>
                                  <strong className="text-[#B45309]">{cmp.rightTitle}:</strong>{' '}
                                  {cmp.rightText}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {includeExamQa && book.examQaBank && book.examQaBank.length > 0 && (
                          <div className="space-y-1 pt-1">
                            <p className="text-[11px] font-extrabold text-[#0C4A6E]">
                              أهم أسئلة الامتحان ({book.examQaBank.length}):
                            </p>
                            <div className="space-y-1 text-[11px]">
                              {book.examQaBank.slice(0, 4).map((qa, qIdx) => (
                                <p key={qIdx} className="leading-relaxed">
                                  <strong className="text-[#0284C7]">[{qa.tag}] {qa.question}</strong>
                                  {' — '}
                                  <span className="text-[#065F46] font-bold">{qa.answer}</span>
                                </p>
                              ))}
                            </div>
                          </div>
                        )}

                        {includeExamples && book.workedExamples.length > 0 && (
                          <div className="bg-[#F0FDF4] border border-[#86EFAC] rounded-lg px-3 py-2 text-[11px] space-y-1">
                            <p className="font-extrabold text-[#166534]">
                              مثال محلول: {book.workedExamples[0].problem}
                            </p>
                            <p className="text-[#1E293B]">
                              {book.workedExamples[0].steps
                                .map((st) => `${st.stepTitle}: ${st.detail}`)
                                .join(' ← ')}
                            </p>
                            <p className="font-extrabold text-[#047857]">
                              الناتج النهائي: {book.workedExamples[0].finalAnswer}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </section>
                );
              })}

              <footer className="pt-4 border-t border-[#CBD5E1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                <span>
                  أُعدّت ملزمة ليلة الامتحان للطالب/ـة: {displayName || '................'} ·{' '}
                  {grade.shortName}
                </span>
                <span>توقيع ولي الأمر: ..............................</span>
              </footer>
            </article>
          )}
        </div>
      </div>
    </div>
  );
}
