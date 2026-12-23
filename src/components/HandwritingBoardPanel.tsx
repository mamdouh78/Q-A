import { Download, Eraser, PenTool, Trash2, Undo2 } from 'lucide-react';
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';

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

export function HandwritingBoardPanel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const [paper, setPaper] = useState<PaperStyle>('arabic_lines');
  const [color, setColor] = useState('#15489E');
  const [brushSize, setBrushSize] = useState(5);
  const [eraser, setEraser] = useState(false);
  const [traceText, setTraceText] = useState('أ  ب  ت');
  const [canUndo, setCanUndo] = useState(false);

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

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const octx = out.getContext('2d');
    if (!octx) return;
    octx.fillStyle = '#FFFDF7';
    octx.fillRect(0, 0, out.width, out.height);
    octx.drawImage(canvas, 0, 0);
    const link = document.createElement('a');
    link.download = 'alidrisi-handwriting.png';
    link.href = out.toDataURL('image/png');
    link.click();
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
            onClick={handleDownload}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15489E] text-white text-xs font-semibold hover:bg-[#103980] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            حفظ صورة
          </button>
        </div>
      </div>

      {/* Drawing Surface */}
      <div className={`relative w-full h-[290px] sm:h-[340px] rounded-2xl border-2 border-border-hairline bg-[#FFFDF7] overflow-hidden ${bgClass}`}>
        {traceText && (
          <div
            aria-hidden="true"
            dir="auto"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center font-display text-5xl sm:text-7xl font-extrabold text-ink/10 tracking-wider text-center px-4"
          >
            {traceText}
          </div>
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
