import {
  Camera,
  Check,
  Crop,
  Download,
  Lock,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  AVATAR_PRESETS,
  FRAME_STYLE_OPTIONS,
  HONOR_TITLE_OPTIONS,
  type HaloFrameStyle,
  type StudentShowcasePrefs,
  getAvatarPresetById,
  resolveStudentShowcase,
  saveStudentShowcasePrefs,
} from '../lib/studentBadgeShowcase';
import { loadImageFile } from '../lib/smartPhotoCrop';
import type { QuestionProgress, QuizAttempt, StudentProfile } from '../types';
import { SmartPhotoCropper } from './SmartPhotoCropper';
import { StudentBadgeHalo, useStudentShowcaseRevision } from './StudentBadgeHalo';

interface StudentShowcaseModalProps {
  open: boolean;
  student: StudentProfile | null;
  fallbackName?: string;
  gradeName?: string;
  progressList: QuestionProgress[];
  attempts: QuizAttempt[];
  onClose: () => void;
  onNotice?: (msg: string) => void;
}

type StudioTab = 'avatar' | 'frame' | 'badges' | 'title';

function drawRoundedRect(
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

export function StudentShowcaseModal({
  open,
  student,
  fallbackName = 'بطل الإدريسي',
  gradeName = 'المنهج المصري',
  progressList,
  attempts,
  onClose,
  onNotice,
}: StudentShowcaseModalProps) {
  const rev = useStudentShowcaseRevision();
  const [tab, setTab] = useState<StudioTab>('avatar');
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [cropSourceImage, setCropSourceImage] = useState<HTMLImageElement | null>(null);
  const lastFullImageRef = useRef<{ studentId: string | null; img: HTMLImageElement } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const studentId = student?.id || null;
  const studentName = student?.name || fallbackName;

  const snapshot = useMemo(() => {
    void rev;
    return resolveStudentShowcase(studentId, progressList, attempts);
  }, [studentId, progressList, attempts, rev]);

  useEffect(() => {
    if (!open) {
      setCropSourceImage(null);
      setErrorMsg('');
    }
  }, [open, studentId]);

  if (!open) return null;

  const { prefs, allBadges, unlockedBadges, featuredBadges, rankTier, honor, displayTitle } = snapshot;

  const updatePrefs = (patch: Partial<StudentShowcasePrefs>) => {
    const next: StudentShowcasePrefs = { ...prefs, ...patch };
    const saved = saveStudentShowcasePrefs(studentId, next);
    if (!saved) {
      setErrorMsg('تعذّر حفظ التعديلات (قد تكون مساحة الجهاز ممتلئة).');
    } else {
      setErrorMsg('');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const loadedImg = await loadImageFile(file);
      lastFullImageRef.current = { studentId, img: loadedImg };
      setCropSourceImage(loadedImg);
    } catch {
      setErrorMsg('يرجى اختيار صورة صالحة (JPG / PNG / WebP).');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmCroppedPhoto = (croppedDataUrl: string) => {
    updatePrefs({ avatarMode: 'photo', photoDataUrl: croppedDataUrl });
    setCropSourceImage(null);
    onNotice?.('تم قص وتحديث صورة الطالب بذكاء!');
  };

  const handleReopenCropper = () => {
    if (lastFullImageRef.current && lastFullImageRef.current.studentId === studentId) {
      setCropSourceImage(lastFullImageRef.current.img);
      return;
    }
    if (!prefs.photoDataUrl) return;
    const img = new Image();
    img.onload = () => setCropSourceImage(img);
    img.src = prefs.photoDataUrl;
  };

  const handleTogglePin = (badgeId: string) => {
    const current = prefs.pinnedBadgeIds;
    if (current.includes(badgeId)) {
      updatePrefs({ pinnedBadgeIds: current.filter((id) => id !== badgeId) });
    } else {
      const next = [...current, badgeId].slice(-6);
      updatePrefs({ pinnedBadgeIds: next });
    }
  };

  const handleExportCardPng = async () => {
    setExporting(true);
    setErrorMsg('');
    try {
      const W = 800;
      const H = 800;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('canvas');

      // Warm celebratory background gradient
      const bg = ctx.createRadialGradient(W / 2, 340, 60, W / 2, H / 2, 540);
      bg.addColorStop(0, '#FFFDF7');
      bg.addColorStop(0.55, '#EEF6F4');
      bg.addColorStop(1, '#DCECE7');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Decorative double frame
      drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 36);
      ctx.strokeStyle = rankTier.ringHex;
      ctx.lineWidth = 5;
      ctx.stroke();

      drawRoundedRect(ctx, 42, 42, W - 84, H - 84, 28);
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Top brand title
      ctx.textAlign = 'center';
      ctx.fillStyle = '#15489E';
      ctx.font = 'bold 28px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('سؤال وجواب - الإدريسي', W / 2, 92);

      ctx.fillStyle = '#4E615C';
      ctx.font = '600 20px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText('بطاقة شرف وهالة الأوسمة', W / 2, 126);

      // Center halo coordinates
      const cx = W / 2;
      const cy = 365;
      const orbitR = 175;
      const avatarR = 104;

      // Glow circle
      const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 230);
      glow.addColorStop(0, 'rgba(217, 119, 6, 0.22)');
      glow.addColorStop(1, 'rgba(217, 119, 6, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 230, 0, Math.PI * 2);
      ctx.fill();

      // Dashed orbit track
      ctx.save();
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = `${rankTier.ringHex}66`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, orbitR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Outer rank ring
      ctx.fillStyle = rankTier.ringHex;
      ctx.beginPath();
      ctx.arc(cx, cy, avatarR + 12, 0, Math.PI * 2);
      ctx.fill();

      // White inner border
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, avatarR + 4, 0, Math.PI * 2);
      ctx.fill();

      // Draw student avatar inside clip circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, avatarR, 0, Math.PI * 2);
      ctx.clip();

      if (prefs.avatarMode === 'photo' && prefs.photoDataUrl) {
        await new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, cx - avatarR, cy - avatarR, avatarR * 2, avatarR * 2);
            res();
          };
          img.onerror = () => res();
          img.src = prefs.photoDataUrl!;
        });
      } else if (prefs.avatarMode === 'preset') {
        const preset = getAvatarPresetById(prefs.presetId);
        const pg = ctx.createLinearGradient(cx - avatarR, cy - avatarR, cx + avatarR, cy + avatarR);
        pg.addColorStop(0, preset.hexFrom);
        pg.addColorStop(1, preset.hexTo);
        ctx.fillStyle = pg;
        ctx.fillRect(cx - avatarR, cy - avatarR, avatarR * 2, avatarR * 2);
        ctx.font = '106px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(preset.symbol, cx, cy + 6);
      } else {
        const ig = ctx.createLinearGradient(cx - avatarR, cy - avatarR, cx + avatarR, cy + avatarR);
        ig.addColorStop(0, rankTier.ringHex);
        ig.addColorStop(1, '#15489E');
        ctx.fillStyle = ig;
        ctx.fillRect(cx - avatarR, cy - avatarR, avatarR * 2, avatarR * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 98px Cairo, "IBM Plex Sans Arabic", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((studentName.trim() || 'ط').slice(0, 1), cx, cy + 6);
      }
      ctx.restore();
      ctx.textBaseline = 'alphabetic';

      // Orbiting badges around the avatar
      const shown = (featuredBadges.length > 0 ? featuredBadges : allBadges.slice(0, 6)).slice(0, 6);
      const step = (Math.PI * 2) / Math.max(1, shown.length);
      shown.forEach((b, i) => {
        const angle = -Math.PI / 2 + step * i;
        const bx = cx + orbitR * Math.cos(angle);
        const by = cy + orbitR * Math.sin(angle);
        ctx.fillStyle = b.unlocked ? b.bgHex : '#E2E8F0';
        ctx.beginPath();
        ctx.arc(bx, by, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.unlocked ? b.ringHex : '#94A3B8';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.font = '32px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = b.unlocked ? 1 : 0.4;
        ctx.fillText(b.symbol, bx, by + 2);
        ctx.globalAlpha = 1;
      });
      ctx.textBaseline = 'alphabetic';

      // Student name ribbon
      drawRoundedRect(ctx, 145, 578, W - 290, 86, 43);
      const rg = ctx.createLinearGradient(145, 578, W - 145, 578);
      rg.addColorStop(0, '#15489E');
      rg.addColorStop(0.5, '#0F6A5B');
      rg.addColorStop(1, '#15489E');
      ctx.fillStyle = rg;
      ctx.fill();
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(studentName.slice(0, 26), W / 2, 620);

      ctx.fillStyle = '#FDE68A';
      ctx.font = 'bold 20px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(`${displayTitle} · ${rankTier.label}`, W / 2, 650);

      // Stats footer
      ctx.fillStyle = '#13221F';
      ctx.font = 'bold 20px Cairo, "IBM Plex Sans Arabic", sans-serif';
      ctx.fillText(
        `${gradeName}   ·   المستوى ${toArabicDigits(honor.level)}   ·   ${toArabicDigits(unlockedBadges.length)} وسام مفتوح`,
        W / 2,
        718,
      );

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `alidrisi-hero-${(studentName || 'student').replace(/\s+/g, '-')}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      onNotice?.('تم حفظ بطاقة البطل كصورة لمشاركتها مع الأسرة!');
    } catch {
      setErrorMsg('تعذّر تصدير البطاقة الآن، حاول مرة أخرى.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="showcase-studio-title"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border-hairline rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="showcase-studio-title"
                className="font-display text-base sm:text-lg font-extrabold text-ink truncate"
              >
                هالة الأوسمة وصورة البطل
              </h2>
              <p className="text-[11px] text-ink-muted truncate">
                اختر صورتك والأوسمة التي تظهر حولك في كل التطبيق
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {/* Hidden shared file input so both cropper and studio can trigger new upload */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoUpload}
            className="hidden"
          />

          {cropSourceImage ? (
            <SmartPhotoCropper
              sourceImage={cropSourceImage}
              studentName={studentName}
              ringHex={rankTier.ringHex}
              onConfirm={handleConfirmCroppedPhoto}
              onCancel={() => setCropSourceImage(null)}
              onPickAnother={() => fileInputRef.current?.click()}
            />
          ) : (
          <>
          {/* Live Center Preview Stage */}
          <div className="rounded-2xl border border-gold/30 bg-gradient-to-b from-gold-soft/50 via-canvas to-accent-soft/40 p-4 flex flex-col items-center gap-2">
            <StudentBadgeHalo
              studentName={studentName}
              snapshot={snapshot}
              size="lg"
              showNameRibbon
              showEditHint
              onClick={() => fileInputRef.current?.click()}
            />

            <p className="text-[11px] text-ink-muted tabular-nums mt-1">
              الأوسمة المفتوحة: <strong className="text-ink">{toArabicDigits(unlockedBadges.length)}</strong> من{' '}
              <strong className="text-ink">{toArabicDigits(allBadges.length)}</strong> · المستوى{' '}
              <strong className="text-accent">{toArabicDigits(honor.level)}</strong>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportCardPng}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs font-bold hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                {exporting ? 'جارٍ تجهيز الصورة...' : 'تحميل بطاقة البطل للمشاركة'}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface border border-border-hairline text-xs font-bold text-ink hover:border-accent cursor-pointer"
              >
                <Camera className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                {uploading ? 'جارٍ التحضير...' : 'رفع وتحديد صورة ذكية'}
              </button>
              {prefs.photoDataUrl && (
                <button
                  type="button"
                  onClick={handleReopenCropper}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-soft border border-gold/35 text-xs font-bold text-gold hover:bg-gold hover:text-white transition-colors cursor-pointer"
                >
                  <Crop className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  تعديل القص والتحديد
                </button>
              )}
            </div>

            {errorMsg && (
              <p className="text-xs font-semibold text-danger text-center">{errorMsg}</p>
            )}
          </div>

          {/* Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-surface-muted rounded-xl">
            {(
              [
                { id: 'avatar', label: 'الصورة' },
                { id: 'frame', label: 'شكل الهالة' },
                { id: 'badges', label: `الأوسمة (${toArabicDigits(featuredBadges.length)})` },
                { id: 'title', label: 'اللقب' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`py-2 px-1.5 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tab 1: Avatar / Photo */}
          {tab === 'avatar' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updatePrefs({ avatarMode: 'initial' })}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    prefs.avatarMode === 'initial'
                      ? 'bg-accent text-white border-accent'
                      : 'bg-canvas border-border-hairline text-ink hover:border-accent/50'
                  }`}
                >
                  حرف الاسم الأول
                </button>
                {prefs.photoDataUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => updatePrefs({ avatarMode: 'photo' })}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        prefs.avatarMode === 'photo'
                          ? 'bg-accent text-white border-accent'
                          : 'bg-canvas border-border-hairline text-ink hover:border-accent/50'
                      }`}
                    >
                      صورتي المرفوعة
                    </button>
                    <button
                      type="button"
                      onClick={handleReopenCropper}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gold/40 bg-gold-soft/70 text-gold text-xs font-bold hover:bg-gold hover:text-white transition-colors cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5" aria-hidden="true" />
                      تعديل القص والتحديد
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        lastFullImageRef.current = null;
                        updatePrefs({ avatarMode: 'initial', photoDataUrl: undefined });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-danger/30 text-danger text-xs font-bold hover:bg-danger-soft cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      حذف الصورة
                    </button>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-ink-muted">أو اختر شخصية البطل:</p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = prefs.avatarMode === 'preset' && prefs.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updatePrefs({ avatarMode: 'preset', presetId: preset.id })}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          selected
                            ? 'bg-accent-soft border-accent ring-2 ring-accent/30'
                            : 'bg-canvas border-border-hairline hover:border-accent/40'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-full bg-gradient-to-br ${preset.gradientClass} flex items-center justify-center text-2xl shadow-xs`}
                          aria-hidden="true"
                        >
                          {preset.symbol}
                        </div>
                        <span className="text-[11px] font-bold text-ink truncate max-w-full">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-ink-muted">
                ملاحظة خصوصية: أي صورة تُرفع تُحفظ داخل جهازك فقط ولا يتم إرسالها لأي خادم خارجي.
              </p>
            </div>
          )}

          {/* Tab 2: Frame / Halo Style */}
          {tab === 'frame' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {FRAME_STYLE_OPTIONS.map((opt) => {
                  const selected = prefs.frameStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrefs({ frameStyle: opt.id as HaloFrameStyle })}
                      className={`p-3.5 rounded-xl border text-right flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-accent-soft border-accent text-ink'
                          : 'bg-canvas border-border-hairline text-ink hover:border-accent/40'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs sm:text-sm font-extrabold">{opt.label}</p>
                        <p className="text-[11px] text-ink-muted">{opt.subtitle}</p>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-border-hairline bg-canvas cursor-pointer">
                <div>
                  <p className="text-xs font-bold text-ink">حركة هادئة لحلقة الهالة المدارية</p>
                  <p className="text-[11px] text-ink-muted">تدور الحلقة المتقطعة ببطء خلف الأوسمة</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.orbitAnimated}
                  onChange={(e) => updatePrefs({ orbitAnimated: e.target.checked })}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* Tab 3: Pin Featured Badges */}
          {tab === 'badges' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-ink-muted">
                  اضغط على أي وسام مفتوح لتثبيته حول صورتك (حتى ٦ أوسمة معاً):
                </p>
                {prefs.pinnedBadgeIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => updatePrefs({ pinnedBadgeIds: [] })}
                    className="text-[11px] font-bold text-accent hover:underline cursor-pointer shrink-0"
                  >
                    ترتيب تلقائي
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {allBadges.map((b) => {
                  const isPinned = prefs.pinnedBadgeIds.includes(b.id);
                  const isDisplayed = featuredBadges.some((fb) => fb.id === b.id);
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={!b.unlocked}
                      onClick={() => handleTogglePin(b.id)}
                      className={`p-2.5 rounded-xl border text-right flex items-center gap-2 transition-all ${
                        !b.unlocked
                          ? 'bg-canvas border-border-hairline opacity-60 cursor-not-allowed'
                          : isPinned
                            ? 'bg-gold-soft/70 border-gold ring-1 ring-gold/40 cursor-pointer'
                            : isDisplayed
                              ? 'bg-accent-soft/40 border-accent/40 cursor-pointer'
                              : 'bg-surface border-border-hairline hover:border-accent/50 cursor-pointer'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-lg shrink-0 border ${
                          b.unlocked ? '' : 'grayscale opacity-60'
                        }`}
                        style={{
                          backgroundColor: b.unlocked ? b.bgHex : '#E2E8F0',
                          borderColor: b.unlocked ? b.ringHex : '#CBD5E1',
                        }}
                        aria-hidden="true"
                      >
                        {b.symbol}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-extrabold text-ink truncate">{b.title}</p>
                        <p className="text-[10px] text-ink-muted flex items-center gap-1 truncate">
                          {b.unlocked ? (
                            isPinned ? (
                              <span className="text-gold font-bold">مثبّت ★</span>
                            ) : (
                              <span>{b.source === 'sticker' ? 'من الكنز' : 'وسام شرف'}</span>
                            )
                          ) : (
                            <>
                              <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{b.progressLabel}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 4: Honor Title */}
          {tab === 'title' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {HONOR_TITLE_OPTIONS.map((opt) => {
                const locked = unlockedBadges.length < opt.minBadges;
                const value = opt.id === 'auto' ? '' : opt.id;
                const selected = (prefs.customTitle || '') === value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={locked}
                    onClick={() => updatePrefs({ customTitle: value })}
                    className={`p-3 rounded-xl border text-right transition-colors ${
                      locked
                        ? 'bg-canvas border-border-hairline opacity-55 cursor-not-allowed'
                        : selected
                          ? 'bg-accent text-white border-accent cursor-pointer'
                          : 'bg-canvas border-border-hairline text-ink hover:border-accent/50 cursor-pointer'
                    }`}
                  >
                    <p className="text-xs font-extrabold flex items-center justify-between gap-1">
                      <span className="truncate">{opt.label}</span>
                      {locked && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                      {selected && !locked && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    </p>
                    <p
                      className={`text-[10px] mt-0.5 tabular-nums ${
                        selected ? 'text-white/85' : 'text-ink-muted'
                      }`}
                    >
                      {opt.minBadges === 0
                        ? 'متاح للجميع'
                        : `يتطلب ${toArabicDigits(opt.minBadges)} أوسمة`}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
          </>
          )}
        </div>

        {/* Footer */}
        {!cropSourceImage && (
          <div className="px-5 py-3 border-t border-border-hairline flex items-center justify-end gap-2 bg-canvas/60">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
            >
              تم وحفظ الشكل
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
