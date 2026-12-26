import { ChevronLeft, ChevronRight, Layers, Plus, Printer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { triggerSmartPrint } from '../lib/printAndExport';
import { playCorrectSound } from '../lib/soundEffects';

interface CustomFlashcardsPanelProps {
  studentId?: string | null;
}

interface FlashCard {
  id: string;
  front: string;
  back: string;
}

const STARTER_CARDS: FlashCard[] = [
  { id: 'st-1', front: 'ما عاصمة جمهورية مصر العربية؟', back: 'القاهرة' },
  { id: 'st-2', front: 'كم يساوي ٧ × ٨؟', back: '٥٦' },
  { id: 'st-3', front: 'ما معنى كلمة Environment؟', back: 'البيئة' },
];

function storageKey(studentId?: string | null): string {
  return `alidrisi_custom_flashcards_v1_${studentId || 'guest'}`;
}

function loadCards(studentId?: string | null): FlashCard[] {
  try {
    const raw = localStorage.getItem(storageKey(studentId));
    if (!raw) return STARTER_CARDS;
    const parsed = JSON.parse(raw) as FlashCard[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : STARTER_CARDS;
  } catch {
    return STARTER_CARDS;
  }
}

export function CustomFlashcardsPanel({ studentId }: CustomFlashcardsPanelProps) {
  const [cards, setCards] = useState<FlashCard[]>(() => loadCards(studentId));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [frontInput, setFrontInput] = useState('');
  const [backInput, setBackInput] = useState('');
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');

  useEffect(() => {
    setCards(loadCards(studentId));
    setIdx(0);
    setFlipped(false);
  }, [studentId]);

  const persist = (next: FlashCard[]) => {
    setCards(next);
    try {
      localStorage.setItem(storageKey(studentId), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const addSingle = () => {
    if (!frontInput.trim() || !backInput.trim()) return;
    const next = [
      ...cards,
      { id: `fc-${Date.now()}`, front: frontInput.trim(), back: backInput.trim() },
    ];
    persist(next);
    setFrontInput('');
    setBackInput('');
    setIdx(next.length - 1);
    setFlipped(false);
    playCorrectSound();
  };

  const addBulk = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const added: FlashCard[] = [];
    lines.forEach((line, i) => {
      const parts = line.split(/[|:=]/);
      if (parts.length >= 2) {
        const front = parts[0].trim();
        const back = parts.slice(1).join(' - ').trim();
        if (front && back) {
          added.push({ id: `fcb-${Date.now()}-${i}`, front, back });
        }
      }
    });
    if (added.length === 0) return;
    persist([...cards, ...added]);
    setBulkText('');
    setBulkMode(false);
    playCorrectSound();
  };

  const removeCard = (id: string) => {
    const next = cards.filter((c) => c.id !== id);
    persist(next);
    setIdx(0);
    setFlipped(false);
  };

  const current = cards[idx % Math.max(1, cards.length)];

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Layers className="w-5 h-5 text-purple-600" aria-hidden="true" />
            صانع البطاقات التعليمية المخصص
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            أضف أي سؤال أو كلمة صعبة وإجابتها لتتحول فوراً لبطاقات تقليب ذكية قابلة للطباعة.
          </p>
        </div>

        <button
          type="button"
          disabled={cards.length === 0}
          onClick={() =>
            triggerSmartPrint({
              elementId: 'custom-flashcards-print-sheet',
              title: 'بطاقات المذاكرة المخصصة — الإدريسي',
              filenameBase: 'alidrisi-flashcards',
              delayMs: 180,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs font-bold hover:opacity-95 disabled:opacity-40 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          طباعة البطاقات ({toArabicDigits(cards.length)})
        </button>
      </div>

      {/* Add Form */}
      <div className="rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-ink">إضافة بطاقة جديدة</span>
          <button
            type="button"
            onClick={() => setBulkMode((v) => !v)}
            className="text-xs font-bold text-accent hover:underline cursor-pointer"
          >
            {bulkMode ? 'الرجوع لإضافة بطاقة واحدة' : 'إضافة قائمة كاملة دفعة واحدة'}
          </button>
        </div>

        {bulkMode ? (
          <div className="space-y-2">
            <textarea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'اكتب كل بطاقة في سطر بهذا الشكل:\nQuestion | الإجابة\nSchool | مدرسة'}
              className="w-full px-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs font-medium text-ink focus:border-[#15489E] focus:outline-none"
            />
            <button
              type="button"
              onClick={addBulk}
              disabled={!bulkText.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              استيراد القائمة
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={frontInput}
              onChange={(e) => setFrontInput(e.target.value)}
              placeholder="وجه البطاقة (السؤال / الكلمة)"
              className="sm:col-span-5 px-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
            />
            <input
              type="text"
              value={backInput}
              onChange={(e) => setBackInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addSingle();
              }}
              placeholder="ظهر البطاقة (الإجابة / المعنى)"
              className="sm:col-span-5 px-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs font-bold text-ink focus:border-[#15489E] focus:outline-none"
            />
            <button
              type="button"
              onClick={addSingle}
              disabled={!frontInput.trim() || !backInput.trim()}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              إضافة
            </button>
          </div>
        )}
      </div>

      {/* Flip Viewer */}
      {current ? (
        <div className="max-w-lg mx-auto space-y-3">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className={`w-full min-h-[170px] rounded-2xl border-2 p-6 flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer shadow-xs ${
              flipped
                ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                : 'bg-gradient-to-br from-[#EEF4FF] to-white border-[#93C5FD] text-[#15489E]'
            }`}
          >
            <span className="text-[11px] font-bold opacity-75">
              {flipped ? 'الإجابة (اضغط للعودة للسؤال)' : 'السؤال (اضغط لكشف الإجابة)'}
            </span>
            <p className="font-display text-xl sm:text-2xl font-extrabold leading-relaxed">
              {flipped ? current.back : current.front}
            </p>
          </button>

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((n) => (n - 1 + cards.length) % cards.length);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-accent cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
              السابقة
            </button>

            <span className="text-xs font-extrabold text-ink-muted tabular-nums">
              {toArabicDigits((idx % cards.length) + 1)} / {toArabicDigits(cards.length)}
            </span>

            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((n) => (n + 1) % cards.length);
              }}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-canvas border border-border-hairline text-xs font-bold text-ink hover:border-accent cursor-pointer"
            >
              التالية
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-sm text-ink-muted py-6">أضف أول بطاقة تعليمية بالأعلى.</p>
      )}

      {/* Printable Grid */}
      <div id="custom-flashcards-print-sheet" className="space-y-2 pt-3 border-t border-border-hairline">
        <p className="text-xs font-extrabold text-ink-muted">
          جميع البطاقات المحفوظة ({toArabicDigits(cards.length)})
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {cards.map((card) => (
            <div
              key={card.id}
              className="rounded-xl border border-border-hairline bg-canvas p-3 flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-extrabold text-[#15489E]">{card.front}</p>
                <p className="text-xs text-ink-muted">{card.back}</p>
              </div>
              <button
                type="button"
                onClick={() => removeCard(card.id)}
                aria-label="حذف البطاقة"
                className="no-print p-1.5 rounded-lg text-ink-muted hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
