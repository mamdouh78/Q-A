import { Award, MessageCircle, Printer } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { buildWhatsAppShareUrl } from '../lib/achievements';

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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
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
      <article className="bg-[#FFFDF7] border-4 border-double border-gold rounded-2xl p-6 sm:p-10 text-center relative overflow-hidden">
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="w-14 h-14 rounded-full bg-gold-soft text-gold mx-auto flex items-center justify-center border border-gold/40">
            <Award className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <p className="text-xs font-semibold text-accent">
              تطبيق سؤال وجواب - الإدريسي · شهادة تشجيع منزلية
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              شهادة تفوّق وتقدير
            </h2>
          </div>

          <p className="text-sm text-ink-muted">تُمنح بكل فخر وتقدير إلى الطالب / الطالبة</p>

          <p className="font-display text-2xl sm:text-4xl font-extrabold text-[#15489E] py-2 border-b-2 border-dashed border-gold/60 inline-block px-6">
            {studentName.trim() || 'بطل الإدريسي'}
          </p>

          <p className="text-sm sm:text-base text-ink leading-relaxed">
            {reason.trim() || 'للاجتهاد والمواظبة في المراجعة المنزلية'}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-surface border border-border-hairline rounded-xl p-3">
              <p className="text-[11px] text-ink-muted">الصف الدراسي</p>
              <p className="text-xs sm:text-sm font-bold text-ink mt-0.5 truncate">{gradeName}</p>
            </div>
            <div className="bg-surface border border-border-hairline rounded-xl p-3">
              <p className="text-[11px] text-ink-muted">المستوى</p>
              <p className="text-xs sm:text-sm font-bold text-accent mt-0.5 tabular-nums">
                {toArabicDigits(level)} · {levelTitle}
              </p>
            </div>
            <div className="bg-surface border border-border-hairline rounded-xl p-3">
              <p className="text-[11px] text-ink-muted">نقاط الإنجاز</p>
              <p className="text-xs sm:text-sm font-bold text-gold mt-0.5 tabular-nums">
                {toArabicDigits(xp)} نقطة
              </p>
            </div>
            <div className="bg-surface border border-border-hairline rounded-xl p-3">
              <p className="text-[11px] text-ink-muted">أسئلة مُتقَنة</p>
              <p className="text-xs sm:text-sm font-bold text-success mt-0.5 tabular-nums">
                {toArabicDigits(masteredCount)} سؤال
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-border-hairline/70 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
            <span>التاريخ: {displayDate}</span>
            <span>العام الدراسي {ACADEMIC_YEAR} · تحفيز منزلي غير رسمي</span>
          </div>
        </div>
      </article>
    </div>
  );
}
