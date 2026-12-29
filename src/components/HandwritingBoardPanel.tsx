import { Download, Eraser, PenTool, Printer, Share2, Trash2, Undo2, Volume2, X } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';
import { exportBlobSafely, shareImageBlobOrFallback, triggerPrintImageDataUrl } from '../lib/printAndExport';
import { speakSmart } from '../lib/speech';

type PaperStyle = 'arabic_lines' | 'english_lines' | 'math_grid' | 'blank';

const BRUSH_COLORS = [
  { id: '#13221F', label: 'أسود' },
  { id: '#15489E', label: 'أزرق' },
  { id: '#0F6A5B', label: 'أخضر' },
  { id: '#DC2626', label: 'أحمر' },
  { id: '#D97706', label: 'برتقالي' },
];

const TRACE_PRESETS = [
  { label: 'بدون نموذج', value: '' },
  { label: 'أ  ب  ت', value: 'أ  ب  ت' },
  { label: 'ج  ح  خ', value: 'ج  ح  خ' },
  { label: 'مصر', value: 'مصر' },
  { label: '١  ٢  ٣', value: '١  ٢  ٣' },
  { label: 'A  B  C', value: 'A  B  C' },
  { label: 'school', value: 'school' },
  { label: '٣ + ٤ = ٧', value: '٣ + ٤ = ٧' },
];

const TRACE_QUICK_CHIPS: Record<'ar' | 'en' | 'num', string[]> = {
  ar: ['أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ر', 'س', 'ش', 'ص', 'ع', 'م', 'ن', 'هـ', 'و', 'ي'],
  en: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'M', 'S', 'a', 'b', 'c', 'm', 's'],
  num: ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '1', '2', '3', '4', '5'],
};

