import { CheckCircle2, LayoutGrid, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface CardPair {
  id: string;
  a: string;
  b: string;
  langA?: 'ar' | 'en';
}

interface DeckDef {
  id: string;
  label: string;
  pairs: CardPair[];
}

const MEMORY_DECKS: DeckDef[] = [
  {
    id: 'en-ar',
    label: 'إنجليزي ↔ عربي',
    pairs: [
      { id: '1', a: 'Library', b: 'مكتبة', langA: 'en' },
      { id: '2', a: 'Science', b: 'العلوم', langA: 'en' },
      { id: '3', a: 'Environment', b: 'البيئة', langA: 'en' },
      { id: '4', a: 'Museum', b: 'متحف', langA: 'en' },
      { id: '5', a: 'Friend', b: 'صديق', langA: 'en' },
      { id: '6', a: 'Knowledge', b: 'المعرفة', langA: 'en' },
    ],
  },
  {
    id: 'science',
    label: 'العلوم والمفاهيم',
    pairs: [
      { id: 's1', a: 'القلب', b: 'ضخ الدم للجسم' },
      { id: 's2', a: 'الرئتان', b: 'تبادل الغازات' },
      { id: 's3', a: 'النيوتن', b: 'وحدة قياس القوة' },
      { id: 's4', a: 'الجول', b: 'وحدة الطاقة والشغل' },
      { id: 's5', a: 'الشمس', b: 'مصدر الضوء الرئيسي' },
      { id: 's6', a: 'المعدة', b: 'هضم الطعام' },
    ],
  },
  {
    id: 'math',
    label: 'حساب وتطابق',
    pairs: [
      { id: 'm1', a: '٧ × ٨', b: '٥٦' },
      { id: 'm2', a: '٩ × ٦', b: '٥٤' },
      { id: 'm3', a: '١٢ × ٥', b: '٦٠' },
      { id: 'm4', a: '٦٤ ÷ ٨', b: '٨' },
      { id: 'm5', a: 'ربع ١٠٠', b: '٢٥' },
      { id: 'm6', a: 'نصف ٩٠', b: '٤٥' },
    ],
  },
];

interface BoardCard {
  uid: string;
  pairId: string;
  label: string;
  isEn: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function MemoryMatchPanel() {
  const [deckId, setDeckId] = useState<string>('en-ar');
  const [seed, setSeed] = useState<number>(1);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState<number>(0);
  const [locked, setLocked] = useState<boolean>(false);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const triggerCelebration = (mode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const deck = MEMORY_DECKS.find((d) => d.id === deckId) || MEMORY_DECKS[0];

  const cards = useMemo<BoardCard[]>(() => {
    const list: BoardCard[] = [];
    deck.pairs.forEach((p) => {
      list.push({ uid: `${p.id}-a-${seed}`, pairId: p.id, label: p.a, isEn: p.langA === 'en' });
      list.push({ uid: `${p.id}-b-${seed}`, pairId: p.id, label: p.b, isEn: false });
    });
    return shuffle(list);
  }, [deck, seed]);

  useEffect(() => {
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
  }, [deckId, seed]);

  const allWon = matched.length === deck.pairs.length;

  const handleFlip = (card: BoardCard) => {
    if (locked || allWon) return;
    if (flipped.includes(card.uid) || matched.includes(card.pairId)) return;

    const next = [...flipped, card.uid];
    setFlipped(next);

    if (next.length === 2) {
      setMoves((m) => m + 1);
      setLocked(true);
      const first = cards.find((c) => c.uid === next[0]);
      if (first && first.pairId === card.pairId) {
        const nextMatched = [...matched, card.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        setLocked(false);
        if (nextMatched.length === deck.pairs.length) {
          playCelebrationSound(true);
          triggerCelebration('big', 'رائع! ذاكرة قوية وأنهيت كل البطاقات!', true);
        } else {
          playCorrectSound();
          triggerCelebration('mini', 'تطابق ممتاز!');
        }
      } else {
        playWrongSound();
        window.setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 700);
      }
    }
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <LayoutGrid className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              لعبة الذاكرة التعليمية (بطاقات التطابق)
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              المحاولات: {toArabicDigits(moves)} · المتطابق: {toArabicDigits(matched.length)} /{' '}
              {toArabicDigits(deck.pairs.length)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
            {MEMORY_DECKS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeckId(d.id)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  d.id === deckId ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-hairline text-xs font-semibold text-ink hover:border-accent cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            جولة جديدة
          </button>
        </div>
      </div>

      {allWon ? (
        <div className="py-6 text-center space-y-3">
          <Trophy className="w-12 h-12 text-gold mx-auto" aria-hidden="true" />
          <h3 className="font-display text-2xl font-extrabold text-ink">
            ممتاز! أنهيت جميع الأزواج في {toArabicDigits(moves)} محاولة
          </h3>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            العب مرة أخرى
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
          {cards.map((card) => {
            const isMatched = matched.includes(card.pairId);
            const isFlipped = flipped.includes(card.uid) || isMatched;

            return (
              <button
                key={card.uid}
                type="button"
                disabled={isMatched}
                onClick={() => handleFlip(card)}
                className={`h-24 sm:h-28 rounded-xl border-2 p-2 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  isMatched
                    ? 'bg-success-soft border-success text-success font-bold cursor-default'
                    : isFlipped
                      ? 'bg-[#EEF2FC] border-[#15489E] text-[#15489E] font-bold'
                      : 'bg-canvas border-border-hairline text-ink-muted hover:border-accent hover:bg-accent-soft/40'
                }`}
              >
                {isFlipped ? (
                  <>
                    <span
                      dir={card.isEn ? 'ltr' : 'rtl'}
                      className="text-sm sm:text-base font-extrabold leading-snug break-words"
                    >
                      {card.label}
                    </span>
                    {isMatched && <CheckCircle2 className="w-4 h-4 mt-1 shrink-0" />}
                  </>
                ) : (
                  <span className="font-display text-xl font-extrabold text-accent/60">؟</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
