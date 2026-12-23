import {
  CheckCircle2,
  Mic,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { recordLabCompletion } from '../lib/achievements';
import { normalizeAnswerText } from '../lib/answerGrading';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { speakSmart } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface DictationItem {
  id: string;
  text: string;
  meaningHint: string;
}

const CUSTOM_STORAGE_KEY = 'alidrisi_parent_dictation_v1';

interface SavedCustomDictation {
  lang: 'ar' | 'en';
  words: string[];
}

function loadCustomDictation(): SavedCustomDictation {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    if (!raw) return { lang: 'ar', words: [] };
    const parsed = JSON.parse(raw) as Partial<SavedCustomDictation>;
    return {
      lang: parsed.lang === 'en' ? 'en' : 'ar',
      words: Array.isArray(parsed.words)
        ? parsed.words.filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
        : [],
    };
  } catch {
    return { lang: 'ar', words: [] };
  }
}

function saveCustomDictation(data: SavedCustomDictation): void {
  try {
    localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

const ARABIC_DICTATION_SETS: Record<'primary' | 'prep', DictationItem[]> = {
  primary: [
    { id: 'ar1', text: 'المدرسة', meaningHint: 'المكان الذي نتعلم فيه كل يوم' },
    { id: 'ar2', text: 'المسؤولية', meaningHint: 'الالتزام بأداء الواجب بإتقان (انتبه للهمزة على الواو)' },
    { id: 'ar3', text: 'الشمس المشرقة', meaningHint: 'كلمة بها لام شمسية وصفة لها' },
    { id: 'ar4', text: 'التعاون طريق النجاح', meaningHint: 'جملة اسمية عن العمل الجماعي' },
    { id: 'ar5', text: 'الحديقة الجميلة', meaningHint: 'كلمة بها تاء مربوطة ومد بالياء' },
    { id: 'ar6', text: 'النظافة من الإيمان', meaningHint: 'حكمة مشهورة (انتبه لهمزة القطع)' },
  ],
  prep: [
    { id: 'arp1', text: 'الاجتهاد والمثابرة', meaningHint: 'انتبه لألف الوصل في المصدر الخماسي' },
    { id: 'arp2', text: 'مسؤولية الشباب', meaningHint: 'كلمة بها همزة متوسطة على الواو' },
    { id: 'arp3', text: 'المبادئ الأخلاقية', meaningHint: 'انتبه للهمزة المتطرفة على الياء' },
    { id: 'arp4', text: 'التكنولوجيا الحديثة', meaningHint: 'كلمة معرّبة مرتبطة بالعصر الرقمي' },
    { id: 'arp5', text: 'البيئة النظيفة ثروة', meaningHint: 'همزة متوسطة على نبرة وتاء مربوطة' },
    { id: 'arp6', text: 'استقرار الوطن', meaningHint: 'مصدر سداسي يبدأ بألف وصل' },
  ],
};

const ENGLISH_DICTATION_SETS: Record<'primary' | 'prep', DictationItem[]> = {
  primary: [
    { id: 'en1', text: 'school', meaningHint: 'مدرسة' },
    { id: 'en2', text: 'library', meaningHint: 'مكتبة' },
    { id: 'en3', text: 'breakfast', meaningHint: 'وجبة الإفطار' },
    { id: 'en4', text: 'science', meaningHint: 'مادة العلوم' },
    { id: 'en5', text: 'friend', meaningHint: 'صديق' },
    { id: 'en6', text: 'environment', meaningHint: 'البيئة' },
  ],
  prep: [
    { id: 'enp1', text: 'achievement', meaningHint: 'إنجاز' },
    { id: 'enp2', text: 'museum', meaningHint: 'متحف' },
    { id: 'enp3', text: 'technology', meaningHint: 'تكنولوجيا' },
    { id: 'enp4', text: 'renewable energy', meaningHint: 'طاقة متجددة' },
    { id: 'enp5', text: 'volunteer', meaningHint: 'متطوع' },
    { id: 'enp6', text: 'knowledge', meaningHint: 'معرفة' },
  ],
};

function speakDictation(text: string, lang: 'ar' | 'en', rate: number): void {
  speakSmart(text, { lang, rate });
}

type DictationTab = 'ar' | 'en' | 'custom';

export function VoiceDictationPanel({
  gradeId,
  studentId,
}: {
  gradeId: string;
  studentId?: string | null;
}) {
  const isPrep = gradeId.endsWith('m');
  const [tab, setTab] = useState<DictationTab>('ar');
  const [customData, setCustomData] = useState<SavedCustomDictation>(() => loadCustomDictation());
  const [customInput, setCustomInput] = useState<string>('');
  const [customStarted, setCustomStarted] = useState<boolean>(false);

  const [idx, setIdx] = useState<number>(0);
  const [typed, setTyped] = useState<string>('');
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState<number>(0);
  const [completed, setCompleted] = useState<boolean>(false);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const lang: 'ar' | 'en' = tab === 'custom' ? customData.lang : tab;

  const triggerCelebration = (mode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const words = useMemo<DictationItem[]>(() => {
    if (tab === 'custom') {
      return customData.words.map((w, i) => ({
        id: `custom-${i}-${w}`,
        text: w,
        meaningHint: 'كلمة أضافها ولي الأمر من درس اليوم — اضغط للاستماع ثم اكتبها',
      }));
    }
    const level = isPrep ? 'prep' : 'primary';
    return tab === 'ar' ? ARABIC_DICTATION_SETS[level] : ENGLISH_DICTATION_SETS[level];
  }, [isPrep, tab, customData.words]);

  const current = words[idx] || words[0];

  const resetSet = (nextTab: DictationTab = tab) => {
    setTab(nextTab);
    setIdx(0);
    setTyped('');
    setResult(null);
    setScore(0);
    setCompleted(false);
    if (nextTab === 'custom') setCustomStarted(false);
  };

  const handleAddCustomWords = () => {
    const parts = customInput
      .split(/[\n,،;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 50);
    if (parts.length === 0) return;
    const merged = Array.from(new Set([...customData.words, ...parts])).slice(0, 20);
    const next = { ...customData, words: merged };
    setCustomData(next);
    saveCustomDictation(next);
    setCustomInput('');
  };

  const handleRemoveCustomWord = (word: string) => {
    const next = { ...customData, words: customData.words.filter((w) => w !== word) };
    setCustomData(next);
    saveCustomDictation(next);
  };

  const handleSwitchCustomLang = (nextLang: 'ar' | 'en') => {
    const next = { ...customData, lang: nextLang };
    setCustomData(next);
    saveCustomDictation(next);
  };

  const handleCheck = () => {
    if (!typed.trim() || !current) return;
    const isOk = normalizeAnswerText(typed) === normalizeAnswerText(current.text);
    setResult(isOk ? 'correct' : 'wrong');
    if (isOk) {
      setScore((s) => s + 1);
      addBonusStars(1, studentId);
      playCorrectSound();
      triggerCelebration('mini', 'إملاء صحيح! برافو عليك!');
    } else {
      playWrongSound();
    }
  };

  const handleNext = () => {
    if (idx + 1 >= words.length) {
      setCompleted(true);
      recordLabCompletion('dictation');
      addBonusStars(3, studentId);
      playCelebrationSound(true);
      triggerCelebration('big', 'أحسنت! أنهيت اختبار الإملاء بنجاح (+٣ نجوم)!', true);
    } else {
      setIdx((i) => i + 1);
      setTyped('');
      setResult(null);
    }
  };

  const showCustomEditor = tab === 'custom' && !customStarted;

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode={celebration.mode}
        message={celebration.message}
      />

      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Mic className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink">
              اختبار الإملاء الصوتي (مع كلمات ولي الأمر)
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
              استمع للكلمة بصوت طبيعي أو بطيء واكتبها، أو أدخل كلمات درس اليوم من كتاب المدرسة ليختبر فيها التطبيق طفلك فوراً.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => resetSet('ar')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'ar' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            إملاء عربي
          </button>
          <button
            type="button"
            onClick={() => resetSet('en')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === 'en' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            English Spelling
          </button>
          <button
            type="button"
            onClick={() => resetSet('custom')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer whitespace-nowrap ${
              tab === 'custom' ? 'bg-[#15489E] text-white shadow-sm' : 'text-[#15489E]'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" aria-hidden="true" />
            كلمات ولي الأمر
          </button>
        </div>
      </div>

      {showCustomEditor ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-bold text-ink">
              اكتب كلمات الدرس (مفصولة بفاصلة أو كل كلمة في سطر):
            </p>
            <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
              <button
                type="button"
                onClick={() => handleSwitchCustomLang('ar')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  customData.lang === 'ar' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                نطق عربي
              </button>
              <button
                type="button"
                onClick={() => handleSwitchCustomLang('en')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  customData.lang === 'en' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              rows={2}
              dir={customData.lang === 'en' ? 'ltr' : 'rtl'}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder={
                customData.lang === 'en'
                  ? 'Example: school, teacher, garden, museum'
                  : 'مثال: المدرسة، الحديقة، الصداقة، النيل'
              }
              className={`flex-1 px-4 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-none ${
                customData.lang === 'en' ? 'text-left' : 'text-right'
              }`}
            />
            <button
              type="button"
              onClick={handleAddCustomWords}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              إضافة للقائمة
            </button>
          </div>

          {customData.words.length === 0 ? (
            <p className="text-center py-6 text-xs sm:text-sm text-ink-muted rounded-xl bg-canvas border border-dashed border-border-hairline">
              لم تضف كلمات بعد — اكتب كلمات درس النهارده بالأعلى واضغط «إضافة للقائمة» لتُحفظ على الجهاز.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {customData.words.map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent-soft text-ink text-xs sm:text-sm font-bold border border-accent/20"
                  >
                    <button
                      type="button"
                      onClick={() => speakDictation(w, customData.lang, 0.9)}
                      aria-label={`استمع لكلمة ${w}`}
                      className="text-accent hover:opacity-75 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <span dir={customData.lang === 'en' ? 'ltr' : 'rtl'}>{w}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomWord(w)}
                      aria-label={`حذف ${w}`}
                      className="text-ink-muted hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-hairline">
                <span className="text-xs text-ink-muted tabular-nums">
                  عدد الكلمات المحفوظة: <strong className="text-ink">{toArabicDigits(customData.words.length)}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIdx(0);
                    setTyped('');
                    setResult(null);
                    setScore(0);
                    setCompleted(false);
                    setCustomStarted(true);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold hover:bg-[#103980] cursor-pointer"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  ابدأ اختبار الإملاء الآن
                </button>
              </div>
            </div>
          )}
        </div>
      ) : completed ? (
        <div className="text-center py-6 space-y-4">
          <CheckCircle2 className="w-12 h-12 text-success mx-auto" aria-hidden="true" />
          <h3 className="font-display text-2xl font-extrabold text-ink tabular-nums">
            أحسنت! نتيجتك {toArabicDigits(score)} / {toArabicDigits(words.length)}
          </h3>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIdx(0);
                setTyped('');
                setResult(null);
                setScore(0);
                setCompleted(false);
              }}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة الإملاء
            </button>
            {tab === 'custom' && (
              <button
                type="button"
                onClick={() => setCustomStarted(false)}
                className="px-5 py-2.5 rounded-xl border border-border-hairline text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
              >
                تعديل قائمة الكلمات
              </button>
            )}
          </div>
        </div>
      ) : current ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
            <span>
              الكلمة {toArabicDigits(idx + 1)} من {toArabicDigits(words.length)}
            </span>
            <div className="flex items-center gap-3">
              <span>الصحيح حتى الآن: {toArabicDigits(score)}</span>
              {tab === 'custom' && (
                <button
                  type="button"
                  onClick={() => setCustomStarted(false)}
                  className="text-accent font-semibold hover:underline cursor-pointer"
                >
                  تعديل الكلمات
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-canvas border border-border-hairline p-6 text-center space-y-4">
            <p className="text-sm font-semibold text-ink">
              تلميح المعنى: <span className="text-accent">{current.meaningHint}</span>
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => speakDictation(current.text, lang, 0.92)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                استمع للكلمة
              </button>
              <button
                type="button"
                onClick={() => speakDictation(current.text, lang, 0.58)}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-border-hairline bg-surface text-ink text-sm font-semibold hover:border-accent cursor-pointer"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                نطق بطيء
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              dir={lang === 'en' ? 'ltr' : 'rtl'}
              disabled={result !== null}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && result === null) handleCheck();
              }}
              placeholder={lang === 'en' ? 'Type what you heard...' : 'اكتب ما سمعته هنا...'}
              className={`flex-1 px-4 py-3 rounded-xl border-2 border-border-hairline bg-surface text-base font-bold text-ink focus:border-accent focus:outline-none ${
                lang === 'en' ? 'text-left' : 'text-right'
              }`}
            />
            {result === null ? (
              <button
                type="button"
                disabled={!typed.trim()}
                onClick={handleCheck}
                className="px-6 py-3 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover disabled:opacity-40 cursor-pointer disabled:cursor-default whitespace-nowrap"
              >
                تحقّق من الإملاء
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-3 rounded-xl bg-ink text-white text-sm font-bold hover:bg-ink/90 cursor-pointer whitespace-nowrap"
              >
                {idx + 1 >= words.length ? 'عرض النتيجة' : 'الكلمة التالية'}
              </button>
            )}
          </div>

          {result && (
            <div
              className={`rounded-xl px-4 py-3.5 border text-sm space-y-1 ${
                result === 'correct'
                  ? 'bg-success-soft/75 border-success/30 text-success'
                  : 'bg-danger-soft/75 border-danger/30 text-danger'
              }`}
            >
              <p className="font-bold flex items-center gap-1.5">
                {result === 'correct' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ممتاز! إملاء صحيح تماماً
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 shrink-0" />
                    تحتاج تصحيحاً بسيطاً في الكتابة
                  </>
                )}
              </p>
              <p className="text-ink font-semibold" dir={lang === 'en' ? 'ltr' : 'rtl'}>
                الكتابة الصحيحة: {current.text}
              </p>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
