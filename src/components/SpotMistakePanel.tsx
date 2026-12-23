import { ArrowLeft, CheckCircle2, SearchCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface MistakeItem {
  subject: 'عربي' | 'رياضيات' | 'إنجليزي';
  tokens: string[];
  wrongIndex: number;
  corrections: string[];
  correctFix: string;
  explanation: string;
  dir?: 'rtl' | 'ltr';
}

const MISTAKE_ITEMS: MistakeItem[] = [
  {
    subject: 'عربي',
    tokens: ['ذهب', 'الطلاب', 'إلا', 'المدرسة', 'صباحاً.'],
    wrongIndex: 2,
    corrections: ['إلى', 'على', 'في'],
    correctFix: 'إلى',
    explanation: 'الصحيح حرف الجر «إلى» بالألف اللينة (ى)، وليست أداة الاستثناء «إلا».',
  },
  {
    subject: 'رياضيات',
    tokens: ['٦', '×', '٧', '=', '٤٨'],
    wrongIndex: 4,
    corrections: ['٤٢', '٤٦', '٣٦'],
    correctFix: '٤٢',
    explanation: 'ناتج ضرب ٦ في ٧ يساوي ٤٢.',
  },
  {
    subject: 'إنجليزي',
    tokens: ['She', 'go', 'to', 'school', 'every', 'day.'],
    wrongIndex: 1,
    corrections: ['goes', 'going', 'went'],
    correctFix: 'goes',
    explanation: 'مع الضمير She في المضارع البسيط نضيف للفعل es فيصبح goes.',
    dir: 'ltr',
  },
  {
    subject: 'عربي',
    tokens: ['الشمس', 'تشرق', 'من', 'الغرب', 'كل', 'صباح.'],
    wrongIndex: 3,
    corrections: ['الشرق', 'الجنوب', 'الشمال'],
    correctFix: 'الشرق',
    explanation: 'الشمس تشرق دائماً من جهة الشرق وتغرب في الغرب.',
  },
  {
    subject: 'رياضيات',
    tokens: ['مساحة', 'المربع', 'الذي', 'ضلعه', '٥ سم', 'تساوي', '٢٠ سم².'],
    wrongIndex: 6,
    corrections: ['٢٥ سم².', '١٠ سم².', '١٥ سم².'],
    correctFix: '٢٥ سم².',
    explanation: 'مساحة المربع = طول الضلع × نفسه = ٥ × ٥ = ٢٥ سم².',
  },
  {
    subject: 'عربي',
    tokens: ['هؤلاء', 'الكتاب', 'مفيد', 'لجميع', 'الأطفال.'],
    wrongIndex: 0,
    corrections: ['هذا', 'هذه', 'هذان'],
    correctFix: 'هذا',
    explanation: 'كلمة «الكتاب» مفرد مذكر، فنستخدم اسم الإشارة «هذا».',
  },
  {
    subject: 'إنجليزي',
    tokens: ['I', 'have', 'two', 'book', 'in', 'my', 'bag.'],
    wrongIndex: 3,
    corrections: ['books', 'bookes', 'booked'],
    correctFix: 'books',
    explanation: 'لأن العدد two جمع، يجب إضافة s لكلمة book لتصبح books.',
    dir: 'ltr',
  },
  {
    subject: 'رياضيات',
    tokens: ['نصف', 'الساعة', 'يساوي', '٤٠', 'دقيقة.'],
    wrongIndex: 3,
    corrections: ['٣٠', '١٥', '٦٠'],
    correctFix: '٣٠',
    explanation: 'الساعة كاملة ٦٠ دقيقة، إذن نصفها ٣٠ دقيقة.',
  },
  {
    subject: 'عربي',
    tokens: ['أحرص', 'على', 'النظافة', 'لإنها', 'تحمي', 'صحتي.'],
    wrongIndex: 3,
    corrections: ['لأنها', 'لانها', 'لونها'],
    correctFix: 'لأنها',
    explanation: 'تُكتب «لأنها» بهمزة فوق الألف مفتوحة وليس مكسورة.',
  },
  {
    subject: 'إنجليزي',
    tokens: ['He', 'are', 'a', 'clever', 'student.'],
    wrongIndex: 1,
    corrections: ['is', 'am', 'be'],
    correctFix: 'is',
    explanation: 'الضمير He يأخذ is وليس are.',
    dir: 'ltr',
  },
  {
    subject: 'رياضيات',
    tokens: ['١', 'كيلومتر', 'يساوي', '١٠٠', 'متر.'],
    wrongIndex: 3,
    corrections: ['١٠٠٠', '١٠', '٥٠٠'],
    correctFix: '١٠٠٠',
    explanation: 'الكيلومتر الواحد يساوي ١٠٠٠ متر.',
  },
  {
    subject: 'عربي',
    tokens: ['السماءُ', 'صافيةٌ', 'في', 'النهار،', 'والقمر', 'يسطع', 'نهاراً.'],
    wrongIndex: 6,
    corrections: ['ليلاً.', 'صباحاً.', 'ظهراً.'],
    correctFix: 'ليلاً.',
    explanation: 'القمر يظهر ويسطع ليلاً وليس نهاراً.',
  },
];

export function SpotMistakePanel({ studentId }: { studentId?: string | null }) {
  const [idx, setIdx] = useState(0);
  const [foundWrong, setFoundWrong] = useState(false);
  const [wrongTap, setWrongTap] = useState<number | null>(null);
  const [fixed, setFixed] = useState(false);
  const [score, setScore] = useState(0);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const item = MISTAKE_ITEMS[idx];

  const handleTapToken = (tokIdx: number) => {
    if (foundWrong) return;
    if (tokIdx === item.wrongIndex) {
      setFoundWrong(true);
      setWrongTap(null);
      playCorrectSound();
    } else {
      setWrongTap(tokIdx);
      playWrongSound();
    }
  };

  const handleFix = (choice: string) => {
    if (fixed) return;
    if (choice === item.correctFix) {
      setFixed(true);
      const nextScore = score + 1;
      setScore(nextScore);
      addBonusStars(2, studentId);
      if (nextScore % 4 === 0) {
        playCelebrationSound(true);
        const msg = 'عبقري المراجعة! كشفت الأخطاء وصححتها (+٢ نجوم)!';
        setCelebration((prev) => ({ key: prev.key + 1, mode: 'big', message: msg }));
        speakEncouragement(msg);
      } else {
        playCorrectSound();
        setCelebration((prev) => ({
          key: prev.key + 1,
          mode: 'mini',
          message: 'ممتاز! تصحيح سليم (+٢ نجوم)!',
        }));
      }
    } else {
      playWrongSound();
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
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <SearchCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              المصحّح الصغير (اكتشف الخطأ وصحّحه)
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              تعلّم مراجعة إجابتك قبل التسليم · التصحيحات الصحيحة: {toArabicDigits(score)}
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-surface-muted text-xs font-bold text-ink">
          {item.subject} · {toArabicDigits(idx + 1)}/{toArabicDigits(MISTAKE_ITEMS.length)}
        </span>
      </div>

      <div className="rounded-2xl bg-canvas border border-border-hairline p-5 space-y-4">
        <p className="text-xs sm:text-sm font-bold text-accent">
          {foundWrong
            ? 'أحسنت! اكتشفت الخطأ — اختر الآن التصويب الصحيح:'
            : 'الخطوة ١: اضغط مباشرة على الكلمة أو الرقم الخطأ في الجملة:'}
        </p>

        <div
          dir={item.dir || 'rtl'}
          className="flex flex-wrap items-center justify-center gap-2 py-2"
        >
          {item.tokens.map((tok, tokIdx) => {
            const isTargetFound = foundWrong && tokIdx === item.wrongIndex;
            const isWrongTap = wrongTap === tokIdx;
            return (
              <button
                key={`${idx}-${tokIdx}`}
                type="button"
                onClick={() => handleTapToken(tokIdx)}
                className={`px-3.5 py-2.5 rounded-xl border-2 text-base sm:text-lg font-bold transition-all cursor-pointer ${
                  isTargetFound
                    ? fixed
                      ? 'bg-success-soft border-success text-success'
                      : 'bg-danger-soft border-danger text-danger line-through'
                    : isWrongTap
                      ? 'bg-amber-50 border-amber-400 text-amber-800'
                      : 'bg-surface border-border-hairline text-ink hover:border-accent'
                }`}
              >
                {isTargetFound && fixed ? item.correctFix : tok}
              </button>
            );
          })}
        </div>

        {wrongTap !== null && !foundWrong && (
          <p className="text-xs font-bold text-amber-700 text-center flex items-center justify-center gap-1">
            <XCircle className="w-4 h-4" aria-hidden="true" />
            هذه الكلمة سليمة — جرّب كلمة أخرى!
          </p>
        )}

        {foundWrong && !fixed && (
          <div className="pt-3 border-t border-border-hairline space-y-2">
            <p className="text-xs font-bold text-ink">الخطوة ٢: ما التصويب الصحيح؟</p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {item.corrections.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => handleFix(choice)}
                  className="px-5 py-2.5 rounded-xl bg-surface border-2 border-accent/40 hover:bg-accent hover:text-white text-sm font-bold text-ink transition-colors cursor-pointer"
                >
                  {choice}
                </button>
              ))}
            </div>
          </div>
        )}

        {fixed && (
          <div className="rounded-xl p-3.5 bg-success-soft/75 border border-success/30 text-xs sm:text-sm font-semibold text-success flex items-start gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-bold">تصويب ممتاز (+٢ نجوم)!</p>
              <p className="text-ink mt-0.5">{item.explanation}</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setIdx((i) => (i + 1) % MISTAKE_ITEMS.length);
            setFoundWrong(false);
            setWrongTap(null);
            setFixed(false);
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold hover:opacity-90 cursor-pointer"
        >
          الجملة التالية
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
