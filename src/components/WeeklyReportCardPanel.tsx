import { Download, Printer, RefreshCw, Share2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, toArabicDigits } from '../data/grades';
import {
  exportBlobSafely,
  shareImageBlobOrFallback,
  triggerPrintImageDataUrl,
} from '../lib/printAndExport';
import {
  computeStudentStreakDays,
  getLast7DaysStrip,
  loadStudentStudyTracker,
} from '../lib/studyTracker';
import type { GradeDefinition, QuestionProgress, QuizAttempt, StudentProfile } from '../types';

interface WeeklyReportCardPanelProps {
  student: StudentProfile | null;
  fallbackName: string;
  grades: GradeDefinition[];
  progressList: QuestionProgress[];
  attempts: QuizAttempt[];
  completedBookCount: number;
  generalStreakDays: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

export function WeeklyReportCardPanel({
  student,
  fallbackName,
  grades,
  progressList,
  attempts,
  completedBookCount,
  generalStreakDays,
}: WeeklyReportCardPanelProps) {
  const [parentNote, setParentNote] = useState('أحسنت يا بطل! استمر على هذا المستوى الرائع الأسبوع القادم.');
  const [cardUrl, setCardUrl] = useState<string>('');
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [trackerTick, setTrackerTick] = useState(0);

  useEffect(() => {
    const onRefresh = () => setTrackerTick((t) => t + 1);
    window.addEventListener('alidrisi:study-tracker-updated', onRefresh);
    return () => window.removeEventListener('alidrisi:study-tracker-updated', onRefresh);
  }, []);

  const stats = useMemo(() => {
    void trackerTick;
    const tracker = loadStudentStudyTracker(student?.id);
    const readingStreak = Math.max(generalStreakDays, computeStudentStreakDays(tracker));
    const sevenDays = getLast7DaysStrip(tracker);

    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekAttempts = attempts.filter((a) => a.createdAt >= sevenDaysAgo);
    const usedAttempts = weekAttempts.length > 0 ? weekAttempts : attempts;
    const avgScore =
      usedAttempts.length > 0
        ? Math.round(usedAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / usedAttempts.length)
        : 0;

    const masteredQuestions = progressList.filter((p) => p.mastery === 'mastered').length;
    const reviewQuestions = progressList.filter((p) => p.mastery === 'review').length;

    const unitsMasteredSet = new Set(tracker.masteredBookIds);
    const totalUnitsMastered = Math.max(unitsMasteredSet.size, completedBookCount);

    // Subject strengths & review areas
    const bySubject = new Map<string, { mastered: number; review: number; attempts: number; correct: number }>();
    for (const p of progressList) {
      const entry = bySubject.get(p.subjectId) || { mastered: 0, review: 0, attempts: 0, correct: 0 };
      if (p.mastery === 'mastered') entry.mastered += 1;
      if (p.mastery === 'review') entry.review += 1;
      entry.attempts += p.attemptsCount || 0;
      entry.correct += p.correctCount || 0;
      bySubject.set(p.subjectId, entry);
    }

    const strengths = Array.from(bySubject.entries())
      .filter(([, v]) => v.mastered > 0)
      .sort((a, b) => b[1].mastered - a[1].mastered)
      .slice(0, 2)
      .map(([sid, v]) => `${SUBJECT_MAP[sid]?.shortName || sid} (${toArabicDigits(v.mastered)} متقن)`);

    const reviewAreas = Array.from(bySubject.entries())
      .filter(([, v]) => v.review > 0)
      .sort((a, b) => b[1].review - a[1].review)
      .slice(0, 2)
      .map(([sid, v]) => `${SUBJECT_MAP[sid]?.shortName || sid} (${toArabicDigits(v.review)} للمراجعة)`);

    const gradeObj = grades.find((g) => g.id === (student?.gradeId || 'grade-4p'));
    const displayName = student?.name || fallbackName || 'بطل الإدريسي';
    const gradeLabel = gradeObj?.name || 'المنهج المصري';

    return {
      displayName,
      gradeLabel,
      readingStreak,
      sevenDays,
      avgScore,
      attemptsCount: usedAttempts.length,
      isWeeklyOnly: weekAttempts.length > 0,
      masteredQuestions,
      reviewQuestions,
      totalUnitsMastered,
      strengths,
      reviewAreas,
    };
  }, [student, fallbackName, grades, progressList, attempts, completedBookCount, generalStreakDays, trackerTick]);

  const dateRangeLabel = useMemo(() => {
    try {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 6);
      const fmt = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short' });
      return `${fmt.format(start)} — ${fmt.format(end)}`;
    } catch {
      return ACADEMIC_YEAR;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const renderCard = async () => {
      if (document.fonts?.ready) {
        await document.fonts.ready.catch(() => {});
      }
      if (cancelled) return;

      const W = 1080;
      const H = 1320;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.direction = 'rtl';
      const fontFamily = "'Cairo', 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif";

      // Background
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, W, H);

      // Outer Card Container
      drawRoundedRect(ctx, 44, 44, W - 88, H - 88, 36);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#C7DAFA';
      ctx.stroke();

      // Top Navy Banner
      drawRoundedRect(ctx, 44, 44, W - 88, 280, 36);
      ctx.fillStyle = '#15489E';
      ctx.fill();
      // Flatten bottom corners of header banner
      ctx.fillRect(44, 240, W - 88, 84);

      // Subtle gold accent rule
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(44, 324, W - 88, 10);

      // Header text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#DBEAFE';
      ctx.font = `700 28px ${fontFamily}`;
      ctx.fillText(`سؤال وجواب - الإدريسي  ·  ${ACADEMIC_YEAR}`, W / 2, 112);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 50px ${fontFamily}`;
      ctx.fillText('بطاقة التقرير الأسبوعي', W / 2, 182);

      ctx.fillStyle = '#BFDBFE';
      ctx.font = `700 28px ${fontFamily}`;
      ctx.fillText(dateRangeLabel, W / 2, 256);

      // Student Identity Box
      drawRoundedRect(ctx, 96, 372, W - 192, 134, 24);
      ctx.fillStyle = '#EEF4FF';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#93C5FD';
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = `800 44px ${fontFamily}`;
      ctx.fillText(stats.displayName, W / 2, 418);

      const trackSuffix = student?.educationTrack === 'azhar' ? '  ·  تعليم أزهري' : '';
      ctx.fillStyle = '#1E3A8A';
      ctx.font = `700 28px ${fontFamily}`;
      ctx.fillText(`${stats.gradeLabel}${trackSuffix}`, W / 2, 472);

      // 4 KPI Cards (2x2 Grid)
      const kpis = [
        {
          label: 'سلسلة المواظبة',
          value: `${toArabicDigits(stats.readingStreak)} يوم`,
          color: '#D97706',
          bg: '#FFFBEB',
          border: '#FDE68A',
        },
        {
          label: 'الأسئلة المتقَنة',
          value: toArabicDigits(stats.masteredQuestions),
          color: '#047857',
          bg: '#ECFDF5',
          border: '#A7F3D0',
        },
        {
          label: 'دروس ووحدات متقَنة',
          value: toArabicDigits(stats.totalUnitsMastered),
          color: '#15489E',
          bg: '#EEF4FF',
          border: '#BFDBFE',
        },
        {
          label: stats.isWeeklyOnly ? 'متوسط الأسبوع' : 'متوسط الاختبارات',
          value: stats.attemptsCount > 0 ? `${toArabicDigits(stats.avgScore)}٪` : '—',
          color: '#7C3AED',
          bg: '#F5F3FF',
          border: '#DDD6FE',
        },
      ];

      const cardW = 420;
      const cardH = 148;
      const gapX = 48;
      const startX = (W - (cardW * 2 + gapX)) / 2;
      const startY = 540;

      kpis.forEach((k, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = startX + (1 - col) * (cardW + gapX);
        const y = startY + row * (cardH + 24);
        drawRoundedRect(ctx, x, y, cardW, cardH, 22);
        ctx.fillStyle = k.bg;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = k.border;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = k.color;
        ctx.font = `800 50px ${fontFamily}`;
        ctx.fillText(k.value, x + cardW / 2, y + 60);

        ctx.fillStyle = '#334155';
        ctx.font = `700 26px ${fontFamily}`;
        ctx.fillText(k.label, x + cardW / 2, y + 112);
      });

      // 7-Day Reading Streak Strip
      drawRoundedRect(ctx, 96, 892, W - 192, 134, 22);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#E2E8F0';
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = `800 25px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText('نشاط القراءة والمذاكرة خلال آخر ٧ أيام:', W - 130, 932);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#047857';
      ctx.fillText(
        `${toArabicDigits(stats.sevenDays.activeDaysCount)} / ٧ أيام نشطة`,
        130,
        932,
      );

      const dotSize = 68;
      const dotGap = 32;
      const stripW = dotSize * 7 + dotGap * 6;
      const stripX = (W - stripW) / 2;
      stats.sevenDays.days.forEach((day, idx) => {
        const dx = stripX + (6 - idx) * (dotSize + dotGap);
        const dy = 964;
        drawRoundedRect(ctx, dx, dy, dotSize, 46, 14);
        ctx.fillStyle = day.active ? '#059669' : '#E2E8F0';
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = day.active ? '#FFFFFF' : '#64748B';
        ctx.font = `800 24px ${fontFamily}`;
        ctx.fillText(day.active ? `${day.label} ✓` : day.label, dx + dotSize / 2, dy + 24);
      });

      // Strengths & Areas to Review
      const boxW = 420;
      const boxH = 122;
      const boxY = 1048;

      // Right box: Strengths
      drawRoundedRect(ctx, startX + boxW + gapX, boxY, boxW, boxH, 20);
      ctx.fillStyle = '#ECFDF5';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#6EE7B7';
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#065F46';
      ctx.font = `800 24px ${fontFamily}`;
      ctx.fillText('أهم نقاط القوة', startX + boxW * 2 + gapX - 24, boxY + 34);
      ctx.fillStyle = '#047857';
      ctx.font = `700 22px ${fontFamily}`;
      const strengthText =
        stats.strengths.length > 0
          ? stats.strengths.join(' · ')
          : 'واصل حل التدريبات لإظهار نقاط القوة';
      wrapTextLines(ctx, strengthText, boxW - 44, 2).forEach((line, i) => {
        ctx.fillText(line, startX + boxW * 2 + gapX - 24, boxY + 72 + i * 28);
      });

      // Left box: Review Areas
      drawRoundedRect(ctx, startX, boxY, boxW, boxH, 20);
      ctx.fillStyle = '#FFF7ED';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FDBA74';
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.fillStyle = '#9A3412';
      ctx.font = `800 24px ${fontFamily}`;
      ctx.fillText('مواد للمراجعة القادمة', startX + boxW - 24, boxY + 34);
      ctx.fillStyle = '#C2410C';
      ctx.font = `700 22px ${fontFamily}`;
      const reviewText =
        stats.reviewAreas.length > 0
          ? stats.reviewAreas.join(' · ')
          : 'لا توجد أخطاء متراكمة — أداء ممتاز!';
      wrapTextLines(ctx, reviewText, boxW - 44, 2).forEach((line, i) => {
        ctx.fillText(line, startX + boxW - 24, boxY + 72 + i * 28);
      });

      // Parent Note Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = '#334155';
      ctx.font = `700 26px ${fontFamily}`;
      const noteLines = wrapTextLines(ctx, `“${parentNote.trim() || 'مجهود رائع هذا الأسبوع!'}”`, W - 200, 1);
      ctx.fillText(noteLines[0] || '', W / 2, 1214);

      // Subtle diagonal copyright watermark on exported report card
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate((-26 * Math.PI) / 180);
      ctx.fillStyle = 'rgba(21, 72, 158, 0.055)';
      ctx.font = `900 62px ${fontFamily}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('سؤال وجواب - الإدريسي', 0, 0);
      ctx.restore();

      ctx.fillStyle = '#64748B';
      ctx.font = `600 22px ${fontFamily}`;
      ctx.fillText('تطبيق سؤال وجواب - الإدريسي © ٢٠٢٦/٢٠٢٧ · جميع الحقوق محفوظة', W / 2, 1252);

      const url = canvas.toDataURL('image/png');
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png'),
      );
      if (!cancelled) {
        setCardUrl(url);
        setCardBlob(blob);
      }
    };

    void renderCard();
    return () => {
      cancelled = true;
    };
  }, [stats, parentNote, dateRangeLabel, student?.educationTrack]);

  const filename = `alidrisi-weekly-report-${stats.displayName.replace(/[^\w\u0600-\u06FF-]+/g, '-')}.png`;

  const handleShare = async () => {
    if (!cardBlob) return;
    const ok = await shareImageBlobOrFallback(
      cardBlob,
      filename,
      `التقرير الأسبوعي للطالب ${stats.displayName}`,
    );
    if (ok) {
      setStatusMsg('تم تجهيز بطاقة التقرير الأسبوعي للمشاركة ✓');
      window.setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  const handleDownload = async () => {
    if (!cardBlob) return;
    const res = await exportBlobSafely(
      cardBlob,
      filename,
      `التقرير الأسبوعي للطالب ${stats.displayName}`,
    );
    if (res.ok) {
      setStatusMsg('تم حفظ بطاقة التقرير الأسبوعي كصورة (PNG) ✓');
      window.setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  const handlePrint = () => {
    if (!cardUrl) return;
    triggerPrintImageDataUrl(
      cardUrl,
      `بطاقة التقرير الأسبوعي — ${stats.displayName}`,
      (msg) => setStatusMsg(msg),
    );
  };

  return (
    <section className="space-y-4">
      <div className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-ink">
              بطاقة التقرير الأسبوعي القابلة للمشاركة
            </h2>
            <p className="text-xs text-ink-muted">
              صورة جاهزة للإرسال لولي الأمر عبر واتساب أو الحفظ والطباعة مباشرة.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTrackerTick((t) => t + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink-muted hover:text-accent cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            تحديث الأرقام
          </button>
        </div>

        <label className="block space-y-1">
          <span className="text-xs font-bold text-ink">رسالة تشجيعية أسفل البطاقة</span>
          <input
            type="text"
            value={parentNote}
            onChange={(e) => setParentNote(e.target.value)}
            maxLength={90}
            className="w-full px-3.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs sm:text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            disabled={!cardBlob}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#15803D] text-white text-xs sm:text-sm font-extrabold hover:bg-[#166534] disabled:opacity-50 cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            مشاركة البطاقة
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!cardBlob}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            حفظ صورة (PNG)
          </button>
          <button
            type="button"
            onClick={handlePrint}
            disabled={!cardUrl}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-canvas border border-border-hairline text-xs sm:text-sm font-bold text-ink hover:border-accent hover:text-accent disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
            طباعة البطاقة
          </button>
        </div>

        {statusMsg && (
          <p className="text-xs font-bold text-[#065F46] bg-[#ECFDF5] border border-[#6EE7B7] rounded-xl px-3 py-2">
            {statusMsg}
          </p>
        )}
      </div>

      {cardUrl && (
        <div className="bg-surface border border-border-hairline rounded-2xl p-3 sm:p-5 flex justify-center">
          <img
            src={cardUrl}
            alt={`بطاقة التقرير الأسبوعي للطالب ${stats.displayName}`}
            className="w-full max-w-md rounded-xl border border-border-hairline shadow-sm"
          />
        </div>
      )}
    </section>
  );
}
