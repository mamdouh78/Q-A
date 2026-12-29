import { Award, Printer, Search, Trash2, Trophy, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import {
  CERTIFICATE_ALBUM_EVENT,
  deleteCertificateFromAlbum,
  loadCertificateAlbum,
  type SavedCertificateEntry,
} from '../lib/certificateAlbum';
import { triggerSmartPrint } from '../lib/printAndExport';
import { CertificateLogoHeader, IdrisiCircularSeal } from './CertificateBranding';

const KIND_LABELS: Record<SavedCertificateEntry['kind'], string> = {
  honor: 'شهادة تفوّق',
  exam: 'شهادة اختبار',
  memorization: 'إتمام حفظ',
  tournament: 'بطولة الفرق',
};

interface CertificateAlbumPanelProps {
  studentFilterId?: string | null;
  onCreateNew?: () => void;
}

export function CertificateAlbumPanel({
  studentFilterId,
  onCreateNew,
}: CertificateAlbumPanelProps) {
  const [entries, setEntries] = useState<SavedCertificateEntry[]>(() => loadCertificateAlbum());
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | SavedCertificateEntry['kind']>('all');
  const [preview, setPreview] = useState<SavedCertificateEntry | null>(null);

  useEffect(() => {
    const sync = () => setEntries(loadCertificateAlbum());
    window.addEventListener(CERTIFICATE_ALBUM_EVENT, sync);
    return () => window.removeEventListener(CERTIFICATE_ALBUM_EVENT, sync);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (studentFilterId && studentFilterId !== 'all' && e.studentId && e.studentId !== studentFilterId) {
        return false;
      }
      if (kindFilter !== 'all' && e.kind !== kindFilter) return false;
      if (q && !`${e.studentName} ${e.title} ${e.reason} ${e.gradeName}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [entries, studentFilterId, kindFilter, query]);

  const formatDate = (ms: number) => {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date(ms));
    } catch {
      return ACADEMIC_YEAR;
    }
  };

  const handlePrintEntry = (entry: SavedCertificateEntry) => {
    setPreview(entry);
    window.setTimeout(() => {
      triggerSmartPrint({
        bodyClass: 'printing-certificate',
        elementId: 'album-certificate-preview',
        title: `${entry.title} — ${entry.studentName}`,
        filenameBase: 'alidrisi-saved-certificate',
        delayMs: 180,
      });
    }, 80);
  };

  return (
    <section className="space-y-4">
      <div className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#A67921] text-white flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
              ألبوم الشهادات وإنجازات الطالب
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              {toArabicDigits(entries.length)} شهادة محفوظة على هذا الجهاز · قابلة للعرض والطباعة في أي وقت
            </p>
          </div>
        </div>

        <div className="relative sm:w-56">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الطالب أو الشهادة..."
            className="w-full pr-8 pl-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs text-ink focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* Kind filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['all', 'honor', 'exam', 'memorization', 'tournament'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKindFilter(k)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              kindFilter === k
                ? 'bg-[#A67921] text-white'
                : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {k === 'all' ? 'الكل' : KIND_LABELS[k]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-surface border border-border-hairline rounded-2xl p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-gold/60 mx-auto" aria-hidden="true" />
          <p className="font-display text-base font-extrabold text-ink">
            ألبوم الشهادات فارغ حالياً
          </p>
          <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
            كل شهادة تفوق تطبعها أو بطولة فرق يفوز بها الأبناء تُحفظ تلقائياً هنا كذكرى قابلة للطباعة.
          </p>
          {onCreateNew && (
            <button
              type="button"
              onClick={onCreateNew}
              className="px-5 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
            >
              إنشاء أول شهادة تفوق
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="bg-[#FFFDF7] text-[#0F172A] border-2 border-[#D9B768] rounded-2xl p-4 space-y-3 flex flex-col shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#9A6B16]">{KIND_LABELS[entry.kind]}</p>
                  <h3 className="font-display text-base font-extrabold text-[#0F172A] mt-0.5">
                    {entry.title}
                  </h3>
                </div>
                <Award className="w-6 h-6 text-[#D97706] shrink-0" aria-hidden="true" />
              </div>

              <div className="rounded-xl bg-white border border-[#EAE0C8] p-3 text-center space-y-1">
                <p className="font-display text-lg font-extrabold text-[#15489E]">
                  {entry.studentName}
                </p>
                <p className="text-xs text-[#475569] line-clamp-2">{entry.reason}</p>
                {entry.scoreLabel && (
                  <p className="text-xs font-extrabold text-[#0F6A5B] pt-1">{entry.scoreLabel}</p>
                )}
              </div>

              <div className="mt-auto pt-2 border-t border-[#EAE0C8] flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span>{formatDate(entry.createdAt)}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreview(entry)}
                    className="px-2.5 py-1 rounded-lg bg-[#15489E] text-white font-bold cursor-pointer hover:opacity-90"
                  >
                    عرض
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintEntry(entry)}
                    aria-label="طباعة الشهادة"
                    className="p-1.5 rounded-lg bg-white border border-[#D9B768] text-[#9A6B16] cursor-pointer hover:bg-[#FAF2DE]"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCertificateFromAlbum(entry.id)}
                    aria-label="حذف الشهادة"
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="bg-surface rounded-2xl max-w-2xl w-full p-4 sm:p-5 space-y-3 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between no-print">
              <span className="font-display text-sm font-extrabold text-ink">
                معاينة الشهادة المحفوظة
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintEntry(preview)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  طباعة
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="p-1.5 rounded-lg bg-surface-muted text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <article
              id="album-certificate-preview"
              className="bg-[#FFFDF7] text-[#0F172A] border-4 border-double border-gold rounded-2xl p-6 sm:p-8 text-center space-y-4"
            >
              <CertificateLogoHeader subtitle={KIND_LABELS[preview.kind]} />
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A]">
                {preview.title}
              </h2>
              <p className="font-display text-2xl sm:text-4xl font-extrabold text-[#15489E] py-2 border-b-2 border-dashed border-gold/70 inline-block px-6">
                {preview.studentName}
              </p>
              <p className="text-sm text-[#334155] leading-relaxed">{preview.reason}</p>
              {preview.scoreLabel && (
                <p className="text-sm font-extrabold text-[#0F6A5B]">{preview.scoreLabel}</p>
              )}
              <div className="pt-4 border-t border-[#E5DEC9] flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-right text-xs text-[#475569] space-y-1">
                  <p className="font-bold text-[#0F172A]">التاريخ: {formatDate(preview.createdAt)}</p>
                  <p>الصف: {preview.gradeName} · {ACADEMIC_YEAR}</p>
                </div>
                <IdrisiCircularSeal className="w-24 h-24 sm:w-28 sm:h-28 shrink-0" />
              </div>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
