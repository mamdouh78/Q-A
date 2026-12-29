import {
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  BUILT_IN_MEMORIZATION_ITEMS,
  MEMORIZATION_CATEGORY_LABELS,
  type MemorizationCategory,
  type MemorizationItem,
} from '../data/memorizationData';
import { addBonusStars } from '../lib/starBank';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';
import { speakSmart, stopAllSpeech } from '../lib/speech';

const CUSTOM_KEY = 'alidrisi_custom_memorization_v1';
const PROGRESS_KEY = 'alidrisi_memorization_progress_v1';

interface MemorizationProgressMap {
  [itemId: string]: {
    repeats: number;
    mastered100: boolean;
  };
}

function loadCustomItems(): MemorizationItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadProgressMap(studentId?: string | null): MemorizationProgressMap {
  try {
    const raw = localStorage.getItem(`${PROGRESS_KEY}_${studentId || 'default'}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveProgressMap(studentId: string | null | undefined, map: MemorizationProgressMap) {
  try {
    localStorage.setItem(`${PROGRESS_KEY}_${studentId || 'default'}`, JSON.stringify(map));
  } catch {
    // ignore quota
  }
}

/**
 * Deterministic pseudo-random hiding order so words stay stably hidden at each % level.
 */
function computeHiddenIndices(wordCount: number, hidePercent: number, seedStr: string): Set<number> {
  const hidden = new Set<number>();
  if (hidePercent <= 0 || wordCount === 0) return hidden;
  if (hidePercent >= 100) {
    for (let i = 0; i < wordCount; i += 1) hidden.add(i);
    return hidden;
  }
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 2147483647;
  }
  const indices = Array.from({ length: wordCount }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const targetCount = Math.round((wordCount * hidePercent) / 100);
  for (let i = 0; i < targetCount; i += 1) {
    hidden.add(indices[i]);
  }
  return hidden;
}

const HIDE_LEVELS = [0, 25, 50, 75, 100] as const;

interface MemorizationStudioPanelProps {
  studentId?: string | null;
}

export function MemorizationStudioPanel({ studentId }: MemorizationStudioPanelProps) {
  const [category, setCategory] = useState<'all' | MemorizationCategory>('all');
  const [customItems, setCustomItems] = useState<MemorizationItem[]>(() => loadCustomItems());
  const [progress, setProgress] = useState<MemorizationProgressMap>(() => loadProgressMap(studentId));
  const [selectedId, setSelectedId] = useState<string>(BUILT_IN_MEMORIZATION_ITEMS[0].id);
  const [hidePercent, setHidePercent] = useState<number>(0);
  const [peekedIndices, setPeekedIndices] = useState<Set<number>>(new Set());
  const [speaking, setSpeaking] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newText, setNewText] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setProgress(loadProgressMap(studentId));
  }, [studentId]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const allItems = useMemo(() => [...customItems, ...BUILT_IN_MEMORIZATION_ITEMS], [customItems]);
  const filteredItems = useMemo(
    () => (category === 'all' ? allItems : allItems.filter((i) => i.category === category)),
    [allItems, category],
  );
  const currentItem = allItems.find((i) => i.id === selectedId) || filteredItems[0] || allItems[0];

  const words = useMemo(() => currentItem.text.trim().split(/\s+/).filter(Boolean), [currentItem.text]);
  const hiddenSet = useMemo(
    () => computeHiddenIndices(words.length, hidePercent, currentItem.id),
    [words.length, hidePercent, currentItem.id],
  );

  const itemProg = progress[currentItem.id] || { repeats: 0, mastered100: false };

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((c) => (c === msg ? null : c)), 3500);
  };

  const handleSelectItem = (id: string) => {
    stopAllSpeech();
    setSpeaking(false);
    setSelectedId(id);
    setHidePercent(0);
    setPeekedIndices(new Set());
  };

  const handleTogglePeek = (idx: number) => {
    setPeekedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleReadAloud = () => {
    if (speaking) {
      stopAllSpeech();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speakSmart(currentItem.text, {
      lang: 'ar',
      rate: 0.9,
      onEnd: () => setSpeaking(false),
    });
  };

  const handleRecordRepeat = () => {
    const nextRepeats = itemProg.repeats + 1;
    const newlyMastered = hidePercent >= 100 && !itemProg.mastered100;
    const nextMap: MemorizationProgressMap = {
      ...progress,
      [currentItem.id]: {
        repeats: nextRepeats,
        mastered100: itemProg.mastered100 || hidePercent >= 100,
      },
    };
    setProgress(nextMap);
    saveProgressMap(studentId, nextMap);

    if (newlyMastered) {
      playCelebrationSound();
      addBonusStars(5, studentId);
      flashNotice('مبارك الحفظ الكامل! كسبت +٥ نجوم ذهبية');
    } else if (nextRepeats % 3 === 0) {
      playCorrectSound();
      addBonusStars(1, studentId);
      flashNotice(`رائع! أتممت ${toArabicDigits(nextRepeats)} تكراراً (+١ نجمة)`);
    } else {
      playCorrectSound();
      flashNotice(`سُجّل التكرار رقم ${toArabicDigits(nextRepeats)}`);
    }
  };

  const handleAddCustom = () => {
    const t = newTitle.trim();
    const txt = newText.trim();
    if (!t || !txt) return;
    const item: MemorizationItem = {
      id: `mem-custom-${Date.now()}`,
      title: t,
      category: 'custom',
      subtitle: 'نص مضاف من ولي الأمر / الطالب',
      text: txt,
      isCustom: true,
    };
    const next = [item, ...customItems];
    setCustomItems(next);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewTitle('');
    setNewText('');
    setShowAddForm(false);
    setCategory('custom');
    handleSelectItem(item.id);
    flashNotice('تم حفظ النص الجديد في قائمة الحفظ!');
  };

  const handleDeleteCustom = (id: string) => {
    const next = customItems.filter((i) => i.id !== id);
    setCustomItems(next);
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (selectedId === id) {
      handleSelectItem(BUILT_IN_MEMORIZATION_ITEMS[0].id);
    }
  };

  const masteredCount = Object.values(progress).filter((p) => p.mastered100).length;

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0F6A5B] text-white flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
              مساعد حفظ القرآن والأحاديث والأناشيد
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              أخفِ الكلمات بالتدريج للتسميع الذاتي · أتممت حفظ {toArabicDigits(masteredCount)} نص بالكامل
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          أضف سورة أو نشيد
        </button>
      </div>

      {/* Add Custom Form */}
      {showAddForm && (
        <div className="bg-surface border border-accent/30 rounded-2xl p-4 space-y-3">
          <h3 className="font-display text-sm font-extrabold text-ink">
            إضافة نص جديد للحفظ (قرآن / حديث / نشيد / قطعة إملاء)
          </h3>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="عنوان النص (مثلاً: سورة التين أو نشيد يا مصر)..."
            className="w-full px-3.5 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
          />
          <textarea
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={4}
            placeholder="اكتب أو الصق النص هنا ليتم إخفاء كلماته تدريجياً..."
            className="w-full px-3.5 py-2 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!newTitle.trim() || !newText.trim()}
              onClick={handleAddCustom}
              className="px-4 py-2 rounded-xl bg-[#0F6A5B] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              حفظ وإضافة للتسميع
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl bg-surface-muted text-ink text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: `الكل (${toArabicDigits(allItems.length)})` },
            { id: 'quran', label: MEMORIZATION_CATEGORY_LABELS.quran },
            { id: 'hadith', label: MEMORIZATION_CATEGORY_LABELS.hadith },
            { id: 'poem', label: MEMORIZATION_CATEGORY_LABELS.poem },
            { id: 'custom', label: `${MEMORIZATION_CATEGORY_LABELS.custom} (${toArabicDigits(customItems.length)})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              category === tab.id
                ? 'bg-[#0F6A5B] text-white'
                : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Selector List */}
        <aside className="lg:col-span-4 bg-surface border border-border-hairline rounded-2xl p-3 space-y-1.5 max-h-[420px] overflow-y-auto">
          {filteredItems.length === 0 ? (
            <p className="text-xs text-ink-muted text-center py-6">لا توجد نصوص في هذا القسم بعد.</p>
          ) : (
            filteredItems.map((item) => {
              const active = item.id === currentItem.id;
              const p = progress[item.id];
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                    active
                      ? 'bg-[#E6F4F1] border-[#0F6A5B]/50'
                      : 'bg-canvas border-border-hairline hover:border-accent/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectItem(item.id)}
                    className="flex-1 text-right min-w-0 cursor-pointer"
                  >
                    <p className="text-xs sm:text-sm font-extrabold text-ink truncate flex items-center gap-1.5">
                      {p?.mastered100 && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F6A5B] shrink-0" aria-hidden="true" />
                      )}
                      {item.title}
                    </p>
                    <p className="text-[11px] text-ink-muted truncate mt-0.5">
                      {item.subtitle}
                      {p?.repeats ? ` · كُرّر ${toArabicDigits(p.repeats)}×` : ''}
                    </p>
                  </button>
                  {item.isCustom && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCustom(item.id)}
                      aria-label="حذف النص"
                      className="p-1.5 rounded-lg text-danger hover:bg-danger-soft cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </aside>

        {/* Active Progressive Hiding Reader */}
        <div className="lg:col-span-8 bg-[#FAF7EE] text-[#13221F] border-2 border-[#E2D9C5] rounded-2xl p-4 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2D9C5] pb-3.5">
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#0F6A5B]">
                {currentItem.title}
              </h3>
              <p className="text-xs font-semibold text-[#645A48] mt-0.5">
                {currentItem.subtitle} {currentItem.source ? `· ${currentItem.source}` : ''}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReadAloud}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  speaking
                    ? 'bg-[#B4342D] text-white'
                    : 'bg-[#0F6A5B] text-white hover:opacity-90'
                }`}
              >
                {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                {speaking ? 'إيقاف' : 'استمع للنص'}
              </button>
            </div>
          </div>

          {/* Progressive Hiding Controls */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                {hidePercent === 0 ? <Eye className="w-4 h-4 text-[#0F6A5B]" /> : <EyeOff className="w-4 h-4 text-[#DC6B2F]" />}
                مستوى الإخفاء للتسميع الذاتي:
              </span>
              <span className="tabular-nums text-[#0F6A5B]">{toArabicDigits(hidePercent)}٪ مخفي</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {HIDE_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setHidePercent(lvl);
                    setPeekedIndices(new Set());
                  }}
                  className={`py-2 px-1 rounded-xl text-xs font-extrabold cursor-pointer transition-colors tabular-nums ${
                    hidePercent === lvl
                      ? 'bg-[#DC6B2F] text-white shadow-xs'
                      : 'bg-white border border-[#DFD4BC] text-[#334155] hover:border-[#DC6B2F]'
                  }`}
                >
                  {lvl === 0 ? 'كامل' : lvl === 100 ? 'تسميع' : `${toArabicDigits(lvl)}٪`}
                </button>
              ))}
            </div>
            {hidePercent > 0 && (
              <p className="text-[11px] font-semibold text-[#7A540E] text-center">
                اضغط على أي فراغ منقّط لتكشف الكلمة وتراجع حفظك فوراً!
              </p>
            )}
          </div>

          {/* Interactive Word Canvas */}
          <div
            className="bg-white border border-[#E2D9C5] rounded-2xl p-5 sm:p-6 leading-[2.4] text-xl sm:text-2xl font-bold text-center flex flex-wrap items-center justify-center gap-x-2.5 gap-y-3"
            dir="rtl"
          >
            {words.map((word, idx) => {
              const isHidden = hiddenSet.has(idx) && !peekedIndices.has(idx);
              const isPeeked = hiddenSet.has(idx) && peekedIndices.has(idx);
              if (isHidden) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleTogglePeek(idx)}
                    aria-label="إظهار الكلمة المخفية"
                    className="inline-flex items-center justify-center min-w-[68px] h-10 px-3 rounded-xl bg-[#FDF0E7] border-2 border-dashed border-[#DC6B2F] text-[#DC6B2F] text-sm font-extrabold hover:bg-[#FCE4D4] cursor-pointer transition-colors"
                  >
                    •••••
                  </button>
                );
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (hiddenSet.has(idx)) handleTogglePeek(idx);
                  }}
                  className={`px-1 rounded-lg transition-colors ${
                    isPeeked
                      ? 'bg-[#E6F4F1] text-[#0F6A5B] cursor-pointer'
                      : 'text-[#13221F] cursor-default'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>

          {notice && (
            <div className="rounded-xl bg-[#E6F4F1] border border-[#0F6A5B]/35 px-4 py-2 text-xs font-extrabold text-[#0B5246] text-center">
              {notice}
            </div>
          )}

          {/* Repeat Counter & Next Stage Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#475569] tabular-nums">
              <Award className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
              <span>عدد التكرارات: {toArabicDigits(itemProg.repeats)}</span>
              {itemProg.mastered100 && (
                <span className="text-[#0F6A5B] font-extrabold">· متقَن ١٠٠٪</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPeekedIndices(new Set());
                  setHidePercent((p) => (p >= 100 ? 0 : p + 25));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DFD4BC] text-xs font-bold text-[#334155] hover:border-[#0F6A5B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {hidePercent >= 100 ? 'إظهار النص كاملاً' : 'إخفاء المزيد (+٢٥٪)'}
              </button>
              <button
                type="button"
                onClick={handleRecordRepeat}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F6A5B] text-white text-xs font-extrabold hover:opacity-90 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                {hidePercent >= 100 ? 'تم التسميع غيباً! (+٥ نجوم)' : 'سجّل تكراراً (+١)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
