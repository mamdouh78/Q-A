import { CheckCircle2, Gift, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound } from '../lib/soundEffects';

const REWARDS_STORAGE_KEY = 'alidrisi_home_rewards_v1';

interface HomeReward {
  id: string;
  title: string;
  targetXp: number;
  claimed: boolean;
}

const DEFAULT_REWARDS: HomeReward[] = [
  { id: 'r1', title: 'وقت لعب إضافي أو كرتون مفضل', targetXp: 150, claimed: false },
  { id: 'r2', title: 'خروجة أو هدية صغيرة من ولي الأمر', targetXp: 400, claimed: false },
  { id: 'r3', title: 'مكافأة التفوق لنهاية الأسبوع', targetXp: 800, claimed: false },
];

function loadRewards(): HomeReward[] {
  try {
    const raw = localStorage.getItem(REWARDS_STORAGE_KEY);
    if (!raw) return DEFAULT_REWARDS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as HomeReward[]) : DEFAULT_REWARDS;
  } catch {
    return DEFAULT_REWARDS;
  }
}

export function HomeRewardsPanel({ currentXp }: { currentXp: number }) {
  const [rewards, setRewards] = useState<HomeReward[]>(() => loadRewards());
  const [title, setTitle] = useState<string>('');
  const [targetXp, setTargetXp] = useState<string>('250');

  useEffect(() => {
    try {
      localStorage.setItem(REWARDS_STORAGE_KEY, JSON.stringify(rewards));
    } catch {
      // ignore quota errors
    }
  }, [rewards]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanXp = Math.max(50, Math.min(5000, Number(targetXp) || 200));
    if (!cleanTitle) return;
    setRewards((prev) => [
      ...prev,
      { id: `rw_${Date.now()}`, title: cleanTitle, targetXp: cleanXp, claimed: false },
    ]);
    setTitle('');
    setTargetXp('300');
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              نظام المكافآت المنزلية من ولي الأمر
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              رصيد النقاط الحالي: <strong className="text-accent">{toArabicDigits(currentXp)} نقطة</strong> — حدّد جوائز حقيقية لتحفيز الطفل!
            </p>
          </div>
        </div>
      </div>

      {/* Add new reward form */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="مثال: رحلة حديقة الحيوان أو لعبة جديدة..."
          className="sm:col-span-7 px-3.5 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
        />
        <input
          type="number"
          min={50}
          max={5000}
          step={50}
          value={targetXp}
          onChange={(e) => setTargetXp(e.target.value)}
          placeholder="النقاط"
          className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink font-mono tabular-nums focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={!title.trim()}
          className="sm:col-span-3 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover disabled:opacity-40 cursor-pointer disabled:cursor-default whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          إضافة مكافأة
        </button>
      </form>

      {/* Rewards list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {rewards.map((rw) => {
          const unlocked = currentXp >= rw.targetXp;
          const pct = Math.min(100, Math.round((currentXp / rw.targetXp) * 100));

          return (
            <article
              key={rw.id}
              className={`rounded-xl border p-4 space-y-3 flex flex-col ${
                rw.claimed
                  ? 'bg-success-soft/60 border-success/40'
                  : unlocked
                    ? 'bg-gold-soft/50 border-gold/50'
                    : 'bg-canvas border-border-hairline'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-ink leading-snug">{rw.title}</h3>
                  <p className="text-xs text-ink-muted tabular-nums mt-0.5">
                    الهدف: {toArabicDigits(rw.targetXp)} نقطة ({toArabicDigits(pct)}٪)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRewards((prev) => prev.filter((item) => item.id !== rw.id))}
                  aria-label="حذف المكافأة"
                  className="p-1.5 rounded-lg text-ink-muted hover:text-danger cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-transform origin-right duration-300 ${
                    rw.claimed ? 'bg-success' : unlocked ? 'bg-gold' : 'bg-accent'
                  }`}
                  style={{ transform: `scaleX(${pct / 100})` }}
                />
              </div>

              <div className="mt-auto pt-1">
                {rw.claimed ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-success">
                    <CheckCircle2 className="w-4 h-4" />
                    تم تسليم المكافأة!
                  </p>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      playCelebrationSound();
                      setRewards((prev) =>
                        prev.map((item) => (item.id === rw.id ? { ...item, claimed: true } : item)),
                      );
                    }}
                    className="w-full py-2 rounded-lg bg-gold text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                  >
                    استلم المكافأة الآن
                  </button>
                ) : (
                  <p className="text-[11px] text-ink-muted tabular-nums">
                    متبقّي {toArabicDigits(rw.targetXp - currentXp)} نقطة
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
