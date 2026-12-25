export interface NativeDeviceToolsBridge {
  printCurrentPage?: (options: { jobName?: string }) => Promise<{ ok?: boolean }>;
  saveAndShareFile?: (options: {
    base64Data: string;
    mimeType: string;
    filename: string;
    title?: string;
  }) => Promise<{ ok?: boolean; savedToDownloads?: boolean }>;
}

const PRINT_ROOT_ID = 'alidrisi-print-root';
const PRINTING_BODY_CLASS = 'alidrisi-printing';
let activePrintCleanupTimer = 0;
let activePrintCleanupListener: (() => void) | null = null;

function getNativeDeviceTools(): NativeDeviceToolsBridge | null {
  try {
    const w = window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: {
          NativeDeviceTools?: NativeDeviceToolsBridge;
        };
      };
    };
    if (w.Capacitor?.Plugins?.NativeDeviceTools) {
      return w.Capacitor.Plugins.NativeDeviceTools;
    }
    return null;
  } catch {
    return null;
  }
}

export function isRunningInsideIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

export interface ExportResult {
  ok: boolean;
  method: 'native' | 'download' | 'share';
  dataUrl?: string;
}

export async function exportBlobSafely(
  blob: Blob,
  filename: string,
  shareTitle?: string,
): Promise<ExportResult> {
  const nativePlugin = getNativeDeviceTools();
  if (nativePlugin?.saveAndShareFile) {
    try {
      const base64Data = await blobToBase64(blob);
      await nativePlugin.saveAndShareFile({
        base64Data,
        mimeType: blob.type || 'application/octet-stream',
        filename,
        title: shareTitle || filename,
      });
      const dataUrl = await blobToDataUrl(blob).catch(() => undefined);
      return { ok: true, method: 'native', dataUrl };
    } catch {
      // Fall through to browser download / share
    }
  }

  let dataUrl: string | undefined;
  try {
    dataUrl = await blobToDataUrl(blob);
  } catch {
    dataUrl = undefined;
  }

  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    window.setTimeout(() => {
      if (link.parentNode) {
        link.parentNode.removeChild(link);
      }
      URL.revokeObjectURL(url);
    }, 4000);
    return { ok: true, method: 'download', dataUrl };
  } catch {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
        await navigator.share({ title: shareTitle || filename, files: [file] });
        return { ok: true, method: 'share', dataUrl };
      } catch {
        // ignore share cancellation
      }
    }
    return { ok: Boolean(dataUrl), method: 'download', dataUrl };
  }
}

export async function shareImageBlobOrFallback(
  blob: Blob,
  filename: string,
  title: string,
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], filename, { type: blob.type || 'image/png' });
      const canShareFiles =
        typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({ title, files: [file] });
        return true;
      }
    } catch {
      // fall through
    }
  }
  const res = await exportBlobSafely(blob, filename, title);
  return res.ok;
}

function prepareSvgCloneForExport(svgEl: SVGSVGElement, scale = 3): {
  svgString: string;
  width: number;
  height: number;
} {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll('.no-print').forEach((node) => node.remove());

  const vb = svgEl.viewBox?.baseVal;
  const rect = svgEl.getBoundingClientRect();
  const baseW = vb && vb.width > 0 ? vb.width : Math.max(120, rect.width || 420);
  const baseH = vb && vb.height > 0 ? vb.height : Math.max(100, rect.height || 220);

  const width = Math.round(baseW * scale);
  const height = Math.round(baseH * scale);

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  if (!clone.getAttribute('viewBox')) {
    clone.setAttribute('viewBox', `0 0 ${baseW} ${baseH}`);
  }
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.style.fontFamily = "'Cairo', 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif";
  clone.style.direction = 'rtl';

  const serialized = new XMLSerializer().serializeToString(clone);
  return { svgString: serialized, width, height };
}

