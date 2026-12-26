import { BookOpenText, CheckCircle2, Play, RotateCcw, Search, Sparkles, Volume2, VolumeX, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
} from '../lib/soundEffects';
import { isSpeechAvailable, speakSmart, stopAllSpeech } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';

type DictStage = 'lower' | 'upper' | 'prep';
type DictTerm = 'term1' | 'term2';

interface VocabEntry {
  word: string;
  ar: string;
  phonetic: string;
  example: string;
  stage: DictStage;
  term: DictTerm;
}

const MASTERED_KEY_PREFIX = 'alidrisi_dict_mastered_v1_';

const STAGE_OPTIONS: { id: 'all' | DictStage; label: string }[] = [
  { id: 'all', label: 'كل المراحل' },
  { id: 'lower', label: '١–٣ ابتدائي' },
  { id: 'upper', label: '٤–٦ ابتدائي' },
  { id: 'prep', label: '١–٣ إعدادي' },
];

export const VOCAB_ENTRIES: VocabEntry[] = [
  // ==================== TERM 1 VOCABULARY ====================
  // Lower Primary (Term 1) — 10 words
  { word: 'school', ar: 'مدرسة', phonetic: 'سكول', example: 'I go to school every morning.', stage: 'lower', term: 'term1' },
  { word: 'teacher', ar: 'معلم / معلمة', phonetic: 'تيتشر', example: 'My teacher is very kind.', stage: 'lower', term: 'term1' },
  { word: 'family', ar: 'أسرة / عائلة', phonetic: 'فاميلي', example: 'I love my wonderful family.', stage: 'lower', term: 'term1' },
  { word: 'friend', ar: 'صديق', phonetic: 'فريند', example: 'My best friend helps me study.', stage: 'lower', term: 'term1' },
  { word: 'garden', ar: 'حديقة', phonetic: 'جاردن', example: 'There are red flowers in the garden.', stage: 'lower', term: 'term1' },
  { word: 'breakfast', ar: 'إفطار', phonetic: 'بريكفاست', example: 'I eat healthy breakfast before class.', stage: 'lower', term: 'term1' },
  { word: 'sunny', ar: 'مشمس', phonetic: 'صني', example: 'The weather is sunny today.', stage: 'lower', term: 'term1' },
  { word: 'animal', ar: 'حيوان', phonetic: 'أنيمال', example: 'The lion is a strong animal.', stage: 'lower', term: 'term1' },
  { word: 'library', ar: 'مكتبة', phonetic: 'لايبراري', example: 'We read quiet books in the library.', stage: 'lower', term: 'term1' },
  { word: 'morning', ar: 'صباح', phonetic: 'مورنينج', example: 'Good morning, class!', stage: 'lower', term: 'term1' },

  // Upper Primary (Term 1) — 10 words
  { word: 'science', ar: 'علوم', phonetic: 'ساينس', example: 'Science teaches us about nature.', stage: 'upper', term: 'term1' },
  { word: 'environment', ar: 'البيئة', phonetic: 'إنفايرونمنت', example: 'We must protect our clean environment.', stage: 'upper', term: 'term1' },
  { word: 'museum', ar: 'متحف', phonetic: 'ميوزيم', example: 'Omar visited the Egyptian museum.', stage: 'upper', term: 'term1' },
  { word: 'healthy', ar: 'صحي', phonetic: 'هيلثي', example: 'Fruits and vegetables are healthy foods.', stage: 'upper', term: 'term1' },
  { word: 'river', ar: 'نهر', phonetic: 'ريفر', example: 'The Nile River flows through Egypt.', stage: 'upper', term: 'term1' },
  { word: 'desert', ar: 'صحراء', phonetic: 'ديزرت', example: 'Camels live comfortably in the desert.', stage: 'upper', term: 'term1' },
  { word: 'electricity', ar: 'كهرباء', phonetic: 'إلكتريسيتي', example: 'Save electricity by turning off lights.', stage: 'upper', term: 'term1' },
  { word: 'compass', ar: 'بوصلة', phonetic: 'كمباس', example: 'A compass shows us the north.', stage: 'upper', term: 'term1' },
  { word: 'festival', ar: 'احتفال / مهرجان', phonetic: 'فيستيفال', example: 'Families enjoy the harvest festival.', stage: 'upper', term: 'term1' },
  { word: 'recycle', ar: 'يعيد التدوير', phonetic: 'ريسايكل', example: 'We recycle paper and plastic bottles.', stage: 'upper', term: 'term1' },

  // Preparatory (Term 1) — 10 words
  { word: 'achievement', ar: 'إنجاز', phonetic: 'أتشييفمنت', example: 'Winning the prize was a great achievement.', stage: 'prep', term: 'term1' },
  { word: 'renewable', ar: 'متجدد', phonetic: 'رينيوابل', example: 'Solar energy is a renewable resource.', stage: 'prep', term: 'term1' },
  { word: 'technology', ar: 'تكنولوجيا', phonetic: 'تكنولوجي', example: 'Modern technology makes learning faster.', stage: 'prep', term: 'term1' },
  { word: 'volunteer', ar: 'متطوع', phonetic: 'فولنتير', example: 'She works as a volunteer on weekends.', stage: 'prep', term: 'term1' },
  { word: 'knowledge', ar: 'معرفة', phonetic: 'نوليدج', example: 'Reading increases our knowledge.', stage: 'prep', term: 'term1' },
  { word: 'pollution', ar: 'تلوث', phonetic: 'بوليوشن', example: 'Planting trees reduces air pollution.', stage: 'prep', term: 'term1' },
  { word: 'discover', ar: 'يكتشف', phonetic: 'ديسكفر', example: 'Scientists discover new facts every year.', stage: 'prep', term: 'term1' },
  { word: 'community', ar: 'مجتمع', phonetic: 'كوميونيتي', example: 'We work together to help our community.', stage: 'prep', term: 'term1' },
  { word: 'heritage', ar: 'تراث', phonetic: 'هيريتج', example: 'Egypt has a rich cultural heritage.', stage: 'prep', term: 'term1' },
  { word: 'solution', ar: 'حل', phonetic: 'سوليوشن', example: 'Teamwork helps us find the best solution.', stage: 'prep', term: 'term1' },

  // ==================== TERM 2 VOCABULARY ====================
  // Lower Primary (Term 2) — 10 words
  { word: 'spring', ar: 'فصل الربيع', phonetic: 'سبرينج', example: 'Flowers bloom in spring.', stage: 'lower', term: 'term2' },
  { word: 'plant', ar: 'نبات / يزرع', phonetic: 'بلانت', example: 'We plant green seeds in the soil.', stage: 'lower', term: 'term2' },
  { word: 'seed', ar: 'بذرة', phonetic: 'سيد', example: 'A tiny seed grows into a big tree.', stage: 'lower', term: 'term2' },
  { word: 'weather', ar: 'الطقس', phonetic: 'ويذر', example: 'Spring weather is warm and pleasant.', stage: 'lower', term: 'term2' },
  { word: 'butterfly', ar: 'فراشة', phonetic: 'باترفلاي', example: 'Colorful butterflies fly over flowers.', stage: 'lower', term: 'term2' },
  { word: 'ocean', ar: 'محيط', phonetic: 'أوشن', example: 'Blue whales live in the ocean.', stage: 'lower', term: 'term2' },
  { word: 'rainbow', ar: 'قوس قزح', phonetic: 'رينبو', example: 'A rainbow appears after the rain.', stage: 'lower', term: 'term2' },
  { word: 'pet', ar: 'حيوان أليف', phonetic: 'بِت', example: 'My pet cat drinks milk.', stage: 'lower', term: 'term2' },
  { word: 'flower', ar: 'زهرة / وردة', phonetic: 'فلاور', example: 'This red flower smells nice.', stage: 'lower', term: 'term2' },
  { word: 'planet', ar: 'كوكب', phonetic: 'بلانِت', example: 'Earth is our green planet.', stage: 'lower', term: 'term2' },

  // Upper Primary (Term 2) — 10 words
  { word: 'ecosystem', ar: 'نظام بيئي', phonetic: 'إيكوسيستم', example: 'Plants and animals form a balanced ecosystem.', stage: 'upper', term: 'term2' },
  { word: 'habitat', ar: 'موطن طبيعي', phonetic: 'هابيتات', example: 'Polar bears live in an arctic habitat.', stage: 'upper', term: 'term2' },
  { word: 'telescope', ar: 'تلسكوب (منظار فلكي)', phonetic: 'تيلسكوب', example: 'Astronomers use a telescope to watch stars.', stage: 'upper', term: 'term2' },
  { word: 'climate', ar: 'المناخ', phonetic: 'كلايمت', example: 'Egypt has a warm and sunny climate.', stage: 'upper', term: 'term2' },
  { word: 'pyramid', ar: 'هرم', phonetic: 'بيراميد', example: 'Tourists visit the Giza pyramid.', stage: 'upper', term: 'term2' },
  { word: 'solar energy', ar: 'طاقة شمسية', phonetic: 'سولار إنرجي', example: 'Solar energy is clean and safe.', stage: 'upper', term: 'term2' },
  { word: 'gravity', ar: 'الجاذبية', phonetic: 'جرافيتي', example: 'Gravity pulls objects toward the Earth.', stage: 'upper', term: 'term2' },
  { word: 'discovery', ar: 'اكتشاف', phonetic: 'ديسكفري', example: 'Scientific discovery helps humanity.', stage: 'upper', term: 'term2' },
  { word: 'magnet', ar: 'مغناطيس', phonetic: 'ماجنِت', example: 'A magnet attracts iron nails.', stage: 'upper', term: 'term2' },
  { word: 'friction', ar: 'الاحتكاك', phonetic: 'فريكشن', example: 'Friction slows down a moving ball.', stage: 'upper', term: 'term2' },

  // Preparatory (Term 2) — 10 words
  { word: 'astronomy', ar: 'علم الفلك', phonetic: 'أسترونومي', example: 'Astronomy is the study of stars and planets.', stage: 'prep', term: 'term2' },
  { word: 'organism', ar: 'كائن حي', phonetic: 'أورجانيزم', example: 'Every living organism needs water to survive.', stage: 'prep', term: 'term2' },
  { word: 'molecule', ar: 'جزيء', phonetic: 'موليكيول', example: 'Water molecules consist of hydrogen and oxygen.', stage: 'prep', term: 'term2' },
  { word: 'equation', ar: 'معادلة رياضية', phonetic: 'إيكويشن', example: 'We solved the algebraic equation easily.', stage: 'prep', term: 'term2' },
  { word: 'hypothesis', ar: 'فرضية علمية', phonetic: 'هايبوثيسيس', example: 'Scientists test their hypothesis in the lab.', stage: 'prep', term: 'term2' },
  { word: 'biodiversity', ar: 'التنوع البيولوجي', phonetic: 'بايودايفرستي', example: 'Protecting nature preserves biodiversity.', stage: 'prep', term: 'term2' },
  { word: 'radiation', ar: 'إشعاع / طاقة حرارية', phonetic: 'رادييشن', example: 'The sun emits light and heat radiation.', stage: 'prep', term: 'term2' },
  { word: 'sustainability', ar: 'التنمية المستدامة', phonetic: 'سستينابيليتي', example: 'Sustainability ensures resources for future generations.', stage: 'prep', term: 'term2' },
  { word: 'experiment', ar: 'تجربة علمية', phonetic: 'إكسبيرمنت', example: 'We did a fun experiment in science class.', stage: 'prep', term: 'term2' },
  { word: 'velocity', ar: 'السرعة المتجهة', phonetic: 'فيلوسيتي', example: 'Velocity measures speed in a specific direction.', stage: 'prep', term: 'term2' },
];

