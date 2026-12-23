import { CheckCircle2, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { toArabicDigits } from '../data/grades';
import type { AppUpdateState } from '../hooks/useAppUpdate';

interface UpdatePromptBannerProps {
  update: AppUpdateState;
}

export function UpdatePromptBanner({ update }: UpdatePromptBannerProps) {
  if (!update.bannerVisible) return null;

  const primaryLabel = update.downloading
    ? `جارٍ التحديث... ${toArabicDigits(update.downloadPercent)}٪`
    : update.downloadedReady || update.permissionRequired
      ? 'تثبيت التحديث الآن'
      : 'تحديث الآن داخل التطبيق';

  const subtitle = update.downloading
    ? 'يتم تحميل التحديث الآن داخل البرنامج — لا تغلق التطبيق حتى يكتمل.'
    : update.permissionRequired
      ? 'اسمح بخيار «تثبيت التطبيقات غير المعروفة» من الشاشة التي فُتحت، ثم اضغط «تثبيت التحديث الآن».'
      : update.downloadedReady
        ? 'تم تحميل التحديث بالكامل داخل التطبيق وجاهز للتثبيت مع الحفاظ على كل بياناتك.'
        : update.errorMessage
          ? update.errorMessage
          : 'سيتم التحديث مباشرة داخل التطبيق مع الحفاظ على جميع بيانات الأبناء والنتائج.';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-surface border border-[#15489E]/30 shadow-xl rounded-2xl p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              update.downloadedReady
                ? 'bg-success-soft text-success'
                : update.permissionRequired
                  ? 'bg-gold-soft text-gold'
                  : 'bg-accent-soft text-accent'
            }`}
          >
            {update.downloadedReady ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : update.permissionRequired ? (
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            ) : (
              <RefreshCw
                className={`w-4 h-4 ${update.downloading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">
              {update.downloadedReady
                ? 'التحديث جاهز للتثبيت'
                : update.downloading
                  ? 'جارٍ تنزيل التحديث داخل التطبيق'
                  : 'يتوفر تحديث جديد للتطبيق'}
              {update.latestVersion ? ` (v${update.latestVersion})` : ''}
            </p>
            <p className="text-xs text-ink-muted leading-relaxed mt-0.5">{subtitle}</p>
          </div>
        </div>
        {!update.downloading && (
          <button
            type="button"
            onClick={update.dismissBanner}
            aria-label="إخفاء إشعار التحديث"
            className="p-1 rounded-md text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {update.downloading && (
        <div className="space-y-1">
          <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-200"
              style={{ width: `${Math.max(4, update.downloadPercent)}%` }}
            />
          </div>
          <p className="text-[11px] font-semibold text-accent text-left tabular-nums">
            {toArabicDigits(update.downloadPercent)}٪
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {update.downloading ? (
          update.runtime === 'android-native' && (
            <button
              type="button"
              onClick={update.cancelInAppDownload}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-ink-muted hover:bg-surface-muted cursor-pointer"
            >
              إلغاء
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={update.dismissBanner}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-ink-muted hover:bg-surface-muted cursor-pointer"
          >
            لاحقاً
          </button>
        )}

        <button
          type="button"
          disabled={update.downloading}
          onClick={
            update.downloadedReady || update.permissionRequired
              ? update.installDownloadedUpdate
              : update.startInAppUpdate
          }
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover disabled:opacity-75 cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${update.downloading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {primaryLabel}
        </button>
      </div>
    </div>
  );
}
