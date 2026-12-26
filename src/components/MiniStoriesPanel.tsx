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
  stage: 'lower' | 'upper' | 'prep';
  term: 'term2' | 'term1';
  body: string;
  moral: string;
  preparationTip: string;
  questions: [StoryQuestion, StoryQuestion];
}

const TERM2_PREP_STORIES: MiniStory[] = [
  // ==================== LOWER PRIMARY (Grades 1-3) Term 2 Prep ====================
  {
    id: 'spring_seed',
    title: 'بذرة النبتة الصغيرة في الربيع',
    stage: 'lower',
    term: 'term2',
    body: 'في أول أيام فصل الربيع، وضعت مريم بذرة صغيرة في أصيص فخاري ممتلئ بالتربة وراحت تسقيها بالماء كل صباح تحت ضوء الشمس الدافئ. وبعد أيام قليلة، ظهرت ورقة خضراء صغيرة تبتسم للسماء. تعلمت مريم أن الصبر ورعاية الزرع يصنعان حياة جديدة.',
    moral: 'الاهتمام بالزرع والبيئة يملأ حياتنا بهجة ونماء.',
    preparationTip: 'فكرة للترم الثاني: استعد لمادة «اكتشف» بمراقبة نمو النباتات في منزلك وتسجيل ملاحظاتك يومياً.',
    questions: [
      {
        prompt: 'متى وضعت مريم البذرة في التربة؟',
        options: ['في فصل الشتاء البارد', 'في أول أيام فصل الربيع', 'في منتصف الليل', 'في فصل الصيف الحار'],
        correctIdx: 1,
      },
      {
        prompt: 'ماذا تحتاج البذرة لتنمو وتصبح نبتة جميلة؟',
        options: ['الماء والتربة والشمس', 'الظلام والبرد الشديد', 'الألعاب البلاستيكية', 'الصمت التام'],
        correctIdx: 0,
      },
    ],
  },
  {
    id: 'water_hero',
    title: 'بطل الترشيد الصغير',
    stage: 'lower',
    term: 'term2',
    body: 'لاحظ يوسف أن صنبور الحديقة يسرب بعض قطرات الماء بلا فائدة. تذكر درسه عن أهمية الماء لكل الكائنات الحية، فأحضر أدواته وأحكم إغلاق الصنبور مسروراً. قال له والده: أحسنت يا يوسف، فكل قطرة ماء تساوي حياة.',
    moral: 'المحافظة على الماء واجب وطني وأخلاقي.',
    preparationTip: 'فكرة للترم الثاني: ابدأ بتطبيق قواعد ترشيد استهلاك الكهرباء والماء في بيتك استعداداً لمواضيع البيئة.',
    questions: [
      {
        prompt: 'ماذا لاحظ يوسف في حديقة البيت؟',
        options: ['وجود عصفور جميل', 'صنبور ماء يسرب قطرات', 'لعبة ضائعة', 'أزهار ذابلة'],
        correctIdx: 1,
      },
      {
        prompt: 'ما العبرة المستفادة من تصرف يوسف؟',
        options: ['إهدار الماء', 'الحفاظ على كل قطرة ماء', 'ترك الصنبور مفتوحاً', 'عدم الاهتمام'],
        correctIdx: 1,
      },
    ],
  },

  // ==================== UPPER PRIMARY (Grades 4-6) Term 2 Prep ====================
  {
    id: 'ecosystem_balance',
    title: 'أسرار النظام البيئي المتوازن',
    stage: 'upper',
    term: 'term2',
    body: 'في رحلة مدرسية إلى محمية طبيعية في درس العلوم للترم الثاني، شاهد التلاميذ كيف تعتمد الكائنات الحية على بعضها في نظام بيئي دقيق: النباتات تصنع غذاءها بنفسها، والحيوانات العاشبة تتغذى عليها، ثم تأتي الحيوانات المفترسة ليظل التوازن البيئي محفوظاً بلا خلل.',
    moral: 'كل كائن حي له دور أساسي في استقرار البيئة.',
    preparationTip: 'فكرة للترم الثاني: جهز نفسك لمادة العلوم بدراسة السلاسل الغذائية والأنظمة البيئية في مصر.',
    questions: [
      {
        prompt: 'ما الدور الأساسي للنباتات في النظام البيئي؟',
        options: ['صنع غذائها بنفسها وإنتاج الأكسجين', 'استهلاك الحيوانات', 'إحداث التلوث', 'إيقاف المطر'],
        correctIdx: 0,
      },
      {
        prompt: 'لماذا يحفظ النظام البيئي توازنه؟',
        options: ['بسبب اعتماد الكائنات على بعضها البعض', 'بسبب ترك المحميات', 'بسبب انقراض النباتات', 'بسبب قلة المياه'],
        correctIdx: 0,
      },
    ],
  },
  {
    id: 'solar_energy',
    title: 'رحلة الطاقة الشمسية النظيفة',
    stage: 'upper',
    term: 'term2',
    body: 'زار أحمد محطة بنبان للطاقة الشمسية بأسوان. رأى آلاف الألواح اللامعة التي تمتص ضوء الشمس وتحوله إلى طاقة كهربائية نظيفة تشير إلى مستقبل مشرق لمصر. أدرك أحمد أن الشمس ليست مصدراً للدفء فحسب، بل هي مصدر هائل للكهرباء.',
    moral: 'استغلال مصادر الطاقة المتجددة يحمي مستقبل كوكبنا.',
    preparationTip: 'فكرة للترم الثاني: ابحث عن مشروعات الطاقة المتجددة في مصر مثل طاقة الرياح والشمس.',
    questions: [
      {
        prompt: 'أين تقع محطة توليد الطاقة الشمسية المذكورة في القصة؟',
        options: ['في الإسكندرية', 'في أسوان (بنبان)', 'في مطروح', 'في بورسعيد'],
        correctIdx: 1,
      },
      {
        prompt: 'ما أهمية الطاقة الشمسية؟',
        options: ['طاقة نظيفة ومتجددة', 'تلوث الهواء', 'محدودة وغالية جداً', 'صعبة الاستخدام'],
        correctIdx: 0,
      },
    ],
  },

  // ==================== PREPARATORY (Grades 1-3 Prep) Term 2 Prep ====================
  {
    id: 'scientific_hypothesis',
    title: 'المخترع الصغير والمنهج العلمي',
    stage: 'prep',
    term: 'term2',
    body: 'أراد خالد تصميم نموذج لسيارة تعمل بالدفع الهوائي استعداداً لمعرض العلوم. بدأ بوضع «فرضية» علمية، ثم قام بتجربتها واختبار سرعتها وعدل التصميم ثلاث مرات حتى وصلت السيارة للهدف المنشود بكفاءة عالية. تعلم خالد أن التجربة والخطأ هما أساس النجاح العلمي.',
    moral: 'المنهج العلمي السليم يعتمد على الفرضية والتجربة والتحليل.',
    preparationTip: 'فكرة للترم الثاني: في مواد العلوم والرياضيات، حاول دائماً كتابة خطوات التفكير والتحليل قبل الوصول للنتيجة.',
    questions: [
      {
        prompt: 'ما أول خطوة قام بها خالد في تصميمه العلمي؟',
        options: ['بيع السيارة', 'وضع فرضية علمية وتجربتها', 'ترك المشروع', 'حفظ الكتاب دون تطبيق'],
        correctIdx: 1,
      },
      {
        prompt: 'ماذا تعني التجربة والخطأ في المنهج العلمي؟',
        options: ['الاستسلام للفشل', 'الوصول للنتيجة الصحيحة عبر مراجعة الأخطاء', 'إيقاف الأبحاث', 'تجنب العلوم'],
        correctIdx: 1,
      },
    ],
  },
  {
    id: 'history_heritage',
    title: 'حارس التراث والحضارة المصرية',
    stage: 'prep',
    term: 'term2',
    body: 'في مادة الدراسات الاجتماعية، درس رامي عن الآثار الإسلامية والقبطية والفرعونية في مصر وكيف أن تاريخنا العريق يربط الماضي بالحاضر. قرر رامي أن ينظم جولة تعريفية لأصدقائه لزيارة أحد المعالم التاريخية ليعزز وعيهم بقيمة التراث الوطني.',
    moral: 'معرفة التاريخ وتراث الوطن تعزز الانتماء وتصنع المستقبل.',
    preparationTip: 'فكرة للترم الثاني: اربط بين دروس الجغرافيا والتاريخ وبين المعالم الحقيقية لمصر من حولك.',
    questions: [
      {
        prompt: 'عن ماذا تحدث درس الدراسات الاجتماعية الذي درسه رامي؟',
        options: ['فضاء الكواكب الخارجية', 'الآثار والتاريخ العريق لمصر', 'صناعة السيارات الحديثة', 'البرمجيات المتقدمة'],
        correctIdx: 1,
      },
      {
        prompt: 'لماذا يعتبر الحفاظ على التراث مهماً؟',
        options: ['لأنه يعزز الانتماء ويصنع المستقبل', 'لأنه يضيع الوقت', 'لأنه قديم بلا فائدة', 'لأنه يمنع السفر'],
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
  const stage: 'lower' | 'upper' | 'prep' = gradeId.endsWith('m')
    ? 'prep'
    : gradeId.startsWith('grade-1') || gradeId.startsWith('grade-2') || gradeId.startsWith('grade-3')
    ? 'lower'
    : 'upper';

  const [filterStage, setFilterStage] = useState<'match' | 'all'>('match');
  const stories = useMemo(
    () => (filterStage === 'all' ? TERM2_PREP_STORIES : TERM2_PREP_STORIES.filter((s) => s.stage === stage)),
    [filterStage, stage],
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
        const msg = 'أحسنت يا بطل! أتممت قصة الاستعداد للترم الثاني (+٣ نجوم)!';
        setCelebration((prev) => ({ key: prev.key + 1, mode: 'big', message: msg }));
        speakEncouragement(msg);
      } else {
        setCelebration((prev) => ({ key: prev.key + 1, mode: 'mini', message: 'إجابة دقيقة وصحيحة!' }));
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
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                قصص الاستعداد للترم الثاني وأفكار لكل سن ({toArabicDigits(idx + 1)} / {toArabicDigits(stories.length)})
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800">
                استعداد الترم الثاني
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              قصص تربوية هادفة وأفكار مخصصة لكل مرحلة عمرية لدخول الترم الثاني بحماس وثقة.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => {
              setFilterStage('match');
              setIdx(0);
              setAnswers({});
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              filterStage === 'match' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            حسب مرحلتي
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterStage('all');
              setIdx(0);
              setAnswers({});
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              filterStage === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            كل المراحل ({toArabicDigits(TERM2_PREP_STORIES.length)})
          </button>
        </div>
      </div>

      {/* Story Card */}
      <article className="rounded-2xl bg-gradient-to-l from-teal-50/70 via-canvas to-canvas border border-teal-200/80 p-5 space-y-3.5">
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
              اسمع القصة صوتياً
            </button>
          </div>
        </div>
        <p className="text-sm sm:text-base text-ink leading-8 font-medium">{story.body}</p>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs font-bold text-amber-900 leading-relaxed">
          💡 {story.preparationTip}
        </div>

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
          القصة التالية للاستعداد
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
