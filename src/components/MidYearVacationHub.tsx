import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Gamepad2,
  Languages,
  Sparkles,
  Star,
  Trophy,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import type { StudentProfile } from '../types';
import { CelebrationOverlay } from './CelebrationOverlay';
import { VacationCertificateModal } from './VacationCertificateModal';

export type VacationGameTab =
  | 'stories'
  | 'clock'
  | 'math'
  | 'dictionary'
  | 'dictation'
  | 'scramble'
  | 'board'
  | 'units'
  | 'spot'
  | 'speed'
  | 'ladder'
  | 'memory'
  | 'duel'
  | 'treasure'
  | 'mistakes'
  | 'wheel'
  | 'order'
  | 'timer'
  | 'examnight'
  | 'lab'
  | 'tables'
  | 'grammar'
  | 'smartdict'
  | 'egyptmap'
  | 'selfcheck'
  | 'habits'
  | 'sciencelab'
  | 'speedread'
  | 'flashcards'
  | 'geometry'
  | 'rewards'
  | 'timeline';

interface MidYearVacationHubProps {
  gradeId: string;
  activeStudent: StudentProfile | null;
  onOpenStudyBook: () => void;
  onOpenGame: (tab: VacationGameTab) => void;
  onOpenGamesHub: () => void;
}

type StageBucket = 'lower' | 'upper' | 'prep';

interface VacationMission {
  id: string;
  dayLabel: string;
  title: string;
  desc: string;
  reward: number;
  ctaLabel: string;
  target: 'studybook' | VacationGameTab;
}

const MISSIONS_BY_STAGE: Record<StageBucket, VacationMission[]> = {
  lower: [
    {
      id: 'l-day1',
      dayLabel: 'اليوم ١',
      title: 'قصة الربيع والبذرة الصغيرة',
      desc: 'اقرأ أو استمع لقصة من قصص الاستعداد للترم الثاني وأجب عن سؤالين فقط.',
      reward: 5,
      ctaLabel: 'افتح القصص',
      target: 'stories',
    },
    {
      id: 'l-day2',
      dayLabel: 'اليوم ٢',
      title: 'لعبة الساعة الذكية',
      desc: 'تدرّب على ضبط الساعات والدقائق (تماماً / وربع / ونصف) بسحب الكرات الملونة.',
      reward: 4,
      ctaLabel: 'افتح الساعة',
      target: 'clock',
    },
    {
      id: 'l-day3',
      dayLabel: 'اليوم ٣',
      title: 'قاموس كلمات الترم الثاني + ABC',
      desc: 'اسمع ٥ كلمات جديدة وتهجّ حروفها حرفاً بحرف بالزر الأصفر ABC.',
      reward: 5,
      ctaLabel: 'افتح القاموس',
      target: 'dictionary',
    },
    {
      id: 'l-day4',
      dayLabel: 'اليوم ٤',
      title: 'سبورة الخط والحروف',
      desc: 'حسّن خطك برسم الحروف والأرقام وحفظ لوحتك كصورة جميلة.',
      reward: 4,
      ctaLabel: 'افتح السبورة',
      target: 'board',
    },
    {
      id: 'l-day5',
      dayLabel: 'اليوم ٥',
      title: 'لعبة الحروف المبعثرة',
      desc: 'كوّن الكلمات العربية والإنجليزية بسرعة لتقوية الإملاء والذاكرة.',
      reward: 5,
      ctaLabel: 'العب الآن',
      target: 'scramble',
    },
    {
      id: 'l-day6',
      dayLabel: 'اليوم ٦',
      title: 'جولة خفيفة في كتاب ذاكرلي',
      desc: 'تصفّح أول درس من دروس الترم الثاني لتدخل الفصل وأنت مستعد.',
      reward: 6,
      ctaLabel: 'افتح ذاكرلي',
      target: 'studybook',
    },
  ],
  upper: [
    {
      id: 'u-day1',
      dayLabel: 'اليوم ١',
      title: 'تثبيت جدول الضرب الناطق',
      desc: 'راجع الجداول التي تحتاج تركيزاً بسرعة وثقة قبل انطلاق الترم الثاني.',
      reward: 5,
      ctaLabel: 'جدول الضرب',
      target: 'math',
    },
    {
      id: 'u-day2',
      dayLabel: 'اليوم ٢',
      title: 'قصة الطاقة والنظام البيئي',
      desc: 'اقرأ قصص العلوم للترم الثاني وحل أسئلة الفهم والاستيعاب.',
      reward: 5,
      ctaLabel: 'افتح القصص',
      target: 'stories',
    },
    {
      id: 'u-day3',
      dayLabel: 'اليوم ٣',
      title: 'قاموس مصطلحات الترم الثاني',
      desc: 'احفظ ٦ كلمات جديدة من دروس الإنجليزي واختبر نفسك في الاختبار السريع.',
      reward: 5,
      ctaLabel: 'افتح القاموس',
      target: 'dictionary',
    },
    {
      id: 'u-day4',
      dayLabel: 'اليوم ٤',
      title: 'لعبة محوّل الوحدات',
      desc: 'أتقن التحويل بين المتر والكيلومتر والجرام والكيلوجرام والوقت.',
      reward: 4,
      ctaLabel: 'محوّل الوحدات',
      target: 'units',
    },
    {
      id: 'u-day5',
      dayLabel: 'اليوم ٥',
      title: 'المصحّح الصغير (اكتشف الخطأ)',
      desc: 'اقرأ الجملة بعناية واكتشف الكلمة الخطأ وصحّحها لتدريب التركيز.',
      reward: 5,
      ctaLabel: 'ابدأ اللعب',
      target: 'spot',
    },
    {
      id: 'u-day6',
      dayLabel: 'اليوم ٦',
      title: 'مراجعة أول ملخص في ذاكرلي',
      desc: 'استعد لأول وحدة في الترم الثاني من كتاب ذاكرلي المنظم.',
      reward: 6,
      ctaLabel: 'افتح ذاكرلي',
      target: 'studybook',
    },
  ],
  prep: [
    {
      id: 'p-day1',
      dayLabel: 'اليوم ١',
      title: 'قصة المنهج العلمي والتراث',
      desc: 'نمّ مهارة القراءة المتحررة والفهم الاستنتاجي قبل الترم الثاني.',
      reward: 5,
      ctaLabel: 'افتح القصص',
      target: 'stories',
    },
    {
      id: 'p-day2',
      dayLabel: 'اليوم ٢',
      title: 'مفردات الترم الثاني + اختبار سريع',
      desc: 'أتقن مصطلحات العلوم والتكنولوجيا بالقاموس الناطق واجتز الاختبار.',
      reward: 6,
      ctaLabel: 'افتح القاموس',
      target: 'dictionary',
    },
    {
      id: 'p-day3',
      dayLabel: 'اليوم ٣',
      title: 'مراجعة كراسة الأخطاء',
      desc: 'راجع أي أسئلة أخطأت فيها بالترم الأول لتقفل نقاط الضعف تماماً.',
      reward: 5,
      ctaLabel: 'كراسة الأخطاء',
      target: 'mistakes',
    },
    {
      id: 'p-day4',
      dayLabel: 'اليوم ٤',
      title: 'تحدّي السرعة (ضد الوقت)',
      desc: 'اختبر سرعة بديهتك في الإجابة الدقيقة مع الحفاظ على التركيز.',
      reward: 5,
      ctaLabel: 'تحدي السرعة',
      target: 'speed',
    },
    {
      id: 'p-day5',
      dayLabel: 'اليوم ٥',
      title: 'سلّم المعرفة',
      desc: 'اصعد درجات التفوق بالإجابة المتدرجة من السهل إلى المتقدم.',
      reward: 5,
      ctaLabel: 'سلّم المعرفة',
      target: 'ladder',
    },
    {
      id: 'p-day6',
      dayLabel: 'اليوم ٦',
      title: 'نظرة مبكرة على دروس الترم الثاني',
      desc: 'تصفح ملخصات بداية الترم الثاني في كتاب ذاكرلي بهدوء ومن دون ضغط.',
      reward: 6,
      ctaLabel: 'افتح ذاكرلي',
      target: 'studybook',
    },
  ],
};

