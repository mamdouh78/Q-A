import { ArrowLeft, CheckCircle2, ListOrdered, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';
import { speakText } from './InteractiveExamLab';

type OrderDeckId = 'english' | 'arabic' | 'steps';

interface OrderItem {
  id: string;
  deck: OrderDeckId;
  title: string;
  tokens: string[];
  hint: string;
  lang: 'ar' | 'en';
}

const ORDER_ITEMS: OrderItem[] = [
  {
    id: 'en1',
    deck: 'english',
    title: 'رتّب الكلمات لتكوين جملة إنجليزية صحيحة:',
    tokens: ['I', 'go', 'to', 'school', 'every', 'day'],
    hint: 'ابدأ بالفاعل (I) ثم الفعل ثم المكان ثم الوقت.',
    lang: 'en',
  },
  {
    id: 'en2',
    deck: 'english',
    title: 'رتّب السؤال التالي بالإنجليزية:',
    tokens: ['Where', 'do', 'you', 'live', '?'],
    hint: 'أداة الاستفهام + فعل مساعد + فاعل + فعل أساسي.',
    lang: 'en',
  },
  {
    id: 'en3',
    deck: 'english',
    title: 'رتّب الجملة عن مصر:',
    tokens: ['The', 'Nile', 'River', 'flows', 'through', 'Egypt'],
    hint: 'الفاعل هو The Nile River.',
    lang: 'en',
  },
  {
    id: 'en4',
    deck: 'english',
    title: 'رتّب الجملة في زمن الماضي:',
    tokens: ['We', 'visited', 'the', 'museum', 'yesterday'],
    hint: 'كلمة yesterday تأتي في نهاية الجملة.',
    lang: 'en',
  },
  {
    id: 'ar1',
    deck: 'arabic',
    title: 'رتّب الكلمات لتكوين جملة اسمية صحيحة:',
    tokens: ['العِلمُ', 'نُورٌ', 'يُضيءُ', 'الطريقَ', 'للجميع'],
    hint: 'ابدأ بالمبتدأ (العلمُ) ثم الخبر (نورٌ).',
    lang: 'ar',
  },
  {
    id: 'ar2',
    deck: 'arabic',
    title: 'رتّب الجملة الفعلية الصحيحة:',
    tokens: ['يجتهدُ', 'التلميذُ', 'الذكيُّ', 'في', 'دروسِهِ'],
    hint: 'ابدأ بالفعل المضارع (يجتهدُ) ثم الفاعل.',
    lang: 'ar',
  },
  {
    id: 'ar3',
    deck: 'arabic',
    title: 'رتّب الجملة لتأكيد معنى التعاون:',
    tokens: ['بالتعاونِ', 'نحققُ', 'النجاحَ', 'ونبني', 'المستقبلَ'],
    hint: 'ابدأ بـ «بالتعاونِ».',
    lang: 'ar',
  },
  {
    id: 'st1',
    deck: 'steps',
    title: 'رتّب خطوات دورة الماء في الطبيعة:',
    tokens: ['تسخين الشمس للماء', 'التبخر', 'التكثف وتكوين السحب', 'هطول الأمطار'],
    hint: 'تبدأ الدورة بالتسخين وتنتهي بهطول الأمطار.',
    lang: 'ar',
  },
  {
    id: 'st2',
    deck: 'steps',
    title: 'رتّب خطوات حل مسألة القسمة/الرياضيات:',
    tokens: ['اقرأ المسألة جيداً', 'حدّد المعطيات والمطلوب', 'نفّذ العملية الحسابية', 'تحقّق من صحة الناتج'],
    hint: 'الفهم قبل الحساب، والتحقق في النهاية.',
    lang: 'ar',
  },
  {
    id: 'st3',
    deck: 'steps',
    title: 'رتّب أجزاء الجهاز الهضمي بمسار الطعام:',
    tokens: ['الفم', 'المريء', 'المعدة', 'الأمعاء الدقيقة', 'الأمعاء الغليظة'],
    hint: 'يبدأ الهضم من الفم وينتهي بالأمعاء الغليظة.',
    lang: 'ar',
  },
];

function shuffleIndices(len: number): number[] {
  const arr = Array.from({ length: len }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = (i * 7 + 3) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.every((v, i) => v === i) && len > 1) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function SentenceOrderPanel() {
  const [deck, setDeck] = useState<OrderDeckId>('english');
  const deckItems = useMemo(() => ORDER_ITEMS.filter((it) => it.deck === deck), [deck]);
  const [itemIdx, setItemIdx] = useState<number>(0);
  const current = deckItems[itemIdx] ?? deckItems[0];

  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState<'none' | 'correct' | 'wrong'>('none');
  const [showHint, setShowHint] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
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

  const bankOrder = useMemo(
    () => shuffleIndices(current.tokens.length),
    [current.id, current.tokens.length],
  );

  const resetCurrent = () => {
    setPicked([]);
    setChecked('none');
    setShowHint(false);
  };

  const switchDeck = (next: OrderDeckId) => {
    setDeck(next);
    setItemIdx(0);
    setPicked([]);
    setChecked('none');
    setShowHint(false);
  };

  const handleCheck = () => {
    const isCorrect =
      picked.length === current.tokens.length &&
      picked.every((tokenIdx, pos) => tokenIdx === pos);
    if (isCorrect) {
      setChecked('correct');
      setScore((s) => s + 1);
      if (itemIdx === deckItems.length - 1) {
        playCelebrationSound(true);
        triggerCelebration('big', 'أحسنت! أنهيت كل الجمل بترتيب ممتاز!', true);
      } else {
        playCorrectSound();
        triggerCelebration('mini', 'ترتيب صحيح ١٠٠٪! برافو!');
      }
    } else {
      setChecked('wrong');
      playWrongSound();
    }
  };

  const handleNext = () => {
    setItemIdx((idx) => (idx + 1) % deckItems.length);
    resetCurrent();
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
            <ListOrdered className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">تحدي رتّب الجملة والخطوات</h2>
            <p className="text-xs text-ink-muted">
              اضغط على الكلمات أو الخطوات بالترتيب الصحيح لبناء الإجابة كاملةً.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-accent bg-accent-soft px-3 py-1.5 rounded-lg tabular-nums self-start sm:self-auto">
          الإجابات الصحيحة: {toArabicDigits(score)}
        </span>
      </div>

      {/* Deck Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-xl">
          {[
            { id: 'english' as const, label: 'جمل إنجليزية' },
            { id: 'arabic' as const, label: 'جمل عربية' },
            { id: 'steps' as const, label: 'خطوات علمية وحسابية' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => switchDeck(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                deck === tab.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-ink-muted tabular-nums">
          تمرين {toArabicDigits(itemIdx + 1)} من {toArabicDigits(deckItems.length)}
        </span>
      </div>

      {/* Prompt */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm sm:text-base font-bold text-ink">{current.title}</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => speakText(current.tokens.join(' '), current.lang)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-canvas border border-border-hairline text-xs font-semibold text-ink hover:border-accent cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            استمع للنطق
          </button>
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="px-3 py-1.5 rounded-lg bg-gold-soft text-gold text-xs font-semibold cursor-pointer"
          >
            تلميح
          </button>
        </div>
      </div>

      {showHint && (
        <p className="text-xs sm:text-sm text-ink-muted bg-gold-soft/40 border border-gold/30 rounded-xl px-4 py-2.5">
          تلميح: {current.hint}
        </p>
      )}

      {/* Selected Answer Area */}
      <div
        dir={current.lang === 'en' ? 'ltr' : 'rtl'}
        className={`min-h-[68px] p-3.5 rounded-xl border-2 border-dashed flex flex-wrap items-center gap-2 ${
          checked === 'correct'
            ? 'border-success bg-success-soft/40'
            : checked === 'wrong'
              ? 'border-danger bg-danger-soft/40'
              : 'border-border-hairline bg-canvas'
        }`}
      >
        {picked.length === 0 ? (
          <span className="text-xs sm:text-sm text-ink-muted">
            {current.lang === 'en' ? 'Tap the words below in order...' : 'اضغط على البطاقات بالأسفل بالترتيب...'}
          </span>
        ) : (
          picked.map((tokenIdx, pos) => (
            <button
              key={`picked-${tokenIdx}-${pos}`}
              type="button"
              onClick={() => {
                setPicked((prev) => prev.filter((_, i) => i !== pos));
                setChecked('none');
              }}
              className="px-3.5 py-2 rounded-lg bg-[#15489E] text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              {current.tokens[tokenIdx]}
            </button>
          ))
        )}
      </div>

      {/* Shuffled Word/Step Bank */}
      <div
        dir={current.lang === 'en' ? 'ltr' : 'rtl'}
        className="flex flex-wrap items-center gap-2"
      >
        {bankOrder.map((tokenIdx) => {
          const used = picked.includes(tokenIdx);
          return (
            <button
              key={`bank-${tokenIdx}`}
              type="button"
              disabled={used}
              onClick={() => {
                setPicked((prev) => [...prev, tokenIdx]);
                setChecked('none');
              }}
              className={`px-3.5 py-2 rounded-lg border text-sm font-semibold transition-colors ${
                used
                  ? 'border-border-hairline bg-surface-muted text-ink-muted/40 cursor-default'
                  : 'border-border-hairline bg-surface text-ink hover:border-accent cursor-pointer'
              }`}
            >
              {current.tokens[tokenIdx]}
            </button>
          );
        })}
      </div>

      {/* Feedback */}
      {checked === 'correct' && (
        <div className="rounded-xl p-3.5 bg-success-soft/70 border border-success/30 flex items-center gap-2 text-sm font-bold text-success">
          <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
          ممتاز! ترتيب صحيح ١٠٠٪.
        </div>
      )}
      {checked === 'wrong' && (
        <div className="rounded-xl p-3.5 bg-danger-soft/70 border border-danger/30 space-y-1 text-sm">
          <p className="font-bold text-danger flex items-center gap-2">
            <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            جرّب مرة أخرى أو اضغط على أي بطاقة بالأعلى لتغيير مكانها.
          </p>
          <p dir={current.lang === 'en' ? 'ltr' : 'rtl'} className="text-xs text-ink font-semibold">
            {current.tokens.join(' · ')}
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        <button
          type="button"
          onClick={resetCurrent}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-canvas border border-border-hairline text-xs sm:text-sm font-semibold text-ink hover:border-accent cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          إعادة الترتيب
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={picked.length !== current.tokens.length}
            onClick={handleCheck}
            className="px-5 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default"
          >
            تحقّق من الترتيب
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#15489E] text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            التالي
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
