/**
 * Smart 100% offline on-device photo framing & face/subject detection helpers.
 * Never uploads student photos to any server.
 */

export interface NormalizedRect {
  /** 0..1 relative to rotated image width/height */
  x: number;
  y: number;
  w: number;
  h: number;
  confidence: number;
  source: 'face-api' | 'smart-heuristic' | 'portrait-center';
}

export interface CropTransform {
  /** Zoom factor >= 1 relative to "cover" fit inside the square viewport */
  zoom: number;
  /** Offset in normalized viewport units (-1..1 range roughly, clamped during draw/export) */
  offsetX: number;
  offsetY: number;
  /** Clockwise rotation in degrees: 0 | 90 | 180 | 270 */
  rotation: number;
}

interface NativeFaceDetectorResult {
  boundingBox: DOMRectReadOnly;
}

interface NativeFaceDetector {
  detect(source: ImageBitmapSource): Promise<NativeFaceDetectorResult[]>;
}

declare global {
  interface Window {
    FaceDetector?: new (options?: { fastMode?: boolean; maxDetectedFaces?: number }) => NativeFaceDetector;
  }
}

/**
 * Reads an image file into an HTMLImageElement (with EXIF orientation respected by modern browsers).
 */
export function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('invalid-type'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read-failed'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('decode-failed'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Renders the source image onto an offscreen canvas with the given 90-degree rotation applied.
 */
export function buildRotatedCanvas(
  img: HTMLImageElement,
  rotation: number,
  maxDimension = 1280,
): HTMLCanvasElement {
  const normRot = ((rotation % 360) + 360) % 360;
  const swap = normRot === 90 || normRot === 270;
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;

  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH, 1));
  const scaledW = Math.max(1, Math.round(srcW * scale));
  const scaledH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = swap ? scaledH : scaledW;
  canvas.height = swap ? scaledW : scaledH;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((normRot * Math.PI) / 180);
  ctx.drawImage(img, -scaledW / 2, -scaledH / 2, scaledW, scaledH);
  ctx.restore();
  return canvas;
}

/**
 * Computes candidate face/head rectangles inside the rotated canvas.
 * 1) Uses native browser `FaceDetector` API when available (Chrome/Android WebView/Edge) to catch all faces in group photos!
 * 2) Falls back to a fast pure-TS skin-tone + upper-center saliency cluster finder for offline Safari/Firefox/Desktop.
 */
export async function detectStudentFaces(canvas: HTMLCanvasElement): Promise<NormalizedRect[]> {
  const w = canvas.width;
  const h = canvas.height;
  if (w < 10 || h < 10) return [];

  // Strategy 1: Native on-device FaceDetector API
  if (typeof window !== 'undefined' && typeof window.FaceDetector === 'function') {
    try {
      const detector = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 8 });
      const detected = await detector.detect(canvas);
      if (detected.length > 0) {
        const rects: NormalizedRect[] = detected
          .map((d) => {
            const b = d.boundingBox;
            // Expand slightly so hair & chin fit gracefully inside the circular badge halo
            const padX = b.width * 0.22;
            const padTop = b.height * 0.34;
            const padBottom = b.height * 0.22;
            const x = Math.max(0, b.x - padX);
            const y = Math.max(0, b.y - padTop);
            const rw = Math.min(w - x, b.width + padX * 2);
            const rh = Math.min(h - y, b.height + padTop + padBottom);
            return {
              x: x / w,
              y: y / h,
              w: Math.max(0.08, rw / w),
              h: Math.max(0.08, rh / h),
              confidence: 0.95,
              source: 'face-api' as const,
            };
          })
          // Sort largest / most prominent face first
          .sort((a, b) => b.w * b.h - a.w * a.h);
        if (rects.length > 0) return rects;
      }
    } catch {
      // Fall through cleanly to offline heuristic analyzer
    }
  }

  // Strategy 2: Pure-TS offline skin-tone + edge-saliency cluster scan (96px max)
  try {
    const sampleMax = 96;
    const scale = Math.min(1, sampleMax / Math.max(w, h));
    const sw = Math.max(16, Math.round(w * scale));
    const sh = Math.max(16, Math.round(h * scale));
    const tmp = document.createElement('canvas');
    tmp.width = sw;
    tmp.height = sh;
    const tctx = tmp.getContext('2d');
    if (!tctx) return [fallbackPortraitRect(w, h)];
    tctx.drawImage(canvas, 0, 0, sw, sh);
    const { data } = tctx.getImageData(0, 0, sw, sh);

    // Build YCbCr skin-tone likelihood map (works across diverse Egyptian skin tones)
    const skin = new Float32Array(sw * sh);
    let totalSkin = 0;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        const isSkin =
          luma > 42 &&
          luma < 245 &&
          cb >= 77 &&
          cb <= 129 &&
          cr >= 132 &&
          cr <= 176;
        if (isSkin) {
          // Gently favor upper-center regions where faces typically appear in portraits
          const nx = x / sw;
          const ny = y / sh;
          const centerWeight = 1 - Math.abs(nx - 0.5) * 0.55;
          const upperWeight = ny < 0.72 ? 1.15 : 0.55;
          const score = centerWeight * upperWeight;
          skin[y * sw + x] = score;
          totalSkin += score;
        }
      }
    }

    if (totalSkin > 12) {
      // Find up to 2–3 distinct dense windows using a coarse grid search
      const winSize = Math.max(8, Math.round(Math.min(sw, sh) * 0.24));
      const candidates: { cx: number; cy: number; score: number }[] = [];
      const step = Math.max(2, Math.floor(winSize / 3));

      for (let gy = 0; gy <= sh - winSize; gy += step) {
        for (let gx = 0; gx <= sw - winSize; gx += step) {
          let sum = 0;
          for (let yy = gy; yy < gy + winSize; yy += 2) {
            const row = yy * sw;
            for (let xx = gx; xx < gx + winSize; xx += 2) {
              sum += skin[row + xx];
            }
          }
          if (sum > 6) {
            candidates.push({
              cx: gx + winSize / 2,
              cy: gy + winSize / 2,
              score: sum,
            });
          }
        }
      }

      candidates.sort((a, b) => b.score - a.score);

      // Non-maximum suppression to surface distinct people in group photos
      const picked: { cx: number; cy: number; score: number }[] = [];
      for (const c of candidates) {
        const tooClose = picked.some(
          (p) => Math.hypot(p.cx - c.cx, p.cy - c.cy) < winSize * 0.95,
        );
        if (!tooClose) {
          picked.push(c);
          if (picked.length >= 4) break;
        }
      }

      if (picked.length > 0 && picked[0].score > 14) {
        // Keep only meaningfully strong secondary faces
        const strong = picked.filter((p) => p.score >= picked[0].score * 0.55);
        return strong.map((p) => {
          const boxPx = winSize * 1.45;
          const bx = Math.max(0, p.cx - boxPx / 2);
          const by = Math.max(0, p.cy - boxPx * 0.56);
          const bw = Math.min(sw - bx, boxPx);
          const bh = Math.min(sh - by, boxPx);
          return {
            x: bx / sw,
            y: by / sh,
            w: bw / sw,
            h: bh / sh,
            confidence: 0.65,
            source: 'smart-heuristic' as const,
          };
        });
      }
    }
  } catch {
    // ignore heuristic error
  }

  return [fallbackPortraitRect(w, h)];
}

