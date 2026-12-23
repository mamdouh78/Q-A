import { ArrowLeft, BookOpen, CheckCircle2, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { speakSmart, stopAllSpeech } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

interface StoryQuestion {
  prompt: string;
  options: string[];
  correctIdx: number;
}

interface MiniStory {
  id: string;
  title: string;
  level: 'primary' | 'prep';
  body: string;
  moral: string;
  questions: [StoryQuestion, StoryQuestion];
}

const MINI_STORIES: MiniStory[] = [
  {
    id: 'ant',
    title: 'النملة النشيطة والشتاء',
    level: 'primary',
    body: 'في فصل الصيف الجميل، كانت النملة الصغيرة تجمع حبات القمح كل يوم وتضعها في بيتها. سألها الصرصور: لماذا تتعبين الآن؟ فقالت له: أستعد لأيام الشتاء الباردة حتى لا أجوع. وعندما جاء الشتاء نزل المطر، فعاشت النملة سعيدة وآمنة.',
    moral: 'الاستعداد والمذاكرة مبكراً يجلبان الراحة والنجاح.',
    questions: [
      {
        prompt: 'ماذا كانت تجمع النملة في فصل الصيف؟',
        options: ['أوراق الشجر', 'حبات القمح', 'قطع الحجارة', 'الزهور الحمراء'],
        correctIdx: 1,
      },
      {
        prompt: 'ما الفكرة الرئيسية في القصة؟',
        options: ['النوم طوال اليوم', 'الاجتهاد والاستعداد المبكر', 'الخوف من المطر', 'ترك الأصدقاء'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'tree',
    title: 'شجرة التوت في القرية',
    level: 'primary',
    body: 'زرع الجد شجرة توت كبيرة أمام المنزل منذ زمن بعيد. في كل صباح كانت العصافير تغرد فوق أغصانها، ويجلس الأطفال في ظلها الوارف يقرأون القصص الجميلة. أدرك عمر أن الزرع الطيب ينفع الناس والطيور معاً.',
    moral: 'غرس الخير ينفعنا وينفع غيرنا طويلاً.',
    questions: [
      {
        prompt: 'أين كان الأطفال يقرأون القصص؟',
        options: ['داخل السوق', 'في ظل شجرة التوت', 'فوق سطح المنزل', 'في الشارع المزدحم'],
        correctIdx: 1,
      },
      {
        prompt: 'مضاد كلمة «الوارف» أو معناها القريب هو:',
        options: ['الممتد الظليل', 'الضيق جداً', 'الحار الجاف', 'البعيد'],
        correctIdx: 0,
      },
    ],
  },
  {
    id: 'library',
    title: 'سر الرف العلوي',
    level: 'primary',
    body: 'دخلت سلمى مكتبة المدرسة تبحث عن كتاب عن الفضاء والكواكب. ساعدتها أمينة المكتبة وأحضرت لها كتاباً مليئاً بالصور الملوّنة. قرأت سلمى عن الشمس والأرض والقمر، ثم وعدت أن تحافظ على نظافة الكتاب وتعيده في موعده.',
    moral: 'القراءة تفتح لنا أبواب المعرفة واحترام الكتب واجب.',
    questions: [
      {
        prompt: 'عن أي موضوع كانت سلمى تبحث في المكتبة؟',
        options: ['الطبخ', 'الفضاء والكواكب', 'كرة القدم', 'الخياطة'],
        correctIdx: 1,
      },
      {
        prompt: 'كيف نعامل كتب المكتبة كما وعدت سلمى؟',
        options: ['نرسم عليها', 'نحافظ عليها ونعيدها في موعدها', 'نتركها في المطر', 'نمزّق صورها'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'nile',
    title: 'قطرة ماء على ضفة النيل',
    level: 'primary',
    body: 'وقف كريم مع والده على ضفة نهر النيل يشاهدان المراكب البيضاء. قال الأب: هذا النهر العظيم يسقي الزرع ويمنح مصر الحياة. فرد كريم قائلاً: لن أترك الصنبور مفتوحاً أبداً حتى نحافظ على كل قطرة ماء.',
    moral: 'ترشيد استهلاك الماء مسؤولية كل إنسان.',
    questions: [
      {
        prompt: 'ماذا كان كريم يرى على نهر النيل؟',
        options: ['القطارات السريعة', 'المراكب البيضاء', 'الجبال الثلجية', 'الطائرات'],
        correctIdx: 1,
      },
      {
        prompt: 'ماذا قرر كريم في نهاية القصة؟',
        options: ['السباحة ليلاً', 'المحافظة على كل قطرة ماء', 'قطف الأزهار', 'رمي الورق في النهر'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'inventor',
    title: 'المخترع الصغير والبطارية',
    level: 'prep',
    body: 'كان طارق يلاحظ انقطاع الكهرباء أحياناً في المساء، ففكّر في تصميم مصباح صغير يعمل بالطاقة الشمسية. فشلت تجربته الأولى لأن السلك كان غير موصل جيداً، لكنه لم يستسلم وراجع خطواته حتى أضاء المصباح في المحاولة الثالثة وسط فرحة أسرته.',
    moral: 'المحاولة المستمرة وتحليل الخطأ طريق الابتكار.',
    questions: [
      {
        prompt: 'لماذا فشلت تجربة طارق في المرة الأولى؟',
        options: ['لعدم وجود شمس أبداً', 'لأن السلك كان غير موصل جيداً', 'لأنه نام مبكراً', 'لأن المصباح ضاع'],
        correctIdx: 1,
      },
      {
        prompt: 'ما الصفة التي ساعدت طارق على النجاح في المحاولة الثالثة؟',
        options: ['العجلة', 'الإصرار ومراجعة الخطأ', 'التكاسل', 'التوقف عن القراءة'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'compass',
    title: 'رحالة المعرفة والبوصلة',
    level: 'prep',
    body: 'قرأ يوسف في درس الدراسات عن استخدام العلماء العرب قديماً للبوصلة والإسطرلاب في تحديد الاتجاهات أثناء السفر في البحار والصحاري. تعجّب كيف ساهمت المعرفة العلمية في ربط الشعوب وتسهيل التجارة والرحلات الطويلة عبر القارات.',
    moral: 'العلم يربط الشعوب ويسهّل حياة البشرية.',
    questions: [
      {
        prompt: 'ما الأداة التي استخدمت قديماً لتحديد الاتجاهات؟',
        options: ['البوصلة والإسطرلاب', 'الميكروسكوب', 'التلسكوب الحديث', 'الميزان'],
        correctIdx: 0,
      },
      {
        prompt: 'كيف أثّرت المعرفة العلمية في السفر قديماً؟',
        options: ['منعت التجارة', 'سهّلت التجارة والرحلات وربطت الشعوب', 'زادت الضياع في البحار', 'أغلقت الطرق'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'clean',
    title: 'مبادرة تجميل الحي',
    level: 'prep',
    body: 'تعاون تلاميذ الصف مع الجيران لتنظيف حديقة الحي وزراعة شتلات جديدة. وزّعوا الأدوار بينهم: فريق للكنس، وفريق للري، وفريق لوضع لافتات توعية. خلال ساعتين تحوّل المكان إلى متنزه نظيف يبعث البهجة في نفوس الجميع.',
    moral: 'العمل الجماعي يحوّل الأفكار البسيطة إلى إنجاز عظيم.',
    questions: [
      {
        prompt: 'كم استغرق تحويل الحديقة إلى متنزه نظيف؟',
        options: ['أسبوع كامل', 'ساعتان', 'يوم كامل', 'شهر'],
        correctIdx: 1,
      },
      {
        prompt: 'ما السر وراء سرعة إنجاز المهمة؟',
        options: ['الانتظار', 'توزيع الأدوار والتعاون الجماعي', 'العمل الفردي فقط', 'إغلاق الحديقة'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'time',
    title: 'خطة الساعات الذهبية',
    level: 'prep',
    body: 'كانت ندى تشعر بالضغط قبل الامتحانات رغم أنها تذاكر ساعات طويلة. اقترح عليها معلمها تقسيم وقتها إلى جلسات قصيرة مدتها ٢٥ دقيقة يليها استراحة خفيفة، مع البدء بالمادة الأصعب أولاً. وبعد أسبوع لاحظت تحسناً واضحاً في فهمها وثقتها.',
    moral: 'تنظيم الوقت أهم من طول ساعات المذاكرة.',
    questions: [
      {
        prompt: 'ما النصيحة التي قدّمها المعلم لندى؟',
        options: ['السهر حتى الفجر', 'تقسيم الوقت لجلسات قصيرة والبدء بالأصعب', 'ترك الاستراحات تماماً', 'مذاكرة مادة واحدة فقط'],
        correctIdx: 1,
      },
      {
        prompt: 'ماذا لاحظت ندى بعد أسبوع من تطبيق الخطة؟',
        options: ['تحسّناً في الفهم والثقة', 'مللاً أكبر', 'نسيان الدروس', 'ضيق الوقت أكثر'],
        correctIdx: 0,
      },
    ],
  },
];

export function MiniStoriesPanel({
  gradeId,
  studentId,
}: {
  gradeId: string;
  studentId?: string | null;
}) {
  const level: 'primary' | 'prep' = gradeId.endsWith('m') ? 'prep' : 'primary';
  const [filter, setFilter] = useState<'level' | 'all'>('level');
  const stories = useMemo(
    () => (filter === 'all' ? MINI_STORIES : MINI_STORIES.filter((s) => s.level === level)),
    [filter, level],
  );
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [rewardedIds, setRewardedIds] = useState<string[]>([]);
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const story = stories[idx] || stories[0];

  const handlePick = (qIdx: number, optIdx: number) => {
    if (answers[qIdx] !== undefined) return;
    const nextAnswers = { ...answers, [qIdx]: optIdx };
    setAnswers(nextAnswers);
    const isOk = optIdx === story.questions[qIdx].correctIdx;
    if (isOk) {
      playCorrectSound();
      const bothAnswered = nextAnswers[0] !== undefined && nextAnswers[1] !== undefined;
      const bothOk =
        bothAnswered &&
        nextAnswers[0] === story.questions[0].correctIdx &&
        nextAnswers[1] === story.questions[1].correctIdx;

      if (bothOk && !rewardedIds.includes(story.id)) {
        setRewardedIds((prev) => [...prev, story.id]);
        addBonusStars(3, studentId);
        playCelebrationSound(true);
        const msg = 'رائع يا بطل! فهمت القصة بالكامل (+٣ نجوم)!';
        setCelebration((prev) => ({ key: prev.key + 1, mode: 'big', message: msg }));
        speakEncouragement(msg);
      } else {
        setCelebration((prev) => ({ key: prev.key + 1, mode: 'mini', message: 'أحسنت! إجابة دقيقة!' }));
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
          <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              قصص قصيرة مع أسئلة فهم (اقرأ واستمع)
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              قصة {toArabicDigits(idx + 1)} من {toArabicDigits(stories.length)} · تقوّي القراءة والفهم السريع
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => {
              setFilter('level');
              setIdx(0);
              setAnswers({});
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              filter === 'level' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            لمرحلتي
          </button>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setIdx(0);
              setAnswers({});
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              filter === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            كل القصص ({toArabicDigits(MINI_STORIES.length)})
          </button>
        </div>
      </div>

      {/* Story Card */}
      <article className="rounded-2xl bg-gradient-to-l from-teal-50/70 via-canvas to-canvas border border-teal-200/80 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-ink">
            {story.title}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => speakSmart(`${story.title}. ${story.body}`, { lang: 'ar', rate: 0.9 })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold hover:opacity-90 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              اسمع القصة
            </button>
            <button
              type="button"
              onClick={() => speakSmart(`${story.title}. ${story.body}`, { lang: 'ar', rate: 0.72 })}
              className="px-3 py-1.5 rounded-xl bg-white border border-teal-200 text-teal-800 text-xs font-bold hover:bg-teal-50 cursor-pointer"
            >
              ببطء
            </button>
          </div>
        </div>
        <p className="text-sm sm:text-base text-ink leading-8 font-medium">{story.body}</p>
        <p className="text-xs font-bold text-teal-800 pt-2 border-t border-teal-200/60">
          الدرس المستفاد: {story.moral}
        </p>
      </article>

      {/* Comprehension Questions */}
      <div className="space-y-4">
        {story.questions.map((q, qIdx) => {
          const picked = answers[qIdx];
          return (
            <div key={`${story.id}-q${qIdx}`} className="rounded-xl border border-border-hairline p-4 space-y-3">
              <p className="text-sm font-bold text-ink">
                {toArabicDigits(qIdx + 1)}) {q.prompt}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isOk = optIdx === q.correctIdx;
                  const isPick = picked === optIdx;
                  let cls = 'bg-canvas border-border-hairline text-ink hover:border-teal-500';
                  if (picked !== undefined) {
                    if (isOk) cls = 'bg-success-soft border-success text-success font-bold';
                    else if (isPick) cls = 'bg-danger-soft border-danger text-danger font-bold';
                    else cls = 'bg-canvas border-border-hairline opacity-50';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={picked !== undefined}
                      onClick={() => handlePick(qIdx, optIdx)}
                      className={`px-3.5 py-2.5 rounded-xl border text-right text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                    >
                      <span>{opt}</span>
                      {picked !== undefined && isOk && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {picked !== undefined && isPick && !isOk && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            setIdx((i) => (i + 1) % stories.length);
            setAnswers({});
          }}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#15489E] text-white text-sm font-bold hover:opacity-90 cursor-pointer"
        >
          القصة التالية
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