async function renderSvgToPngDataUrl(svgEl: SVGSVGElement, scale = 2.5): Promise<string | null> {
  try {
    const { svgString, width, height } = prepareSvgCloneForExport(svgEl, scale);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
    const img = new Image();
    img.decoding = 'async';

    const loaded = await new Promise<boolean>((resolve) => {
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = svgDataUrl;
    });
    if (!loaded) return null;

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export async function exportSvgElementAsSvg(
  svgEl: SVGSVGElement,
  filename: string,
  shareTitle?: string,
): Promise<ExportResult> {
  const { svgString } = prepareSvgCloneForExport(svgEl, 1);
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${svgString}`], {
    type: 'image/svg+xml;charset=utf-8',
  });
  return exportBlobSafely(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`, shareTitle);
}

export async function exportSvgElementAsPng(
  svgEl: SVGSVGElement,
  filename: string,
  caption?: string,
): Promise<ExportResult & { blob?: Blob }> {
  const { svgString, width, height } = prepareSvgCloneForExport(svgEl, 3);
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;

  const footerH = caption ? 56 : 0;
  const img = new Image();
  img.decoding = 'async';

  const loaded = await new Promise<boolean>((resolve) => {
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = svgDataUrl;
  });

  if (!loaded) {
    const svgFallback = await exportSvgElementAsSvg(
      svgEl,
      filename.replace(/\.png$/i, '.svg'),
      caption,
    );
    return svgFallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height + footerH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, method: 'download' };
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, width, height);

  if (caption) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, height, width, footerH);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(width, height);
    ctx.stroke();

    ctx.fillStyle = '#15489E';
    ctx.font = "bold 22px 'Cairo', 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText(`سؤال وجواب - الإدريسي · ${caption}`, width / 2, height + footerH / 2);
  }

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });

  if (!blob) {
    const fallbackUrl = canvas.toDataURL('image/png');
    return { ok: Boolean(fallbackUrl), method: 'download', dataUrl: fallbackUrl };
  }

  const res = await exportBlobSafely(
    blob,
    filename.endsWith('.png') ? filename : `${filename}.png`,
    caption || 'رسم تعليمي — الإدريسي',
  );
  return { ...res, blob };
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Collects active CSS rules from BOTH <style> tags and Vite production <link rel="stylesheet">
 * so standalone printable HTML exports keep full RTL Tailwind styling offline.
 */
function collectDocumentStylesCss(): string {
  const parts: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = sheet.cssRules;
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        parts.push(rule.cssText);
      }
    } catch {
      // Cross-origin stylesheet (e.g. Google Fonts) — skip safely
    }
  }
  if (parts.length > 0) {
    return parts.join('\n');
  }
  return Array.from(document.querySelectorAll('style'))
    .map((s) => s.textContent || '')
    .join('\n');
}

/**
 * Builds a flat, animation-free, transform-free clone of a printable DOM node.
 * - Copies live <input>/<textarea> values so typed names/answers print properly.
 * - Rasterizes large inline <svg> diagrams/maps/seals & <canvas> drawings into crisp PNG <img>
 *   so physical Windows/Android printers NEVER output blank boxes or missing graphics.
 */
