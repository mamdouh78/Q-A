import { BookOpenText, Play, Search, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { isSpeechAvailable, speakSmart, stopAllSpeech } from '../lib/speech';

type DictStage = 'lower' | 'upper' | 'prep';

interface VocabEntry {
  word: string;
  ar: string;
  phonetic: string;
  example: string;
  stage: DictStage;
}

const STAGE_OPTIONS: { id: 'all' | DictStage; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'lower', label: '١–٣ ابتدائي' },
  { id: 'upper', label: '٤–٦ ابتدائي' },
  { id: 'prep', label: '١–٣ إعدادي' },
];

const VOCAB_ENTRIES: VocabEntry[] = [
  // Grades 1-3 Primary (Term 1 Core)
  { word: 'school', ar: 'مدرسة', phonetic: 'سكول', example: 'I go to school every morning.', stage: 'lower' },
  { word: 'teacher', ar: 'معلم / معلمة', phonetic: 'تيتشر', example: 'My teacher is very kind.', stage: 'lower' },
  { word: 'family', ar: 'أسرة / عائلة', phonetic: 'فاميلي', example: 'I love my wonderful family.', stage: 'lower' },
  { word: 'friend', ar: 'صديق', phonetic: 'فريند', example: 'My best friend helps me study.', stage: 'lower' },
  { word: 'garden', ar: 'حديقة', phonetic: 'جاردن', example: 'There are red flowers in the garden.', stage: 'lower' },
  { word: 'breakfast', ar: 'إفطار', phonetic: 'بريكفاست', example: 'I eat healthy breakfast before class.', stage: 'lower' },
  { word: 'sunny', ar: 'مشمس', phonetic: 'صني', example: 'The weather is sunny today.', stage: 'lower' },
  { word: 'animal', ar: 'حيوان', phonetic: 'أنيمال', example: 'The lion is a strong animal.', stage: 'lower' },
  { word: 'library', ar: 'مكتبة', phonetic: 'لايبراري', example: 'We read quiet books in the library.', stage: 'lower' },
  { word: 'happy', ar: 'سعيد', phonetic: 'هابي', example: 'She feels happy with her friends.', stage: 'lower' },
  { word: 'water', ar: 'ماء', phonetic: 'ووتر', example: 'Drink clean water every day.', stage: 'lower' },
  { word: 'morning', ar: 'صباح', phonetic: 'مورنينج', example: 'Good morning, class!', stage: 'lower' },

  // Grades 4-6 Primary (Term 1 Core)
  { word: 'science', ar: 'علوم', phonetic: 'ساينس', example: 'Science teaches us about nature.', stage: 'upper' },
  { word: 'environment', ar: 'البيئة', phonetic: 'إنفايرونمنت', example: 'We must protect our clean environment.', stage: 'upper' },
  { word: 'museum', ar: 'متحف', phonetic: 'ميوزيم', example: 'Omar visited the Egyptian museum.', stage: 'upper' },
  { word: 'healthy', ar: 'صحي', phonetic: 'هيلثي', example: 'Fruits and vegetables are healthy foods.', stage: 'upper' },
  { word: 'river', ar: 'نهر', phonetic: 'ريفر', example: 'The Nile River flows through Egypt.', stage: 'upper' },
  { word: 'desert', ar: 'صحراء', phonetic: 'ديزرت', example: 'Camels live comfortably in the desert.', stage: 'upper' },
  { word: 'weather', ar: 'الطقس', phonetic: 'ويذر', example: 'The weather is warm in spring.', stage: 'upper' },
  { word: 'festival', ar: 'مهرجان / احتفال', phonetic: 'فيستيفال', example: 'Families enjoy the harvest festival.', stage: 'upper' },
  { word: 'electricity', ar: 'كهرباء', phonetic: 'إلكتريسيتي', example: 'Save electricity by turning off lights.', stage: 'upper' },
  { word: 'compass', ar: 'بوصلة', phonetic: 'كمباس', example: 'A compass shows us the north.', stage: 'upper' },
  { word: 'recycle', ar: 'يعيد التدوير', phonetic: 'ريسايكل', example: 'We recycle paper and plastic bottles.', stage: 'upper' },
  { word: 'energy', ar: 'طاقة', phonetic: 'إنرجي', example: 'Healthy food gives our body energy.', stage: 'upper' },

  // Grades 1-3 Preparatory (Term 1 Core)
  { word: 'achievement', ar: 'إنجاز', phonetic: 'أتشييفمنت', example: 'Winning the prize was a great achievement.', stage: 'prep' },
  { word: 'renewable', ar: 'متجدد', phonetic: 'رينيوابل', example: 'Solar energy is a renewable resource.', stage: 'prep' },
  { word: 'technology', ar: 'تكنولوجيا', phonetic: 'تكنولوجي', example: 'Modern technology makes learning faster.', stage: 'prep' },
  { word: 'volunteer', ar: 'متطوع', phonetic: 'فولنتير', example: 'She works as a volunteer on weekends.', stage: 'prep' },
  { word: 'knowledge', ar: 'معرفة', phonetic: 'نوليدج', example: 'Reading increases our knowledge.', stage: 'prep' },
  { word: 'pollution', ar: 'تلوث', phonetic: 'بوليوشن', example: 'Planting trees reduces air pollution.', stage: 'prep' },
  { word: 'discover', ar: 'يكتشف', phonetic: 'ديسكفر', example: 'Scientists discover new facts every year.', stage: 'prep' },
  { word: 'courage', ar: 'شجاعة', phonetic: 'كريدج', example: 'It takes courage to try new things.', stage: 'prep' },
  { word: 'community', ar: 'مجتمع', phonetic: 'كوميونيتي', example: 'We work together to help our community.', stage: 'prep' },
  { word: 'challenge', ar: 'تحدٍّ', phonetic: 'تشالنج', example: 'Every challenge helps us grow stronger.', stage: 'prep' },
  { word: 'heritage', ar: 'تراث', phonetic: 'هيريتج', example: 'Egypt has a rich cultural heritage.', stage: 'prep' },
  { word: 'solution', ar: 'حل', phonetic: 'سوليوشن', example: 'Teamwork helps us find the best solution.', stage: 'prep' },
];

