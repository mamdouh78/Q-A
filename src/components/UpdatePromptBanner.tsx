import { Download, RefreshCw, X } from 'lucide-react';
import type { AppUpdateState } from '../hooks/useAppUpdate';

interface UpdatePromptBannerProps {
  update: AppUpdateState;
}

export function UpdatePromptBanner({ update }: UpdatePromptBannerProps) {
  if (!update.bannerVisible) return null;

  const downloadLabel = update.isWindows
    ? 'تحميل وتحديث الكمبيوتر مباشرة'
    : 'تحميل ملف الأندرويد مباشرة';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-50 bg-surface border border-[#15489E]/30 shadow-xl rounded-2xl p-4 space-y-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">
              يتوفر تحديث جديد للتطبيق
              {update.latestVersion ? ` (v${update.latestVersion})` : ''}
            </p>
            <p className="text-xs text-ink-muted leading-relaxed mt-0.5">
              {update.swUpdateReady
                ? 'جاهز للتطبيق التلقائي الآن — تبقى كل بيانات الأبناء والنتائج محفوظة.'
                : 'يبدأ تحميل ملف التحديث مباشرة من الرابط الثابت دون الحاجة لفتح صفحة خارجية.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={update.dismissBanner}
          aria-label="إخفاء إشعار التحديث"
          className="p-1 rounded-md text-ink-muted hover:text-ink cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={update.dismissBanner}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-ink-muted hover:bg-surface-muted cursor-pointer"
        >
          لاحقاً
        </button>
        {update.swUpdateReady ? (
          <button
            type="button"
            onClick={update.applySwUpdate}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            تحديث الآن
          </button>
        ) : (
          <a
            href={update.directDownloadUrl}
            rel="noopener noreferrer"
            download
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            {downloadLabel}
          </a>
        )}
      </div>
    </div>
  );
}