export function HandwritingBoardPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const [paper, setPaper] = useState<PaperStyle>('arabic_lines');
  const [color, setColor] = useState('#15489E');
  const [brushSize, setBrushSize] = useState(5);
  const [eraser, setEraser] = useState(false);
  const [traceText, setTraceText] = useState('أ  ب  ت');
  const [dottedMode, setDottedMode] = useState(true);
  const [chipGroup, setChipGroup] = useState<'ar' | 'en' | 'num'>('ar');
  const [canUndo, setCanUndo] = useState(false);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportedImg, setExportedImg] = useState<{ url: string; blob?: Blob } | null>(null);

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(rect.width * dpr));
    const h = Math.max(220, Math.floor(rect.height * dpr));
    if (canvas.width === w && canvas.height === h) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let saved: ImageData | null = null;
    if (canvas.width > 0 && canvas.height > 0) {
      try {
        saved = ctx.getImageData(0, 0, canvas.width, canvas.height);
      } catch {
        saved = null;
      }
    }
    canvas.width = w;
    canvas.height = h;
    if (saved) {
      const tmp = document.createElement('canvas');
      tmp.width = saved.width;
      tmp.height = saved.height;
      tmp.getContext('2d')?.putImageData(saved, 0, 0);
      ctx.drawImage(tmp, 0, 0, w, h);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  const getPoint = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyRef.current = [...historyRef.current.slice(-15), snapshot];
      setCanUndo(true);
    } catch {
      // ignore
    }

    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.globalCompositeOperation = eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = (eraser ? brushSize * 3.2 : brushSize) * Math.min(window.devicePixelRatio || 1, 2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length === 0) return;
    const last = historyRef.current.pop()!;
    ctx.putImageData(last, 0, 0);
    setCanUndo(historyRef.current.length > 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [];
    setCanUndo(false);
  };

  const buildExportCanvas = (): HTMLCanvasElement | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    if (!octx) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    octx.fillStyle = '#FFFDF7';
    octx.fillRect(0, 0, out.width, out.height);

    // Draw selected paper ruling onto exported image
    if (paper === 'arabic_lines') {
      octx.strokeStyle = '#CBD5E1';
      octx.lineWidth = Math.max(1, dpr);
      const step = 48 * dpr;
      for (let y = step; y < out.height; y += step) {
        octx.beginPath();
        octx.moveTo(0, y);
        octx.lineTo(out.width, y);
        octx.stroke();
      }
    } else if (paper === 'english_lines') {
      const cycle = 64 * dpr;
      octx.lineWidth = Math.max(1, dpr);
      for (let base = 0; base < out.height; base += cycle) {
        octx.strokeStyle = '#FCA5A5';
        octx.beginPath();
        octx.moveTo(0, base + 20 * dpr);
        octx.lineTo(out.width, base + 20 * dpr);
        octx.stroke();
        octx.strokeStyle = '#93C5FD';
        octx.beginPath();
        octx.moveTo(0, base + 40 * dpr);
        octx.lineTo(out.width, base + 40 * dpr);
        octx.stroke();
      }
    } else if (paper === 'math_grid') {
      octx.strokeStyle = '#E2E8F0';
      octx.lineWidth = Math.max(1, dpr);
      const step = 32 * dpr;
      for (let x = step; x < out.width; x += step) {
        octx.beginPath();
        octx.moveTo(x, 0);
        octx.lineTo(x, out.height);
        octx.stroke();
      }
      for (let y = step; y < out.height; y += step) {
        octx.beginPath();
        octx.moveTo(0, y);
        octx.lineTo(out.width, y);
        octx.stroke();
      }
    }

    if (traceText) {
      octx.save();
      octx.font = `800 ${Math.round(58 * dpr)}px Cairo, 'IBM Plex Sans Arabic', Arial, sans-serif`;
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      if (dottedMode) {
        octx.strokeStyle = 'rgba(21, 72, 158, 0.45)';
        octx.lineWidth = Math.max(2, 2.2 * dpr);
        octx.setLineDash([4 * dpr, 5 * dpr]);
        octx.strokeText(traceText, out.width / 2, out.height / 2);
        octx.fillStyle = 'rgba(21, 72, 158, 0.05)';
        octx.fillText(traceText, out.width / 2, out.height / 2);
      } else {
        octx.fillStyle = 'rgba(19, 34, 31, 0.12)';
        octx.fillText(traceText, out.width / 2, out.height / 2);
      }
      octx.restore();
    }

    octx.drawImage(canvas, 0, 0);

    // Subtle copyright stamp along bottom edge
    octx.save();
    octx.fillStyle = 'rgba(21, 72, 158, 0.55)';
    octx.font = `700 ${Math.max(11, Math.round(12 * dpr))}px Cairo, 'IBM Plex Sans Arabic', Arial, sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'bottom';
    octx.fillText('سؤال وجواب - الإدريسي © ٢٠٢٦/٢٠٢٧', out.width / 2, out.height - Math.max(4, Math.round(6 * dpr)));
    octx.restore();

    return out;
  };

  const handlePrintDrawing = () => {
    const out = buildExportCanvas();
    if (!out) return;
    triggerPrintImageDataUrl(out.toDataURL('image/png'), 'سبورة الكتابة والخط — الإدريسي', (msg) => {
      setExportStatus(msg);
      window.setTimeout(() => setExportStatus(null), 5000);
    });
  };

  const handleDownload = async () => {
    const out = buildExportCanvas();
    if (!out) return;

    const blob = await new Promise<Blob | null>((resolve) => {
      out.toBlob((b) => resolve(b), 'image/png');
    });

    if (blob) {
      const res = await exportBlobSafely(blob, 'alidrisi-handwriting.png', 'سبورة الكتابة والرسم — الإدريسي');
      setExportedImg({ url: res.dataUrl || out.toDataURL('image/png'), blob });
      setExportStatus('تم تصدير الرسم كصورة PNG بنجاح ✓');
    } else {
      const url = out.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'alidrisi-handwriting.png';
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportedImg({ url });
      setExportStatus('تم تجهيز الصورة للحفظ ✓');
    }
    window.setTimeout(() => setExportStatus(null), 5000);
  };

  const bgClass =
    paper === 'arabic_lines'
      ? 'bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_47px,#CBD5E1_48px)]'
      : paper === 'english_lines'
        ? 'bg-[repeating-linear-gradient(to_bottom,transparent_0px,transparent_19px,#FCA5A5_20px,transparent_21px,transparent_39px,#93C5FD_40px,transparent_41px,transparent_63px)]'
        : paper === 'math_grid'
          ? 'bg-[linear-gradient(to_right,#E2E8F0_1px,transparent_1px),linear-gradient(to_bottom,#E2E8F0_1px,transparent_1px)] [background-size:32px_32px]'
          : '';

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <PenTool className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              سبورة الكتابة والخط السحرية
            </h2>
            <p className="text-xs text-ink-muted">
              تدرّب باللمس أو الماوس على كتابة الحروف والأرقام وحل المسائل فوق السطور مباشرة.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'arabic_lines' as const, label: 'سطور عربي' },
            { id: 'english_lines' as const, label: 'سطور إنجليزي' },
            { id: 'math_grid' as const, label: 'مربعات حساب' },
            { id: 'blank' as const, label: 'بيضاء' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPaper(opt.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                paper === opt.id
                  ? 'bg-accent text-white'
                  : 'bg-canvas border border-border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tools Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            {BRUSH_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-label={`لون ${c.label}`}
                onClick={() => {
                  setColor(c.id);
                  setEraser(false);
                }}
                style={{ backgroundColor: c.id }}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                  !eraser && color === c.id ? 'border-gold scale-110 ring-2 ring-gold/30' : 'border-white shadow-xs'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => setEraser((e) => !e)}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
              eraser
                ? 'bg-gold-soft border-gold text-gold'
                : 'bg-canvas border-border-hairline text-ink hover:border-accent'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            مسّاحة
          </button>

          <select
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            aria-label="سمك القلم"
            className="px-2.5 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs font-semibold text-ink cursor-pointer"
          >
            <option value={3}>خط رفيع</option>
            <option value={5}>خط متوسط</option>
            <option value={9}>خط عريض</option>
          </select>

          <select
            value={traceText}
            onChange={(e) => setTraceText(e.target.value)}
            aria-label="نموذج للتدريب والتتبع"
            className="px-2.5 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs font-semibold text-ink cursor-pointer"
          >
            {TRACE_PRESETS.map((p) => (
              <option key={p.label} value={p.value}>
                نموذج: {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={handleUndo}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs font-semibold text-ink hover:border-accent disabled:opacity-40 cursor-pointer disabled:cursor-default"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            تراجع
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs font-semibold text-danger hover:bg-danger-soft cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            مسح
          </button>
          <button
            type="button"
            onClick={handlePrintDrawing}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/60 text-[#B45309] text-xs font-semibold hover:bg-[#FEF3C7] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            طباعة الرسم
          </button>
          <button
            type="button"
            onClick={() => void handleDownload()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15489E] text-white text-xs font-semibold hover:bg-[#103980] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            تصدير الرسم (صورة)
          </button>
        </div>
      </div>

      {(exportStatus || exportedImg) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-success-soft border border-success/30 px-3.5 py-2 text-xs font-bold text-success">
          <span>{exportStatus || 'الرسم جاهز للحفظ أو المشاركة:'}</span>
          {exportedImg && (
            <div className="flex items-center gap-2">
              <a
                href={exportedImg.url}
                download="alidrisi-handwriting.png"
                className="px-2.5 py-1 rounded-lg bg-white border border-success/30 text-success hover:bg-canvas"
              >
                تحميل الصورة
              </a>
              {exportedImg.blob && (
                <button
                  type="button"
                  onClick={() =>
                    void shareImageBlobOrFallback(
                      exportedImg.blob!,
                      'alidrisi-handwriting.png',
                      'سبورة الكتابة والرسم — الإدريسي',
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-success text-white hover:opacity-90 cursor-pointer"
                >
                  <Share2 className="w-3 h-3" aria-hidden="true" />
                  مشاركة
                </button>
              )}
              <button
                type="button"
                onClick={() => setExportedImg(null)}
                aria-label="إغلاق التنبيه"
                className="p-1 rounded hover:bg-white/60 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Dotted Tracing Letter Picker Bar */}
      <div className="bg-canvas border border-border-hairline rounded-xl p-2.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDottedMode((d) => !d)}
              className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition-colors ${
                dottedMode
                  ? 'bg-[#15489E] border-[#15489E] text-white'
                  : 'bg-surface border-border-hairline text-ink-muted hover:text-ink'
              }`}
            >
              {dottedMode ? 'وضع التنقيط مفعّل ✓' : 'تفعيل وضع التنقيط'}
            </button>

            <div className="inline-flex items-center gap-0.5 p-0.5 bg-surface-muted rounded-lg">
              {(
                [
                  { id: 'ar', label: 'عربي' },
                  { id: 'en', label: 'English' },
                  { id: 'num', label: 'أرقام' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setChipGroup(g.id)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer ${
                    chipGroup === g.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {traceText && (
            <button
              type="button"
              onClick={() =>
                speakSmart(traceText.replace(/\s+/g, ' '), {
                  lang: /[A-Za-z]/.test(traceText) ? 'en' : 'ar',
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-[11px] font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              اسمع النطق
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TRACE_QUICK_CHIPS[chipGroup].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => {
                setTraceText(ch);
                setDottedMode(true);
                speakSmart(ch, { lang: chipGroup === 'en' ? 'en' : 'ar' });
              }}
              className={`min-w-[34px] h-8 px-2 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                traceText === ch
                  ? 'bg-[#15489E] border-[#15489E] text-white'
                  : 'bg-surface border-border-hairline text-ink hover:border-[#15489E]'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>
      </div>

      {/* Drawing Surface */}
      <div className={`relative w-full h-[290px] sm:h-[340px] rounded-2xl border-2 border-border-hairline bg-[#FFFDF7] overflow-hidden ${bgClass}`}>
        {traceText && (
          <svg
            aria-hidden="true"
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMid meet"
            className="pointer-events-none select-none absolute inset-0 w-full h-full"
          >
            <text
              x="400"
              y="175"
              textAnchor="middle"
              dominantBaseline="middle"
              fontFamily="Cairo, 'IBM Plex Sans Arabic', Arial, sans-serif"
              fontWeight="800"
              fontSize={traceText.length <= 2 ? '190' : traceText.length <= 6 ? '115' : '78'}
              fill={dottedMode ? 'rgba(21,72,158,0.05)' : 'rgba(19,34,31,0.11)'}
              stroke={dottedMode ? 'rgba(21,72,158,0.52)' : 'none'}
              strokeWidth={dottedMode ? '3.5' : '0'}
              strokeDasharray={dottedMode ? '7 8' : undefined}
              strokeLinecap="round"
            >
              {traceText}
            </text>
          </svg>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="relative z-10 w-full h-full touch-none cursor-crosshair"
        />
      </div>
    </section>
  );
}
