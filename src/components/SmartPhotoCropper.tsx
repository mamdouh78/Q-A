import {
  Check,
  Hand,
  Maximize2,
  RotateCw,
  ScanFace,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  type CropTransform,
  type NormalizedRect,
  buildRotatedCanvas,
  clampCropTransform,
  computeTransformForRect,
  detectStudentFaces,
  exportCroppedAvatarDataUrl,
  getCoverBaseSize,
} from '../lib/smartPhotoCrop';

interface SmartPhotoCropperProps {
  sourceImage: HTMLImageElement;
  studentName: string;
  ringHex?: string;
  onConfirm: (croppedDataUrl: string) => void;
  onCancel: () => void;
  onPickAnother?: () => void;
}

type EditorMode = 'pick' | 'manual';

const PREVIEW_SIZE = 240;

export function SmartPhotoCropper({
  sourceImage,
  studentName,
  ringHex = '#D97706',
  onConfirm,
  onCancel,
  onPickAnother,
}: SmartPhotoCropperProps) {
  const [rotation, setRotation] = useState(0);
  const [mode, setMode] = useState<EditorMode>('manual');
  const [detecting, setDetecting] = useState(true);
  const [faces, setFaces] = useState<NormalizedRect[]>([]);
  const [selectedFaceIdx, setSelectedFaceIdx] = useState<number>(0);
  const [transform, setTransform] = useState<CropTransform>({
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
  });

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, origOffsetX: 0, origOffsetY: 0 });
  const pinchRef = useRef<{ dist: number; startZoom: number } | null>(null);
  const miniCanvasRef = useRef<HTMLCanvasElement>(null);

  // Build rotated canvas + data URL for crisp rendering inside both views
  const rotatedData = useMemo(() => {
    const canvas = buildRotatedCanvas(sourceImage, rotation, 1024);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    return {
      canvas,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
    };
  }, [sourceImage, rotation]);

  // Run smart on-device face/subject detection whenever the image or rotation changes
  useEffect(() => {
    let cancelled = false;
    setDetecting(true);
    void detectStudentFaces(rotatedData.canvas).then((found) => {
      if (cancelled) return;
      setFaces(found);
      setSelectedFaceIdx(0);
      if (found.length > 0) {
        const autoTransform = computeTransformForRect(
          found[0],
          rotatedData.width,
          rotatedData.height,
          rotation,
        );
        setTransform(autoTransform);
        // Automatically open in interactive face-picker mode if multiple faces detected!
        if (found.length > 1) {
          setMode('pick');
        }
      } else {
        setTransform({ zoom: 1, offsetX: 0, offsetY: 0, rotation });
      }
      setDetecting(false);
    });
    return () => {
      cancelled = true;
    };
  }, [rotatedData, rotation]);

  // Render live circular badge preview whenever transform or rotated canvas changes
  useEffect(() => {
    const mini = miniCanvasRef.current;
    if (!mini) return;
    const ctx = mini.getContext('2d');
    if (!ctx) return;
    const size = mini.width;
    const clamped = clampCropTransform(transform, rotatedData.width, rotatedData.height);
    const { baseW, baseH } = getCoverBaseSize(rotatedData.width, rotatedData.height, size);
    const drawnW = baseW * clamped.zoom;
    const drawnH = baseH * clamped.zoom;
    const dx = size / 2 - drawnW / 2 + clamped.offsetX * size;
    const dy = size / 2 - drawnH / 2 + clamped.offsetY * size;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(rotatedData.canvas, dx, dy, drawnW, drawnH);
  }, [rotatedData, transform]);

  const applyFaceSelection = useCallback(
    (idx: number) => {
      const rect = faces[idx];
      if (!rect) return;
      setSelectedFaceIdx(idx);
      const next = computeTransformForRect(
        rect,
        rotatedData.width,
        rotatedData.height,
        rotation,
      );
      setTransform(next);
    },
    [faces, rotatedData.width, rotatedData.height, rotation],
  );

  const handleSmartRecenter = () => {
    if (faces.length > 0) {
      applyFaceSelection(selectedFaceIdx < faces.length ? selectedFaceIdx : 0);
    } else {
      setTransform({ zoom: 1, offsetX: 0, offsetY: 0, rotation });
    }
    setMode('manual');
  };

  const handleFitReset = () => {
    setTransform({ zoom: 1, offsetX: 0, offsetY: 0, rotation });
  };

  const handleRotate = () => {
    setRotation((r) => (r + 90) % 360);
  };

  const updateZoom = (nextZoom: number) => {
    setTransform((prev) =>
      clampCropTransform({ ...prev, zoom: nextZoom }, rotatedData.width, rotatedData.height),
    );
  };

  // Manual Pointer Drag (mouse + single-finger touch)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'manual') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origOffsetX: transform.offsetX,
      origOffsetY: transform.offsetY,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== 'manual' || !dragRef.current.active || dragRef.current.pointerId !== e.pointerId) {
      return;
    }
    const stageW = stageRef.current?.clientWidth || PREVIEW_SIZE;
    const dx = (e.clientX - dragRef.current.startX) / stageW;
    const dy = (e.clientY - dragRef.current.startY) / stageW;
    setTransform((prev) =>
      clampCropTransform(
        {
          ...prev,
          offsetX: dragRef.current.origOffsetX + dx,
          offsetY: dragRef.current.origOffsetY + dy,
        },
        rotatedData.width,
        rotatedData.height,
      ),
    );
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.pointerId === e.pointerId) {
      dragRef.current.active = false;
    }
  };

  // Two-finger Pinch-to-Zoom support on mobile
  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (mode !== 'manual' || e.touches.length !== 2) return;
    const t1 = e.touches[0];
    const t2 = e.touches[1];
    const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
    if (!pinchRef.current) {
      pinchRef.current = { dist, startZoom: transform.zoom };
      return;
    }
    const ratio = dist / Math.max(20, pinchRef.current.dist);
    updateZoom(pinchRef.current.startZoom * ratio);
  };

  const onTouchEnd = () => {
    pinchRef.current = null;
  };

  // Compute CSS positioning for the manual circular cropper preview
  const manualImgStyle = useMemo(() => {
    const clamped = clampCropTransform(transform, rotatedData.width, rotatedData.height);
    const { baseW, baseH } = getCoverBaseSize(rotatedData.width, rotatedData.height, 100);
    const wPct = baseW * clamped.zoom;
    const hPct = baseH * clamped.zoom;
    const leftPct = 50 - wPct / 2 + clamped.offsetX * 100;
    const topPct = 50 - hPct / 2 + clamped.offsetY * 100;
    return {
      width: `${wPct}%`,
      height: `${hPct}%`,
      left: `${leftPct}%`,
      top: `${topPct}%`,
    };
  }, [rotatedData.width, rotatedData.height, transform]);

  const handleConfirm = () => {
    const finalUrl = exportCroppedAvatarDataUrl(rotatedData.canvas, transform, 320);
    onConfirm(finalUrl);
  };

  // Tap directly inside "pick" mode to center on ANY arbitrary point in the full photo!
  const onPickCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / rect.width;
    const clickY = (e.clientY - rect.top) / rect.height;
    const customBox: NormalizedRect = {
      x: Math.max(0, clickX - 0.16),
      y: Math.max(0, clickY - 0.18),
      w: Math.min(0.32, 1 - Math.max(0, clickX - 0.16)),
      h: Math.min(0.36, 1 - Math.max(0, clickY - 0.18)),
      confidence: 1,
      source: 'portrait-center',
    };
    const next = computeTransformForRect(
      customBox,
      rotatedData.width,
      rotatedData.height,
      rotation,
    );
    setTransform(next);
  };

  const detectedSourceLabel =
    faces[0]?.source === 'face-api'
      ? `تم التعرّف تلقائياً على ${toArabicDigits(faces.length)} ${faces.length === 1 ? 'وجه' : 'وجوه'}`
      : faces[0]?.source === 'smart-heuristic'
        ? `اقتراح ذكي لـ ${toArabicDigits(faces.length)} ${faces.length === 1 ? 'منطقة' : 'مناطق'} داخل الصورة`
        : 'تم ضبط التمركز تلقائياً على وسط الصورة';

  return (
    <div className="space-y-4">
      {/* Top Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'manual' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <Hand className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            تحريك وتكبير يدوي
          </button>
          <button
            type="button"
            onClick={() => setMode('pick')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              mode === 'pick' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
            }`}
          >
            <ScanFace className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            تحديد من الصورة الكاملة
            {faces.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-gold-soft text-gold text-[10px] font-extrabold tabular-nums">
                {toArabicDigits(faces.length)}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handleRotate}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-hairline bg-canvas text-xs font-bold text-ink hover:border-accent cursor-pointer"
          title="تدوير الصورة 90 درجة"
        >
          <RotateCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          تدوير
        </button>
      </div>

      {/* Main Editor Stage + Live Badge Preview */}
      <div className="rounded-2xl border border-border-hairline bg-slate-950/95 p-4 flex flex-col sm:flex-row items-center justify-center gap-5">
        {mode === 'manual' ? (
          <div className="flex flex-col items-center gap-2">
            <div
              ref={stageRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              className="relative overflow-hidden rounded-2xl bg-slate-900 select-none touch-none cursor-grab active:cursor-grabbing shadow-inner"
              style={{ width: PREVIEW_SIZE, height: PREVIEW_SIZE }}
            >
              <img
                src={rotatedData.dataUrl}
                alt="معاينة قص صورة الطالب"
                draggable={false}
                className="absolute max-w-none pointer-events-none select-none"
                style={manualImgStyle}
              />

              {/* Circular Halo Spotlight Mask */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  boxShadow: '0 0 0 999px rgba(15, 23, 42, 0.56)',
                  border: `3px solid ${ringHex}`,
                }}
              />

              {/* Subtle crosshair guide */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-25"
              >
                <div className="w-10 h-[1px] bg-white" />
                <div className="h-10 w-[1px] bg-white absolute" />
              </div>
            </div>
            <p className="text-[11px] text-slate-300 text-center">
              اسحب الصورة بإصبعك أو بالماوس لتحريك الطالب داخل الدائرة
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 w-full max-w-[300px]">
            <div
              onClick={onPickCanvasClick}
              className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-900 cursor-crosshair select-none"
              title="اضغط في أي مكان لتحديد صورة الطالب"
            >
              <img
                src={rotatedData.dataUrl}
                alt="الصورة الكاملة لاختيار الطالب"
                draggable={false}
                className="block max-h-[240px] max-w-full w-auto h-auto mx-auto pointer-events-none"
              />

              {/* Clickable Detected Face Boxes */}
              {faces.map((f, idx) => {
                const selected = idx === selectedFaceIdx;
                return (
                  <button
                    key={`${idx}-${f.x}-${f.y}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      applyFaceSelection(idx);
                    }}
                    className={`absolute rounded-xl border-2 transition-all cursor-pointer flex items-start justify-end p-0.5 ${
                      selected
                        ? 'border-amber-400 bg-amber-400/15 shadow-md ring-2 ring-white/80'
                        : 'border-sky-300/90 bg-sky-400/10 hover:border-amber-300'
                    }`}
                    style={{
                      left: `${f.x * 100}%`,
                      top: `${f.y * 100}%`,
                      width: `${f.w * 100}%`,
                      height: `${f.h * 100}%`,
                    }}
                    title={`تحديد الوجه رقم ${toArabicDigits(idx + 1)}`}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold leading-none ${
                        selected ? 'bg-amber-400 text-slate-950' : 'bg-sky-500 text-white'
                      }`}
                    >
                      {toArabicDigits(idx + 1)}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-300 text-center">
              {detecting
                ? 'جارٍ تحليل الصورة لاكتشاف الوجوه تلقائياً...'
                : 'اضغط على رقم الوجه أو على أي مكان في الصورة لتحديد الطالب'}
            </p>
          </div>
        )}

        {/* Live Circular Badge Preview */}
        <div className="flex flex-col items-center gap-2 shrink-0">
          <div
            className="rounded-full p-1 shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${ringHex}, #15489E)`,
            }}
          >
            <canvas
              ref={miniCanvasRef}
              width={116}
              height={116}
              className="w-[104px] h-[104px] rounded-full bg-white ring-2 ring-white block"
            />
          </div>
          <div className="text-center">
            <p className="text-xs font-extrabold text-white truncate max-w-[140px]">
              {studentName}
            </p>
            <p className="text-[10px] text-amber-300 font-semibold">الشكل داخل هالة الأوسمة</p>
          </div>
        </div>
      </div>

      {/* Smart Face Detection Status & Face Picker Chips */}
      <div className="rounded-xl border border-border-hairline bg-canvas p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-ink">
            <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" aria-hidden="true" />
            {detecting ? 'جارٍ البحث الذكي عن وجه الطالب...' : detectedSourceLabel}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSmartRecenter}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold-soft border border-gold/35 text-gold text-[11px] font-bold hover:bg-gold hover:text-white transition-colors cursor-pointer"
            >
              <ScanFace className="w-3 h-3 shrink-0" aria-hidden="true" />
              تحديد ذكي
            </button>
            <button
              type="button"
              onClick={handleFitReset}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border-hairline text-ink text-[11px] font-bold hover:border-accent cursor-pointer"
            >
              <Maximize2 className="w-3 h-3 shrink-0" aria-hidden="true" />
              ملاءمة
            </button>
          </div>
        </div>

        {faces.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border-hairline">
            <span className="text-[11px] font-semibold text-ink-muted">اختر الطالب:</span>
            {faces.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  applyFaceSelection(idx);
                  setMode('manual');
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors ${
                  idx === selectedFaceIdx
                    ? 'bg-accent text-white border-accent'
                    : 'bg-surface border-border-hairline text-ink hover:border-accent/50'
                }`}
              >
                وجه {toArabicDigits(idx + 1)}
              </button>
            ))}
          </div>
        )}

        {/* Zoom Slider */}
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => updateZoom(transform.zoom - 0.2)}
            aria-label="تصغير الصورة"
            className="p-1.5 rounded-lg bg-surface border border-border-hairline text-ink hover:border-accent cursor-pointer shrink-0"
          >
            <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <input
            type="range"
            min={1}
            max={3.5}
            step={0.05}
            value={transform.zoom}
            onChange={(e) => updateZoom(parseFloat(e.target.value))}
            aria-label="مستوى التكبير"
            className="flex-1 accent-accent cursor-pointer"
          />
          <button
            type="button"
            onClick={() => updateZoom(transform.zoom + 0.2)}
            aria-label="تكبير الصورة"
            className="p-1.5 rounded-lg bg-surface border border-border-hairline text-ink hover:border-accent cursor-pointer shrink-0"
          >
            <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <span className="text-[11px] font-mono font-bold text-ink-muted w-10 text-left tabular-nums">
            {transform.zoom.toFixed(1)}×
          </span>
        </div>
      </div>

      {/* Confirm / Cancel Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-border-hairline text-xs font-bold text-ink-muted hover:text-ink cursor-pointer"
          >
            <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            إلغاء
          </button>
          {onPickAnother && (
            <button
              type="button"
              onClick={onPickAnother}
              className="px-3 py-2 rounded-xl bg-surface-muted text-xs font-bold text-ink hover:opacity-90 cursor-pointer"
            >
              صورة أخرى
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover shadow-xs cursor-pointer"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          تأكيد وحفظ الصورة
        </button>
      </div>
    </div>
  );
}
