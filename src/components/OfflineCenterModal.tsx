import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HardDriveDownload,
  Printer,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, TYPE_LABELS, toArabicDigits } from '../data/grades';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import {
  exportQuestionsAsCSV,
  exportQuestionsAsJSON,
  getOfflineSnapshotMeta,
  parseImportedQuestionsJSON,
  saveOfflineSnapshot,
  type ImportedQuestionInput,
  type OfflineSnapshotMeta,
} from '../lib/offlineExport';
import type { GradeDefinition, StudyQuestion, TermFilter } from '../types';

interface OfflineCenterModalProps {
  open: boolean;
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  defaultGradeId: string;
  onClose: () => void;
  onImportQuestions: (items: ImportedQuestionInput[]) => Promise<void>;
  onPrintRequested: (questions: StudyQuestion[], title: string) => void;
}

function formatDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function OfflineCenterModal({
  open,
  grades,
  questions,
  defaultGradeId,
  onClose,
  onImportQuestions,
  onPrintRequested,
}: OfflineCenterModalProps) {
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [exportGradeId, setExportGradeId] = useState<string>(defaultGradeId || 'all');
  const [exportTerm, setExportTerm] = useState<TermFilter>('all');
  const [snapshotMeta, setSnapshotMeta] = useState<OfflineSnapshotMeta | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    setSnapshotMeta(getOfflineSnapshotMeta());
    setExportGradeId(defaultGradeId || 'all');
  }, [open, defaultGradeId]);

  const filteredQuestions = useMemo(
    () =>
      questions.filter((q) => {
        if (exportGradeId !== 'all' && q.gradeId !== exportGradeId) return false;
        if (exportTerm !== 'all' && q.term !== exportTerm) return false;
        return true;
      }),
    [questions, exportGradeId, exportTerm],
  );

  if (!open) return null;

  const selectedGradeObj = grades.find((g) => g.id === exportGradeId);
  const fileLabel = exportGradeId === 'all' ? 'all-grades' : exportGradeId;
  const printTitle = `${
    exportGradeId === 'all' ? 'بنك الأسئلة الشامل (الأول الابتدائي — الثالث الإعدادي)' : selectedGradeObj?.name || ''
  } — ${TERM_LABELS[exportTerm]} — ${ACADEMIC_YEAR}`;

  const handleSaveOffline = () => {
    const meta = saveOfflineSnapshot(grades, questions);
    setSnapshotMeta(meta);
    setFeedback({
      text: `تم حفظ ${toArabicDigits(meta.count)} سؤال محلياً (${toArabicDigits(meta.sizeKB)} ك.ب) للعمل بدون إنترنت.`,
      tone: 'success',
    });
  };

  const handleInstall = async () => {
    const ok = await install();
    if (ok) {
      setFeedback({ text: 'تم تثبيت تطبيق سؤال وجواب - الإدريسي على جهازك بنجاح.', tone: 'success' });
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setFeedback(null);
    try {
      const text = await file.text();
      const validIds = new Set(grades.map((g) => g.id));
      const fallbackId = exportGradeId === 'all' ? grades[3]?.id || grades[0]?.id || 'grade-4p' : exportGradeId;
      const items = parseImportedQuestionsJSON(text, validIds, fallbackId);
      if (items.length === 0) {
        setFeedback({
          text: 'لم يتم العثور على أسئلة صالحة داخل الملف. تأكد أن الملف بصيغة JSON المصدّرة من التطبيق.',
          tone: 'error',
        });
      } else {
        await onImportQuestions(items);
        setFeedback({
          text: `تم استيراد ${toArabicDigits(items.length)} سؤال جديد وإضافته إلى بنك الأسئلة.`,
          tone: 'success',
        });
      }
    } catch {
      setFeedback({
        text: 'تعذّر قراءة الملف. تأكد أنه ملف JSON سليم.',
        tone: 'error',
      });
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-xs flex items-center justify-center p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-modal-title"
    >
      <div className="bg-surface border border-border-hairline rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-surface px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon-64x64.png"
              alt="أيقونة تطبيق سؤال وجواب - الإدريسي"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-lg shrink-0"
            />
            <h2 id="offline-modal-title" className="font-display text-lg font-bold text-ink">
              التطبيق · التحميل والعمل بدون إنترنت
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {feedback && (
            <div
              className={`px-4 py-3 rounded-xl text-sm font-medium ${
                feedback.tone === 'success'
                  ? 'bg-success-soft text-success'
                  : 'bg-danger-soft text-danger'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Section 1: Install as Mobile / Desktop App */}
          <section className="bg-canvas border border-border-hairline rounded-xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  تثبيت كـ تطبيق للهاتف والكمبيوتر
                </h3>
                <p className="text-xs text-ink-muted mt-0.5">
                  يعمل في نافذة مستقلة مثل البرامج المثبّتة دون الحاجة لفتح المتصفح كل مرة.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                  isOnline ? 'text-success' : 'text-gold'
                }`}
              >
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                    متصل
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                    أوفلاين
                  </>
                )}
              </span>
            </div>

            {isInstalled ? (
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-success">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                التطبيق مثبّت ويعمل الآن كبرنامج مستقل على جهازك.
              </div>
            ) : isInstallable ? (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                تثبيت «سؤال وجواب - الإدريسي» الآن
              </button>
            ) : isIOS ? (
              <div className="text-xs sm:text-sm text-ink-muted leading-relaxed bg-surface border border-border-hairline rounded-lg p-3.5">
                <p className="font-semibold text-ink mb-1">للتثبيت على iPhone أو iPad:</p>
                <p>١. اضغط على زر «مشاركة» (Share) في متصفح Safari.</p>
                <p>٢. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</p>
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-ink-muted leading-relaxed bg-surface border border-border-hairline rounded-lg p-3.5">
                <p className="font-semibold text-ink mb-1">للتثبيت على الكمبيوتر (Windows / Mac) أو Android:</p>
                <p>من متصفح Chrome أو Edge اضغط على أيقونة التثبيت في شريط العنوان، أو افتح القائمة ← «تثبيت سؤال وجواب - الإدريسي».</p>
              </div>
            )}
          </section>

          {/* Section 2: Offline Snapshot */}
          <section className="bg-canvas border border-border-hairline rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-ink">
                حفظ الأسئلة للعمل بدون إنترنت
              </h3>
              <p className="text-xs text-ink-muted leading-relaxed">
                {snapshotMeta
                  ? `آخر حفظ: ${toArabicDigits(snapshotMeta.count)} سؤال (${toArabicDigits(snapshotMeta.sizeKB)} ك.ب) · ${formatDate(snapshotMeta.savedAt)}`
                  : 'احفظ نسخة محلية من كل الأسئلة (بما فيها أسئلتك المضافة) لتعمل في أي وقت بلا اتصال.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveOffline}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-border-hairline text-ink text-sm font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <HardDriveDownload className="w-4 h-4 shrink-0" aria-hidden="true" />
              تحديث النسخة المحلية
            </button>
          </section>

          {/* Section 3: Download / Print / Import Question Packs */}
          <section className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-ink">تحميل بنك الأسئلة وطباعته</h3>
              <p className="text-xs text-ink-muted mt-0.5">
                اختر الصف والفصل الدراسي لتحميل الأسئلة كملف PDF للطباعة أو Excel/CSV أو نسخة JSON قابلة للمشاركة.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                aria-label="الصف الدراسي للتصدير"
                value={exportGradeId}
                onChange={(e) => setExportGradeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none"
              >
                <option value="all">جميع الصفوف ({toArabicDigits(questions.length)} سؤال)</option>
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="الفصل الدراسي للتصدير"
                value={exportTerm}
                onChange={(e) => setExportTerm(e.target.value as TermFilter)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none"
              >
                <option value="all">{TERM_LABELS.all}</option>
                <option value="term1">{TERM_LABELS.term1}</option>
                <option value="term2">{TERM_LABELS.term2}</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                disabled={filteredQuestions.length === 0}
                onClick={() => {
                  onClose();
                  onPrintRequested(filteredQuestions, printTitle);
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Printer className="w-5 h-5" aria-hidden="true" />
                <span>طباعة / PDF</span>
                <span className="text-xs font-normal text-ink-muted tabular-nums">
                  {toArabicDigits(filteredQuestions.length)} سؤال
                </span>
              </button>

              <button
                type="button"
                disabled={filteredQuestions.length === 0}
                onClick={() => {
                  exportQuestionsAsCSV(filteredQuestions, grades, fileLabel);
                  setFeedback({
                    text: `تم تحميل ملف CSV لعدد ${toArabicDigits(filteredQuestions.length)} سؤال (متوافق مع Excel).`,
                    tone: 'success',
                  });
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-40 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
                <span>ملف Excel (CSV)</span>
                <span className="text-xs font-normal text-ink-muted tabular-nums">
                  {toArabicDigits(filteredQuestions.length)} سؤال
                </span>
              </button>

              <button
                type="button"
                disabled={filteredQuestions.length === 0}
                onClick={() => {
                  exportQuestionsAsJSON(filteredQuestions, grades, fileLabel);
                  setFeedback({
                    text: `تم تحميل نسخة JSON لعدد ${toArabicDigits(filteredQuestions.length)} سؤال.`,
                    tone: 'success',
                  });
                }}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-surface border border-border-hairline text-sm font-semibold text-ink hover:border-accent hover:text-accent disabled:opacity-40 transition-colors cursor-pointer"
              >
                <FileText className="w-5 h-5" aria-hidden="true" />
                <span>ملف JSON</span>
                <span className="text-xs font-normal text-ink-muted tabular-nums">
                  نسخة احتياطية
                </span>
              </button>
            </div>

            {/* Import JSON Pack */}
            <div className="pt-3 border-t border-border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-ink-muted">
                لديك ملف أسئلة JSON؟ استورده لإضافته مباشرة إلى بنكك واستخدامه بدون إنترنت.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-surface-muted text-ink text-xs sm:text-sm font-semibold hover:bg-border-hairline disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                {importing ? 'جارٍ الاستيراد...' : 'استيراد أسئلة (JSON)'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

/**
 * Clean printable RTL Q&A sheet shown only when printing / saving as PDF.
 */
export function PrintableQuestionSheet({
  questions,
  grades,
  title,
}: {
  questions: StudyQuestion[];
  grades: GradeDefinition[];
  title: string;
}) {
  if (questions.length === 0) return null;
  const gradeMap = Object.fromEntries(grades.map((g) => [g.id, g.name]));

  return (
    <section id="printable-question-sheet" className="hidden print:block p-6 bg-white text-black" dir="rtl">
      <header className="border-b-2 border-black pb-4 mb-6">
        <h1 className="font-display text-2xl font-bold">سؤال وجواب - الإدريسي — {title}</h1>
        <p className="text-sm mt-1">
          إجمالي الأسئلة: {toArabicDigits(questions.length)} سؤال · منهج جمهورية مصر العربية {ACADEMIC_YEAR}
        </p>
      </header>
      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="border-b border-gray-300 pb-3 break-inside-avoid">
            <p className="text-xs text-gray-600 mb-1">
              {toArabicDigits(idx + 1)}. {gradeMap[q.gradeId] || q.gradeId} · {SUBJECT_MAP[q.subjectId]?.name || q.subjectId} ·{' '}
              {TERM_LABELS[q.term]} · {TYPE_LABELS[q.type]}
            </p>
            <p className="text-base font-bold mb-1">{q.prompt}</p>
            {q.type === 'mcq' && q.options && (
              <ul className="mr-4 text-sm grid grid-cols-2 gap-1 mb-1">
                {q.options.map((o, i) => (
                  <li key={i}>
                    {toArabicDigits(i + 1)}) {o}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-sm">
              <strong>الإجابة:</strong> {q.answer}
            </p>
            {q.explanation && <p className="text-xs text-gray-700 mt-0.5">{q.explanation}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
