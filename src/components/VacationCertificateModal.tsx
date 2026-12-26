import { Award, MessageCircle, Printer, Star, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { buildWhatsAppShareUrl } from '../lib/achievements';
import { triggerSmartPrint } from '../lib/printAndExport';
import { CertificateLogoHeader, IdrisiCircularSeal } from './CertificateBranding';

interface VacationCertificateModalProps {
  open: boolean;
  onClose: () => void;
  defaultStudentName: string;
  gradeName: string;
  completedMissions: number;
  totalMissions: number;
  earnedStars: number;
}

export function VacationCertificateModal({
  open,
  onClose,
  defaultStudentName,
  gradeName,
  completedMissions,
  totalMissions,
  earnedStars,
}: VacationCertificateModalProps) {
  const [studentName, setStudentName] = useState(defaultStudentName || 'بطل الإدريسي');

  useEffect(() => {
    setStudentName(defaultStudentName || 'بطل الإدريسي');
  }, [defaultStudentName]);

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

  const percent = totalMissions > 0 ? Math.round((completedMissions / totalMissions) * 100) : 0;
  const starRating = percent >= 100 ? 5 : percent >= 66 ? 4 : percent >= 33 ? 3 : 2;
  const titleBadge =
    percent >= 100
      ? 'بطل الإجازة الذهبي — جاهز للترم الثاني'
      : percent >= 50
        ? 'نجم الإجازة المثابر'
        : 'مشارك متميز في خطة الإجازة';

  const shareText = [
    `شهادة إنجاز إجازة نصف العام`,
    `تطبيق سؤال وجواب - الإدريسي (${ACADEMIC_YEAR})`,
    `الطالب البطل: ${studentName.trim() || 'بطل الإدريسي'}`,
    `الصف: ${gradeName}`,
    `المهام المنجزة: ${toArabicDigits(completedMissions)} / ${toArabicDigits(totalMissions)} (${toArabicDigits(percent)}٪)`,
    `الوسام: ${titleBadge}`,
    `رصيد النجوم المكتسبة: ${toArabicDigits(earnedStars)} نجمة`,
  ].join('\n');

  const handlePrint = () => {
    triggerSmartPrint({
      bodyClass: 'printing-certificate',
      elementId: 'vacation-certificate-sheet',
      title: `شهادة إجازة نصف العام — ${studentName.trim() || 'بطل الإدريسي'}`,
      filenameBase: 'alidrisi-vacation-certificate',
      delayMs: 140,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="شهادة إنجاز إجازة نصف العام"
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
          id="vacation-certificate-sheet"
          className="bg-gradient-to-b from-[#FFFDF7] to-[#FEF9EC] text-[#0F172A] border-4 border-double border-amber-500 rounded-2xl p-5 sm:p-8 text-center space-y-4 relative overflow-hidden"
        >
          <CertificateLogoHeader subtitle={`شهادة إنجاز إجازة نصف العام · ${ACADEMIC_YEAR}`} />

          <div className="space-y-1.5 pt-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
              <Award className="w-3.5 h-3.5" aria-hidden="true" />
              {titleBadge}
            </div>
            <p className="text-xs sm:text-sm text-slate-600 pt-1">
              يُمنح هذا التقدير بكل فخر إلى الطالب البطل:
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#15489E]">
              {studentName.trim() || 'بطل الإدريسي'}
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-slate-700">{gradeName}</p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto pt-2">
            <div className="rounded-xl bg-white border border-amber-200 p-2.5">
              <p className="text-[11px] text-slate-500">المهام المنجزة</p>
              <p className="font-display text-base sm:text-lg font-extrabold text-[#15489E] tabular-nums">
                {toArabicDigits(completedMissions)} / {toArabicDigits(totalMissions)}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-amber-200 p-2.5">
              <p className="text-[11px] text-slate-500">نسبة الإنجاز</p>
              <p className="font-display text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums">
                {toArabicDigits(percent)}٪
              </p>
            </div>
            <div className="rounded-xl bg-white border border-amber-200 p-2.5">
              <p className="text-[11px] text-slate-500">نجوم الإجازة</p>
              <p className="font-display text-base sm:text-lg font-extrabold text-amber-600 tabular-nums">
                {toArabicDigits(earnedStars)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-1 py-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                className={`w-6 h-6 ${
                  i < starRating ? 'text-amber-500 fill-amber-400' : 'text-slate-300'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>

          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            تقديراً لالتزامه وحرصه على المراجعة والتعلّم الممتع خلال إجازة نصف العام، متمنّين له
            تفوقاً دائماً وبداية قوية في الفصل الدراسي الثاني.
          </p>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-amber-200/80 text-[11px] text-slate-600">
            <span className="font-semibold">التاريخ: {displayDate}</span>
            <IdrisiCircularSeal />
            <span className="font-bold text-[#15489E]">سؤال وجواب - الإدريسي</span>
          </div>
        </article>

        <div className="no-print flex flex-wrap items-center justify-end gap-2.5">
          <a
            href={buildWhatsAppShareUrl(shareText)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-bold hover:bg-emerald-700"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            مشاركة عبر واتساب
          </a>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-bold hover:opacity-95 cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            طباعة الشهادة / PDF
          </button>
        </div>
      </div>
    </div>
  );
}
