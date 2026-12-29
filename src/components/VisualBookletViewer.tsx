import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Hand,
  Lightbulb,
  Printer,
  Search,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { type TouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import type { StudyBookLesson } from '../data/studyBooksTypes';
import { getVisualBookletsForGrade } from '../data/visualBookletLibrary';
import {
  VISUAL_TONE_STYLES,
  type VisualBooklet,
  type VisualItemPill,
  type VisualSheetPage,
} from '../data/visualBookletTypes';
import { triggerSmartPrint } from '../lib/printAndExport';
import { printCompiledVisualBooklet } from '../lib/visualBookletPrint';
import {
  playCorrectSound,
  playPageTurnSound,
  playWrongSound,
} from '../lib/soundEffects';
import { speakSmart, stopAllSpeech } from '../lib/speech';
import type { GradeDefinition, TermFilter } from '../types';

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapArabicText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Renders the current visual booklet sheet into a crisp shareable 1080px PNG poster offline.
 */
function exportVisualPageAsPng(booklet: VisualBooklet, page: VisualSheetPage): void {
  const W = 1080;
  // Estimate dynamic height cleanly
  let estH = 300;
  if (page.branches) estH += 420;
  if (page.breakdownRows && page.breakdownRows.length > 0) {
    estH += 140 + page.breakdownRows.length * 98;
  }
  if (page.goldenRule) estH += 170;
  if (page.quickQuiz && page.quickQuiz.length > 0) {
    estH += 100 + page.quickQuiz.length * 115;
  }
  estH += 120;
  const H = Math.max(960, Math.min(2000, estH));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.direction = 'rtl';

  // Warm paper background
  ctx.fillStyle = '#FAF7EE';
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative border
  drawRoundRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.strokeStyle = '#E5DAC2';
  ctx.lineWidth = 3;
  ctx.stroke();

  const bannerTone = VISUAL_TONE_STYLES[page.bannerTone || 'teal'];
  const bgGrad = ctx.createLinearGradient(44, 44, W - 44, 195);
  bgGrad.addColorStop(0, bannerTone.headerHex);
  bgGrad.addColorStop(1, bannerTone.headerHexEnd);
  drawRoundRect(ctx, 44, 44, W - 88, 152, 24);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Banner title & subtitle
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 44px Cairo, "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(page.bannerTitle.slice(0, 40), W / 2, 112);

  // Thin gold divider under title
  ctx.fillStyle = '#FCD34D';
  ctx.fillRect(W / 2 - 140, 130, 280, 4);

  ctx.fillStyle = '#E6F4F1';
  ctx.font = '600 24px Cairo, "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(page.bannerSubtitle.slice(0, 58), W / 2, 168);

  let y = 230;

  // Branches (2 cards side-by-side in RTL)
  if (page.branches) {
    // Connector tree lines
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2, 196);
    ctx.lineTo(W / 2, 214);
    ctx.moveTo(W * 0.27, 214);
    ctx.lineTo(W * 0.73, 214);
    ctx.moveTo(W * 0.27, 214);
    ctx.lineTo(W * 0.27, 232);
    ctx.moveTo(W * 0.73, 214);
    ctx.lineTo(W * 0.73, 232);
    ctx.stroke();

    const cardW = (W - 116) / 2;
    const cardH = 385;
    const positions = [W - 44 - cardW, 44]; // Right first (RTL)

    page.branches.forEach((br, idx) => {
      const cx = positions[idx];
      const st = VISUAL_TONE_STYLES[br.tone];

      // Card body
      drawRoundRect(ctx, cx, y, cardW, cardH, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#E2D9C5';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Colored header
      ctx.save();
      drawRoundRect(ctx, cx, y, cardW, 66, 22);
      ctx.clip();
      ctx.fillStyle = st.headerHex;
      ctx.fillRect(cx, y, cardW, 66);
      ctx.restore();
      ctx.fillStyle = st.headerHex;
      ctx.fillRect(cx, y + 40, cardW, 26);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(br.title.slice(0, 28), cx + cardW / 2, y + 44);

      // Soft definition box
      drawRoundRect(ctx, cx + 22, y + 84, cardW - 44, 68, 14);
      ctx.fillStyle = st.softHex;
      ctx.fill();
      ctx.fillStyle = st.textHex;
      ctx.font = 'bold 21px Cairo, "IBM Plex Sans Arabic", sans-serif';
      const defLines = wrapArabicText(ctx, br.definition, cardW - 68).slice(0, 2);
      defLines.forEach((ln, li) => {
        ctx.fillText(ln, cx + cardW / 2, y + 112 + li * 28);
      });

      // Highlight letters (e.g. و ا ي)
      let py = y + 178;
      if (br.highlightLetters && br.highlightLetters.length > 0) {
        const lw = 68;
        const gap = 16;
        const total = br.highlightLetters.length * lw + (br.highlightLetters.length - 1) * gap;
        const sx = cx + (cardW - total) / 2;
        br.highlightLetters.forEach((ltr, li) => {
          const lx = sx + li * (lw + gap);
          drawRoundRect(ctx, lx, py, lw, 46, 23);
          ctx.fillStyle = '#FEF3C7';
          ctx.fill();
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#92400E';
          ctx.font = 'bold 26px Cairo, sans-serif';
          ctx.fillText(ltr, lx + lw / 2, py + 32);
        });
        py += 64;
      }

      // Pills
      br.pills.slice(0, 3).forEach((p) => {
        drawRoundRect(ctx, cx + 26, py, cardW - 52, 42, 21);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = st.pillBorderHex;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#13221F';
        ctx.font = 'bold 21px Cairo, "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(p.text.slice(0, 34), cx + cardW / 2, py + 29);
        py += 52;
      });
    });
    y += cardH + 34;
  }

  // Breakdown rows card
  if (page.breakdownRows && page.breakdownRows.length > 0) {
    const bh = 95 + page.breakdownRows.length * 88;
    drawRoundRect(ctx, 44, y, W - 88, bh, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2D9C5';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (page.breakdownTitle) {
      ctx.fillStyle = '#13221F';
      ctx.font = 'bold 30px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(page.breakdownTitle, W / 2, y + 48);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(W / 2 - 110, y + 60, 220, 4);
    }

    let ry = y + 84;
    page.breakdownRows.forEach((row) => {
      const st = VISUAL_TONE_STYLES[row.tone];
      // Category pill on right
      const labelW = 190;
      const rx = W - 68 - labelW;
      drawRoundRect(ctx, rx, ry, labelW, 56, 28);
      ctx.fillStyle = st.headerHex;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(row.label.slice(0, 16), rx + labelW / 2, ry + 36);

      // Item pills laid out to the left
      const items = row.items.slice(0, 4);
      const availW = rx - 82;
      const gap = 14;
      const itemW = Math.floor((availW - gap * (items.length - 1)) / Math.max(1, items.length));
      items.forEach((it, ii) => {
        const ix = rx - 20 - (ii + 1) * itemW - ii * gap;
        drawRoundRect(ctx, ix, ry + 4, itemW, 48, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = st.pillBorderHex;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#13221F';
        ctx.font = 'bold 21px Cairo, "IBM Plex Sans Arabic", sans-serif';
        ctx.fillText(it.text.slice(0, 24), ix + itemW / 2, ry + 36);
      });
      ry += 86;
    });
    y += bh + 28;
  }

  // Golden rule box
  if (page.goldenRule) {
    drawRoundRect(ctx, 44, y, W - 88, 130, 20);
    ctx.fillStyle = '#FAF2DE';
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 25px Cairo, "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(page.goldenRule.title, W / 2, y + 42);

    ctx.fillStyle = '#3B2F1E';
    ctx.font = '600 21px Cairo, "IBM Plex Sans Arabic", sans-serif';
    wrapArabicText(ctx, page.goldenRule.body, W - 140)
      .slice(0, 2)
      .forEach((ln, li) => {
        ctx.fillText(ln, W / 2, y + 80 + li * 30);
      });
    y += 156;
  }

  // Subtle diagonal copyright watermark on exported PNG
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-26 * Math.PI) / 180);
  ctx.fillStyle = 'rgba(15, 106, 91, 0.06)';
  ctx.font = '900 58px Cairo, "IBM Plex Sans Arabic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('سؤال وجواب - الإدريسي', 0, 0);
  ctx.restore();

  // Bottom dark pill branding footer
  const fy = H - 86;
  drawRoundRect(ctx, 190, fy, W - 380, 52, 26);
  ctx.fillStyle = '#12373A';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 22px Cairo, "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(
    page.footerText || `سؤال وجواب - الإدريسي © ${ACADEMIC_YEAR}`,
    W / 2,
    fy + 34,
  );

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `alidrisi-sheet-${booklet.id}-p${page.pageNumber}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

interface VisualBookletViewerProps {
  booklet: VisualBooklet;
  gradeLabel?: string;
  studentName?: string;
  onBack?: () => void;
  compact?: boolean;
}

export function VisualBookletViewer({
  booklet,
  gradeLabel,
  studentName,
  onBack,
  compact = false,
}: VisualBookletViewerProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [selectedPill, setSelectedPill] = useState<{ text: string; explain: string } | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState<string | null>(null);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const touchAxisRef = useRef<'x' | 'y' | null>(null);

  useEffect(() => {
    setPageIdx(0);
    setFlipDir(null);
    setSelectedPill(null);
    setQuizAnswers({});
    setSpeaking(false);
    stopAllSpeech();
  }, [booklet.id]);

  const safeIdx = Math.min(pageIdx, Math.max(0, booklet.pages.length - 1));
  const page = booklet.pages[safeIdx];
  const bannerStyle = VISUAL_TONE_STYLES[page.bannerTone || 'teal'];

  const flipTo = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= booklet.pages.length || nextIdx === safeIdx) return;
    stopAllSpeech();
    setSpeaking(false);
    setSelectedPill(null);
    setFlipDir(nextIdx > safeIdx ? 'next' : 'prev');
    playPageTurnSound();
    setPageIdx(nextIdx);
  };

  const onTouchStart = (e: TouchEvent<HTMLElement>) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    touchAxisRef.current = null;
  };

  const onTouchMove = (e: TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (!touchAxisRef.current && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) {
      touchAxisRef.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (touchAxisRef.current === 'x') {
      setSwipeOffset(Math.max(-90, Math.min(90, dx * 0.65)));
    }
  };

  const onTouchEnd = () => {
    if (touchAxisRef.current === 'x') {
      // Arabic RTL book: swiping right-to-left advances forward; left-to-right flips back
      if (swipeOffset <= -45 && safeIdx + 1 < booklet.pages.length) flipTo(safeIdx + 1);
      else if (swipeOffset >= 45 && safeIdx > 0) flipTo(safeIdx - 1);
    }
    touchStartRef.current = null;
    touchAxisRef.current = null;
    setSwipeOffset(0);
  };

  const handlePillTap = (item: VisualItemPill) => {
    const explainText = item.explain || item.sub || `مثال مهم على ${page.bannerTitle}`;
    setSelectedPill({ text: item.text, explain: explainText });
    const lang = booklet.subjectId === 'english' ? 'en' : 'ar';
    speakSmart(item.text, { lang });
  };

  const handleSpeakPage = () => {
    if (speaking) {
      stopAllSpeech();
      setSpeaking(false);
      return;
    }
    const parts: string[] = [page.bannerTitle, page.bannerSubtitle];
    if (page.branches) {
      page.branches.forEach((b) => {
        parts.push(`${b.title}. ${b.definition}.`);
        b.pills.forEach((p) => parts.push(p.text));
      });
    }
    if (page.breakdownRows) {
      if (page.breakdownTitle) parts.push(page.breakdownTitle);
      page.breakdownRows.forEach((r) => {
        parts.push(`${r.label}: ${r.items.map((i) => i.text).join('، ')}`);
      });
    }
    if (page.goldenRule) {
      parts.push(`${page.goldenRule.title}. ${page.goldenRule.body}`);
    }
    setSpeaking(true);
    speakSmart(parts.join('. '), {
      lang: booklet.subjectId === 'english' ? 'en' : 'ar',
      onEnd: () => setSpeaking(false),
    });
  };

  const handlePrint = () => {
    triggerSmartPrint({
      elementId: 'visual-booklet-sheet',
      title: `${booklet.title}${studentName ? ` — ${studentName}` : ''}`,
      filenameBase: `alidrisi-visual-${booklet.id}`,
      onNotice: (msg) => {
        setNotice(msg);
        window.setTimeout(() => setNotice(null), 3500);
      },
    });
  };

  const handleDownloadPng = () => {
    try {
      exportVisualPageAsPng(booklet, page);
      setNotice('تم حفظ ورقة الملزمة كصورة PNG جاهزة للمشاركة!');
      window.setTimeout(() => setNotice(null), 3500);
    } catch {
      setNotice('تعذّر تصدير الصورة الآن، حاول مرة أخرى.');
    }
  };

  const subject = SUBJECT_MAP[booklet.subjectId];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {onBack && (
            <button
              type="button"
              onClick={() => {
                stopAllSpeech();
                onBack();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border-hairline text-xs font-bold text-ink hover:border-accent cursor-pointer"
            >
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              رجوع للمكتبة
            </button>
          )}
          {!compact && (
            <span className="text-xs font-semibold text-ink-muted hidden sm:inline">
              {subject?.name || ''} {gradeLabel ? `· ${gradeLabel}` : ''}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSpeakPage}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
              speaking
                ? 'bg-danger-soft border-danger/30 text-danger'
                : 'bg-accent-soft border-accent/25 text-accent hover:bg-accent hover:text-white'
            }`}
          >
            {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            {speaking ? 'إيقاف الصوت' : 'اسمع الشرح'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-soft border border-gold/35 text-gold text-xs font-bold hover:bg-gold hover:text-white transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            حفظ كصورة
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border-hairline text-ink text-xs font-bold hover:border-accent cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            طباعة الورقة
          </button>
        </div>
      </div>

      {notice && (
        <div className="no-print px-4 py-2 rounded-xl bg-accent-soft border border-accent/25 text-xs font-bold text-accent text-center">
          {notice}
        </div>
      )}

      {/* Multi-page Tabs */}
      {booklet.pages.length > 1 && (
        <div className="no-print flex items-center justify-center gap-2 text-[11px] font-bold text-ink-muted">
          <Hand className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
          <span>ورقة {toArabicDigits(safeIdx + 1)} من {toArabicDigits(booklet.pages.length)} — اسحب يميناً أو يساراً للتقليب كالكتاب</span>
        </div>
      )}

      {/* ===================== WARM ILLUSTRATED BOOKLET SHEET ===================== */}
      <article
        id="visual-booklet-sheet"
        key={`${booklet.id}-vp-${safeIdx}`}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={
          swipeOffset !== 0
            ? {
                transform: `translate3d(${swipeOffset}px, 0, 0) rotate(${(swipeOffset * 0.015).toFixed(2)}deg)`,
                transition: 'none',
              }
            : undefined
        }
        className={`relative max-w-3xl mx-auto rounded-[28px] bg-[#FAF7EE] text-[#13221F] border-2 border-[#E3D8BE] shadow-[0_6px_0_#EDE2CA,0_12px_0_#DFD1B4,0_18px_32px_rgba(15,23,42,0.12)] p-4 sm:p-6 space-y-5 select-text overflow-hidden ${
          flipDir === 'next' ? 'book-flip-next' : flipDir === 'prev' ? 'book-flip-prev' : ''
        }`}
      >
        {/* Top Banner Header (Matches reference deep emerald/teal banner!) */}
        <header
          className="relative rounded-2xl px-5 py-5 sm:py-6 text-center text-white overflow-hidden shadow-sm"
          style={{
            background: `linear-gradient(135deg, ${bannerStyle.headerHex}, ${bannerStyle.headerHexEnd})`,
          }}
        >
          {/* Decorative quiet geometric rings */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-6 -left-6 w-24 h-24 rounded-full border-2 border-white/15"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-8 -right-8 w-28 h-28 rounded-full border-2 border-white/15"
          />
          <Star
            aria-hidden="true"
            className="pointer-events-none absolute top-4 right-5 w-4 h-4 text-amber-300 fill-amber-300 opacity-85"
          />
          <Star
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 left-6 w-3.5 h-3.5 text-amber-300 fill-amber-300 opacity-80"
          />

          <h2 className="relative z-10 font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
            {page.bannerTitle}
          </h2>
          <div className="relative z-10 mx-auto my-2 h-1 w-28 rounded-full bg-amber-300/90" />
          <p className="relative z-10 text-xs sm:text-sm font-semibold text-white/90">
            {page.bannerSubtitle}
          </p>
        </header>

        {/* Branching Tree Connector + 2 Side-by-Side Comparison Cards */}
        {page.branches && (
          <div className="space-y-0">
            <svg
              viewBox="0 0 400 26"
              fill="none"
              aria-hidden="true"
              className="hidden sm:block w-full h-6 -mt-5 mb-0 text-[#1F2937]"
            >
              <line x1="200" y1="0" x2="200" y2="12" stroke="currentColor" strokeWidth="2.4" />
              <line x1="100" y1="12" x2="300" y2="12" stroke="currentColor" strokeWidth="2.4" />
              <line x1="100" y1="12" x2="100" y2="24" stroke="currentColor" strokeWidth="2.4" />
              <line x1="300" y1="12" x2="300" y2="24" stroke="currentColor" strokeWidth="2.4" />
              <polygon points="96,21 104,21 100,26" fill="currentColor" />
              <polygon points="296,21 304,21 300,26" fill="currentColor" />
            </svg>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {page.branches.map((branch, bi) => {
                const st = VISUAL_TONE_STYLES[branch.tone];
                return (
                  <section
                    key={bi}
                    className="rounded-2xl bg-white border border-[#E2D9C5] overflow-hidden flex flex-col shadow-xs"
                  >
                    <div
                      className="px-4 py-2.5 text-center font-display text-base sm:text-lg font-extrabold text-white"
                      style={{ backgroundColor: st.headerHex }}
                    >
                      {branch.title}
                    </div>

                    <div className="p-4 flex-1 flex flex-col gap-3 items-center text-center">
                      {/* Soft definition strip */}
                      <div
                        className="w-full rounded-xl px-3 py-2.5 text-xs sm:text-sm font-extrabold leading-snug"
                        style={{ backgroundColor: st.softHex, color: st.textHex }}
                      >
                        {branch.definition}
                      </div>

                      {branch.subLabel && (
                        <p className="text-xs font-extrabold text-[#334155]">{branch.subLabel}</p>
                      )}

                      {/* Highlighted letter capsules (e.g. و ا ي) */}
                      {branch.highlightLetters && branch.highlightLetters.length > 0 && (
                        <div className="flex items-center justify-center gap-2.5">
                          {branch.highlightLetters.map((ltr) => (
                            <span
                              key={ltr}
                              className="w-12 h-9 rounded-full bg-[#FEF3C7] border-2 border-[#D97706] text-[#92400E] font-display text-lg font-extrabold flex items-center justify-center shadow-2xs"
                            >
                              {ltr}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Interactive example pills */}
                      <div className="w-full flex flex-col gap-2">
                        {branch.pills.map((pill, pi) => (
                          <button
                            key={pi}
                            type="button"
                            onClick={() => handlePillTap(pill)}
                            className="w-full px-3.5 py-2 rounded-full bg-white border-2 text-xs sm:text-sm font-extrabold text-[#13221F] hover:scale-[1.02] active:scale-[0.99] transition-transform cursor-pointer flex items-center justify-center gap-2"
                            style={{ borderColor: st.pillBorderHex }}
                            title="اضغط للنطق وشرح المثال"
                          >
                            <span>{pill.text}</span>
                            {pill.sub && (
                              <span
                                className="text-[11px] font-semibold"
                                style={{ color: st.textHex }}
                              >
                                ({pill.sub})
                              </span>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Optional warm golden tip box inside card */}
                      {branch.tipTitle && (
                        <div className="mt-auto w-full rounded-xl bg-[#FDF9EC] border border-[#E5B85B] px-3 py-2 text-center">
                          <p className="text-xs font-extrabold text-[#13221F]">{branch.tipTitle}</p>
                          {branch.tipBody && (
                            <p className="text-[11px] text-[#5C4A22] mt-0.5 leading-snug">
                              {branch.tipBody}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Optional "next page" hint (matches reference card!) */}
                      {branch.nextHint && safeIdx + 1 < booklet.pages.length && (
                        <button
                          type="button"
                          onClick={() => flipTo(safeIdx + 1)}
                          className="mt-auto inline-flex items-center gap-1.5 text-xs font-extrabold text-[#B45309] hover:underline cursor-pointer pt-1"
                        >
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                          <span>{branch.nextHint}</span>
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Breakdown Card (Matches «أنواع الفعل الصحيح» rows!) */}
        {page.breakdownRows && page.breakdownRows.length > 0 && (
          <section className="rounded-2xl bg-white border border-[#E2D9C5] p-4 sm:p-5 space-y-4 shadow-xs">
            {page.breakdownTitle && (
              <div className="text-center space-y-1.5">
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-[#13221F] inline-flex items-center gap-2">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>{page.breakdownTitle}</span>
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" aria-hidden="true" />
                </h3>
                <div className="mx-auto h-0.5 w-32 rounded-full bg-amber-400" />
              </div>
            )}

            <div className="space-y-3">
              {page.breakdownRows.map((row, ri) => {
                const st = VISUAL_TONE_STYLES[row.tone];
                return (
                  <div
                    key={ri}
                    className="flex flex-col sm:flex-row sm:items-center gap-2.5"
                  >
                    <div
                      className="sm:w-36 shrink-0 rounded-full px-3.5 py-2 text-center text-white text-xs sm:text-sm font-extrabold shadow-2xs"
                      style={{ backgroundColor: st.headerHex }}
                    >
                      <span>{row.label}</span>
                      {row.note && (
                        <span className="block text-[10px] font-semibold text-white/90 leading-tight">
                          {row.note}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 flex flex-wrap items-center gap-2">
                      {row.items.map((item, ii) => (
                        <button
                          key={ii}
                          type="button"
                          onClick={() => handlePillTap(item)}
                          className="flex-1 min-w-[92px] px-3 py-2 rounded-full bg-white border-2 text-xs sm:text-sm font-extrabold text-[#13221F] hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer text-center"
                          style={{ borderColor: st.pillBorderHex }}
                          title="اضغط للنطق وشرح المثال"
                        >
                          <span>{item.text}</span>
                          {item.sub && (
                            <span
                              className="block text-[10px] font-semibold mt-0.5"
                              style={{ color: st.textHex }}
                            >
                              {item.sub}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Interactive Tap-to-Explain Banner (shows whenever student taps any capsule!) */}
        {selectedPill && (
          <div className="no-print rounded-2xl bg-[#EEF6F4] border-2 border-[#0F6A5B]/35 p-3.5 flex items-start gap-2.5 text-right">
            <Lightbulb className="w-5 h-5 text-[#0F6A5B] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-[#0B5246]">
                شرح «{selectedPill.text}»
              </p>
              <p className="text-xs text-[#1E3A34] leading-relaxed mt-0.5">
                {selectedPill.explain}
              </p>
            </div>
          </div>
        )}

        {/* Optional Golden Rule Box */}
        {page.goldenRule && (
          <section className="rounded-2xl bg-[#FAF2DE] border-2 border-[#D97706] p-4 text-center space-y-1">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-[#92400E] inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              {page.goldenRule.title}
            </h3>
            <p className="text-xs sm:text-sm font-semibold text-[#3B2F1E] leading-relaxed">
              {page.goldenRule.body}
            </p>
          </section>
        )}

        {/* Optional Quick Quiz */}
        {page.quickQuiz && page.quickQuiz.length > 0 && (
          <section className="rounded-2xl bg-white border border-[#E2D9C5] p-4 sm:p-5 space-y-4">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-[#13221F] text-center">
              تدرّب السريع — تأكد من فهمك الآن
            </h3>
            <div className="space-y-3.5">
              {page.quickQuiz.map((q, qi) => {
                const picked = quizAnswers[qi];
                const isRight = picked === q.correctIndex;
                return (
                  <div
                    key={qi}
                    className="rounded-xl border border-[#E2D9C5] bg-[#FAF8F2] p-3.5 space-y-2.5"
                  >
                    <p className="text-xs sm:text-sm font-extrabold text-[#13221F]">
                      {toArabicDigits(qi + 1)}. {q.prompt}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {q.options.map((opt, oi) => {
                        const chosen = picked === oi;
                        const revealCorrect = picked !== undefined && oi === q.correctIndex;
                        return (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => {
                              setQuizAnswers((prev) => ({ ...prev, [qi]: oi }));
                              if (oi === q.correctIndex) playCorrectSound();
                              else playWrongSound();
                            }}
                            className={`px-3.5 py-2 rounded-xl border-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                              revealCorrect
                                ? 'bg-[#DCFCE7] border-[#15803D] text-[#14532D]'
                                : chosen
                                  ? 'bg-[#FEE2E2] border-[#B91C1C] text-[#7F1D1D]'
                                  : 'bg-white border-[#CBD5E1] text-[#13221F] hover:border-[#0F6A5B]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {picked !== undefined && (
                      <p
                        className={`text-xs font-bold flex items-start gap-1.5 ${
                          isRight ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {isRight ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Bottom Dark Pill Branding Footer */}
        <footer className="flex justify-center pt-1">
          <div className="px-6 py-2 rounded-full bg-[#12373A] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-xs">
            <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
            <span>{page.footerText || `ذاكرلي · سؤال وجواب - الإدريسي (${ACADEMIC_YEAR})`}</span>
            <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" aria-hidden="true" />
          </div>
        </footer>
      </article>

      {/* Book Page Flipping Controls */}
      {booklet.pages.length > 1 && (
        <div className="no-print max-w-3xl mx-auto flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => flipTo(safeIdx - 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-bold text-ink disabled:opacity-40 hover:border-accent cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
            الورقة السابقة
          </button>

          <div className="flex items-center gap-1.5">
            {booklet.pages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`ورقة ${toArabicDigits(idx + 1)}`}
                onClick={() => flipTo(idx)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  idx === safeIdx ? 'w-7 bg-accent' : 'w-2.5 bg-border-hairline hover:bg-accent/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            disabled={safeIdx + 1 >= booklet.pages.length}
            onClick={() => flipTo(safeIdx + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold disabled:opacity-40 hover:bg-accent-hover cursor-pointer disabled:cursor-not-allowed"
          >
            الورقة التالية
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

/* ================= FULL GRADE-BY-GRADE VISUAL BOOKLET SHELF ================= */
interface VisualBookletLibraryViewProps {
  grades: GradeDefinition[];
  allStudyBooks: StudyBookLesson[];
  defaultGradeId: string;
  studentName?: string;
  onChangeGrade?: (gradeId: string) => void;
  onClose: () => void;
}

export function VisualBookletLibraryView({
  grades,
  allStudyBooks,
  defaultGradeId,
  studentName,
  onChangeGrade,
  onClose,
}: VisualBookletLibraryViewProps) {
  const [gradeId, setGradeId] = useState(defaultGradeId);
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [termFilter, setTermFilter] = useState<TermFilter>('all');
  const [query, setQuery] = useState('');
  const [openedBooklet, setOpenedBooklet] = useState<VisualBooklet | null>(null);
  const [printStudentName, setPrintStudentName] = useState(studentName || '');
  const [compileNotice, setCompileNotice] = useState<string | null>(null);
  const [compiling, setCompiling] = useState(false);

  const selectedGrade = grades.find((g) => g.id === gradeId) || grades[0];

  const allGradeBooklets = useMemo(
    () => getVisualBookletsForGrade(gradeId, allStudyBooks, 'all', 'all'),
    [gradeId, allStudyBooks],
  );

  const availableSubjects = useMemo(() => {
    const ids = new Set<string>();
    allGradeBooklets.forEach((b) => ids.add(b.subjectId));
    return Array.from(ids);
  }, [allGradeBooklets]);

  const filteredBooklets = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allGradeBooklets.filter((b) => {
      if (subjectFilter !== 'all' && b.subjectId !== subjectFilter) return false;
      if (termFilter !== 'all' && b.term !== 'all' && b.term !== termFilter) return false;
      if (q && !`${b.title} ${b.subtitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allGradeBooklets, subjectFilter, termFilter, query]);

  if (openedBooklet) {
    return (
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 space-y-4">
        <VisualBookletViewer
          booklet={openedBooklet}
          gradeLabel={selectedGrade?.shortName}
          studentName={studentName}
          onBack={() => setOpenedBooklet(null)}
        />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-ink flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#0F6A5B] shrink-0" aria-hidden="true" />
            مكتبة الملزمة المصوّرة — كل صف لوحده
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            خرائط ذهنية وورقات ملزمة تقلّب كالكتاب لكل صف ومادة حسب الكتب الدراسية · اضغط على أي مثال للنطق والشرح!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            disabled={compiling || filteredBooklets.length === 0}
            onClick={async () => {
              setCompiling(true);
              setCompileNotice(null);
              const subjLabel =
                subjectFilter === 'all'
                  ? 'كل المواد'
                  : SUBJECT_MAP[subjectFilter]?.name || subjectFilter;
              await printCompiledVisualBooklet({
                booklets: filteredBooklets,
                studentName: printStudentName.trim() || studentName || 'بطل الإدريسي',
                gradeLabel: selectedGrade?.shortName || '',
                subjectLabel: subjLabel,
                termLabel: TERM_LABELS[termFilter],
                includeQuizPages: true,
                onNotice: (msg) => setCompileNotice(msg),
              });
              setCompiling(false);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F6A5B] text-white text-xs sm:text-sm font-bold hover:opacity-90 disabled:opacity-45 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            {compiling ? 'جارٍ تجهيز الملزمة...' : `طباعة الملزمة المجمّعة (${toArabicDigits(filteredBooklets.length)})`}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface border border-border-hairline text-xs sm:text-sm font-bold text-ink hover:border-accent cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            رجوع إلى ذاكرلي
          </button>
        </div>
      </div>

      {/* Custom Student Name for Compiled Booklet Cover */}
      <div className="bg-accent-soft/55 border border-accent/20 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="font-bold text-ink">
          اسم الطالب على غلاف الملزمة المجمّعة (غلاف + فهرس + ترقيم صفحات):
        </span>
        <input
          type="text"
          value={printStudentName}
          onChange={(e) => setPrintStudentName(e.target.value)}
          maxLength={45}
          placeholder="اكتب اسم الطالب للطباعة..."
          className="sm:w-60 px-3 py-1.5 rounded-lg border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-accent focus:outline-none"
        />
      </div>

      {compileNotice && (
        <div className="px-4 py-2 rounded-xl bg-gold-soft border border-gold/35 text-xs font-bold text-gold text-center">
          {compileNotice}
        </div>
      )}

      {/* Dedicated Per-Grade Selector */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {grades.map((g) => {
            const active = g.id === gradeId;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  setGradeId(g.id);
                  setSubjectFilter('all');
                  onChangeGrade?.(g.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0F6A5B] text-white shadow-xs'
                    : 'bg-canvas border border-border-hairline text-ink hover:border-[#0F6A5B]/50'
                }`}
              >
                {g.shortName}
              </button>
            );
          })}
        </div>

        {/* Subject + Term + Search */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5 pt-2 border-t border-border-hairline">
          <div className="flex flex-wrap items-center gap-1.5 flex-1">
            <button
              type="button"
              onClick={() => setSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                subjectFilter === 'all'
                  ? 'bg-[#15489E] text-white'
                  : 'bg-surface-muted text-ink-muted hover:text-ink'
              }`}
            >
              كل المواد ({toArabicDigits(allGradeBooklets.length)})
            </button>
            {availableSubjects.map((sid) => {
              const s = SUBJECT_MAP[sid];
              const count = allGradeBooklets.filter((b) => b.subjectId === sid).length;
              return (
                <button
                  key={sid}
                  type="button"
                  onClick={() => setSubjectFilter(sid)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    subjectFilter === sid
                      ? 'bg-[#15489E] text-white'
                      : 'bg-surface-muted text-ink-muted hover:text-ink'
                  }`}
                >
                  {s?.shortName || sid} ({toArabicDigits(count)})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value as TermFilter)}
              aria-label="الترم"
              className="px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink cursor-pointer"
            >
              <option value="all">الترمين</option>
              <option value="term1">الترم الأول</option>
              <option value="term2">الترم الثاني</option>
            </select>

            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ابحث عن درس أو قاعدة..."
                className="w-full pr-8 pl-3 py-2 rounded-xl border border-border-hairline bg-canvas text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Mini Poster Booklet Grid */}
      {filteredBooklets.length === 0 ? (
        <div className="bg-surface border border-border-hairline rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-ink">لا توجد ورقات مطابقة للبحث في هذا الصف</p>
          <button
            type="button"
            onClick={() => {
              setSubjectFilter('all');
              setTermFilter('all');
              setQuery('');
            }}
            className="text-xs font-bold text-accent hover:underline cursor-pointer"
          >
            عرض كل ورقات {selectedGrade?.shortName}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooklets.map((vb) => {
            const firstPage = vb.pages[0];
            const tone = VISUAL_TONE_STYLES[firstPage.bannerTone || 'teal'];
            const subj = SUBJECT_MAP[vb.subjectId];
            return (
              <button
                key={vb.id}
                type="button"
                onClick={() => setOpenedBooklet(vb)}
                className="group text-right rounded-2xl bg-[#FAF7EE] border-2 border-[#E2D9C5] hover:border-[#0F6A5B] shadow-[0_4px_0_#E8DEC6] hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col cursor-pointer"
              >
                {/* Mini Banner matching real booklet style */}
                <div
                  className="px-4 py-3 text-white text-center relative"
                  style={{
                    background: `linear-gradient(135deg, ${tone.headerHex}, ${tone.headerHexEnd})`,
                  }}
                >
                  <p className="font-display text-sm sm:text-base font-extrabold line-clamp-1">
                    {vb.title}
                  </p>
                  <div className="mx-auto mt-1 h-0.5 w-16 rounded-full bg-amber-300/90" />
                </div>

                {/* Mini schematic preview */}
                <div className="p-3.5 space-y-2.5 flex-1 flex flex-col">
                  <div className="grid grid-cols-2 gap-1.5">
                    <div
                      className="rounded-lg h-11 px-2 flex items-center justify-center text-[10px] font-bold text-center line-clamp-2 border"
                      style={{
                        backgroundColor: tone.softHex,
                        borderColor: `${tone.pillBorderHex}44`,
                        color: tone.textHex,
                      }}
                    >
                      {firstPage.branches?.[0]?.title || firstPage.breakdownRows?.[0]?.label || 'ملخص القاعدة'}
                    </div>
                    <div className="rounded-lg h-11 px-2 flex items-center justify-center text-[10px] font-bold text-center line-clamp-2 bg-[#FDF0E7] border border-[#DC6B2F]/35 text-[#9A3D12]">
                      {firstPage.branches?.[1]?.title || firstPage.breakdownRows?.[1]?.label || 'أمثلة وتطبيق'}
                    </div>
                  </div>

                  <div className="mt-auto pt-2 border-t border-[#E6DCC6] flex items-center justify-between text-[11px] font-semibold text-[#5C5343]">
                    <span>
                      {subj?.shortName || ''} · {TERM_LABELS[vb.term]}
                    </span>
                    <span className="font-bold text-[#0F6A5B] tabular-nums">
                      {toArabicDigits(vb.pages.length)} {vb.pages.length === 1 ? 'ورقة' : 'ورقات'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
