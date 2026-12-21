import { BookOpenText, Play, Search, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';

interface VocabEntry {
  word: string;
  ar: string;
  example: string;
  level: 'primary' | 'prep';
}

const VOCAB_ENTRIES: VocabEntry[] = [
  { word: 'school', ar: 'مدرسة', example: 'I go to school every morning.', level: 'primary' },
  { word: 'library', ar: 'مكتبة', example: 'We read quiet books in the library.', level: 'primary' },
  { word: 'breakfast', ar: 'إفطار', example: 'I eat healthy breakfast before class.', level: 'primary' },
  { word: 'friend', ar: 'صديق', example: 'My best friend helps me study.', level: 'primary' },
  { word: 'science', ar: 'علوم', example: 'Science teaches us about nature.', level: 'primary' },
  { word: 'environment', ar: 'البيئة', example: 'We must protect our clean environment.', level: 'primary' },
  { word: 'museum', ar: 'متحف', example: 'Omar visited the Egyptian museum.', level: 'primary' },
  { word: 'healthy', ar: 'صحي', example: 'Fruits and vegetables are healthy foods.', level: 'primary' },
  { word: 'river', ar: 'نهر', example: 'The Nile River flows through Egypt.', level: 'primary' },
  { word: 'desert', ar: 'صحراء', example: 'Camels live comfortably in the desert.', level: 'primary' },
  { word: 'achievement', ar: 'إنجاز', example: 'Winning the prize was a great achievement.', level: 'prep' },
  { word: 'renewable', ar: 'متجدد', example: 'Solar energy is a renewable resource.', level: 'prep' },
  { word: 'technology', ar: 'تكنولوجيا', example: 'Modern technology makes learning faster.', level: 'prep' },
  { word: 'volunteer', ar: 'متطوع', example: 'She works as a volunteer on weekends.', level: 'prep' },
  { word: 'knowledge', ar: 'معرفة', example: 'Reading increases our knowledge.', level: 'prep' },
  { word: 'pollution', ar: 'تلوث', example: 'Planting trees reduces air pollution.', level: 'prep' },
  { word: 'discover', ar: 'يكتشف', example: 'Scientists discover new facts every year.', level: 'prep' },
  { word: 'courage', ar: 'شجاعة', example: 'It takes courage to try new things.', level: 'prep' },
];

function speakEn(text: string, rate: number): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore unsupported environments
  }
}

export function TalkingDictionaryPanel({ gradeId }: { gradeId: string }) {
  const defaultLevel: 'all' | 'primary' | 'prep' = gradeId.endsWith('m') ? 'prep' : 'primary';
  const [query, setQuery] = useState<string>('');
  const [level, setLevel] = useState<'all' | 'primary' | 'prep'>(defaultLevel);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB_ENTRIES.filter((item) => {
      if (level !== 'all' && item.level !== level) return false;
      if (!q) return true;
      return item.word.toLowerCase().includes(q) || item.ar.includes(q);
    });
  }, [query, level]);

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center shrink-0">
            <BookOpenText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              القاموس الناطق المصغّر ({toArabicDigits(filtered.length)} كلمة)
            </h2>
            <p className="text-xs text-ink-muted">
              استمع لنطق الكلمة والجملة بالإنجليزية بسرعة طبيعية أو بطيئة.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          {[
            { id: 'all' as const, label: 'الكل' },
            { id: 'primary' as const, label: 'ابتدائي' },
            { id: 'prep' as const, label: 'إعدادي' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLevel(opt.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                level === opt.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <label className="relative block">
        <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بكلمة إنجليزية أو عربية..."
          className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
        />
      </label>

      {filtered.length === 0 ? (
        <p className="text-center py-6 text-sm text-ink-muted">لا توجد كلمات مطابقة للبحث.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[380px] overflow-y-auto pl-1">
          {filtered.map((item) => (
            <article
              key={item.word}
              className="rounded-xl bg-canvas border border-border-hairline p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p dir="ltr" className="font-display text-base font-extrabold text-[#15489E] text-left">
                    {item.word}
                  </p>
                  <p className="text-sm font-bold text-ink">{item.ar}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => speakEn(item.word, 0.92)}
                    aria-label={`نطق ${item.word}`}
                    className="p-2 rounded-lg bg-accent-soft text-accent hover:bg-accent hover:text-white transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => speakEn(item.word, 0.58)}
                    aria-label={`نطق بطيء ${item.word}`}
                    className="p-2 rounded-lg bg-surface border border-border-hairline text-ink-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => speakEn(item.example, 0.88)}
                dir="ltr"
                className="w-full text-left text-[11px] text-ink-muted hover:text-accent leading-relaxed cursor-pointer"
              >
                “{item.example}”
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
