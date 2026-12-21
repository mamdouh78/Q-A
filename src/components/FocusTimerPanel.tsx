import { CheckCircle2, Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { recordDailyActivity } from '../lib/achievements';
import { playCelebrationSound } from '../lib/soundEffects';

const FOCUS_STORAGE_KEY = 'alidrisi_focus_sessions_v1';

interface FocusPreset {
  id: 'focus25' | 'quick15' | 'break5';
  label: string;
  minutes: number;
  isBreak: boolean;
}

const PRESETS: FocusPreset[] = [
  { id: 'focus25', label: 'تركيز عميق (٢٥ د)', minutes: 25, isBreak: false },
  { id: 'quick15', label: 'مراجعة سريعة (١٥ د)', minutes: 15, isBreak: false },
  { id: 'break5', label: 'استراحة قصيرة (٥ د)', minutes: 5, isBreak: true },
];

function loadCompletedCount(): number {
  try {
    const raw = localStorage.getItem(FOCUS_STORAGE_KEY);
    return Number(raw) || 0;
  } catch {
    return 0;
  }
}

export function FocusTimerPanel() {
  const [presetId, setPresetId] = useState<FocusPreset['id']>('quick15');
  const activePreset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[1];
  const totalSeconds = activePreset.minutes * 60;

  const [secondsLeft, setSecondsLeft] = useState<number>(totalSeconds);
  const [running, setRunning] = useState<boolean>(false);
  const [completedSessions, setCompletedSessions] = useState<number>(() => loadCompletedCount());
  const [justFinished, setJustFinished] = useState<boolean>(false);

  useEffect(() => {
    setRunning(false);
    setJustFinished(false);
    setSecondsLeft(activePreset.minutes * 60);
  }, [activePreset.minutes, activePreset.id]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setJustFinished(true);
          playCelebrationSound();
          if (!activePreset.isBreak) {
            recordDailyActivity();
            setCompletedSessions((c) => {
              const next = c + 1;
              try {
                localStorage.setItem(FOCUS_STORAGE_KEY, String(next));
              } catch {
                // ignore storage errors
              }
              return next;
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activePreset.isBreak]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Timer className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">مؤقت المذاكرة والتركيز الذكي</h2>
            <p className="text-xs text-ink-muted">
              نظّم وقتك بنظام جلسات التركيز والاستراحة القصيرة بدون تشتت.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-accent bg-accent-soft px-3.5 py-1.5 rounded-lg tabular-nums self-start md:self-auto">
          الجلسات المكتملة: {toArabicDigits(completedSessions)}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-5">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPresetId(p.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              presetId === p.id
                ? p.isBreak
                  ? 'bg-success text-white'
                  : 'bg-[#15489E] text-white'
                : 'bg-canvas border border-border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center py-6 space-y-5">
        <div className="relative w-48 h-48 flex items-center justify-center">
          <svg className="w-48 h-48 -rotate-90" viewBox="0 0 180 180" aria-hidden="true">
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-surface-muted"
            />
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className={`transition-all duration-300 ${
                activePreset.isBreak ? 'text-success' : 'text-[#15489E]'
              }`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span dir="ltr" className="font-mono text-4xl font-extrabold text-ink tabular-nums">
              {formatted}
            </span>
            <span className="text-xs text-ink-muted mt-1">
              {activePreset.isBreak ? 'وقت الراحة' : 'وقت التركيز'}
            </span>
          </div>
        </div>

        {justFinished && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-success-soft text-success text-xs sm:text-sm font-bold">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {activePreset.isBreak
              ? 'انتهت الاستراحة! مستعد لجلسة تركيز جديدة؟'
              : 'أحسنت! أتممت جلسة مذاكرة كاملة — خذ استراحة ٥ دقائق.'}
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setJustFinished(false);
              if (secondsLeft === 0) setSecondsLeft(totalSeconds);
              setRunning((r) => !r);
            }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            {running ? (
              <>
                <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                إيقاف مؤقت
              </>
            ) : (
              <>
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                {secondsLeft === totalSeconds || secondsLeft === 0 ? 'ابدأ الجلسة' : 'استكمال'}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setJustFinished(false);
              setSecondsLeft(totalSeconds);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-canvas border border-border-hairline text-sm font-semibold text-ink hover:border-accent transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            إعادة
          </button>
        </div>
      </div>
    </section>
  );
}