function inferDefaultStage(gradeId: string): 'all' | DictStage {
  if (gradeId.endsWith('m')) return 'prep';
  if (gradeId === 'grade-1p' || gradeId === 'grade-2p' || gradeId === 'grade-3p') return 'lower';
  return 'upper';
}

export function TalkingDictionaryPanel({ gradeId }: { gradeId: string }) {
  const [query, setQuery] = useState<string>('');
  const [stage, setStage] = useState<'all' | DictStage>(() => inferDefaultStage(gradeId));
  const [slowMode, setSlowMode] = useState<boolean>(false);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  useEffect(() => {
    setStage(inferDefaultStage(gradeId));
  }, [gradeId]);

  useEffect(() => () => stopAllSpeech(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB_ENTRIES.filter((item) => {
      if (stage !== 'all' && item.stage !== stage) return false;
      if (!q) return true;
      return item.word.toLowerCase().includes(q) || item.ar.includes(q) || item.phonetic.includes(q);
    });
  }, [query, stage]);

  const handleSpeak = (key: string, text: string, overrideRate?: number) => {
    setSpeechNotice(null);
    const rate = overrideRate ?? (slowMode ? 0.56 : 0.92);
    const invoked = speakSmart(text, {
      lang: 'en',
      rate,
      onStart: () => setSpeakingKey(key),
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => {
        setSpeakingKey(null);
        setSpeechNotice(
          'تعذّر تشغيل النطق الصوتي على هذا الجهاز. تأكد من رفع الصوت وتثبيت أحدث نسخة من التطبيق (أو فتحه عبر Chrome). يمكنك قراءة النطق التقريبي بالعربي تحت كل كلمة.',
        );
      },
    });
    if (!invoked && !isSpeechAvailable()) {
      setSpeechNotice(
        'هذا المتصفح لا يدعم النطق الصوتي حالياً. استخدم النطق التقريبي المكتوب بالعربي أو افتح التطبيق على أندرويد / Chrome.',
      );
    }
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center shrink-0">
            <BookOpenText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              القاموس الناطق المصغّر ({toArabicDigits(filtered.length)} كلمة)
            </h2>
            <p className="text-xs text-ink-muted">
              مفردات إنجليزي الترم الأول حسب الصف الدراسي — مع وضع النطق البطيء والنطق التقريبي بالعربية.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
            <button
              type="button"
              onClick={() => setSlowMode(false)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                !slowMode ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              نطق عادي
            </button>
            <button
              type="button"
              onClick={() => setSlowMode(true)}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                slowMode ? 'bg-accent text-white shadow-sm' : 'text-ink-muted'
              }`}
            >
              نطق بطيء
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSpeak('__test__', 'Welcome! Great job learning English.')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              speakingKey === '__test__'
                ? 'bg-accent text-white border-accent'
                : 'bg-canvas border-border-hairline text-ink hover:border-accent'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            {speakingKey === '__test__' ? 'جاري النطق...' : 'اختبار الصوت'}
          </button>
        </div>
      </div>

      {/* Stage Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg">
          {STAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStage(opt.id)}
              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                stage === opt.id ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] font-semibold text-accent">
          {slowMode ? 'الوضع الحالي: نطق بطيء واضح للحفظ' : 'الوضع الحالي: سرعة نطق طبيعية'}
        </span>
      </div>

      {speechNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-gold-soft border border-gold/30 text-xs text-ink leading-relaxed"
        >
          <VolumeX className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
          <p>{speechNotice}</p>
        </div>
      )}

      <label className="relative block">
        <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بكلمة إنجليزية أو عربية أو نطق..."
          className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
        />
      </label>

      {filtered.length === 0 ? (
        <p className="text-center py-6 text-sm text-ink-muted">لا توجد كلمات مطابقة للبحث.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[430px] overflow-y-auto pl-1">
          {filtered.map((item) => {
            const isWordActive = speakingKey === `${item.word}-main` || speakingKey === `${item.word}-slow`;
            const isExActive = speakingKey === `${item.word}-ex`;
            return (
              <article
                key={item.word}
                className={`rounded-xl bg-canvas border p-4 space-y-2.5 transition-colors ${
                  isWordActive || isExActive ? 'border-accent ring-1 ring-accent/20' : 'border-border-hairline'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p dir="ltr" className="font-display text-base font-extrabold text-[#15489E] text-left">
                      {item.word}
                    </p>
                    <p className="text-sm font-bold text-ink">{item.ar}</p>
                    <p className="text-[11px] font-semibold text-accent mt-0.5">
                      النطق: {item.phonetic}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSpeak(`${item.word}-main`, item.word)}
                      aria-label={`نطق ${item.word}`}
                      title={slowMode ? 'نطق بطيء' : 'نطق عادي'}
                      className={`p-2 rounded-lg transition-colors cursor-pointer ${
                        speakingKey === `${item.word}-main`
                          ? 'bg-accent text-white animate-pulse'
                          : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpeak(`${item.word}-slow`, item.word, 0.54)}
                      aria-label={`نطق بطيء ${item.word}`}
                      title="نطق بطيء للتعلم"
                      className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                        speakingKey === `${item.word}-slow`
                          ? 'bg-accent text-white border-accent animate-pulse'
                          : 'bg-surface border-border-hairline text-ink-muted hover:text-ink'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSpeak(`${item.word}-ex`, item.example, slowMode ? 0.62 : 0.88)}
                  dir="ltr"
                  className={`w-full text-left text-[11px] leading-relaxed cursor-pointer transition-colors ${
                    isExActive ? 'text-accent font-semibold' : 'text-ink-muted hover:text-accent'
                  }`}
                >
                  “{item.example}”
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
