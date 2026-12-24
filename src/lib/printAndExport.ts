export interface NativeDeviceToolsBridge {
  printCurrentPage?: (options: { jobName?: string }) => Promise<{ ok?: boolean }>;
  saveAndShareFile?: (options: {
    base64Data: string;
    mimeType: string;
    filename: string;
    title?: string;
  }) => Promise<{ ok?: boolean; savedToDownloads?: boolean }>;
}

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
  const baseW = vb && vb.width > 0 ? vb.width : Math.max(360, rect.width || 420);
  const baseH = vb && vb.height > 0 ? vb.height : Math.max(180, rect.height || 220);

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
    // Graceful fallback to SVG file if browser refused SVG->Canvas rasterization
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

export function buildStandalonePrintableHtml(element: HTMLElement, title: string): string {
  const clone = element.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('.no-print').forEach((n) => n.remove());
  clone.classList.remove('hidden');
  clone.style.display = 'block';

  const headStyles = Array.from(document.querySelectorAll('style'))
    .map((s) => s.textContent || '')
    .join('\n');

  const safeTitle = escapeHtmlText(title || 'سؤال وجواب - الإدريسي');

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    ${headStyles}
    body {
      background: #ffffff !important;
      color: #0f172a !important;
      padding: 20px !important;
      margin: 0 auto !important;
      max-width: 900px !important;
      font-family: 'Cairo', 'IBM Plex Sans Arabic', Tahoma, Arial, sans-serif !important;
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
      body { padding: 0 !important; }
    }
  </style>
</head>
<body>
  <div class="print-toolbar-standalone">
    <strong>${safeTitle}</strong>
    <button type="button" onclick="window.print()">اطبع الآن / حفظ PDF</button>
  </div>
  ${clone.outerHTML}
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
  const html = buildStandalonePrintableHtml(el, title);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const safeName = filenameBase.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 60) || 'alidrisi-print';
  const res = await exportBlobSafely(blob, `${safeName}.html`, title);
  return res.ok;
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

export function triggerSmartPrint({
  bodyClass,
  elementId,
  title,
  filenameBase = 'alidrisi-sheet',
  delayMs = 160,
  onCleanup,
  onNotice,
}: SmartPrintOptions): void {
  if (bodyClass) {
    document.body.classList.add(bodyClass);
  }

  let cleaned = false;
  let fallbackTimer = 0;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer) window.clearTimeout(fallbackTimer);
    if (bodyClass) {
      document.body.classList.remove(bodyClass);
    }
    window.removeEventListener('afterprint', cleanup);
    onCleanup?.();
  };

  window.addEventListener('afterprint', cleanup);

  const runPrint = async () => {
    const nativePlugin = getNativeDeviceTools();
    if (nativePlugin?.printCurrentPage) {
      try {
        await nativePlugin.printCurrentPage({ jobName: title });
        fallbackTimer = window.setTimeout(cleanup, 4500);
        return;
      } catch {
        // Fall through to standard print / HTML fallback
      }
    }

    const start = Date.now();
    let printFailed = false;
    try {
      window.print();
    } catch {
      printFailed = true;
    }
    const elapsed = Date.now() - start;

    // If running in a sandboxed iframe where window.print() is blocked or failed,
    // export a standalone printable HTML sheet automatically so the user is never stuck.
    if (printFailed || (isRunningInsideIframe() && elapsed < 120)) {
      const exported = await downloadPrintableHtml(elementId, title, filenameBase);
      if (exported) {
        onNotice?.(
          'تم تجهيز وتنزيل ملف الطباعة (.html) — افتحه واضغط «اطبع الآن / حفظ PDF» إذا منع الإطار المدمج نافذة الطباعة المباشرة.',
        );
      }
      fallbackTimer = window.setTimeout(cleanup, 600);
      return;
    }

    // Standard browsers: keep print class long enough for async print previews,
    // cleaned up immediately by `afterprint` when dialog closes.
    fallbackTimer = window.setTimeout(cleanup, 9000);
  };

  window.requestAnimationFrame(() => {
    window.setTimeout(() => {
      void runPrint();
    }, delayMs);
  });
}
