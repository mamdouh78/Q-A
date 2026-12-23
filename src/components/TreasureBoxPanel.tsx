import { Gift, Lock, Sparkles, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  speakEncouragement,
} from '../lib/soundEffects';
import {
  STAR_BANK_EVENT,
  STICKER_CATALOG,
  getTotalAvailableStars,
  loadStarBank,
  unlockSticker,
} from '../lib/starBank';
import { CelebrationOverlay } from './CelebrationOverlay';

export function TreasureBoxPanel({
  masteredCount,
  studentId,
}: {
  masteredCount: number;
  studentId?: string | null;
}) {
  const [rev, setRev] = useState(0);
  const [celebration, setCelebration] = useState<{ key: number; message: string }>({
    key: 0,
    message: '',
  });

  useEffect(() => {
    const onUpdate = () => setRev((n) => n + 1);
    window.addEventListener(STAR_BANK_EVENT, onUpdate);
    return () => window.removeEventListener(STAR_BANK_EVENT, onUpdate);
  }, []);

  void rev;
  const bank = loadStarBank(studentId);
  const availableStars = getTotalAvailableStars(masteredCount, studentId);

  const handleUnlock = (id: string, title: string) => {
    if (unlockSticker(id, masteredCount, studentId)) {
      setRev((n) => n + 1);
      playCelebrationSound(true);
      const msg = `مبروك! فتحت ملصق «${title}» في صندوق الكنز!`;
      setCelebration((prev) => ({ key: prev.key + 1, message: msg }));
      speakEncouragement(msg);
    } else {
      playCorrectSound();
    }
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode="big"
        message={celebration.message}
      />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              صندوق الكنز والملصقات (متجر النجوم المجاني)
            </h2>
            <p className="text-xs text-ink-muted">
              اجمع النجوم من تحدي اليوم والفزورة والإملاء والحروف المبعثرة والأسئلة المتقَنة لتفتح أوسمة رائعة!
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-soft border border-gold/35 text-gold font-extrabold text-sm sm:text-base tabular-nums">
          <Star className="w-5 h-5 fill-gold" aria-hidden="true" />
          <span>رصيدك: {toArabicDigits(availableStars)} نجمة</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {STICKER_CATALOG.map((item) => {
          const unlocked = bank.unlockedIds.includes(item.id);
          const canAfford = availableStars >= item.cost;

          return (
            <article
              key={item.id}
              className={`rounded-2xl border p-4 text-center flex flex-col items-center gap-2 transition-all ${
                unlocked
                  ? `${item.bgClass} shadow-xs`
                  : canAfford
                    ? 'bg-canvas border-gold/50 hover:border-gold'
                    : 'bg-canvas border-border-hairline opacity-75'
              }`}
            >
              <div
                className={`text-3xl sm:text-4xl leading-none select-none ${
                  unlocked ? '' : 'grayscale opacity-50'
                }`}
                aria-hidden="true"
              >
                {item.symbol}
              </div>
              <h3 className="font-display text-xs sm:text-sm font-extrabold text-ink">
                {item.title}
              </h3>
              <p className="text-[11px] text-ink-muted leading-snug">{item.subtitle}</p>

              {unlocked ? (
                <span className="mt-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface text-success text-[11px] font-bold border border-success/25">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  مملوك
                </span>
              ) : canAfford ? (
                <button
                  type="button"
                  onClick={() => handleUnlock(item.id, item.title)}
                  className="mt-auto w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-gold text-white text-[11px] font-bold hover:opacity-90 cursor-pointer tabular-nums"
                >
                  <Star className="w-3 h-3 fill-white" aria-hidden="true" />
                  افتح ({toArabicDigits(item.cost)})
                </button>
              ) : (
                <span className="mt-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-muted text-ink-muted text-[11px] font-semibold tabular-nums">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  {toArabicDigits(item.cost)} نجمة
                </span>
              )}
            </article>
          );
        })}
      </div>

      <p className="text-center text-xs text-ink-muted tabular-nums">
        الملصقات المفتوحة حتى الآن: <strong className="text-ink">{toArabicDigits(bank.unlockedIds.length)}</strong> من{' '}
        <strong className="text-ink">{toArabicDigits(STICKER_CATALOG.length)}</strong> ملصقاً.
      </p>
    </section>
  );
}
