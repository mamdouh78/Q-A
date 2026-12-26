import { CheckCircle2, History, RotateCcw, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCelebrationSound, playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';

interface EgyptTimelinePanelProps {
  studentId?: string | null;
}

interface TimelineEvent {
  id: string;
  era: string;
  title: string;
  order: number;
  desc: string;
}

const EVENTS: TimelineEvent[] = [
  {
    id: 'pyramids',
    era: 'نحو ٢٦٠٠ ق.م',
    title: 'بناء أهرامات الجيزة',
    order: 1,
    desc: 'شيّد المصريون القدماء أهرامات الجيزة (خوفو وخفرع ومنقرع) في عصر الدولة القديمة.',
  },
  {
    id: 'middle',
    era: 'نحو ٢٠٠٠ ق.م',
    title: 'عصر الدولة الوسطى (الرخاء الاقتصادي)',
    order: 2,
    desc: 'شهد نهضة زراعية وصناعية ومشروعات ري كبرى مثل سد اللاهون في الفيوم.',
  },
  {
    id: 'hatshepsut',
    era: 'نحو ١٤٧٣ ق.م',
    title: 'عصر الملكة حتشبسوت والدولة الحديثة',
    order: 3,
    desc: 'أرسلت بعثات تجارية إلى بلاد بونت وبنت معبد الدير البحري بالأقصر.',
  },
  {
    id: 'azhar',
    era: '٩٧٢ م',
    title: 'بناء الجامع الأزهر',
    order: 4,
    desc: 'أصبح الأزهر الشريف منارةً للعلم والدين يقصدها طلاب العلم من كل أنحاء العالم.',
  },
  {
    id: 'suez',
    era: '١٨٦٩ م',
    title: 'افتتاح قناة السويس',
    order: 5,
    desc: 'ربطت بين البحرين الأحمر والمتوسط وغيرت خريطة التجارة العالمية.',
  },
  {
    id: 'highdam',
    era: '١٩٧١ م',
    title: 'افتتاح السد العالي بأسوان',
    order: 6,
    desc: 'حمى مصر من أخطار الفيضان والجفاف ووفّر الكهرباء النظيفة للتنمية.',
  },
  {
    id: 'october',
    era: '١٩٧٣ م',
    title: 'انتصار حرب أكتوبر المجيدة',
    order: 7,
    desc: 'عبور الجيش المصري لقناة السويس واسترداد أرض سيناء الحبيبة بعزيمة المصريين.',
  },
];

export function EgyptTimelinePanel({ studentId }: EgyptTimelinePanelProps) {
  const [mode, setMode] = useState<'explore' | 'order'>('explore');
  const [shuffledIds, setShuffledIds] = useState<string[]>(() =>
    [...EVENTS].sort(() => Math.random() - 0.5).map((e) => e.id),
  );
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  const remaining = useMemo(
    () =>
      shuffledIds
        .filter((id) => !pickedIds.includes(id))
        .map((id) => EVENTS.find((e) => e.id === id)!)
        .filter(Boolean),
    [shuffledIds, pickedIds],
  );

  const completed = pickedIds.length === EVENTS.length;

  const handlePick = (ev: TimelineEvent) => {
    const expectedOrder = pickedIds.length + 1;
    if (ev.order === expectedOrder) {
      playCorrectSound();
      const next = [...pickedIds, ev.id];
      setPickedIds(next);
      setWrongFlash(null);
      if (next.length === EVENTS.length) {
        addBonusStars(8, studentId);
        playCelebrationSound();
      }
    } else {
      playWrongSound();
      setWrongFlash(ev.id);
      window.setTimeout(() => setWrongFlash(null), 650);
    }
  };

  const resetGame = () => {
    setShuffledIds([...EVENTS].sort(() => Math.random() - 0.5).map((e) => e.id));
    setPickedIds([]);
    setWrongFlash(null);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <History className="w-5 h-5 text-amber-600" aria-hidden="true" />
            الخط الزمني للتاريخ المصري
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            تعرّف على تسلسل أحداث مصر من الفراعنة حتى العصر الحديث، ثم رتّبها زمنياً بنفسك!
          </p>
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMode('explore')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'explore' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
            }`}
          >
            استعراض الخط الزمني
          </button>
          <button
            type="button"
            onClick={() => setMode('order')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              mode === 'order' ? 'bg-[#15489E] text-white' : 'text-ink-muted'
            }`}
          >
            تحدي ترتيب الأحداث
          </button>
        </div>
      </div>

      {mode === 'explore' ? (
        <div className="relative pr-6 border-r-2 border-[#15489E]/30 space-y-3.5">
          {EVENTS.map((ev) => (
            <div
              key={ev.id}
              className="relative rounded-xl border border-border-hairline bg-canvas p-4 space-y-1"
            >
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full bg-[#15489E] border-2 border-white absolute -right-[31px] top-5 shadow-xs"
              />
              <span className="inline-block text-[11px] font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                {ev.era}
              </span>
              <h3 className="font-display text-sm sm:text-base font-extrabold text-ink">{ev.title}</h3>
              <p className="text-xs text-ink-muted leading-relaxed">{ev.desc}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs sm:text-sm font-bold text-[#15489E]">
            اضغط على الأحداث بالترتيب الزمني الصحيح من <strong>الأقدم</strong> إلى{' '}
            <strong>الأحدث</strong> ({toArabicDigits(pickedIds.length)} / {toArabicDigits(EVENTS.length)})
          </p>

          {pickedIds.length > 0 && (
            <div className="space-y-1.5">
              {pickedIds.map((id, i) => {
                const ev = EVENTS.find((e) => e.id === id);
                if (!ev) return null;
                return (
                  <div
                    key={id}
                    className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-bold text-emerald-900"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                      {toArabicDigits(i + 1)}. {ev.title}
                    </span>
                    <span className="text-emerald-700">{ev.era}</span>
                  </div>
                );
              })}
            </div>
          )}

          {completed ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3">
              <Trophy className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
              <h3 className="font-display text-lg font-extrabold text-ink">
                أحسنت! رتّبت تاريخ مصر كله بنجاح (+٨ نجوم)
              </h3>
              <button
                type="button"
                onClick={resetGame}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#15489E] text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                العب مرة أخرى
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {remaining.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => handlePick(ev)}
                  className={`text-right px-4 py-3 rounded-xl border-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    wrongFlash === ev.id
                      ? 'bg-rose-50 border-rose-500 text-rose-800'
                      : 'bg-canvas border-border-hairline text-ink hover:border-[#15489E] hover:bg-[#EEF4FF]'
                  }`}
                >
                  {ev.title}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