function fallbackPortraitRect(w: number, h: number): NormalizedRect {
  const isTall = h > w * 1.15;
  const side = Math.min(w, h) * (isTall ? 0.72 : 0.78);
  const cx = w / 2;
  const cy = isTall ? h * 0.36 : h * 0.46;
  return {
    x: Math.max(0, cx - side / 2) / w,
    y: Math.max(0, cy - side / 2) / h,
    w: Math.min(w, side) / w,
    h: Math.min(h, side) / h,
    confidence: 0.4,
    source: 'portrait-center',
  };
}

/**
 * Computes the base "cover" scale for drawing `imgW × imgH` inside a square `viewSize × viewSize` circle.
 */
export function getCoverBaseSize(imgW: number, imgH: number, viewSize: number): {
  baseW: number;
  baseH: number;
} {
  const scale = Math.max(viewSize / Math.max(imgW, 1), viewSize / Math.max(imgH, 1));
  return {
    baseW: imgW * scale,
    baseH: imgH * scale,
  };
}

/**
 * Clamps pan offsets so the rotated photo always completely fills the circular crop area with no blank corners.
 */
export function clampCropTransform(
  transform: CropTransform,
  imgW: number,
  imgH: number,
): CropTransform {
  const zoom = Math.min(4, Math.max(1, transform.zoom));
  const { baseW, baseH } = getCoverBaseSize(imgW, imgH, 1);
  const drawnW = baseW * zoom;
  const drawnH = baseH * zoom;
  const maxOffsetX = Math.max(0, (drawnW - 1) / 2);
  const maxOffsetY = Math.max(0, (drawnH - 1) / 2);
  return {
    zoom,
    offsetX: Math.max(-maxOffsetX, Math.min(maxOffsetX, transform.offsetX)),
    offsetY: Math.max(-maxOffsetY, Math.min(maxOffsetY, transform.offsetY)),
    rotation: ((transform.rotation % 360) + 360) % 360,
  };
}

/**
 * Calculates a CropTransform that centers and neatly zooms the circular viewport onto a detected rectangle.
 */
export function computeTransformForRect(
  rect: NormalizedRect,
  imgW: number,
  imgH: number,
  rotation: number,
): CropTransform {
  const { baseW, baseH } = getCoverBaseSize(imgW, imgH, 1);
  const rectWInBase = rect.w * baseW;
  const rectHInBase = rect.h * baseH;
  const targetSpan = Math.max(rectWInBase, rectHInBase, 0.22);
  // Make detected face fill ~78% of the circular halo nicely
  const desiredZoom = Math.min(3.5, Math.max(1, 0.82 / targetSpan));

  const rectCx = rect.x + rect.w / 2;
  const rectCy = rect.y + rect.h / 2;

  const offsetX = (0.5 - rectCx) * baseW * desiredZoom;
  const offsetY = (0.5 - rectCy) * baseH * desiredZoom;

  return clampCropTransform(
    { zoom: desiredZoom, offsetX, offsetY, rotation },
    imgW,
    imgH,
  );
}

/**
 * Renders the final cropped square avatar directly from the rotated canvas at crisp 320×320 resolution.
 */
export function exportCroppedAvatarDataUrl(
  rotatedCanvas: HTMLCanvasElement,
  transform: CropTransform,
  outputSize = 320,
): string {
  const clamped = clampCropTransform(transform, rotatedCanvas.width, rotatedCanvas.height);
  const { baseW, baseH } = getCoverBaseSize(
    rotatedCanvas.width,
    rotatedCanvas.height,
    outputSize,
  );
  const drawnW = baseW * clamped.zoom;
  const drawnH = baseH * clamped.zoom;
  const dx = outputSize / 2 - drawnW / 2 + clamped.offsetX * outputSize;
  const dy = outputSize / 2 - drawnH / 2 + clamped.offsetY * outputSize;

  const out = document.createElement('canvas');
  out.width = outputSize;
  out.height = outputSize;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('canvas-failed');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outputSize, outputSize);
  ctx.drawImage(rotatedCanvas, dx, dy, drawnW, drawnH);
  return out.toDataURL('image/jpeg', 0.82);
}
