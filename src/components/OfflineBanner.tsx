import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWA';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2.5 rounded-xl bg-ink text-white px-4 py-2.5 text-xs sm:text-sm font-medium shadow-lg border border-white/10"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-gold" aria-hidden="true" />
      <span>أنت تعمل الآن بدون إنترنت — بنك الأسئلة والاختبارات المحفوظة متاحة.</span>
    </div>
  );
}
