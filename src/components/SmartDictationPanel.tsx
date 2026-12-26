import {
  CheckCircle2,
  Ear,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { speakSmart } from '../lib/speech';

interface SmartDictationPanelProps {
  gradeId: string;
  studentId?: string | null;
}

type DiffLevel = 'easy' | 'medium' | 'hard';
type DictLang = 'ar' | 'en';

interface DictItem {
  id: string;
  word: string;
  hint: string;
  lang: DictLang;
  level: DiffLevel;
}

const DICT_BANK: DictItem[] = [
  // Arabic Easy
  { id: 'ar-e-1', word: 'مدرسة', hint: 'مكان نتعلم فيه كل يوم', lang: 'ar', level: 'easy' },
  { id: 'ar-e-2', word: 'كتاب', hint: 'نقرأ فيه القصص والدروس', lang: 'ar', level: 'easy' },
  { id: 'ar-e-3', word: 'شمس', hint: 'تعطينا الضوء والدفء صباحاً', lang: 'ar', level: 'easy' },
  { id: 'ar-e-4', word: 'قطة', hint: 'حيوان أليف يحب الحليب', lang: 'ar', level: 'easy' },
  { id: 'ar-e-5', word: 'حديقة', hint: 'مكان به أشجار وزهور جميلة', lang: 'ar', level: 'easy' },
  { id: 'ar-e-6', word: 'صديق', hint: 'من يلعب ويساعدك دائماً', lang: 'ar', level: 'easy' },
  // Arabic Medium
  { id: 'ar-m-1', word: 'الوطن', hint: 'مصر الحبيبة التي نعيش فيها', lang: 'ar', level: 'medium' },
  { id: 'ar-m-2', word: 'المعلمة', hint: 'تشرح لنا الدروس في الفصل', lang: 'ar', level: 'medium' },
  { id: 'ar-m-3', word: 'مكتبة', hint: 'مكان مليء بالكتب والمراجع', lang: 'ar', level: 'medium' },
  { id: 'ar-m-4', word: 'الزراعة', hint: 'مهنة الفلاح لإنتاج الطعام', lang: 'ar', level: 'medium' },
  { id: 'ar-m-5', word: 'النظافة', hint: 'تحمينا من الأمراض (من الإيمان)', lang: 'ar', level: 'medium' },
  { id: 'ar-m-6', word: 'المغامرة', hint: 'رحلة شيقة لاكتشاف الجديد', lang: 'ar', level: 'medium' },
  // Arabic Hard
  { id: 'ar-h-1', word: 'المسؤولية', hint: 'أداء الواجب بإتقان والتزام', lang: 'ar', level: 'hard' },
  { id: 'ar-h-2', word: 'البيئية', hint: 'صفة مرتبطة بالطبيعة والحفاظ عليها', lang: 'ar', level: 'hard' },
  { id: 'ar-h-3', word: 'الاستدامة', hint: 'استخدام الموارد دون إهدارها', lang: 'ar', level: 'hard' },
  { id: 'ar-h-4', word: 'الاختراعات', hint: 'أفكار جديدة تسهّل حياة الإنسان', lang: 'ar', level: 'hard' },
  { id: 'ar-h-5', word: 'المستقبل', hint: 'الزمن القادم الذي نبنيه اليوم', lang: 'ar', level: 'hard' },
  { id: 'ar-h-6', word: 'الطمأنينة', hint: 'الشعور بالهدوء والسكينة', lang: 'ar', level: 'hard' },

  // English Easy
  { id: 'en-e-1', word: 'apple', hint: 'تفاحة', lang: 'en', level: 'easy' },
  { id: 'en-e-2', word: 'school', hint: 'مدرسة', lang: 'en', level: 'easy' },
  { id: 'en-e-3', word: 'water', hint: 'ماء', lang: 'en', level: 'easy' },
  { id: 'en-e-4', word: 'friend', hint: 'صديق', lang: 'en', level: 'easy' },
  { id: 'en-e-5', word: 'happy', hint: 'سعيد', lang: 'en', level: 'easy' },
  { id: 'en-e-6', word: 'family', hint: 'عائلة', lang: 'en', level: 'easy' },
  // English Medium
  { id: 'en-m-1', word: 'library', hint: 'مكتبة', lang: 'en', level: 'medium' },
  { id: 'en-m-2', word: 'desert', hint: 'صحراء', lang: 'en', level: 'medium' },
  { id: 'en-m-3', word: 'weather', hint: 'الطقس', lang: 'en', level: 'medium' },
  { id: 'en-m-4', word: 'healthy', hint: 'صحي', lang: 'en', level: 'medium' },
  { id: 'en-m-5', word: 'science', hint: 'العلوم', lang: 'en', level: 'medium' },
  { id: 'en-m-6', word: 'journey', hint: 'رحلة', lang: 'en', level: 'medium' },
  // English Hard
  { id: 'en-h-1', word: 'environment', hint: 'البيئة', lang: 'en', level: 'hard' },
  { id: 'en-h-2', word: 'electricity', hint: 'الكهرباء', lang: 'en', level: 'hard' },
  { id: 'en-h-3', word: 'temperature', hint: 'درجة الحرارة', lang: 'en', level: 'hard' },
  { id: 'en-h-4', word: 'adventure', hint: 'مغامرة', lang: 'en', level: 'hard' },
  { id: 'en-h-5', word: 'renewable', hint: 'متجدد', lang: 'en', level: 'hard' },
  { id: 'en-h-6', word: 'knowledge', hint: 'المعرفة', lang: 'en', level: 'hard' },
];

function weakWordsKey(studentId?: string | null): string {
  return `alidrisi_smart_dict_weak_v1_${studentId || 'guest'}`;
}

function defaultLevelForGrade(gradeId: string): DiffLevel {
  if (['grade-1p', 'grade-2p', 'grade-3p'].includes(gradeId)) return 'easy';
  if (['grade-4p', 'grade-5p', 'grade-6p'].includes(gradeId)) return 'medium';
  return 'hard';
}

function normalize(word: string, lang: DictLang): string {
  const trimmed = word.trim();
  if (lang === 'en') return trimmed.toLowerCase();
  // Remove Arabic tashkeel for fair comparison
  return trimmed.replace(/[\u064B-\u065F\u0670]/g, '');
}

export function SmartDictationPanel({ gradeId, studentId }: SmartDictationPanelProps) {
  const [lang, setLang] = useState<DictLang>('ar');
  const [level, setLevel] = useState<DiffLevel>(() => defaultLevelForGrade(gradeId));
  const [reviewWeakOnly, setReviewWeakOnly] = useState(false);
  const [weakIds, setWeakIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(weakWordsKey(studentId));
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [idx, setIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    setLevel(defaultLevelForGrade(gradeId));
  }, [gradeId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(weakWordsKey(studentId));
      setWeakIds(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setWeakIds([]);
    }
  }, [studentId]);

  const list = useMemo(() => {
    if (reviewWeakOnly) {
      const weak = DICT_BANK.filter((w) => weakIds.includes(w.id));
      if (weak.length > 0) return weak;
    }
    return DICT_BANK.filter((w) => w.lang === lang && w.level === level);
  }, [lang, level, reviewWeakOnly, weakIds]);

  const current = list[idx % Math.max(1, list.length)];

  const saveWeak = (next: string[]) => {
    setWeakIds(next);
    try {
      window.localStorage.setItem(weakWordsKey(studentId), JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const speakWord = (slow = false) => {
    if (!current) return;
    speakSmart(current.word, { lang: current.lang, rate: slow ? 0.62 : 0.92 });
  };

  const handleCheck = () => {
    if (!current || !typed.trim()) return;
    const expected = normalize(current.word, current.lang);
    const actual = normalize(typed, current.lang);
    const ok = expected === actual;
    setChecked(ok);
    if (ok) {
      playCorrectSound();
      setScore((s) => s + 1);
      addBonusStars(2, studentId);
      if (weakIds.includes(current.id)) {
        saveWeak(weakIds.filter((id) => id !== current.id));
      }
    } else {
      playWrongSound();
      if (!weakIds.includes(current.id)) {
        saveWeak([...weakIds, current.id]);
      }
    }
  };

  const handleNext = () => {
    setTyped('');
    setChecked(null);
    setIdx((n) => (n + 1) % list.length);
  };

  const diffTiles = useMemo(() => {
    if (!current || checked === null) return [];
    const expectedChars = Array.from(normalize(current.word, current.lang));
    const typedChars = Array.from(normalize(typed, current.lang));
    return expectedChars.map((ch, i) => ({
      expected: ch,
      typed: typedChars[i] || '',
      match: typedChars[i] === ch,
    }));
  }, [current, typed, checked]);

  if (!current) return null;

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <Ear className="w-5 h-5 text-teal-600" aria-hidden="true" />
            إملاء يومي ذكي بالمستويات
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            اسمع الكلمة بسرعة عادية أو بطيئة، اكتبها، وصحّحها حرفاً بحرف مع حفظ الكلمات الصعبة للمراجعة.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-extrabold tabular-nums shrink-0">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          صحيحة اليوم: {toArabicDigits(score)}
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          <button
            type="button"
            onClick={() => {
              setReviewWeakOnly(false);
              setLang('ar');
              setIdx(0);
              setTyped('');
              setChecked(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              !reviewWeakOnly && lang === 'ar' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            إملاء عربي
          </button>
          <button
            type="button"
            onClick={() => {
              setReviewWeakOnly(false);
              setLang('en');
              setIdx(0);
              setTyped('');
              setChecked(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              !reviewWeakOnly && lang === 'en' ? 'bg-[#15489E] text-white' : 'text-ink-muted'
            }`}
          >
            English Spelling
          </button>
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          {[
            { id: 'easy' as const, label: 'سهل' },
            { id: 'medium' as const, label: 'متوسط' },
            { id: 'hard' as const, label: 'صعب' },
          ].map((lvl) => (
            <button
              key={lvl.id}
              type="button"
              onClick={() => {
                setReviewWeakOnly(false);
                setLevel(lvl.id);
                setIdx(0);
                setTyped('');
                setChecked(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                !reviewWeakOnly && level === lvl.id
                  ? 'bg-teal-600 text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {weakIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setReviewWeakOnly((v) => !v);
              setIdx(0);
              setTyped('');
              setChecked(null);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
              reviewWeakOnly
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            مراجعة أخطائي ({toArabicDigits(weakIds.length)})
          </button>
        )}
      </div>

      {/* Main Card */}
      <div className="rounded-2xl border border-border-hairline bg-canvas p-5 sm:p-6 space-y-4 max-w-2xl mx-auto">
        <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
          <span>
            كلمة {toArabicDigits((idx % list.length) + 1)} من {toArabicDigits(list.length)}
          </span>
          <span>تلميح: {current.hint}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 py-2">
          <button
            type="button"
            onClick={() => speakWord(false)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold hover:opacity-95 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            اسمع الكلمة
          </button>
          <button
            type="button"
            onClick={() => speakWord(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-surface border border-border-hairline text-ink text-sm font-bold hover:border-accent cursor-pointer"
          >
            <Volume2 className="w-4 h-4 text-amber-600" aria-hidden="true" />
            ببطء
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              if (checked !== null) setChecked(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (checked === null) handleCheck();
                else handleNext();
              }
            }}
            dir={current.lang === 'en' ? 'ltr' : 'rtl'}
            placeholder={current.lang === 'en' ? 'Type the word you heard...' : 'اكتب الكلمة التي سمعتها...'}
            className="flex-1 px-4 py-3 rounded-xl border border-border-hairline bg-surface text-base font-bold text-ink focus:border-[#15489E] focus:outline-none text-center"
          />
          {checked === null ? (
            <button
              type="button"
              onClick={handleCheck}
              disabled={!typed.trim()}
              className="px-6 py-3 rounded-xl bg-teal-600 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-40 cursor-pointer"
            >
              تصحيح
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-3 rounded-xl bg-[#15489E] text-white text-sm font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              التالية
            </button>
          )}
        </div>

        {/* Letter-by-letter feedback */}
        {checked !== null && (
          <div
            className={`rounded-xl border p-4 space-y-3 ${
              checked ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
            }`}
          >
            <p
              className={`text-sm font-extrabold flex items-center justify-center gap-1.5 ${
                checked ? 'text-emerald-800' : 'text-rose-800'
              }`}
            >
              {checked ? (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ممتاز! إملاء صحيح تماماً (+٢ نجمة)
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  قريب جداً! انظر إلى الحروف الصحيحة بالأسفل وأضفناها لمراجعة أخطائك
                </>
              )}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-1.5" dir={current.lang === 'en' ? 'ltr' : 'rtl'}>
              {diffTiles.map((tile, i) => (
                <div
                  key={`${tile.expected}-${i}`}
                  className={`w-10 h-11 rounded-lg border-2 flex flex-col items-center justify-center font-extrabold text-base ${
                    tile.match
                      ? 'bg-white border-emerald-400 text-emerald-800'
                      : 'bg-white border-rose-400 text-rose-700'
                  }`}
                >
                  <span>{tile.expected}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
