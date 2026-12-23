import { CheckCircle2, Droplets, Eye, Lightbulb, Sparkles, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { loadStarBank, markRiddleSolvedToday } from '../lib/starBank';
import { CelebrationOverlay } from './CelebrationOverlay';

interface RiddleDef {
  q: string;
  options: string[];
  answerIdx: number;
  why: string;
}

const DAILY_RIDDLES: RiddleDef[] = [
  { q: 'ما هو الشيء الذي كلما أخذت منه كبر؟', options: ['الحفرة', 'الكتاب', 'القلم', 'الساعة'], answerIdx: 0, why: 'الحفرة تتسع وتكبر كلما أخرجت منها التراب!' },
  { q: 'أنا عدد إذا ضُربت في نفسي كان الناتج ٢٥، فمن أنا؟', options: ['٤', '٥', '٦', '٧'], answerIdx: 1, why: 'لأن ٥ × ٥ = ٢٥.' },
  { q: 'ما هو الكوكب الذي يُسمّى الكوكب الأحمر؟', options: ['الأرض', 'الزهرة', 'المريخ', 'عطارد'], answerIdx: 2, why: 'بسبب وجود أكسيد الحديد الأحمر على سطحه.' },
  { q: 'أب لديه ٤ بنات، ولكل بنت أخ واحد، كم عدد الأبناء كلهم؟', options: ['٥ أبناء', '٨ أبناء', '٤ أبناء', '٦ أبناء'], answerIdx: 0, why: 'الأخ الواحد هو نفسه أخ للبنات الأربع!' },
  { q: 'ما هو الشيء الذي يكتب ولا يقرأ؟', options: ['الدفتر', 'القلم', 'السبورة', 'الطباشير'], answerIdx: 1, why: 'القلم نكتب به ولا يقرأ.' },
  { q: 'إذا كان لدينا ٣ تفاحات وأخذت منها ٢، فكم تفاحة معك؟', options: ['١', '٢', '٣', '٥'], answerIdx: 1, why: 'أنت أخذت تفاحتين، إذن معك ٢!' },
  { q: 'ما هي أكبر قارة في العالم من حيث المساحة؟', options: ['أفريقيا', 'أوروبا', 'آسيا', 'أمريكا الشمالية'], answerIdx: 2, why: 'قارة آسيا هي الأكبر مساحة وسكاناً.' },
  { q: 'شيء له أسنان لكنه لا يعض، ما هو؟', options: ['المشط', 'الملعقة', 'المفتاح', 'السيف'], answerIdx: 0, why: 'المشط له أسنان لتمشيط الشعر فقط!' },
  { q: 'كم عدد أضلاع الشكل السداسي؟', options: ['٤', '٥', '٦', '٨'], answerIdx: 2, why: 'السداسي يتكون من ٦ أضلاع و٦ زوايا.' },
  { q: 'ما الغاز الذي تتنفسه النباتات لصنع غذائها في الضوء؟', options: ['الأكسجين', 'ثاني أكسيد الكربون', 'النيتروجين', 'الهيليوم'], answerIdx: 1, why: 'تمتص النباتات ثاني أكسيد الكربون وتُخرج الأكسجين.' },
];

const DAILY_WISDOMS: string[] = [
  'النجاح لا يحتاج خطوة عملاقة، بل خطوة صغيرة كل يوم بثبات.',
  'من جدّ وجد، ومن زرع حصد — مجهودك اليوم هو فرحتك غداً.',
  'القراءة غذاء العقل، وسؤال اليوم يفتح لك باب التفوّق غداً.',
  'الخطأ ليس فشلاً، بل هو الدرجة الأولى في سلّم التعلّم الذكي.',
  'اشرب كوب ماء، ابتسم، وابدأ بخمس دقائق مذاكرة فقط!',
  'الوقت كالسيف إن لم تقطعه قطعك — نظّم وقتك تربح راحتك.',
  'كل بطل عظيم بدأ بسؤال بسيط وحلم كبير.',
];

function getTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getDayOfYear(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  return Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function DailyRiddleStrip({ studentId }: { studentId?: string | null }) {
  const todayKey = getTodayKey();
  const dayNum = getDayOfYear();
  const riddle = DAILY_RIDDLES[dayNum % DAILY_RIDDLES.length];
  const wisdom = DAILY_WISDOMS[dayNum % DAILY_WISDOMS.length];

  const [openRiddle, setOpenRiddle] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [solved, setSolved] = useState<boolean>(() =>
    loadStarBank(studentId).solvedRiddleDates.includes(todayKey),
  );
  const [breakSecs, setBreakSecs] = useState<number>(0);
  const [celebration, setCelebration] = useState<{ key: number; message: string }>({
    key: 0,
    message: '',
  });

  useEffect(() => {
    setSolved(loadStarBank(studentId).solvedRiddleDates.includes(todayKey));
  }, [studentId, todayKey]);

  useEffect(() => {
    if (breakSecs <= 0) return;
    const t = window.setInterval(() => {
      setBreakSecs((s) => {
        if (s <= 1) {
          playCorrectSound();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [breakSecs]);

  const handlePick = (i: number) => {
    if (picked !== null || solved) return;
    setPicked(i);
    if (i === riddle.answerIdx) {
      const gained = markRiddleSolvedToday(todayKey, studentId);
      setSolved(true);
      playCelebrationSound(true);
      const msg = gained
        ? 'ذكي جداً! حللت فزورة اليوم (+٥ نجوم)!'
        : 'إجابة صحيحة! أحسنت يا بطل!';
      setCelebration((prev) => ({ key: prev.key + 1, message: msg }));
      speakEncouragement(msg);
    } else {
      playWrongSound();
    }
  };

  return (
    <div className="space-y-3">
      <CelebrationOverlay
        triggerKey={celebration.key}
        mode="mini"
        message={celebration.message}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Daily Wisdom + Gentle Water/Eye Break */}
        <article className="bg-surface border border-border-hairline rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold text-accent">حكمة اليوم</p>
              <p className="text-xs sm:text-sm font-semibold text-ink leading-relaxed">{wisdom}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-hairline/70">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Droplets className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
              لا تنسَ شرب الماء وإراحة عينيك!
            </span>
            <button
              type="button"
              onClick={() => setBreakSecs(breakSecs > 0 ? 0 : 20)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-[11px] font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer tabular-nums"
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              {breakSecs > 0
                ? `استرح (${toArabicDigits(breakSecs)} ث)`
                : 'استراحة عين ٢٠ث'}
            </button>
          </div>
        </article>

        {/* Daily Brain Riddle */}
        <article className="bg-surface border border-border-hairline rounded-2xl p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <Lightbulb className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold text-gold">فزورة الذكاء اليومية (+٥ نجوم)</p>
                <p className="text-xs sm:text-sm font-semibold text-ink leading-relaxed">{riddle.q}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end pt-1">
            {solved ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                حللت فزورة اليوم!
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setOpenRiddle((o) => !o)}
                className="px-3 py-1.5 rounded-lg bg-gold-soft text-gold text-xs font-bold hover:bg-gold hover:text-white transition-colors cursor-pointer"
              >
                {openRiddle ? 'إخفاء الاختيارات' : 'خَمّن الإجابة'}
              </button>
            )}
          </div>
        </article>
      </div>

      {openRiddle && !solved && (
        <div className="bg-surface border border-gold/40 rounded-2xl p-4 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-ink">{riddle.q}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {riddle.options.map((opt, i) => {
              const isOk = i === riddle.answerIdx;
              const isPick = picked === i;
              let cls = 'bg-canvas border-border-hairline text-ink hover:border-gold';
              if (picked !== null) {
                if (isOk) cls = 'bg-success-soft border-success text-success font-bold';
                else if (isPick) cls = 'bg-danger-soft border-danger text-danger font-bold';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePick(i)}
                  className={`px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1 cursor-pointer disabled:cursor-default ${cls}`}
                >
                  <span>{opt}</span>
                  {picked !== null && isOk && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {picked !== null && isPick && !isOk && <XCircle className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
          {picked !== null && picked !== riddle.answerIdx && (
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="text-xs font-bold text-accent hover:underline cursor-pointer"
            >
              حاول مرة أخرى!
            </button>
          )}
        </div>
      )}
    </div>
  );
}
