import { Check, Copy, ExternalLink, MessageCircle, Phone, X } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR } from '../data/grades';

export const DEVELOPER_INFO = {
  brand: 'برامج الإدريسي',
  developerName: 'م. ممدوح إدريس',
  phoneDisplay: '+201021115587',
  phoneHref: 'tel:+201021115587',
  whatsappHref: 'https://wa.me/201021115587',
  facebookHref: 'https://www.facebook.com/share/1DuRzT1bLV/',
} as const;

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutModal({ open, onClose }: AboutModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(DEVELOPER_INFO.phoneDisplay);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border-hairline rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-3">
          <h2 id="about-modal-title" className="font-display text-lg font-bold text-ink">
            عن التطبيق والمطور
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* App Identity */}
          <div className="flex items-start gap-4">
            <img
              src="/pwa-192x192.png"
              alt="أيقونة تطبيق سؤال وجواب - الإدريسي"
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-2xl shrink-0 shadow-sm"
            />
            <div className="space-y-1">
              <h3 className="font-display text-xl font-extrabold text-[#15489E]">
                سؤال وجواب - الإدريسي
              </h3>
              <p className="text-xs font-medium text-ink-muted">
                منهج جمهورية مصر العربية · العام الدراسي {ACADEMIC_YEAR}
              </p>
              <p className="text-sm text-ink leading-relaxed pt-1">
                تطبيق تعليمي متكامل للدراسة بنظام السؤال والجواب والبطاقات التعليمية ونماذج امتحانات منتصف العام الرسمية بتصحيح تلقائي وشهادة نتيجة فورية. يضم حساباً لولي الأمر لمتابعة الأبناء، ويعمل على الهاتف والكمبيوتر أونلاين وأوفلاين.
              </p>
            </div>
          </div>

          <div className="border-t border-border-hairline pt-5 space-y-3 text-sm">
            <p className="text-xs font-semibold text-ink-muted">مميزات المنصة</p>
            <ul className="space-y-2 text-ink leading-relaxed list-disc list-inside">
              <li>تغطية شاملة من الصف الأول الابتدائي حتى الثالث الإعدادي.</li>
              <li>نماذج امتحانات منتصف العام بمؤقت زمني وتصحيح تلقائي وشهادة تقدير.</li>
              <li>حساب أساسي لولي الأمر مع ملفات مستقلة لكل طالب باسمه وصفه وسجل درجاته.</li>
              <li>تصدير وطباعة الأسئلة PDF / Excel / JSON مع دعم العمل بدون إنترنت.</li>
            </ul>
          </div>

          {/* Developer Card */}
          <div className="bg-canvas border border-border-hairline rounded-xl p-5 space-y-4">
            <div>
              <p className="text-xs font-semibold text-accent">{DEVELOPER_INFO.brand}</p>
              <p className="font-display text-lg font-extrabold text-ink mt-0.5">
                تطوير {DEVELOPER_INFO.developerName}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-border-hairline rounded-lg px-4 py-2.5">
              <a
                href={DEVELOPER_INFO.phoneHref}
                dir="ltr"
                className="font-mono text-sm font-semibold text-ink hover:text-accent transition-colors"
              >
                {DEVELOPER_INFO.phoneDisplay}
              </a>
              <button
                type="button"
                onClick={handleCopyPhone}
                className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copied ? 'تم النسخ' : 'نسخ الرقم'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={DEVELOPER_INFO.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:bg-[#11632F] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                تواصل واتساب
              </a>
              <a
                href={DEVELOPER_INFO.phoneHref}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-surface border border-border-hairline text-ink text-sm font-semibold hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
              >
                <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                اتصال مباشر
              </a>
            </div>

            <a
              href={DEVELOPER_INFO.facebookHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#15489E] text-white text-sm font-semibold hover:bg-[#103982] transition-colors"
            >
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              صفحة برامج الإدريسي على فيسبوك
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
