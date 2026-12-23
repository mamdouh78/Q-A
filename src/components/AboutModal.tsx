import { Check, Copy, Download, ExternalLink, MessageCircle, Phone, RefreshCw, X } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR } from '../data/grades';
import type { AppUpdateState } from '../hooks/useAppUpdate';
import { GITHUB_RELEASES_URL } from '../lib/version';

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
  update: AppUpdateState;
  onClose: () => void;
}

export function AboutModal({ open, update, onClose }: AboutModalProps) {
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

          {/* Version & App Updates Section */}
          <div className="bg-accent-soft/50 border border-accent/20 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-accent">الإصدار والتحديثات</p>
                <p className="text-sm font-bold text-ink font-mono tabular-nums mt-0.5">
                  v{update.currentVersion}
                </p>
              </div>
              <button
                type="button"
                disabled={update.checking}
                onClick={update.checkForUpdates}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${update.checking ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {update.checking ? 'جارٍ الفحص...' : 'التحقق من وجود تحديثات'}
              </button>
            </div>

            {update.status === 'up_to_date' && (
              <p className="text-xs font-semibold text-success">
                أنت تستخدم أحدث إصدار متاح من التطبيق حالياً.
              </p>
            )}
            {update.status === 'offline' && (
              <p className="text-xs font-semibold text-gold">
                لا يوجد اتصال بالإنترنت حالياً. يرجى المحاولة عند توفر الإنترنت.
              </p>
            )}
            {update.status === 'error' && (
              <p className="text-xs font-semibold text-danger">
                {update.errorMessage || 'تعذّر التحقق من التحديثات حالياً.'}
              </p>
            )}
            {update.permissionRequired && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-semibold text-gold leading-relaxed">
                  اسمح للتطبيق بخيار «تثبيت التطبيقات غير المعروفة»، ثم اضغط الزر بالأسفل لإكمال التثبيت داخل التطبيق مباشرة.
                </p>
                <button
                  type="button"
                  onClick={update.installDownloadedUpdate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  تثبيت التحديث الآن
                </button>
              </div>
            )}
            {update.downloading && (
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs font-semibold text-accent">
                  <span>جارٍ تنزيل التحديث داخل التطبيق...</span>
                  <span className="tabular-nums">{update.downloadPercent}%</span>
                </div>
                <div className="w-full h-2 bg-surface rounded-full overflow-hidden border border-accent/20">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-200"
                    style={{ width: `${Math.max(4, update.downloadPercent)}%` }}
                  />
                </div>
              </div>
            )}
            {(update.status === 'update_found' || update.downloadedReady) && !update.downloading && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-ink">
                  {update.downloadedReady
                    ? 'تم تنزيل التحديث وجاهز للتثبيت'
                    : 'يتوفر تحديث جديد'}
                  {update.latestVersion ? ` (v${update.latestVersion})` : ''} — يتم التحديث داخل التطبيق مع الحفاظ على جميع بيانات الأبناء والنتائج.
                </p>
                {update.releaseNotes && (
                  <p className="text-xs text-ink-muted leading-relaxed">{update.releaseNotes}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={
                      update.downloadedReady ? update.installDownloadedUpdate : update.startInAppUpdate
                    }
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-xs font-semibold cursor-pointer ${
                      update.downloadedReady
                        ? 'bg-success hover:opacity-95'
                        : 'bg-[#15489E] hover:bg-[#103982]'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    {update.downloadedReady ? 'تثبيت وإعادة التشغيل الآن' : 'تحديث الآن داخل التطبيق'}
                  </button>
                </div>
              </div>
            )}

            <details className="border-t border-accent/15 pt-3 group">
              <summary className="text-[11px] font-bold text-ink-muted cursor-pointer hover:text-accent list-none flex items-center justify-between">
                <span>تثبيت التطبيق لأول مرة على جهاز جديد</span>
                <span className="text-[10px]">عرض الروابط</span>
              </summary>
              <div className="space-y-2 pt-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={update.apkDownloadUrl}
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface border border-border-hairline text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    نسخة الأندرويد (APK)
                  </a>
                  <a
                    href={update.exeDownloadUrl}
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-surface border border-border-hairline text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    نسخة الكمبيوتر (EXE)
                  </a>
                </div>
                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-accent transition-colors"
                >
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  أرشيف الإصدارات على GitHub
                </a>
              </div>
            </details>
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
