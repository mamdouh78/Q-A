import {
  CheckCircle2,
  GraduationCap,
  Languages,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { BUILT_IN_GRADES, toArabicDigits } from '../data/grades';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';
import { speakSmart } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import type { GradeDefinition } from '../types';

type StudyTerm = 'term1' | 'term2';

interface PhonicsRule {
  pattern: string;
  soundHint: string;
  group: 'digraph' | 'vowel' | 'magic_e' | 'ending';
  term: StudyTerm;
  gradeIds: string[];
  examples: { word: string; ar: string }[];
}

const PHONICS_RULES: PhonicsRule[] = [
  {
    pattern: 'sh',
    soundHint: 'تُنطق «ش»',
    group: 'digraph',
    term: 'term1',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p'],
    examples: [
      { word: 'ship', ar: 'سفينة' },
      { word: 'fish', ar: 'سمكة' },
      { word: 'shop', ar: 'محل' },
      { word: 'shell', ar: 'صدفة' },
    ],
  },
  {
    pattern: 'ch',
    soundHint: 'تُنطق «تش»',
    group: 'digraph',
    term: 'term1',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p'],
    examples: [
      { word: 'chair', ar: 'كرسي' },
      { word: 'cheese', ar: 'جبنة' },
      { word: 'chicken', ar: 'دجاجة' },
      { word: 'watch', ar: 'ساعة يد' },
    ],
  },
  {
    pattern: 'th',
    soundHint: 'تُنطق «ث» أو «ذ»',
    group: 'digraph',
    term: 'term1',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p'],
    examples: [
      { word: 'three', ar: 'ثلاثة' },
      { word: 'think', ar: 'يفكر' },
      { word: 'mother', ar: 'أم' },
      { word: 'this', ar: 'هذا' },
    ],
  },
  {
    pattern: 'ph',
    soundHint: 'تُنطق «ف»',
    group: 'digraph',
    term: 'term2',
    gradeIds: ['grade-2p', 'grade-3p', 'grade-4p', 'grade-5p'],
    examples: [
      { word: 'phone', ar: 'هاتف' },
      { word: 'photo', ar: 'صورة' },
      { word: 'elephant', ar: 'فيل' },
      { word: 'dolphin', ar: 'دولفين' },
    ],
  },
  {
    pattern: 'wh',
    soundHint: 'تُنطق «و» خفيفة',
    group: 'digraph',
    term: 'term2',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p'],
    examples: [
      { word: 'white', ar: 'أبيض' },
      { word: 'wheel', ar: 'عجلة' },
      { word: 'whale', ar: 'حوت' },
      { word: 'what', ar: 'ماذا' },
    ],
  },
  {
    pattern: 'ee',
    soundHint: 'تُنطق «ي» طويلة (مد بالياء)',
    group: 'vowel',
    term: 'term1',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p'],
    examples: [
      { word: 'tree', ar: 'شجرة' },
      { word: 'bee', ar: 'نحلة' },
      { word: 'green', ar: 'أخضر' },
      { word: 'sleep', ar: 'ينام' },
    ],
  },
  {
    pattern: 'oo',
    soundHint: 'تُنطق «و» طويلة أو قصيرة',
    group: 'vowel',
    term: 'term2',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p', 'grade-5p'],
    examples: [
      { word: 'moon', ar: 'قمر' },
      { word: 'food', ar: 'طعام' },
      { word: 'book', ar: 'كتاب' },
      { word: 'look', ar: 'ينظر' },
    ],
  },
  {
    pattern: 'ai',
    soundHint: 'تُنطق «إي» طويلة (ay)',
    group: 'vowel',
    term: 'term1',
    gradeIds: ['grade-2p', 'grade-3p', 'grade-4p', 'grade-5p', 'grade-6p'],
    examples: [
      { word: 'rain', ar: 'مطر' },
      { word: 'train', ar: 'قطار' },
      { word: 'paint', ar: 'يلون' },
      { word: 'tail', ar: 'ذيل' },
    ],
  },
  {
    pattern: 'oa',
    soundHint: 'تُنطق «أو» طويلة',
    group: 'vowel',
    term: 'term2',
    gradeIds: ['grade-2p', 'grade-3p', 'grade-4p', 'grade-5p', 'grade-6p'],
    examples: [
      { word: 'boat', ar: 'قارب' },
      { word: 'coat', ar: 'معطف' },
      { word: 'road', ar: 'طريق' },
      { word: 'goat', ar: 'ماعز' },
    ],
  },
  {
    pattern: 'a_e',
    soundHint: 'Magic E تُمدّ حرف A ليُقال باسمه',
    group: 'magic_e',
    term: 'term1',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p', 'grade-5p'],
    examples: [
      { word: 'cake', ar: 'كعكة' },
      { word: 'name', ar: 'اسم' },
      { word: 'lake', ar: 'بحيرة' },
      { word: 'make', ar: 'يصنع' },
    ],
  },
  {
    pattern: 'i_e',
    soundHint: 'Magic E تُمدّ حرف I ليُنطق «آي»',
    group: 'magic_e',
    term: 'term2',
    gradeIds: ['grade-2p', 'grade-3p', 'grade-4p', 'grade-5p', 'grade-6p'],
    examples: [
      { word: 'kite', ar: 'طائرة ورقية' },
      { word: 'bike', ar: 'دراجة' },
      { word: 'time', ar: 'وقت' },
      { word: 'five', ar: 'خمسة' },
    ],
  },
  {
    pattern: 'tion',
    soundHint: 'تُنطق «شن» في آخر الكلمة',
    group: 'ending',
    term: 'term1',
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    examples: [
      { word: 'station', ar: 'محطة' },
      { word: 'action', ar: 'عمل / حركة' },
      { word: 'question', ar: 'سؤال' },
      { word: 'pollution', ar: 'تلوث' },
    ],
  },
  {
    pattern: 'ing',
    soundHint: 'تُنطق «نج» للمضارع المستمر',
    group: 'ending',
    term: 'term2',
    gradeIds: ['grade-3p', 'grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    examples: [
      { word: 'reading', ar: 'قراءة' },
      { word: 'playing', ar: 'يلعب' },
      { word: 'singing', ar: 'يغني' },
      { word: 'running', ar: 'يجري' },
    ],
  },
  {
    pattern: 'ough',
    soundHint: 'تختلف نطقاً (أف / أو)',
    group: 'ending',
    term: 'term2',
    gradeIds: ['grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    examples: [
      { word: 'enough', ar: 'كافٍ' },
      { word: 'cough', ar: 'سعال' },
      { word: 'though', ar: 'رغم أن' },
      { word: 'thought', ar: 'فكّر' },
    ],
  },
  {
    pattern: 'kn / wr',
    soundHint: 'حرف K و W صامت في البداية',
    group: 'digraph',
    term: 'term1',
    gradeIds: ['grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    examples: [
      { word: 'know', ar: 'يعرف' },
      { word: 'knee', ar: 'ركبة' },
      { word: 'write', ar: 'يكتب' },
      { word: 'wrong', ar: 'خطأ' },
    ],
  },
];

interface IrregularVerb {
  base: string;
  past: string;
  pp: string;
  ar: string;
  group: 'same' | 'two_same' | 'all_diff';
  term: StudyTerm;
  minLevel: 'lower' | 'upper' | 'prep';
}

const IRREGULAR_VERBS: IrregularVerb[] = [
  // Term 1 verbs
  { base: 'be (am/is/are)', past: 'was / were', pp: 'been', ar: 'يكون', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'go', past: 'went', pp: 'gone', ar: 'يذهب', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'do', past: 'did', pp: 'done', ar: 'يفعل', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'see', past: 'saw', pp: 'seen', ar: 'يرى', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'eat', past: 'ate', pp: 'eaten', ar: 'يأكل', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'drink', past: 'drank', pp: 'drunk', ar: 'يشرب', group: 'all_diff', term: 'term1', minLevel: 'lower' },
  { base: 'have', past: 'had', pp: 'had', ar: 'يملك', group: 'two_same', term: 'term1', minLevel: 'lower' },
  { base: 'make', past: 'made', pp: 'made', ar: 'يصنع', group: 'two_same', term: 'term1', minLevel: 'lower' },
  { base: 'come', past: 'came', pp: 'come', ar: 'يأتي', group: 'two_same', term: 'term1', minLevel: 'lower' },
  { base: 'run', past: 'ran', pp: 'run', ar: 'يجري', group: 'two_same', term: 'term1', minLevel: 'lower' },
  { base: 'read', past: 'read', pp: 'read', ar: 'يقرأ (تُنطق ريد)', group: 'same', term: 'term1', minLevel: 'lower' },
  { base: 'put', past: 'put', pp: 'put', ar: 'يضع', group: 'same', term: 'term1', minLevel: 'lower' },
  { base: 'write', past: 'wrote', pp: 'written', ar: 'يكتب', group: 'all_diff', term: 'term1', minLevel: 'upper' },
  { base: 'speak', past: 'spoke', pp: 'spoken', ar: 'يتحدث', group: 'all_diff', term: 'term1', minLevel: 'upper' },
  { base: 'take', past: 'took', pp: 'taken', ar: 'يأخذ', group: 'all_diff', term: 'term1', minLevel: 'upper' },
  { base: 'give', past: 'gave', pp: 'given', ar: 'يعطي', group: 'all_diff', term: 'term1', minLevel: 'upper' },
  { base: 'buy', past: 'bought', pp: 'bought', ar: 'يشتري', group: 'two_same', term: 'term1', minLevel: 'upper' },
  { base: 'think', past: 'thought', pp: 'thought', ar: 'يفكر', group: 'two_same', term: 'term1', minLevel: 'upper' },
  { base: 'find', past: 'found', pp: 'found', ar: 'يجد', group: 'two_same', term: 'term1', minLevel: 'upper' },
  { base: 'say', past: 'said', pp: 'said', ar: 'يقول', group: 'two_same', term: 'term1', minLevel: 'upper' },
  { base: 'cut', past: 'cut', pp: 'cut', ar: 'يقطع', group: 'same', term: 'term1', minLevel: 'upper' },
  { base: 'choose', past: 'chose', pp: 'chosen', ar: 'يختار', group: 'all_diff', term: 'term1', minLevel: 'prep' },
  { base: 'forget', past: 'forgot', pp: 'forgotten', ar: 'ينسى', group: 'all_diff', term: 'term1', minLevel: 'prep' },
  { base: 'begin', past: 'began', pp: 'begun', ar: 'يبدأ', group: 'all_diff', term: 'term1', minLevel: 'prep' },
  { base: 'break', past: 'broke', pp: 'broken', ar: 'يكسر', group: 'all_diff', term: 'term1', minLevel: 'prep' },

  // Term 2 verbs
  { base: 'sleep', past: 'slept', pp: 'slept', ar: 'ينام', group: 'two_same', term: 'term2', minLevel: 'lower' },
  { base: 'swim', past: 'swam', pp: 'swum', ar: 'يسبح', group: 'all_diff', term: 'term2', minLevel: 'lower' },
  { base: 'sing', past: 'sang', pp: 'sung', ar: 'يغني', group: 'all_diff', term: 'term2', minLevel: 'lower' },
  { base: 'fly', past: 'flew', pp: 'flown', ar: 'يطير', group: 'all_diff', term: 'term2', minLevel: 'lower' },
  { base: 'get', past: 'got', pp: 'got', ar: 'يحصل على', group: 'two_same', term: 'term2', minLevel: 'lower' },
  { base: 'sit', past: 'sat', pp: 'sat', ar: 'يجلس', group: 'two_same', term: 'term2', minLevel: 'lower' },
  { base: 'hit', past: 'hit', pp: 'hit', ar: 'يضرب', group: 'same', term: 'term2', minLevel: 'lower' },
  { base: 'drive', past: 'drove', pp: 'driven', ar: 'يقود', group: 'all_diff', term: 'term2', minLevel: 'upper' },
  { base: 'ride', past: 'rode', pp: 'ridden', ar: 'يركب', group: 'all_diff', term: 'term2', minLevel: 'upper' },
  { base: 'know', past: 'knew', pp: 'known', ar: 'يعرف', group: 'all_diff', term: 'term2', minLevel: 'upper' },
  { base: 'grow', past: 'grew', pp: 'grown', ar: 'ينمو', group: 'all_diff', term: 'term2', minLevel: 'upper' },
  { base: 'bring', past: 'brought', pp: 'brought', ar: 'يحضر', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'teach', past: 'taught', pp: 'taught', ar: 'يعلّم', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'catch', past: 'caught', pp: 'caught', ar: 'يمسك', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'feel', past: 'felt', pp: 'felt', ar: 'يشعر', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'build', past: 'built', pp: 'built', ar: 'يبني', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'tell', past: 'told', pp: 'told', ar: 'يخبر', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'sell', past: 'sold', pp: 'sold', ar: 'يبيع', group: 'two_same', term: 'term2', minLevel: 'upper' },
  { base: 'wear', past: 'wore', pp: 'worn', ar: 'يرتدي', group: 'all_diff', term: 'term2', minLevel: 'prep' },
  { base: 'keep', past: 'kept', pp: 'kept', ar: 'يحافظ', group: 'two_same', term: 'term2', minLevel: 'prep' },
  { base: 'leave', past: 'left', pp: 'left', ar: 'يغادر', group: 'two_same', term: 'term2', minLevel: 'prep' },
  { base: 'send', past: 'sent', pp: 'sent', ar: 'يرسل', group: 'two_same', term: 'term2', minLevel: 'prep' },
  { base: 'spend', past: 'spent', pp: 'spent', ar: 'يقضي / ينفق', group: 'two_same', term: 'term2', minLevel: 'prep' },
  { base: 'cost', past: 'cost', pp: 'cost', ar: 'يكلف', group: 'same', term: 'term2', minLevel: 'prep' },
];

function gradeToLevel(gradeId: string): 'lower' | 'upper' | 'prep' {
  if (gradeId === 'grade-1p' || gradeId === 'grade-2p' || gradeId === 'grade-3p') return 'lower';
  if (gradeId.endsWith('p')) return 'upper';
  return 'prep';
}

function allowVerbForLevel(verbLevel: IrregularVerb['minLevel'], currentLevel: 'lower' | 'upper' | 'prep'): boolean {
  if (currentLevel === 'prep') return true;
  if (currentLevel === 'upper') return verbLevel === 'lower' || verbLevel === 'upper';
  return verbLevel === 'lower';
}

function normalizeGradeId(rawId: string | undefined, list: GradeDefinition[]): string {
  if (rawId && list.some((g) => g.id === rawId)) return rawId;
  return list[0]?.id ?? 'grade-1p';
}

interface EnglishPhonicsVerbsPanelProps {
  gradeId?: string;
  grades?: GradeDefinition[];
  studentId?: string | null;
}

export function EnglishPhonicsVerbsPanel({
  gradeId,
  grades = BUILT_IN_GRADES,
  studentId,
}: EnglishPhonicsVerbsPanelProps) {
  const gradeOptions = grades.length > 0 ? grades : BUILT_IN_GRADES;
  const [selectedGradeId, setSelectedGradeId] = useState<string>(() =>
    normalizeGradeId(gradeId, gradeOptions),
  );
  const [selectedTerm, setSelectedTerm] = useState<StudyTerm>('term1');
  const [tab, setTab] = useState<'phonics' | 'verbs' | 'quiz'>('phonics');
  const [verbFilter, setVerbFilter] = useState<'all' | IrregularVerb['group']>('all');
  const [verbSearch, setVerbSearch] = useState('');
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizAnswer, setQuizAnswer] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    setSelectedGradeId(normalizeGradeId(gradeId, gradeOptions));
    setQuizIdx(0);
    setQuizAnswer(null);
    setQuizScore(0);
  }, [gradeId, gradeOptions]);

  const currentGradeObj = useMemo(
    () => gradeOptions.find((g) => g.id === selectedGradeId) ?? gradeOptions[0],
    [gradeOptions, selectedGradeId],
  );
  const currentLevel = useMemo(() => gradeToLevel(selectedGradeId), [selectedGradeId]);

  const phonicsForGradeTerm = useMemo(
    () =>
      PHONICS_RULES.filter(
        (r) => r.term === selectedTerm && r.gradeIds.includes(selectedGradeId),
      ),
    [selectedGradeId, selectedTerm],
  );

  const verbsForGradeTerm = useMemo(
    () =>
      IRREGULAR_VERBS.filter(
        (v) => v.term === selectedTerm && allowVerbForLevel(v.minLevel, currentLevel),
      ),
    [selectedTerm, currentLevel],
  );

  const filteredVerbs = useMemo(() => {
    const q = verbSearch.trim().toLowerCase();
    return verbsForGradeTerm.filter((v) => {
      if (verbFilter !== 'all' && v.group !== verbFilter) return false;
      if (!q) return true;
      return `${v.base} ${v.past} ${v.pp} ${v.ar}`.toLowerCase().includes(q);
    });
  }, [verbsForGradeTerm, verbFilter, verbSearch]);

  const quizQuestions = useMemo(
    () =>
      verbsForGradeTerm
        .filter((v) => v.base !== 'be (am/is/are)')
        .map((v, idx) => {
          const askPp = currentLevel !== 'lower' && idx % 2 === 1;
          const correct = askPp ? v.pp : v.past;
          const distractor1 = `${v.base}ed`;
          const distractor2 = askPp ? v.past : v.pp;
          const pool = Array.from(
            new Set([correct, distractor1, distractor2, `${v.base}ing`]),
          ).slice(0, 3);
          const options = [...pool].sort(
            (a, b) => ((a.charCodeAt(0) + idx) % 5) - ((b.charCodeAt(0) + idx) % 5),
          );
          return {
            verb: v,
            askPp,
            prompt: askPp
              ? `ما التصريف الثالث (P.P.) للفعل «${v.base}» (${v.ar})؟`
              : `ما التصريف الثاني (Past) للفعل «${v.base}» (${v.ar})؟`,
            correct,
            options,
          };
        }),
    [verbsForGradeTerm, currentLevel],
  );

  const currentQ = quizQuestions.length > 0 ? quizQuestions[quizIdx % quizQuestions.length] : null;

  const handleSelectGrade = (nextId: string) => {
    setSelectedGradeId(nextId);
    setQuizIdx(0);
    setQuizAnswer(null);
    setQuizScore(0);
    setVerbSearch('');
  };

  const handleSelectTerm = (nextTerm: StudyTerm) => {
    setSelectedTerm(nextTerm);
    setQuizIdx(0);
    setQuizAnswer(null);
    setQuizScore(0);
    setVerbSearch('');
  };

  const handleAnswerQuiz = (opt: string) => {
    if (!currentQ || quizAnswer !== null) return;
    setQuizAnswer(opt);
    const ok = opt === currentQ.correct;
    if (ok) {
      playCorrectSound();
      setQuizScore((s) => s + 1);
      addBonusStars(1, studentId);
    } else {
      playWrongSound();
    }
    speakSmart(`${currentQ.verb.base}. ${currentQ.verb.past}. ${currentQ.verb.pp}`, { lang: 'en' });
  };

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="bg-surface border border-border-hairline rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5B4B8A] text-white flex items-center justify-center shrink-0">
              <Languages className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
                معمل الصوتيات والأفعال — {currentGradeObj?.shortName}
              </h2>
              <p className="text-xs text-ink-muted">
                مقسّم بالكامل حسب كل صف دراسي وكل ترم مستقل ({toArabicDigits(PHONICS_RULES.length)} قاعدة صوتيات · {toArabicDigits(IRREGULAR_VERBS.length)} فعلاً شاذاً ناطقاً).
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-xl self-start">
            {[
              { id: 'phonics' as const, label: `الصوتيات (${toArabicDigits(phonicsForGradeTerm.length)})` },
              { id: 'verbs' as const, label: `الأفعال (${toArabicDigits(verbsForGradeTerm.length)})` },
              { id: 'quiz' as const, label: 'تحدي التصريف' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  tab === t.id ? 'bg-surface text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Strict Grade & Term Isolation Bar */}
        <div className="bg-surface-muted rounded-2xl p-3 space-y-3 border border-border-hairline/70">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
              <GraduationCap className="w-4 h-4 text-[#5B4B8A]" aria-hidden="true" />
              <span>السنة الدراسية (كل صف مستقل):</span>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-surface rounded-xl border border-border-hairline">
              <button
                type="button"
                onClick={() => handleSelectTerm('term1')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                  selectedTerm === 'term1'
                    ? 'bg-[#5B4B8A] text-white shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                الترم الأول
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
                الترم الثاني
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {gradeOptions.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleSelectGrade(g.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer whitespace-nowrap border transition-colors ${
                  g.id === selectedGradeId
                    ? 'bg-ink text-white border-ink shadow-xs'
                    : 'bg-surface border-border-hairline text-ink-muted hover:border-ink/40 hover:text-ink'
                }`}
              >
                {g.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: PHONICS */}
      {tab === 'phonics' && (
        phonicsForGradeTerm.length === 0 ? (
          <div className="bg-surface border border-border-hairline rounded-2xl p-6 text-center text-sm text-ink-muted">
            هذا الصف يركز أكثر على الأفعال الشاذة والمفردات في {selectedTerm === 'term1' ? 'الترم الأول' : 'الترم الثاني'}. جرّب تبويب «الأفعال»!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {phonicsForGradeTerm.map((rule) => (
              <article
                key={rule.pattern}
                className="bg-surface border border-border-hairline rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    dir="ltr"
                    className="font-display text-2xl font-extrabold text-[#5B4B8A] bg-[#F0EDF8] px-3 py-1 rounded-xl"
                  >
                    {rule.pattern}
                  </span>
                  <span className="text-xs font-bold text-ink-muted text-left">{rule.soundHint}</span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {rule.examples.map((ex) => (
                    <button
                      key={ex.word}
                      type="button"
                      onClick={() => speakSmart(ex.word, { lang: 'en' })}
                      className="flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl bg-canvas border border-border-hairline hover:border-[#5B4B8A] cursor-pointer text-left transition-colors"
                      title="اضغط للنطق"
                    >
                      <div className="min-w-0">
                        <p dir="ltr" className="text-xs font-extrabold text-ink truncate">
                          {ex.word}
                        </p>
                        <p className="text-[10px] text-ink-muted truncate">{ex.ar}</p>
                      </div>
                      <Volume2 className="w-3.5 h-3.5 text-[#5B4B8A] shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {/* TAB 2: IRREGULAR VERBS */}
      {tab === 'verbs' && (
        <div className="space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: `الكل (${toArabicDigits(verbsForGradeTerm.length)})` },
                { id: 'all_diff' as const, label: '٣ تصاريف مختلفة' },
                { id: 'two_same' as const, label: 'تصريفان متشابهان' },
                { id: 'same' as const, label: 'كلها متشابهة' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVerbFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    verbFilter === f.id
                      ? 'bg-[#5B4B8A] text-white'
                      : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-56">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={verbSearch}
                onChange={(e) => setVerbSearch(e.target.value)}
                placeholder="ابحث عن فعل..."
                className="w-full pr-8 pl-3 py-2 rounded-xl border border-border-hairline bg-surface text-xs text-ink focus:border-[#5B4B8A] focus:outline-none"
              />
            </div>
          </div>

          <div className="bg-surface border border-border-hairline rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead className="bg-[#F0EDF8] text-[#433668] font-extrabold">
                  <tr>
                    <th className="px-3 py-2.5">المعنى</th>
                    <th className="px-3 py-2.5 text-left" dir="ltr">Base (V1)</th>
                    <th className="px-3 py-2.5 text-left" dir="ltr">Past (V2)</th>
                    <th className="px-3 py-2.5 text-left" dir="ltr">P.P. (V3)</th>
                    <th className="px-3 py-2.5 text-center">نطق</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-hairline">
                  {filteredVerbs.map((v) => (
                    <tr key={v.base} className="hover:bg-canvas/70">
                      <td className="px-3 py-2.5 font-bold text-ink">{v.ar}</td>
                      <td className="px-3 py-2.5 text-left font-extrabold text-[#15489E]" dir="ltr">
                        {v.base}
                      </td>
                      <td className="px-3 py-2.5 text-left font-bold text-[#DC6B2F]" dir="ltr">
                        {v.past}
                      </td>
                      <td className="px-3 py-2.5 text-left font-bold text-[#0F6A5B]" dir="ltr">
                        {v.pp}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => speakSmart(`${v.base}. ${v.past}. ${v.pp}`, { lang: 'en', rate: 0.85 })}
                          aria-label={`نطق ${v.base}`}
                          className="p-1.5 rounded-lg bg-[#F0EDF8] text-[#5B4B8A] hover:bg-[#5B4B8A] hover:text-white cursor-pointer transition-colors"
                        >
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: QUICK VERB QUIZ */}
      {tab === 'quiz' && currentQ && (
        <div className="max-w-xl mx-auto bg-surface border border-border-hairline rounded-2xl p-6 space-y-5 text-center">
          <div className="flex items-center justify-between text-xs font-bold text-ink-muted tabular-nums">
            <span>
              {currentGradeObj?.shortName} · {selectedTerm === 'term1' ? 'ترم ١' : 'ترم ٢'} · سؤال{' '}
              {toArabicDigits((quizIdx % quizQuestions.length) + 1)} / {toArabicDigits(quizQuestions.length)}
            </span>
            <span className="inline-flex items-center gap-1 text-gold">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              النقاط: {toArabicDigits(quizScore)}
            </span>
          </div>

          <h3 className="font-display text-lg sm:text-xl font-extrabold text-ink">
            {currentQ.prompt}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {currentQ.options.map((opt) => {
              const picked = quizAnswer === opt;
              const isRight = opt === currentQ.correct;
              let cls = 'bg-canvas border-border-hairline text-ink hover:border-[#5B4B8A]';
              if (quizAnswer !== null) {
                if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-800';
                else if (picked) cls = 'bg-rose-50 border-rose-500 text-rose-800';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={quizAnswer !== null}
                  onClick={() => handleAnswerQuiz(opt)}
                  dir="ltr"
                  className={`py-3 px-4 rounded-xl border-2 text-base font-extrabold cursor-pointer transition-colors ${cls}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {quizAnswer !== null && (
            <div className="space-y-3 pt-1">
              <p
                className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                  quizAnswer === currentQ.correct ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {quizAnswer === currentQ.correct ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                <span dir="ltr">
                  {currentQ.verb.base} → {currentQ.verb.past} → {currentQ.verb.pp}
                </span>
              </p>

              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswer(null);
                    setQuizIdx((i) => (i + 1) % quizQuestions.length);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#5B4B8A] text-white text-xs sm:text-sm font-bold cursor-pointer hover:opacity-90"
                >
                  السؤال التالي ←
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuizAnswer(null);
                    setQuizIdx(0);
                    setQuizScore(0);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl bg-surface-muted text-ink text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  إعادة
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
