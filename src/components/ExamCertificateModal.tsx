import { MessageCircle, Printer, Star, X } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { buildWhatsAppShareUrl } from '../lib/achievements';
import { CertificateLogoHeader, IdrisiCircularSeal } from './CertificateBranding';

interface ExamCertificateModalProps {
  open: boolean;
  onClose: () => void;
  defaultStudentName: string;
  gradeName: string;
  examTitle: string;
  earnedMarks: number;
  totalMarks: number;
  percent: number;
  ratingLabel: string;
  stars: number;
}

export function ExamCertificateModal({
  open,
  onClose,
  defaultStudentName,
  gradeName,
  examTitle,
  earnedMarks,
  totalMarks,
  percent,
  ratingLabel,
  stars,
}: ExamCertificateModalProps) {
  const [studentName, setStudentName] = useState(defaultStudentName || 'بطل الإدريسي');

  if (!open) return null;

  const displayDate = (() => {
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

  const shareText = [
    `شهادة تفوّق وتقدير منزلية`,
    `تطبيق سؤال وجواب - الإدريسي (${ACADEMIC_YEAR})`,
    `الطالب البطل: ${studentName.trim() || 'بطل الإدريسي'}`,
    `الصف: ${gradeName}`,
    `الاختبار: ${examTitle}`,
    `النتيجة: ${toArabicDigits(earnedMarks)} / ${toArabicDigits(totalMarks)} (${toArabicDigits(percent)}٪)`,
    `التقدير: ${ratingLabel} (${'★'.repeat(stars)})`,
  ].join('\n');

  const handlePrint = () => {
    document.body.classList.add('printing-certificate');
    const cleanup = () => {
      document.body.classList.remove('printing-certificate');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="شهادة التقدير"
    >
      <div className="bg-surface border border-border-hairline rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-2">
          <label className="flex items-center gap-2 flex-1 min-w-[200px]">
            <span className="text-xs font-semibold text-ink whitespace-nowrap">اسم الطالب:</span>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              maxLength={40}
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas text-sm font-bold text-ink focus:border-accent focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الشهادة"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <article
          id="exam-certificate-sheet"
          className="bg-[#FFFDF7] text-[#0F172A] border-4 border-double border-gold rounded-2xl p-5 sm:p-8 text-center space-y-4 relative overflow-hidden"
        >
          <CertificateLogoHeader subtitle="شهادة تفوّق وتقدير منزلية" />

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            شهادة تقدير وتميّز
          </h2>

          <div className="flex items-center justify-center gap-1.5" aria-label={`تقييم ${stars} نجوم`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`w-7 h-7 ${n <= stars ? 'text-gold fill-gold' : 'text-[#CBD5E1]'}`}
                aria-hidden="true"
              />
            ))}
          </div>

          <p className="text-sm text-[#475569]">تُمنح بكل فخر وتقدير إلى الطالب / الطالبة</p>

          <p className="font-display text-2xl sm:text-4xl font-extrabold text-[#15489E] py-1.5 border-b-2 border-dashed border-gold/70 inline-block px-6">
            {studentName.trim() || 'بطل الإدريسي'}
          </p>

          <p className="text-sm sm:text-base text-[#1E293B] leading-relaxed">
            لأدائه المتميّز في <strong>{examTitle}</strong>
          </p>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1">
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-2.5 sm:p-3">
              <p className="text-[11px] text-[#64748B]">الدرجة</p>
              <p className="text-sm sm:text-base font-extrabold text-[#0F172A] mt-0.5 tabular-nums">
                {toArabicDigits(earnedMarks)} / {toArabicDigits(totalMarks)}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-2.5 sm:p-3">
              <p className="text-[11px] text-[#64748B]">النسبة</p>
              <p className="text-sm sm:text-base font-extrabold text-[#15489E] mt-0.5 tabular-nums">
                {toArabicDigits(percent)}٪
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-2.5 sm:p-3">
              <p className="text-[11px] text-[#64748B]">التقدير</p>
              <p className="text-sm sm:text-base font-extrabold text-[#047857] mt-0.5">
                {ratingLabel}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5DEC9] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-right space-y-1 text-xs text-[#475569]">
              <p className="font-bold text-[#0F172A]">
                {gradeName} · {displayDate}
              </p>
              <p>العام الدراسي {ACADEMIC_YEAR} · تحفيز منزلي</p>
              <p className="pt-2 text-[11px] text-[#64748B]">
                توقيع ولي الأمر: ..............................
              </p>
            </div>

            <IdrisiCircularSeal className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" />
          </div>
        </article>

        <div className="no-print flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            طباعة / حفظ PDF
          </button>
          <a
            href={buildWhatsAppShareUrl(shareText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534]"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            مشاركة عبر واتساب
          </a>
        </div>
      </div>
    </div>
  );
}