function inferDefaultStage(gradeId: string): 'all' | DictStage {
  if (gradeId.endsWith('m')) return 'prep';
  if (gradeId === 'grade-1p' || gradeId === 'grade-2p' || gradeId === 'grade-3p') return 'lower';
  return 'upper';
}

function loadMastered(studentId?: string | null): string[] {
  try {
    const raw = localStorage.getItem(`${MASTERED_KEY_PREFIX}${studentId || 'guest'}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveMastered(list: string[], studentId?: string | null): void {
  try {
    localStorage.setItem(`${MASTERED_KEY_PREFIX}${studentId || 'guest'}`, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

interface DictQuizItem {
  target: VocabEntry;
  options: VocabEntry[];
}

export function TalkingDictionaryPanel({
  gradeId,
  studentId,
}: {
  gradeId: string;
  studentId?: string | null;
}) {
  const [query, setQuery] = useState<string>('');
  const [stage, setStage] = useState<'all' | DictStage>(() => inferDefaultStage(gradeId));
  const [termFilter, setTermFilter] = useState<'all' | DictTerm>('term2');
  const [slowMode, setSlowMode] = useState<boolean>(false);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [spellingWordKey, setSpellingWordKey] = useState<string | null>(null);
  const [activeLetterIdx, setActiveLetterIdx] = useState<number>(-1);
  const [masteredKeys, setMasteredKeys] = useState<string[]>(() => loadMastered(studentId));
  const [mode, setMode] = useState<'browse' | 'quiz'>('browse');
  const [quizItems, setQuizItems] = useState<DictQuizItem[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPick, setQuizPick] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const spellRunRef = useRef(0);
  const spellTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setStage(inferDefaultStage(gradeId));
  }, [gradeId]);

  useEffect(() => {
    setMasteredKeys(loadMastered(studentId));
  }, [studentId]);

  const stopSpelling = () => {
    spellRunRef.current += 1;
    if (spellTimerRef.current !== null) {
      window.clearTimeout(spellTimerRef.current);
      spellTimerRef.current = null;
    }
    stopAllSpeech();
    setActiveLetterIdx(-1);
    setSpeakingKey(null);
  };

  useEffect(() => {
    return () => {
      spellRunRef.current += 1;
      if (spellTimerRef.current !== null) {
        window.clearTimeout(spellTimerRef.current);
      }
      stopAllSpeech();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOCAB_ENTRIES.filter((item) => {
      if (stage !== 'all' && item.stage !== stage) return false;
      if (termFilter !== 'all' && item.term !== termFilter) return false;
      if (!q) return true;
      return item.word.toLowerCase().includes(q) || item.ar.includes(q) || item.phonetic.includes(q);
    });
  }, [query, stage, termFilter]);

  const masteredInView = useMemo(
    () => filtered.filter((item) => masteredKeys.includes(`${item.word}-${item.term}`)).length,
    [filtered, masteredKeys],
  );

  const toggleMastered = (itemKey: string) => {
    setMasteredKeys((prev) => {
      const next = prev.includes(itemKey) ? prev.filter((k) => k !== itemKey) : [...prev, itemKey];
      saveMastered(next, studentId);
      if (!prev.includes(itemKey)) {
        playCorrectSound();
      }
      return next;
    });
  };

  const handleSpeak = (key: string, text: string, overrideRate?: number) => {
    stopSpelling();
    setSpeechNotice(null);
    const rate = overrideRate ?? (slowMode ? 0.56 : 0.92);
    const invoked = speakSmart(text, {
      lang: 'en',
      rate,
      onStart: () => setSpeakingKey(key),
      onEnd: () => setSpeakingKey((cur) => (cur === key ? null : cur)),
      onError: () => {
        setSpeakingKey(null);
        setSpeechNotice(
          'تعذّر تشغيل النطق الصوتي على هذا الجهاز. تأكد من رفع الصوت وتثبيت أحدث نسخة أو فتحه عبر Chrome. يمكنك الاعتماد على النطق التقريبي بالعربي.',
        );
      },
    });
    if (!invoked && !isSpeechAvailable()) {
      setSpeechNotice(
        'هذا المتصفح لا يدعم النطق الصوتي حالياً. استخدم النطق التقريبي المكتوب بالعربي أو افتح التطبيق على أندرويد / Chrome.',
      );
    }
  };

  // Visual + Audio step-by-step spelling so kids see each letter light up as it's spoken!
  const handleSpellLetters = (itemKey: string, word: string) => {
    stopSpelling();
    setSpeechNotice(null);
    setSpellingWordKey(itemKey);
    const chars = word.split('');
    const runId = spellRunRef.current;
    setSpeakingKey(`${itemKey}-spell`);

    const speakStep = (idx: number) => {
      if (spellRunRef.current !== runId) return;
      if (idx >= chars.length) {
        // Finish by saying the full word slowly
        setActiveLetterIdx(-1);
        speakSmart(word, {
          lang: 'en',
          rate: 0.72,
          onEnd: () => {
            if (spellRunRef.current === runId) setSpeakingKey(null);
          },
          onError: () => {
            if (spellRunRef.current === runId) setSpeakingKey(null);
          },
        });
        return;
      }

      const ch = chars[idx];
      if (ch === ' ') {
        setActiveLetterIdx(idx);
        spellTimerRef.current = window.setTimeout(() => speakStep(idx + 1), 350);
        return;
      }

      setActiveLetterIdx(idx);
      let advanced = false;
      const goNext = () => {
        if (advanced || spellRunRef.current !== runId) return;
        advanced = true;
        if (spellTimerRef.current !== null) {
          window.clearTimeout(spellTimerRef.current);
          spellTimerRef.current = null;
        }
        spellTimerRef.current = window.setTimeout(() => speakStep(idx + 1), 220);
      };

      const ok = speakSmart(ch.toUpperCase(), {
        lang: 'en',
        rate: 0.62,
        onEnd: goNext,
        onError: goNext,
      });
      // Fallback timer so highlighting never gets stuck on devices without onEnd callback
      spellTimerRef.current = window.setTimeout(goNext, ok ? 950 : 600);
    };

    speakStep(0);
  };

  const handleStartQuiz = () => {
    stopSpelling();
    const basePool = filtered.length >= 4 ? filtered : VOCAB_ENTRIES.filter((v) => v.term === (termFilter === 'all' ? 'term2' : termFilter));
    const shuffledTargets = [...basePool].sort(() => Math.random() - 0.5).slice(0, 6);
    const items: DictQuizItem[] = shuffledTargets.map((target) => {
      const distractors = VOCAB_ENTRIES.filter((v) => v.word !== target.word)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      return {
        target,
        options: [target, ...distractors].sort(() => Math.random() - 0.5),
      };
    });
    setQuizItems(items);
    setQuizIdx(0);
    setQuizPick(null);
    setQuizScore(0);
    setQuizDone(false);
    setMode('quiz');
    if (items[0]) {
      window.setTimeout(() => handleSpeak('quiz-word', items[0].target.word, 0.78), 180);
    }
  };

  const handleQuizAnswer = (chosenWord: string) => {
    if (quizPick !== null) return;
    const current = quizItems[quizIdx];
    if (!current) return;
    setQuizPick(chosenWord);
    const isOk = chosenWord === current.target.word;
    if (isOk) {
      playCorrectSound();
      setQuizScore((s) => s + 1);
    } else {
      playWrongSound();
    }
    window.setTimeout(() => {
      if (quizIdx + 1 < quizItems.length) {
        const nextIdx = quizIdx + 1;
        setQuizIdx(nextIdx);
        setQuizPick(null);
        handleSpeak('quiz-word', quizItems[nextIdx].target.word, 0.78);
      } else {
        const finalScore = quizScore + (isOk ? 1 : 0);
        setQuizDone(true);
        addBonusStars(finalScore, studentId);
        playCelebrationSound(true);
      }
    }, 1000);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center shrink-0">
            <BookOpenText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                القاموس الناطق ({toArabicDigits(filtered.length)} كلمة)
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                حفظت {toArabicDigits(masteredInView)} / {toArabicDigits(filtered.length)}
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              مقسمة حسب الترم والمرحلة — نطق عادي وبطيء وتهجئة الحروف حرفاً بحرف مع تلوين كل حرف.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
            <button
              type="button"
              onClick={() => {
                stopSpelling();
                setMode('browse');
              }}
              className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                mode === 'browse' ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              تصفّح الكلمات
            </button>
            <button
              type="button"
              onClick={handleStartQuiz}
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
                mode === 'quiz' ? 'bg-[#15489E] text-white shadow-xs' : 'text-[#15489E] hover:bg-white/60'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              اختبار سريع
            </button>
          </div>

          {mode === 'browse' && (
            <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
              <button
                type="button"
                onClick={() => setSlowMode(false)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  !slowMode ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
                }`}
              >
                عادي
              </button>
              <button
                type="button"
                onClick={() => setSlowMode(true)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  slowMode ? 'bg-accent text-white shadow-xs' : 'text-ink-muted'
                }`}
              >
                بطيء
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Term & Stage Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-surface-muted p-2 rounded-xl">
        <div className="inline-flex flex-wrap items-center gap-1">
          {[
            { id: 'term2' as const, label: 'الترم الثاني (استعداد)' },
            { id: 'term1' as const, label: 'الترم الأول' },
            { id: 'all' as const, label: 'الترمين' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTermFilter(t.id);
                setMode('browse');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                termFilter === t.id ? 'bg-[#15489E] text-white shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1">
          {STAGE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setStage(opt.id);
                setMode('browse');
              }}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                stage === opt.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {speechNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-gold-soft border border-gold/30 text-xs text-ink leading-relaxed"
        >
          <VolumeX className="w-4 h-4 text-gold shrink-0 mt-0.5" aria-hidden="true" />
          <p>{speechNotice}</p>
        </div>
      )}

      {mode === 'quiz' ? (
        quizDone ? (
          <div className="text-center py-8 bg-canvas border border-border-hairline rounded-2xl space-y-3 p-5">
            <p className="font-display text-xl font-extrabold text-ink">
              أحسنت! نتيجتك {toArabicDigits(quizScore)} من {toArabicDigits(quizItems.length)}
            </p>
            <p className="text-xs font-bold text-accent">
              ربحت +{toArabicDigits(quizScore)} نجوم ذهبية في رصيدك!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleStartQuiz}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#15489E] text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                جولة أخرى
              </button>
              <button
                type="button"
                onClick={() => setMode('browse')}
                className="px-4 py-2 rounded-xl bg-surface border border-border-hairline text-xs font-bold text-ink cursor-pointer"
              >
                العودة للقاموس
              </button>
            </div>
          </div>
        ) : quizItems[quizIdx] ? (
          <div className="bg-canvas border border-border-hairline rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-bold text-ink-muted">
              <span>سؤال {toArabicDigits(quizIdx + 1)} من {toArabicDigits(quizItems.length)}</span>
              <span className="text-accent">النقاط: {toArabicDigits(quizScore)}</span>
            </div>

            <div className="text-center space-y-2 py-2">
              <p dir="ltr" className="font-display text-2xl sm:text-3xl font-extrabold text-[#15489E]">
                {quizItems[quizIdx].target.word}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpeak('quiz-word', quizItems[quizIdx].target.word, 0.85)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  اسمع الكلمة
                </button>
                <button
                  type="button"
                  onClick={() => handleSpeak('quiz-slow', quizItems[quizIdx].target.word, 0.5)}
                  className="px-3 py-1.5 rounded-lg bg-surface border border-border-hairline text-xs font-bold text-ink cursor-pointer"
                >
                  ببطء
                </button>
              </div>
              <p className="text-xs font-semibold text-ink-muted">اختر المعنى العربي الصحيح:</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quizItems[quizIdx].options.map((opt) => {
                const isOk = opt.word === quizItems[quizIdx].target.word;
                const isPick = quizPick === opt.word;
                let cls = 'bg-surface border-border-hairline text-ink hover:border-accent';
                if (quizPick !== null) {
                  if (isOk) cls = 'bg-success-soft border-success text-success font-extrabold';
                  else if (isPick) cls = 'bg-danger-soft border-danger text-danger font-extrabold';
                  else cls = 'bg-surface border-border-hairline opacity-50';
                }
                return (
                  <button
                    key={opt.word}
                    type="button"
                    disabled={quizPick !== null}
                    onClick={() => handleQuizAnswer(opt.word)}
                    className={`p-3.5 rounded-xl border text-right text-sm font-bold flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span>{opt.ar}</span>
                    {quizPick !== null && isOk && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    {quizPick !== null && isPick && !isOk && <XCircle className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null
      ) : (
        <>
          <label className="relative block">
            <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بكلمة إنجليزية أو عربية أو نطق..."
              className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          {filtered.length === 0 ? (
            <p className="text-center py-6 text-sm text-ink-muted">لا توجد كلمات مطابقة للبحث.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pl-1">
              {filtered.map((item) => {
                const itemKey = `${item.word}-${item.term}`;
                const isWordActive = speakingKey === `${itemKey}-main` || speakingKey === `${itemKey}-slow`;
                const isSpellActive = speakingKey === `${itemKey}-spell`;
                const isExActive = speakingKey === `${itemKey}-ex`;
                const showLetterTiles = spellingWordKey === itemKey;
                const isMastered = masteredKeys.includes(itemKey);

                return (
                  <article
                    key={itemKey}
                    className={`rounded-xl bg-canvas border p-4 space-y-2.5 transition-colors ${
                      isWordActive || isSpellActive || isExActive
                        ? 'border-accent ring-1 ring-accent/20'
                        : isMastered
                          ? 'border-emerald-300/80 bg-emerald-50/35'
                          : 'border-border-hairline'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p dir="ltr" className="font-display text-base font-extrabold text-[#15489E] text-left">
                            {item.word}
                          </p>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              item.term === 'term2' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-800'
                            }`}
                          >
                            {item.term === 'term2' ? 'ترم ٢' : 'ترم ١'}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-ink mt-0.5">{item.ar}</p>
                        <p className="text-[11px] font-semibold text-accent">
                          النطق: {item.phonetic}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSpeak(`${itemKey}-main`, item.word)}
                          aria-label={`نطق ${item.word}`}
                          title={slowMode ? 'نطق بطيء' : 'نطق عادي'}
                          className={`p-2 rounded-lg transition-colors cursor-pointer ${
                            speakingKey === `${itemKey}-main`
                              ? 'bg-accent text-white animate-pulse'
                              : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                          }`}
                        >
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpeak(`${itemKey}-slow`, item.word, 0.52)}
                          aria-label={`نطق بطيء ${item.word}`}
                          title="نطق بطيء للتعلم"
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            speakingKey === `${itemKey}-slow`
                              ? 'bg-accent text-white border-accent animate-pulse'
                              : 'bg-surface border-border-hairline text-ink-muted hover:text-ink'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSpellLetters(itemKey, item.word)}
                          aria-label={`تهجئة حروف ${item.word}`}
                          title="تهجئة الحروف ببطء حرفاً بحرف"
                          className={`px-2 py-2 rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer ${
                            isSpellActive
                              ? 'bg-amber-500 text-white border-amber-500'
                              : 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          ABC
                        </button>
                      </div>
                    </div>

                    {/* Interactive letter-by-letter tiles when ABC is clicked */}
                    {showLetterTiles && (
                      <div
                        dir="ltr"
                        className="flex flex-wrap items-center gap-1 bg-surface border border-amber-200 rounded-xl p-2"
                      >
                        {item.word.split('').map((ch, idx) =>
                          ch === ' ' ? (
                            <span key={idx} className="w-2.5" aria-hidden="true" />
                          ) : (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSpeak(`${itemKey}-ch-${idx}`, ch.toUpperCase(), 0.6)}
                              className={`w-7 h-7 rounded-lg text-xs font-extrabold uppercase transition-all cursor-pointer border ${
                                activeLetterIdx === idx
                                  ? 'bg-amber-500 text-white border-amber-500 scale-110 shadow-xs'
                                  : 'bg-canvas border-border-hairline text-ink hover:border-amber-400'
                              }`}
                            >
                              {ch}
                            </button>
                          ),
                        )}
                      </div>
                    )}

                    <div className="flex items-end justify-between gap-2 pt-1 border-t border-border-hairline/60">
                      <button
                        type="button"
                        onClick={() => handleSpeak(`${itemKey}-ex`, item.example, slowMode ? 0.62 : 0.88)}
                        dir="ltr"
                        className={`flex-1 text-left text-[11px] leading-relaxed cursor-pointer transition-colors ${
                          isExActive ? 'text-accent font-semibold' : 'text-ink-muted hover:text-accent'
                        }`}
                      >
                        “{item.example}”
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleMastered(itemKey)}
                        title={isMastered ? 'تم حفظ الكلمة' : 'علّم الكلمة كمحفوظة'}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                          isMastered
                            ? 'bg-emerald-600 text-white'
                            : 'bg-surface border border-border-hairline text-ink-muted hover:border-emerald-400 hover:text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        {isMastered ? 'حفظتها' : 'حفظ؟'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
