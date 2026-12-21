import {
  CheckCircle2,
  Mic,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { recordLabCompletion } from '../lib/achievements';
import { normalizeAnswerText } from '../lib/answerGrading';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';

interface DictationItem {
  id: string;
  text: string;
  meaningHint: string;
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
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'ar-EG';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore unsupported environments
  }
}

export function VoiceDictationPanel({ gradeId }: { gradeId: string }) {
  const isPrep = gradeId.endsWith('m');
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [idx, setIdx] = useState<number>(0);
  const [typed, setTyped] = useState<string>('');
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState<number>(0);
  const [completed, setCompleted] = useState<boolean>(false);

  const words = useMemo(() => {
    const level = isPrep ? 'prep' : 'primary';
    return lang === 'ar' ? ARABIC_DICTATION_SETS[level] : ENGLISH_DICTATION_SETS[level];
  }, [isPrep, lang]);

  const current = words[idx] || words[0];

  const resetSet = (nextLang: 'ar' | 'en' = lang) => {
    setLang(nextLang);
    setIdx(0);
    setTyped('');
    setResult(null);
    setScore(0);
    setCompleted(false);
  };

  const handleCheck = () => {
    if (!typed.trim()) return;
    const isOk = normalizeAnswerText(typed) === normalizeAnswerText(current.text);
    setResult(isOk ? 'correct' : 'wrong');
    if (isOk) {
      setScore((s) => s + 1);
      playCorrectSound();
    } else {
      playWrongSound();
    }
  };

  const handleNext = () => {
    if (idx + 1 >= words.length) {
      setCompleted(true);
      recordLabCompletion('dictation');
      playCelebrationSound();
    } else {
      setIdx((i) => i + 1);
      setTyped('');
      setResult(null);
    }
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-hairline pb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Mic className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold text-ink">
              اختبار الإملاء الصوتي التفاعلي
            </h2>
            <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">
              استمع للكلمة أو الجملة بصوت طبيعي أو بطيء، ثم اكتبها وتعرّف على صحة إملائك فوراً.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => resetSet('ar')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              lang === 'ar' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            إملاء عربي
          </button>
          <button
            type="button"
            onClick={() => resetSet('en')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              lang === 'en' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            English Spelling
          </button>
        </div>
      </div>

      {completed ? (
        <div className="text-center py-6 space-y-4">
          <CheckCircle2 className="w-12 h-12 text-success mx-auto" aria-hidden="true" />
          <h3 className="font-display text-2xl font-extrabold text-ink tabular-nums">
            أحسنت! نتيجتك {toArabicDigits(score)} / {toArabicDigits(words.length)}
          </h3>
          <button
            type="button"
            onClick={() => resetSet(lang)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-accent text-white text-sm font-bold hover:bg-accent-hover cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            إعادة الإملاء
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted tabular-nums">
            <span>
              الكلمة {toArabicDigits(idx + 1)} من {toArabicDigits(words.length)}
            </span>
            <span>الإجابات الصحيحة حتى الآن: {toArabicDigits(score)}</span>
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
                onClick={() => speakDictation(current.text, lang, 0.62)}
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
              placeholder={
                lang === 'en' ? 'Type what you heard...' : 'اكتب ما سمعته هنا...'
              }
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
      )}
    </section>
  );
}
