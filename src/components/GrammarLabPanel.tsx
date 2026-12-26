import { BookOpenCheck, CheckCircle2, Sparkles, Volume2, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { addBonusStars } from '../lib/starBank';
import { speakText } from './InteractiveExamLab';

interface GrammarLabPanelProps {
  gradeId: string;
  studentId?: string | null;
}

type StageBucket = 'lower' | 'upper' | 'prep';
type LangFilter = 'all' | 'ar' | 'en';
type TermFilter = 'all' | 'term1' | 'term2';

interface GrammarCard {
  id: string;
  lang: 'ar' | 'en';
  stage: StageBucket;
  term: 'term1' | 'term2';
  title: string;
  rule: string;
  example: string;
  analysis: string;
  question: string;
  options: string[];
  answerIndex: number;
  tip: string;
}

const GRAMMAR_CARDS: GrammarCard[] = [
  // Lower Primary
  {
    id: 'ar-l-1',
    lang: 'ar',
    stage: 'lower',
    term: 'term1',
    title: 'أقسام الكلمة',
    rule: 'الكلمة ثلاثة أنواع: اسم (يدل على إنسان/حيوان/نبات/جماد)، فعل (حدث في زمن)، وحرف (لا يُفهم إلا مع غيره).',
    example: 'ذهبَ الولدُ إلى المدرسةِ.',
    analysis: 'ذهبَ: فعل · الولدُ: اسم · إلى: حرف جر.',
    question: 'ما نوع كلمة «القطة» في: شربتِ القطةُ اللبنَ؟',
    options: ['اسم', 'فعل', 'حرف', 'ضمير'],
    answerIndex: 0,
    tip: 'الكلمة التي تقبل (ال) في أولها هي اسم دائماً.',
  },
  {
    id: 'ar-l-2',
    lang: 'ar',
    stage: 'lower',
    term: 'term1',
    title: 'أسماء الإشارة للقريب',
    rule: 'نستخدم (هذا) للمفرد المذكر، و(هذه) للمفردة المؤنثة وللجمع غير العاقل.',
    example: 'هذه كتبٌ مفيدةٌ.',
    analysis: '«كتب» جمع غير عاقل فنستخدم معه «هذه».',
    question: 'اختر اسم الإشارة المناسب: «....... أشجارٌ عاليةٌ.»',
    options: ['هذا', 'هذه', 'هذان', 'هؤلاء'],
    answerIndex: 1,
    tip: 'الجمع غير العاقل (أقلام، أشجار، كتب) يُعامل معاملة المفردة المؤنثة.',
  },
  {
    id: 'ar-l-3',
    lang: 'ar',
    stage: 'lower',
    term: 'term2',
    title: 'ضمائر المتكلم والمخاطب',
    rule: 'للمتكلم: (أنا) للمفرد و(نحن) للمثنى والجمع. وللمخاطب: (أنتَ) للمذكر و(أنتِ) للمؤنث.',
    example: 'نحن نحبُّ القراءةَ.',
    analysis: 'نحنُ: ضمير متكلم للجمع، وجاء بعده فعل يبدأ بالنون.',
    question: 'اختر الضمير المناسب: «....... تلميذةٌ مجتهدةٌ.»',
    options: ['أنتَ', 'أنتِ', 'هو', 'نحن'],
    answerIndex: 1,
    tip: 'نضع كسرة تحت التاء في (أنتِ) للمؤنث ولا نكتب ياءً!',
  },
  {
    id: 'en-l-1',
    lang: 'en',
    stage: 'lower',
    term: 'term1',
    title: 'a / an Articles',
    rule: 'Use (an) before a singular noun starting with a vowel sound (a, e, i, o, u), and (a) before consonants.',
    example: 'I ate an apple and a banana.',
    analysis: 'apple starts with vowel (a) → an · banana starts with (b) → a.',
    question: 'Choose the correct article: "She has ....... orange."',
    options: ['a', 'an', 'are', 'is'],
    answerIndex: 1,
    tip: 'Look at the first sound of the word right after the blank.',
  },
  {
    id: 'en-l-2',
    lang: 'en',
    stage: 'lower',
    term: 'term2',
    title: 'Verb to Be (am / is / are)',
    rule: 'Use (am) with I, (is) with he/she/it, and (are) with we/you/they.',
    example: 'They are happy students.',
    analysis: 'Subject is (They) → plural → are.',
    question: 'Choose the right word: "My cat ....... sleeping now."',
    options: ['am', 'is', 'are', 'do'],
    answerIndex: 1,
    tip: '"My cat" = it (singular) → always takes "is".',
  },

  // Upper Primary
  {
    id: 'ar-u-1',
    lang: 'ar',
    stage: 'upper',
    term: 'term1',
    title: 'المبتدأ والخبر',
    rule: 'الجملة الاسمية تبدأ بمبتدأ مرفوع ويتمم معناها خبر مرفوع (بالضمة للمفرد وجمع التكسير والمؤنث السالم).',
    example: 'العلمُ نورٌ ساطعٌ.',
    analysis: 'العلمُ: مبتدأ مرفوع بالضمة · نورٌ: خبر مرفوع بالضمة.',
    question: 'ما إعراب كلمة «مجتهدون» في: الطلابُ مجتهدون؟',
    options: ['خبر مرفوع بالضمة', 'خبر مرفوع بالواو', 'فاعل مرفوع بالواو', 'مفعول به'],
    answerIndex: 1,
    tip: 'جمع المذكر السالم يُرفع بالواو (مجتهدون، مهندسون).',
  },
  {
    id: 'ar-u-2',
    lang: 'ar',
    stage: 'upper',
    term: 'term1',
    title: 'الفاعل والمفعول به',
    rule: 'الفاعل مرفوع وهو من قام بالفعل، والمفعول به منصوب وهو من وقع عليه الفعل.',
    example: 'قرأَ الطالبُ القصةَ.',
    analysis: 'الطالبُ: فاعل مرفوع · القصةَ: مفعول به منصوب بالفتحة.',
    question: 'في جملة «كتبَ التلميذان الدرسَ»، علامة رفع الفاعل هي:',
    options: ['الضمة', 'الفتحة', 'الألف', 'الواو'],
    answerIndex: 2,
    tip: 'المثنى (التلميذان) يُرفع بالألف ويُنصب ويُجر بالياء.',
  },
  {
    id: 'ar-u-3',
    lang: 'ar',
    stage: 'upper',
    term: 'term2',
    title: 'المضاف إليه',
    rule: 'المضاف إليه اسم معرفة غالباً يأتي ليحدد الاسم النكرة قبله، ويكون مجروراً دائماً.',
    example: 'بابُ الفصلِ مفتوحٌ.',
    analysis: 'بابُ: نكرة (مضاف) · الفصلِ: معرفة (مضاف إليه مجرور بالكسرة).',
    question: 'ما إعراب كلمة «المدرسةِ» في: فناءُ المدرسةِ واسعٌ؟',
    options: ['خبر مرفوع', 'فاعل مرفوع', 'مضاف إليه مجرور', 'مفعول به منصوب'],
    answerIndex: 2,
    tip: 'نكرة + معرفة = مضاف إليه مجرور غالباً.',
  },
  {
    id: 'en-u-1',
    lang: 'en',
    stage: 'upper',
    term: 'term1',
    title: 'Present Simple Tense',
    rule: 'Used for habits and facts. Add (-s / -es) to the verb with he, she, and it.',
    example: 'He plays football every Friday.',
    analysis: 'Subject is (He) + habit (every Friday) → play + s = plays.',
    question: 'Choose the correct verb: "Mona ....... to school by bus every day."',
    options: ['go', 'goes', 'going', 'went'],
    answerIndex: 1,
    tip: 'With verbs ending in -o, -ch, -sh, -ss, -x add (-es).',
  },
  {
    id: 'en-u-2',
    lang: 'en',
    stage: 'upper',
    term: 'term2',
    title: 'Past Simple Tense',
    rule: 'Used for finished actions in the past (yesterday, last week, ago). Use did/didn’t + base verb for questions and negatives.',
    example: 'We didn’t visit the zoo yesterday.',
    analysis: 'After (didn’t), always return the verb to its base form (visit).',
    question: 'Complete: "Did you ....... your homework last night?"',
    options: ['did', 'do', 'does', 'doing'],
    answerIndex: 1,
    tip: 'Did / didn’t steals the past tense → the main verb stays base!',
  },

  // Prep
  {
    id: 'ar-p-1',
    lang: 'ar',
    stage: 'prep',
    term: 'term1',
    title: 'كان وأخواتها',
    rule: 'أفعال ناسخة تدخل على الجملة الاسمية: ترفع المبتدأ (اسمها) وتنصب الخبر (خبرها).',
    example: 'أصبحَ الجوُّ معتدلاً.',
    analysis: 'الجوُّ: اسم أصبح مرفوع بالضمة · معتدلاً: خبر أصبح منصوب بالفتحة.',
    question: 'اختر الصواب: «ظلَّ المصريون ....... بوطنهم.»',
    options: ['مخلصون', 'مخلصين', 'مخلصان', 'مخلصٌ'],
    answerIndex: 1,
    tip: 'خبر (كان وأخواتها) منصوب دائماً، وجمع المذكر يُنصب بالياء.',
  },
  {
    id: 'ar-p-2',
    lang: 'ar',
    stage: 'prep',
    term: 'term1',
    title: 'إنّ وأخواتها',
    rule: 'حروف ناسخة عكس كان: تنصب المبتدأ (اسمها) وترفع الخبر (خبرها).',
    example: 'إنَّ العلمَ طريقُ التقدمِ.',
    analysis: 'العلمَ: اسم إنَّ منصوب بالفتحة · طريقُ: خبر إنَّ مرفوع بالضمة.',
    question: 'ما إعراب «متفوقون» في: ليتَ الطلابَ متفوقون؟',
    options: ['اسم ليت منصوب', 'خبر ليت مرفوع بالواو', 'خبر ليت منصوب بالياء', 'نعت مرفوع'],
    answerIndex: 1,
    tip: 'احفظ القاعدة: إنَّ تنصب ثم ترفع، وكانَ ترفع ثم تنصب.',
  },
  {
    id: 'ar-p-3',
    lang: 'ar',
    stage: 'prep',
    term: 'term2',
    title: 'أسلوب الشرط (أدوات الجزم)',
    rule: 'أدوات الشرط الجازمة (إنْ، مَنْ، ما، مهما، متى، أينما) تجزم فعل الشرط وجواب الشرط معاً.',
    example: 'مَنْ يذاكرْ ينجحْ.',
    analysis: 'يذاكرْ: فعل الشرط مجزوم بالسكون · ينجحْ: جواب الشرط مجزوم بالسكون.',
    question: 'اختر الشكل الصحيح: «إنْ ....... في الخيرِ تنلْ الأجرَ.»',
    options: ['تسعى', 'تسعَ', 'تسعون', 'سعيتُ'],
    answerIndex: 1,
    tip: 'الفعل المعتل الآخر يُجزم بحذف حرف العلة (تسعى ← تسعَ).',
  },
  {
    id: 'en-p-1',
    lang: 'en',
    stage: 'prep',
    term: 'term1',
    title: 'First Conditional (If)',
    rule: 'If + Present Simple, will + base verb. Used for real future possibilities.',
    example: 'If you study hard, you will pass the exam.',
    analysis: 'Condition clause: present simple (study) · Result clause: will + pass.',
    question: 'Choose the correct answer: "If it rains tomorrow, we ....... at home."',
    options: ['stay', 'will stay', 'stayed', 'staying'],
    answerIndex: 1,
    tip: 'Never put "will" directly inside the "if" clause.',
  },
  {
    id: 'en-p-2',
    lang: 'en',
    stage: 'prep',
    term: 'term2',
    title: 'Passive Voice (Present Simple)',
    rule: 'Form: Object + am / is / are + Past Participle (V3). Use it when the action matters more than who did it.',
    example: 'English is spoken all over the world.',
    analysis: 'Object (English) + is + V3 (spoken).',
    question: 'Choose the correct passive form: "Many books ....... in this library every year."',
    options: ['print', 'printed', 'are printed', 'is printed'],
    answerIndex: 2,
    tip: 'Plural object (books) takes "are" + V3 (printed).',
  },
];

function getStageFromGrade(gradeId: string): StageBucket {
  if (['grade-1p', 'grade-2p', 'grade-3p'].includes(gradeId)) return 'lower';
  if (['grade-4p', 'grade-5p', 'grade-6p'].includes(gradeId)) return 'upper';
  return 'prep';
}

function masteredKey(studentId?: string | null): string {
  return `alidrisi_grammar_done_v1_${studentId || 'guest'}`;
}

export function GrammarLabPanel({ gradeId, studentId }: GrammarLabPanelProps) {
  const [stage, setStage] = useState<StageBucket>(() => getStageFromGrade(gradeId));
  const [lang, setLang] = useState<LangFilter>('all');
  const [term, setTerm] = useState<TermFilter>('all');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [mastered, setMastered] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(masteredKey(studentId));
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    setStage(getStageFromGrade(gradeId));
  }, [gradeId]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(masteredKey(studentId));
      setMastered(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setMastered([]);
    }
  }, [studentId]);

  const cards = useMemo(() => {
    return GRAMMAR_CARDS.filter(
      (c) =>
        c.stage === stage &&
        (lang === 'all' || c.lang === lang) &&
        (term === 'all' || c.term === term),
    );
  }, [stage, lang, term]);

  const handleSelect = (card: GrammarCard, idx: number) => {
    setAnswers((prev) => ({ ...prev, [card.id]: idx }));
    if (idx === card.answerIndex) {
      playCorrectSound();
      if (!mastered.includes(card.id)) {
        const next = [...mastered, card.id];
        setMastered(next);
        addBonusStars(2, studentId);
        try {
          window.localStorage.setItem(masteredKey(studentId), JSON.stringify(next));
        } catch {
          // ignore
        }
      }
    } else {
      playWrongSound();
    }
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-[#15489E]" aria-hidden="true" />
            مختبر القواعد والإعراب والجرامر
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            كل قاعدة في سطرين مع مثال محلول وتدريب فوري — عربي وإنجليزي للترمين.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold tabular-nums shrink-0">
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          أتقنت: {toArabicDigits(mastered.length)} / {toArabicDigits(GRAMMAR_CARDS.length)}
        </span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          {[
            { id: 'lower' as const, label: '١–٣ ابتدائي' },
            { id: 'upper' as const, label: '٤–٦ ابتدائي' },
            { id: 'prep' as const, label: 'الإعدادي' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStage(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                stage === s.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          {[
            { id: 'all' as const, label: 'الكل' },
            { id: 'ar' as const, label: 'نحو عربي' },
            { id: 'en' as const, label: 'English Grammar' },
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLang(l.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                lang === l.id ? 'bg-[#15489E] text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>

        <div className="inline-flex p-1 bg-surface-muted rounded-xl gap-1">
          {[
            { id: 'all' as const, label: 'الترمين' },
            { id: 'term1' as const, label: 'ترم ١' },
            { id: 'term2' as const, label: 'ترم ٢' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTerm(t.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                term === t.id ? 'bg-amber-500 text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {cards.map((card) => {
          const picked = answers[card.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === card.answerIndex;
          const isMastered = mastered.includes(card.id);
          const isEn = card.lang === 'en';

          return (
            <article
              key={card.id}
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 transition-colors ${
                isMastered ? 'bg-emerald-50/40 border-emerald-200' : 'bg-canvas border-border-hairline'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                        isEn ? 'bg-sky-100 text-sky-900' : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {isEn ? 'Grammar' : 'نحو'}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-surface-muted text-ink-muted">
                      {card.term === 'term1' ? 'الترم الأول' : 'الترم الثاني'}
                    </span>
                    {isMastered && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        مُتقَنة
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-ink" dir={isEn ? 'ltr' : 'rtl'}>
                    {card.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => speakText(card.example, isEn ? 'en' : 'ar')}
                  aria-label="نطق المثال"
                  className="p-2 rounded-lg bg-surface border border-border-hairline text-accent hover:bg-accent-soft cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-ink leading-relaxed" dir={isEn ? 'ltr' : 'rtl'}>
                {card.rule}
              </p>

              <div className="rounded-xl bg-surface border border-border-hairline p-3 space-y-1" dir={isEn ? 'ltr' : 'rtl'}>
                <p className="text-xs sm:text-sm font-extrabold text-[#15489E]">{card.example}</p>
                <p className="text-[11px] sm:text-xs text-ink-muted">{card.analysis}</p>
              </div>

              <div className="space-y-2 pt-1" dir={isEn ? 'ltr' : 'rtl'}>
                <p className="text-xs font-extrabold text-ink">{card.question}</p>
                <div className="grid grid-cols-2 gap-2">
                  {card.options.map((opt, idx) => {
                    let cls =
                      'bg-surface border-border-hairline text-ink hover:border-[#15489E]';
                    if (isAnswered) {
                      if (idx === card.answerIndex) {
                        cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                      } else if (idx === picked) {
                        cls = 'bg-rose-50 border-rose-500 text-rose-900';
                      } else {
                        cls = 'bg-surface border-border-hairline text-ink-muted opacity-70';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handleSelect(card, idx)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {isAnswered && (
                  <p
                    className={`text-[11px] sm:text-xs font-semibold flex items-start gap-1.5 ${
                      isCorrect ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <span>{card.tip}</span>
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