function inferBucket(gradeId: string): StageBucket {
  if (gradeId.endsWith('m')) return 'prep';
  if (gradeId === 'grade-1p' || gradeId === 'grade-2p' || gradeId === 'grade-3p') return 'lower';
  return 'upper';
}

const BUCKET_META: Record<StageBucket, { label: string; tip: string }> = {
  lower: { label: 'خطة ١–٣ ابتدائي', tip: '١٠–١٥ دقيقة يومياً: قراءة ممتعة، ساعة، وحروف إنجليزي.' },
  upper: { label: 'خطة ٤–٦ ابتدائي', tip: '١٥ دقيقة يومياً: جدول ضرب، وحدات، ومصطلحات الترم الثاني.' },
  prep: { label: 'خطة ١–٣ إعدادي', tip: '٢٠ دقيقة يومياً: سد فجوات الترم الأول + تمهيد الترم الثاني.' },
};

export function MidYearVacationHub({
  gradeId,
  activeStudent,
  onOpenStudyBook,
  onOpenGame,
  onOpenGamesHub,
}: MidYearVacationHubProps) {
  const [bucket, setBucket] = useState<StageBucket>(() => inferBucket(gradeId));
  const storageKey = `alidrisi_vacation_v2_${activeStudent?.id || 'guest'}`;

  useEffect(() => {
    setBucket(inferBucket(gradeId));
  }, [gradeId]);

  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setCompletedIds(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
    } catch {
      setCompletedIds([]);
    }
  }, [storageKey]);

  const [celKey, setCelKey] = useState(0);
  const [celMsg, setCelMsg] = useState('');
  const [certOpen, setCertOpen] = useState(false);

  const missions = useMemo(() => MISSIONS_BY_STAGE[bucket], [bucket]);
  const doneCount = missions.filter((m) => completedIds.includes(m.id)).length;
  const pct = Math.round((doneCount / missions.length) * 100);
  const earnedStars = missions
    .filter((m) => completedIds.includes(m.id))
    .reduce((sum, m) => sum + m.reward, 0);

  const handleCompleteMission = (mission: VacationMission) => {
    if (completedIds.includes(mission.id)) return;
    const next = [...completedIds, mission.id];
    setCompletedIds(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    addBonusStars(mission.reward, activeStudent?.id);
    const allDone = missions.every((m) => next.includes(m.id));
    if (allDone) {
      playCelebrationSound(true);
      setCelMsg('مبروك! أنهيت جميع مهام إجازة نصف العام واستعددت للترم الثاني بنجاح!');
    } else {
      playCorrectSound();
      setCelMsg(`أحسنت يا بطل! أتممت «${mission.title}» (+${toArabicDigits(mission.reward)} نجوم)!`);
    }
    setCelKey((k) => k + 1);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
      <CelebrationOverlay triggerKey={celKey} mode="big" message={celMsg} />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-hairline">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Calendar className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
                خطة إجازة نصف العام {ACADEMIC_YEAR}
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                بدون ضغط · ١٥ د يومياً
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">{BUCKET_META[bucket].tip}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-xl border border-border-hairline self-start md:self-auto">
          {(['lower', 'upper', 'prep'] as StageBucket[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBucket(b)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                bucket === b ? 'bg-[#15489E] text-white shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {BUCKET_META[b].label}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-ink-muted">
            تقدّمك في خطة الإجازة: {toArabicDigits(doneCount)} من {toArabicDigits(missions.length)} مهام
          </span>
          <span className="text-amber-700 tabular-nums">{toArabicDigits(pct)}٪</span>
        </div>
        <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-amber-500 to-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* All Done Celebration Strip */}
      {doneCount === missions.length && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-emerald-900">
            <Trophy className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-display text-sm font-extrabold">
                رائع {activeStudent ? `يا ${activeStudent.name.split(/\s+/)[0]}` : 'يا بطل'}! أنهيت خطة الإجازة بالكامل
              </p>
              <p className="text-xs text-emerald-800">أنت الآن جاهز تماماً لانطلاقة قوية في الترم الثاني.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenStudyBook}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
          >
            ابدأ الترم الثاني
          </button>
        </div>
      )}

      {/* 6 Day Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {missions.map((m) => {
          const isDone = completedIds.includes(m.id);
          return (
            <div
              key={m.id}
              className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                isDone
                  ? 'bg-emerald-50/60 border-emerald-200'
                  : 'bg-canvas border-border-hairline hover:border-amber-300'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#15489E] bg-[#EEF4FF] px-2 py-0.5 rounded-md">
                    {m.dayLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-700">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    +{toArabicDigits(m.reward)}
                  </span>
                </div>
                <h3 className="font-display text-sm font-extrabold text-ink">{m.title}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{m.desc}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border-hairline/70">
                <button
                  type="button"
                  onClick={() => {
                    if (m.target === 'studybook') onOpenStudyBook();
                    else onOpenGame(m.target);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#15489E] text-white text-xs font-bold hover:opacity-90 cursor-pointer"
                >
                  {m.ctaLabel}
                </button>
                <button
                  type="button"
                  onClick={() => handleCompleteMission(m)}
                  disabled={isDone}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    isDone
                      ? 'bg-emerald-600 text-white cursor-default'
                      : 'bg-surface border border-border-hairline text-ink hover:border-emerald-400 hover:text-emerald-700 cursor-pointer'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {isDone ? 'مكتملة' : 'تمت؟'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Shortcut Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-border-hairline">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenGame('clock')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold hover:bg-sky-100 cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            الساعة الذكية
          </button>
          <button
            type="button"
            onClick={() => onOpenGame('dictionary')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
          >
            <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            القاموس الناطق ABC
          </button>
          <button
            type="button"
            onClick={() => onOpenGame('stories')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold hover:bg-teal-100 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            قصص الترم الثاني
          </button>
          <button
            type="button"
            onClick={() => onOpenGame('tables')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            جدول الضرب (٦٠ ث)
          </button>
          <button
            type="button"
            onClick={() => onOpenGame('grammar')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs font-bold hover:bg-blue-100 cursor-pointer"
          >
            القواعد والجرامر
          </button>
          <button
            type="button"
            onClick={() => onOpenGame('egyptmap')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
          >
            خريطة مصر
          </button>
          <button
            type="button"
            onClick={onOpenGamesHub}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
            كل الألعاب (٣٢)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setCertOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-l from-amber-500 to-orange-500 text-white text-xs font-extrabold hover:opacity-95 shadow-xs cursor-pointer"
        >
          <Award className="w-4 h-4" aria-hidden="true" />
          شهادة إنجاز الإجازة
        </button>
      </div>

      <VacationCertificateModal
        open={certOpen}
        onClose={() => setCertOpen(false)}
        defaultStudentName={activeStudent?.name || 'بطل الإدريسي'}
        gradeName={BUCKET_META[bucket].label.replace('خطة ', '')}
        completedMissions={doneCount}
        totalMissions={missions.length}
        earnedStars={earnedStars}
      />
    </section>
  );
}