async function buildCleanPrintableClone(sourceEl: HTMLElement): Promise<HTMLElement> {
  const clone = sourceEl.cloneNode(true) as HTMLElement;
  clone.classList.remove(
    'hidden',
    'book-flip-next',
    'book-flip-prev',
    'overflow-hidden',
    'overflow-auto',
    'overflow-y-auto',
    'max-h-[90vh]',
    'max-h-[92vh]',
    'touch-pan-y',
    'fixed',
    'sticky',
  );
  clone.style.display = 'block';
  clone.style.position = 'static';
  clone.style.overflow = 'visible';
  clone.style.transform = 'none';
  clone.style.transition = 'none';
  clone.style.animation = 'none';
  clone.style.boxShadow = 'none';
  clone.style.maxHeight = 'none';
  clone.style.width = '100%';
  clone.style.margin = '0 auto';
  clone.style.zoom = '1';

  // Remove interactive/non-print controls
  clone.querySelectorAll('.no-print, .print-hide-when-exam, .print-hide-when-cert, .celebration-balloon, .celebration-confetti, .celebration-banner').forEach((n) => n.remove());

  // Strip transforms, zoom, animations & overflow clipping from all descendants
  clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
    el.classList.remove('book-flip-next', 'book-flip-prev', 'science-bubble', 'overflow-hidden');
    if (el.style) {
      el.style.zoom = '';
      el.style.transform = '';
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.willChange = 'auto';
      if (el.style.overflow === 'hidden') el.style.overflow = 'visible';
    }
  });

  // Sync live form values into cloned inputs/textareas/selects
  const origInputs = Array.from(sourceEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea'));
  const cloneInputs = Array.from(clone.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea'));
  origInputs.forEach((orig, idx) => {
    const target = cloneInputs[idx];
    if (!target) return;
    if (orig instanceof HTMLTextAreaElement) {
      target.textContent = orig.value;
    } else if (orig.type === 'checkbox' || orig.type === 'radio') {
      if (orig.checked) target.setAttribute('checked', 'checked');
      else target.removeAttribute('checked');
    } else {
      target.setAttribute('value', orig.value);
    }
  });

  // Convert any live <canvas> to static PNG <img>
  const origCanvases = Array.from(sourceEl.querySelectorAll<HTMLCanvasElement>('canvas'));
  const cloneCanvases = Array.from(clone.querySelectorAll<HTMLCanvasElement>('canvas'));
  origCanvases.forEach((origCanvas, idx) => {
    const targetCanvas = cloneCanvases[idx];
    if (!targetCanvas || !targetCanvas.parentNode) return;
    try {
      const img = document.createElement('img');
      img.src = origCanvas.toDataURL('image/png');
      img.alt = 'رسم تعليمي';
      img.style.width = '100%';
      img.style.height = 'auto';
      img.style.display = 'block';
      targetCanvas.parentNode.replaceChild(img, targetCanvas);
    } catch {
      // ignore tainted canvas
    }
  });

  // Rasterize non-icon inline <svg> (maps, science diagrams, circular seals) to high-DPI PNG <img>
  const origSvgs = Array.from(sourceEl.querySelectorAll<SVGSVGElement>('svg'));
  const cloneSvgs = Array.from(clone.querySelectorAll<SVGSVGElement>('svg'));
  for (let i = 0; i < origSvgs.length; i += 1) {
    const origSvg = origSvgs[i];
    const targetSvg = cloneSvgs[i];
    if (!origSvg || !targetSvg || !targetSvg.parentNode) continue;

    // Skip tiny UI icons (lucide icons are typically <= 40px without role="img")
    const rect = origSvg.getBoundingClientRect();
    const vb = origSvg.viewBox?.baseVal;
    const isDiagramOrSeal =
      origSvg.getAttribute('role') === 'img' ||
      (vb && vb.width >= 90 && vb.height >= 60) ||
      Math.max(rect.width, rect.height) >= 80;

    if (!isDiagramOrSeal) continue;

    const pngUrl = await renderSvgToPngDataUrl(origSvg, 2.5);
    if (pngUrl) {
      const img = document.createElement('img');
      img.src = pngUrl;
      img.alt = origSvg.getAttribute('aria-label') || 'رسم توضيحي';
      img.className = targetSvg.getAttribute('class') || '';
      img.style.display = 'block';
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      if (rect.width > 0 && rect.width < 220) {
        img.style.width = `${Math.round(rect.width)}px`;
        img.style.height = `${Math.round(rect.height || rect.width)}px`;
      } else {
        img.style.width = '100%';
      }
      targetSvg.parentNode.replaceChild(img, targetSvg);
    }
  }

  // Wait for all images inside the clone to finish loading
  const imgs = Array.from(clone.querySelectorAll<HTMLImageElement>('img'));
  await Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 1500);
        }),
    ),
  );

  return clone;
}

