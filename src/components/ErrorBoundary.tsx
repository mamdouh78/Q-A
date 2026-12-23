import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع أثناء عرض الصفحة.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReload = async () => {
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => false)));
      }
    } catch {
      // never clear localStorage so all student records stay intact
    }
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-canvas flex items-center justify-center p-6" dir="rtl">
          <div className="max-w-md w-full bg-surface border border-border-hairline rounded-xl p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-danger-soft text-danger flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-ink mb-2">تعذّر تحميل هذه الصفحة</h1>
            <p className="text-sm text-ink-muted mb-6 leading-relaxed">
              واجه التطبيق مشكلة مؤقتة. جميع بيانات الطلاب والنتائج محفوظة بأمان، اضغط إعادة التحميل للمتابعة.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              إعادة تحميل الصفحة
            </button>
            {this.state.message && (
              <details className="mt-5 text-right border-t border-border-hairline pt-3">
                <summary className="text-[11px] font-semibold text-ink-muted cursor-pointer">
                  تفاصيل تقنية للمطور
                </summary>
                <p
                  dir="ltr"
                  className="mt-2 text-[11px] font-mono text-ink-muted bg-canvas rounded-lg p-2.5 break-words text-left"
                >
                  {this.state.message}
                </p>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
