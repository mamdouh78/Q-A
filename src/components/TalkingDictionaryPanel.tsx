import {
  BookOpenText,
  CheckCircle2,
  GraduationCap,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  type DictTerm,
  type GradeVocabEntry,
  GRADE_TERM_VOCAB,
  getVocabCountByGradeAndTerm,
  getVocabForGradeAndTerm,
} from '../data/englishVocabByGrade';
import { BUILT_IN_GRADES, toArabicDigits } from '../data/grades';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
} from '../lib/soundEffects';
import { isSpeechAvailable, speakSmart, stopAllSpeech } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import type { GradeDefinition } from '../types';

export const VOCAB_ENTRIES = GRADE_TERM_VOCAB;

const MASTERED_KEY_PREFIX = 'alidrisi_dict_mastered_v2_';

function normalizeGradeId(rawId: string, list: GradeDefinition[]): string {
  if (list.some((g) => g.id === rawId)) return rawId;
  return list[0]?.id ?? 'grade-1p';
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
  target: GradeVocabEntry;
  options: GradeVocabEntry[];
}

export function TalkingDictionaryPanel({
  gradeId,
  grades = BUILT_IN_GRADES,
  studentId,
}: {
  gradeId: string;
  grades?: GradeDefinition[];
  studentId?: string | null;
}) {
  const gradeOptions = grades.length > 0 ? grades : BUILT_IN_GRADES;
  const [selectedGradeId, setSelectedGradeId] = useState<string>(() =>
    normalizeGradeId(gradeId, gradeOptions),
  );
  const [selectedTerm, setSelectedTerm] = useState<DictTerm>('term1');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [query, setQuery] = useState<string>('');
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
    setSelectedGradeId(normalizeGradeId(gradeId, gradeOptions));
    setSelectedUnit('all');
    setMode('browse');
  }, [gradeId, gradeOptions]);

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

  const currentGradeObj = useMemo(
    () => gradeOptions.find((g) => g.id === selectedGradeId) ?? gradeOptions[0],
    [gradeOptions, selectedGradeId],
  );

  // Strict grade + term slice — NEVER mixes grades or terms!
  const gradeTermPool = useMemo(
    () => getVocabForGradeAndTerm(selectedGradeId, selectedTerm),
    [selectedGradeId, selectedTerm],
  );

  const term1Count = useMemo(
    () => getVocabCountByGradeAndTerm(selectedGradeId, 'term1'),
    [selectedGradeId],
  );
  const term2Count = useMemo(
    () => getVocabCountByGradeAndTerm(selectedGradeId, 'term2'),
    [selectedGradeId],
  );

  const unitOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const item of gradeTermPool) {
      if (!seen.has(item.unit)) {
        seen.add(item.unit);
        list.push(item.unit);
      }
    }
    return list;
  }, [gradeTermPool]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return gradeTermPool.filter((item) => {
      if (selectedUnit !== 'all' && item.unit !== selectedUnit) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.ar.includes(q) ||
        item.phonetic.includes(q) ||
        item.unit.includes(q)
      );
    });
  }, [gradeTermPool, selectedUnit, query]);

  const makeKey = (item: GradeVocabEntry) => `${item.gradeId}-${item.term}-${item.word}`;

  const masteredInGradeTerm = useMemo(
    () => gradeTermPool.filter((item) => masteredKeys.includes(makeKey(item))).length,
    [gradeTermPool, masteredKeys],
  );

  const handleSelectGrade = (nextGradeId: string) => {
    stopSpelling();
    setSelectedGradeId(nextGradeId);
    setSelectedUnit('all');
    setQuery('');
    setMode('browse');
    setQuizDone(false);
    setQuizItems([]);
  };

  const handleSelectTerm = (nextTerm: DictTerm) => {
    stopSpelling();
    setSelectedTerm(nextTerm);
    setSelectedUnit('all');
    setQuery('');
    setMode('browse');
    setQuizDone(false);
    setQuizItems([]);
  };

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
          'تعذّر تشغيل النطق الصوتي على هذا الجهاز. تأكد من رفع الصوت أو فتحه عبر Chrome. يمكنك الاعتماد على النطق التقريبي بالعربي.',
        );
      },
    });
    if (!invoked && !isSpeechAvailable()) {
      setSpeechNotice(
        'هذا المتصفح لا يدعم النطق الصوتي حالياً. استخدم النطق التقريبي المكتوب بالعربي أو افتح التطبيق على أندرويد / Chrome.',
      );
    }
  };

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
      spellTimerRef.current = window.setTimeout(goNext, ok ? 950 : 600);
    };

    speakStep(0);
  };

  const handleStartQuiz = () => {
    stopSpelling();
    // Strictly pull quiz targets & distractors from the EXACT selected grade & term!
    const basePool = filtered.length >= 4 ? filtered : gradeTermPool;
    if (basePool.length < 4) return;
    const shuffledTargets = [...basePool]
      .sort(() => Math.random() - 0.5)
      .slice(0, Math.min(8, basePool.length));
    const items: DictQuizItem[] = shuffledTargets.map((target) => {
      const distractors = gradeTermPool
        .filter((v) => v.word !== target.word)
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
    }, 950);
  };

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center shrink-0">
            <BookOpenText className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                القاموس الناطق — {currentGradeObj?.shortName}
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                حفظت {toArabicDigits(masteredInGradeTerm)} / {toArabicDigits(gradeTermPool.length)}
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              كل صف دراسي وكل ترم مفصول لوحده تماماً ({toArabicDigits(GRADE_TERM_VOCAB.length)} كلمة مصنّفة عبر {toArabicDigits(gradeOptions.length)} صفوف × ترمين).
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
              اختبار {selectedTerm === 'term1' ? 'ترم ١' : 'ترم ٢'}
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

      {/* Strict Grade & Term Isolation Bar */}
      <div className="bg-surface-muted rounded-2xl p-3 space-y-3 border border-border-hairline/70">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
            <GraduationCap className="w-4 h-4 text-[#15489E]" aria-hidden="true" />
            <span>اختر السنة الدراسية (كل صف مستقل):</span>
          </div>

          {/* Strict Term Toggle — NO mixed "all" mode */}
          <div className="inline-flex items-center gap-1 p-1 bg-surface rounded-xl border border-border-hairline">
            <button
              type="button"
              onClick={() => handleSelectTerm('term1')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                selectedTerm === 'term1'
                  ? 'bg-[#15489E] text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              الترم الأول ({toArabicDigits(term1Count)})
            </button>
            <button
              type="button"
              onClick={() => handleSelectTerm('term2')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                selectedTerm === 'term2'
                  ? 'bg-[#C2410C] text-white shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              الترم الثاني ({toArabicDigits(term2Count)})
            </button>
          </div>
        </div>

        {/* All 9 individual grades */}
        <div className="flex flex-wrap items-center gap-1.5">
          {gradeOptions.map((g) => {
            const active = g.id === selectedGradeId;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGrade(g.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-ink text-white border-ink shadow-xs'
                    : 'bg-surface border-border-hairline text-ink-muted hover:border-ink/40 hover:text-ink'
                }`}
              >
                {g.shortName}
              </button>
            );
          })}
        </div>

        {/* Optional Unit Filter within the selected grade & term */}
        {mode === 'browse' && unitOptions.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-border-hairline/70">
            <span className="text-[11px] font-bold text-ink-muted ml-1">الوحدة:</span>
            <button
              type="button"
              onClick={() => setSelectedUnit('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                selectedUnit === 'all'
                  ? 'bg-accent text-white'
                  : 'bg-surface text-ink-muted border border-border-hairline hover:text-ink'
              }`}
            >
              كل وحدات {selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'} ({toArabicDigits(gradeTermPool.length)})
            </button>
            {unitOptions.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setSelectedUnit(u)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  selectedUnit === u
                    ? 'bg-accent text-white'
                    : 'bg-surface text-ink-muted border border-border-hairline hover:text-ink'
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        )}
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
            <p className="text-xs font-bold text-[#15489E]">
              {currentGradeObj?.name} — {selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'}
            </p>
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-ink-muted">
              <span>
                {currentGradeObj?.shortName} · {selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'} · سؤال{' '}
                {toArabicDigits(quizIdx + 1)} من {toArabicDigits(quizItems.length)}
              </span>
              <span className="text-accent">النقاط: {toArabicDigits(quizScore)}</span>
            </div>

            <div className="text-center space-y-2 py-2">
              <p className="text-[11px] font-bold text-ink-muted">{quizItems[quizIdx].target.unit}</p>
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
            <Search
              className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`ابحث داخل كلمات ${currentGradeObj?.shortName} — ${selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'}...`}
              className="w-full pr-10 pl-4 py-2.5 rounded-xl border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          {filtered.length === 0 ? (
            <p className="text-center py-6 text-sm text-ink-muted">
              لا توجد كلمات مطابقة للبحث في هذا الصف وهذا الترم.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pl-1">
              {filtered.map((item) => {
                const itemKey = makeKey(item);
                const isWordActive =
                  speakingKey === `${itemKey}-main` || speakingKey === `${itemKey}-slow`;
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
                        </div>
                        <p className="text-sm font-bold text-ink mt-0.5">{item.ar}</p>
                        <p className="text-[11px] font-semibold text-accent">
                          النطق: {item.phonetic}
                        </p>
                        <p className="text-[10px] font-semibold text-ink-muted mt-0.5">
                          {item.unit} · {selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'}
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
                        onClick={() =>
                          handleSpeak(`${itemKey}-ex`, item.example, slowMode ? 0.62 : 0.88)
                        }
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