export async function buildStandalonePrintableHtmlFromNode(
  sourceEl: HTMLElement,
  title: string,
): Promise<string> {
  const cleanClone = await buildCleanPrintableClone(sourceEl);
  const fullCss = collectDocumentStylesCss();
  const safeTitle = escapeHtmlText(title || 'سؤال وجواب - الإدريسي');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    ${fullCss}
    @page {
      margin: 12mm;
      size: auto;
    }
    html, body {
      display: block !important;
      background: #ffffff !important;
      color: #0f172a !important;
      padding: 16px !important;
      margin: 0 auto !important;
      max-width: 920px !important;
      height: auto !important;
      overflow: visible !important;
      font-family: 'Cairo', 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-toolbar-standalone {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      margin-bottom: 18px;
      background: #eef4ff;
      border: 1px solid #bfdbfe;
      border-radius: 12px;
    }
    .print-toolbar-standalone button {
      background: #15489e;
      color: #fff;
      border: none;
      padding: 8px 18px;
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
      font-size: 14px;
    }
    @media print {
      .print-toolbar-standalone { display: none !important; }
      html, body { padding: 0 !important; max-width: 100% !important; }
    }
  </style>
</head>
<body>
  <div class="print-toolbar-standalone">
    <strong>${safeTitle}</strong>
    <button type="button" onclick="window.print()">اطبع الآن / حفظ PDF</button>
  </div>
  ${cleanClone.outerHTML}
</body>
</html>`;
}

export async function downloadPrintableHtml(
  elementId: string,
  title: string,
  filenameBase: string,
): Promise<boolean> {
  const el = document.getElementById(elementId);
  if (!el) return false;
  const html = await buildStandalonePrintableHtmlFromNode(el, title);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const safeName = filenameBase.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 60) || 'alidrisi-print';
  const res = await exportBlobSafely(blob, `${safeName}.html`, title);
  return res.ok;
}

function clearActivePrintRoot(onCleanup?: () => void): void {
  if (activePrintCleanupTimer) {
    window.clearTimeout(activePrintCleanupTimer);
    activePrintCleanupTimer = 0;
  }
  if (activePrintCleanupListener) {
    window.removeEventListener('afterprint', activePrintCleanupListener);
    activePrintCleanupListener = null;
  }
  document.body.classList.remove(
    PRINTING_BODY_CLASS,
    'printing-studybook',
    'printing-exam',
    'printing-certificate',
  );
  const existing = document.getElementById(PRINT_ROOT_ID);
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }
  onCleanup?.();
}

export interface SmartPrintOptions {
  bodyClass?: 'printing-studybook' | 'printing-exam' | 'printing-certificate';
  elementId: string;
  title: string;
  filenameBase?: string;
  delayMs?: number;
  onCleanup?: () => void;
  onNotice?: (message: string) => void;
}

/**
 * Bulletproof print pipeline for Web, Chrome/Edge, Electron EXE, and Android PrintManager.
 * Clones the printable element into a flat top-level #alidrisi-print-root (direct child of <body>)
 * with all SVGs/Canvases rasterized to crisp PNGs so physical printers NEVER output blank pages.
 */
export function triggerSmartPrint({
  elementId,
  title,
  filenameBase = 'alidrisi-sheet',
  delayMs = 200,
  onCleanup,
  onNotice,
}: SmartPrintOptions): void {
  clearActivePrintRoot();

  const runPrint = async () => {
    const sourceEl = document.getElementById(elementId);
    if (!sourceEl) {
      onCleanup?.();
      onNotice?.('تعذّر العثور على المحتوى الجاهز للطباعة.');
      return;
    }

    const cleanClone = await buildCleanPrintableClone(sourceEl);

    const printRoot = document.createElement('div');
    printRoot.id = PRINT_ROOT_ID;
    printRoot.setAttribute('dir', 'rtl');
    printRoot.appendChild(cleanClone);
    document.body.appendChild(printRoot);
    document.body.classList.add(PRINTING_BODY_CLASS);

    // Wait two animation frames so layout & decoded PNG images are completely committed before spooling
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });

    const cleanup = () => {
      clearActivePrintRoot(onCleanup);
    };
    activePrintCleanupListener = cleanup;
    window.addEventListener('afterprint', cleanup);

    // Generous safety cap (2 minutes) — NEVER clear prematurely while user is picking a printer!
    activePrintCleanupTimer = window.setTimeout(cleanup, 120000);

    const nativePlugin = getNativeDeviceTools();
    if (nativePlugin?.printCurrentPage) {
      try {
        await nativePlugin.printCurrentPage({ jobName: title });
        return;
      } catch {
        // Fall through to browser print
      }
    }

    try {
      window.print();
    } catch {
      const exported = await downloadPrintableHtml(elementId, title, filenameBase);
      if (exported) {
        onNotice?.(
          'تم حفظ ملف الطباعة (.html) — افتحه واضغط «اطبع الآن / حفظ PDF».',
        );
      }
      cleanup();
    }
  };

  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      void runPrint();
    }, delayMs);
  });
}

/**
 * Prints a single PNG data URL (used by LessonDiagram & HandwritingBoard "اطبع الرسم").
 */
export function triggerPrintImageDataUrl(
  dataUrl: string,
  title: string,
  onNotice?: (message: string) => void,
): void {
  if (!dataUrl) return;
  clearActivePrintRoot();

  const printRoot = document.createElement('div');
  printRoot.id = PRINT_ROOT_ID;
  printRoot.setAttribute('dir', 'rtl');
  printRoot.style.textAlign = 'center';
  printRoot.style.padding = '16px';

  const heading = document.createElement('h2');
  heading.textContent = title;
  heading.style.fontFamily = "'Cairo', 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif";
  heading.style.fontSize = '18px';
  heading.style.fontWeight = '800';
  heading.style.color = '#15489E';
  heading.style.marginBottom = '12px';

  const img = document.createElement('img');
  img.src = dataUrl;
  img.alt = title;
  img.style.maxWidth = '100%';
  img.style.height = 'auto';
  img.style.display = 'block';
  img.style.margin = '0 auto';
  img.style.border = '1px solid #CBD5E1';
  img.style.borderRadius = '8px';

  const footer = document.createElement('p');
  footer.textContent = 'تطبيق سؤال وجواب - الإدريسي';
  footer.style.fontSize = '12px';
  footer.style.color = '#475569';
  footer.style.marginTop = '10px';

  printRoot.appendChild(heading);
  printRoot.appendChild(img);
  printRoot.appendChild(footer);
  document.body.appendChild(printRoot);
  document.body.classList.add(PRINTING_BODY_CLASS);

  const start = async () => {
    await new Promise<void>((resolve) => {
      if (img.complete) {
        resolve();
        return;
      }
      img.addEventListener('load', () => resolve(), { once: true });
      img.addEventListener('error', () => resolve(), { once: true });
      window.setTimeout(resolve, 1500);
    });
    await new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve()));
    });

    const cleanup = () => clearActivePrintRoot();
    activePrintCleanupListener = cleanup;
    window.addEventListener('afterprint', cleanup);
    activePrintCleanupTimer = window.setTimeout(cleanup, 120000);

    const nativePlugin = getNativeDeviceTools();
    if (nativePlugin?.printCurrentPage) {
      try {
        await nativePlugin.printCurrentPage({ jobName: title });
        return;
      } catch {
        // Fall through
      }
    }

    try {
      window.print();
    } catch {
      onNotice?.('تعذّرت الطباعة المباشرة على هذا المتصفح — يمكنك حفظ الصورة ثم طباعتها.');
      cleanup();
    }
  };

  void start();
}

export { renderSvgToPngDataUrl };
