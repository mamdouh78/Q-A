import { Printer, MessageCircle, BookmarkCheck } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { buildWhatsAppShareUrl } from '../lib/achievements';
import { saveCertificateToAlbum } from '../lib/certificateAlbum';
import { triggerSmartPrint } from '../lib/printAndExport';
import { CertificateLogoHeader, IdrisiCircularSeal } from './CertificateBranding';

interface CertificatePanelProps {
  defaultStudentName: string;
  gradeName: string;
  level: number;
  levelTitle: string;
  xp: number;
  masteredCount: number;
  streakDays: number;
}

export function CertificatePanel({
  defaultStudentName,
  gradeName,
  level,
  levelTitle,
  xp,
  masteredCount,
  streakDays,
}: CertificatePanelProps) {
  const [studentName, setStudentName] = useState(defaultStudentName || 'بطل الإدريسي');
  const [reason, setReason] = useState('للاجتهاد والمواظبة في المراجعة المنزلية والاستعداد لنصف العام');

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
    `شهادة تقدير وتشجيع منزلية`,
    `تطبيق سؤال وجواب - الإدريسي (${ACADEMIC_YEAR})`,
    `الطالب البطل: ${studentName.trim() || 'بطل الإدريسي'}`,
    `الصف: ${gradeName}`,
    `المستوى: ${toArabicDigits(level)} (${levelTitle}) · ${toArabicDigits(xp)} نقطة`,
    `الأسئلة المتقَنة: ${toArabicDigits(masteredCount)} · سلسلة الالتزام: ${toArabicDigits(streakDays)} يوم`,
    reason.trim(),
  ].join('\n');

  const shareUrl = buildWhatsAppShareUrl(shareText);

  const [savedAlbum, setSavedAlbum] = useState(false);

  const saveCopy = () => {
    saveCertificateToAlbum({
      studentName: studentName.trim() || 'بطل الإدريسي',
      gradeName,
      title: 'شهادة تفوّق وتقدير',
      reason: reason.trim() || 'للاجتهاد والمواظبة في المراجعة المنزلية',
      levelTitle,
      xp,
      masteredCount,
      scoreLabel: `المستوى ${toArabicDigits(level)} (${levelTitle}) · ${toArabicDigits(masteredCount)} سؤال متقَن`,
      kind: 'honor',
    });
    setSavedAlbum(true);
    window.setTimeout(() => setSavedAlbum(false), 3000);
  };

  const handlePrint = () => {
    saveCopy();
    triggerSmartPrint({
      bodyClass: 'printing-certificate',
      elementId: 'exam-certificate-sheet',
      title: `شهادة تقدير — ${studentName.trim() || 'بطل الإدريسي'}`,
      filenameBase: 'alidrisi-certificate',
      delayMs: 140,
    });
  };

  return (
    <div className="space-y-4">
      {/* Controls (hidden when printing) */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-end gap-3 no-print">
        <label className="flex-1 space-y-1">
          <span className="text-xs font-semibold text-ink">اسم الطالب على الشهادة</span>
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            maxLength={40}
            placeholder="اكتب اسم الطالب..."
            className="w-full px-3.5 py-2 rounded-lg border border-border-hairline bg-canvas text-sm font-semibold text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <label className="flex-[1.4] space-y-1">
          <span className="text-xs font-semibold text-ink">عبارة التقدير</span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={90}
            className="w-full px-3.5 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={saveCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#A67921] text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            {savedAlbum ? 'حُفظت بالألبوم ✓' : 'حفظ بالألبوم'}
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            طباعة / حفظ PDF
          </button>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            مشاركة
          </a>
        </div>
      </div>

      {/* Certificate Sheet */}
      <article
        id="exam-certificate-sheet"
        className="bg-[#FFFDF7] text-[#0F172A] border-4 border-double border-gold rounded-2xl p-6 sm:p-10 text-center relative overflow-hidden"
      >
        <div className="max-w-2xl mx-auto space-y-4">
          <CertificateLogoHeader subtitle="شهادة تشجيع وتقدير منزلية" />

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
            شهادة تفوّق وتقدير
          </h2>

          <p className="text-sm text-[#475569]">تُمنح بكل فخر وتقدير إلى الطالب / الطالبة</p>

          <p className="font-display text-2xl sm:text-4xl font-extrabold text-[#15489E] py-2 border-b-2 border-dashed border-gold/70 inline-block px-6">
            {studentName.trim() || 'بطل الإدريسي'}
          </p>

          <p className="text-sm sm:text-base text-[#1E293B] leading-relaxed">
            {reason.trim() || 'للاجتهاد والمواظبة في المراجعة المنزلية'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-3">
              <p className="text-[11px] text-[#64748B]">الصف الدراسي</p>
              <p className="text-xs sm:text-sm font-bold text-[#0F172A] mt-0.5 truncate">
                {gradeName}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-3">
              <p className="text-[11px] text-[#64748B]">المستوى</p>
              <p className="text-xs sm:text-sm font-bold text-[#15489E] mt-0.5 tabular-nums">
                {toArabicDigits(level)} · {levelTitle}
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-3">
              <p className="text-[11px] text-[#64748B]">نقاط الإنجاز</p>
              <p className="text-xs sm:text-sm font-bold text-[#B45309] mt-0.5 tabular-nums">
                {toArabicDigits(xp)} نقطة
              </p>
            </div>
            <div className="bg-white border border-[#E5DEC9] rounded-xl p-3">
              <p className="text-[11px] text-[#64748B]">أسئلة مُتقَنة</p>
              <p className="text-xs sm:text-sm font-bold text-[#047857] mt-0.5 tabular-nums">
                {toArabicDigits(masteredCount)} سؤال
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5DEC9] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-right space-y-1 text-xs text-[#475569]">
              <p className="font-bold text-[#0F172A]">التاريخ: {displayDate}</p>
              <p>العام الدراسي {ACADEMIC_YEAR} · تحفيز منزلي</p>
              <p className="pt-2 text-[11px] text-[#64748B]">
                توقيع ولي الأمر: ..............................
              </p>
            </div>

            <IdrisiCircularSeal className="w-26 h-26 sm:w-32 sm:h-32 shrink-0" />
          </div>
        </div>
      </article>
    </div>
  );
}
