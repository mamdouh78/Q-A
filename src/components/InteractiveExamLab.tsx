import {
  BookOpenText,
  CheckCircle2,
  Link2,
  MapPin,
  RotateCcw,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  MAP_ACTIVITIES,
  MATCHING_ACTIVITIES,
  type MapActivity,
  type MatchingActivity,
  PASSAGE_ACTIVITIES,
  type PassageActivity,
} from '../data/interactiveExamActivities';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import {
  ARABIC_OPTION_LETTERS,
  ENGLISH_OPTION_LETTERS,
  gradeWrittenAnswer,
} from '../lib/answerGrading';
import { recordLabCompletion } from '../lib/achievements';
import { playCelebrationSound, playCorrectSound } from '../lib/soundEffects';

type LabSection = 'matching' | 'passages' | 'maps';

const PAIR_BADGE_LABELS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
const PAIR_COLORS = [
  'bg-[#E6F2EF] border-[#0F6A5B] text-[#0B5246]',
  'bg-[#E8F0F7] border-[#1E4E79] text-[#163B5C]',
  'bg-[#F7F1E2] border-[#A67921] text-[#7A540E]',
  'bg-[#EFECF6] border-[#5B4B8A] text-[#433668]',
];

function stableShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = seed + 17;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function speakText(text: string, lang: 'ar' | 'en' = 'ar'): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === 'en' ? 'en-US' : 'ar-EG';
    utter.rate = 0.92;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function MatchingBoard({ activity }: { activity: MatchingActivity }) {
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  // map leftPairId -> rightPairId
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setSelectedLeft(null);
    setMatches({});
    setChecked(false);
  }, [activity.id]);

  const rightItems = useMemo(
    () => stableShuffle(activity.pairs, shuffleSeed + activity.id.length),
    [activity, shuffleSeed],
  );

  const pairOrderIds = activity.pairs.map((p) => p.id);

  const handleRightClick = (rightId: string) => {
    if (checked) return;
    if (!selectedLeft) return;
    setMatches((prev) => {
      const next = { ...prev };
      // remove any existing link pointing to rightId
      Object.keys(next).forEach((k) => {
        if (next[k] === rightId) delete next[k];
      });
      next[selectedLeft] = rightId;
      return next;
    });
    setSelectedLeft(null);
  };

  const matchedCount = Object.keys(matches).length;
  const total = activity.pairs.length;
  const correctCount = activity.pairs.filter((p) => matches[p.id] === p.id).length;

  return (
    <div className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            {SUBJECT_MAP[activity.subjectId]?.name || activity.subjectId} · {activity.gradeLabel} · {activity.sourceStyle}
          </p>
          <h3 className="font-display text-xl font-bold text-ink">{activity.title}</h3>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">{activity.tip}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMatches({});
            setSelectedLeft(null);
            setChecked(false);
            setShuffleSeed((s) => s + 3);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-hairline text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          إعادة الترتيب
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Column A */}
        <div className="space-y-3">
          <p className="text-sm font-bold text-ink border-b border-border-hairline pb-2">
            العمود (أ)
          </p>
          {activity.pairs.map((pair, idx) => {
            const linkedRight = matches[pair.id];
            const isSelected = selectedLeft === pair.id;
            const isCorrect = checked && linkedRight === pair.id;
            const colorCls = PAIR_COLORS[idx % PAIR_COLORS.length];

            let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent';
            if (isSelected) cls = 'bg-accent text-white border-accent font-bold';
            else if (checked) {
              cls = isCorrect
                ? 'bg-success-soft border-success text-success font-semibold'
                : 'bg-danger-soft border-danger text-danger font-semibold';
            } else if (linkedRight) {
              cls = `${colorCls} font-semibold`;
            }

            return (
              <button
                key={pair.id}
                type="button"
                onClick={() => {
                  if (checked) return;
                  if (selectedLeft === pair.id) {
                    setSelectedLeft(null);
                  } else if (linkedRight) {
                    setMatches((prev) => {
                      const next = { ...prev };
                      delete next[pair.id];
                      return next;
                    });
                    setSelectedLeft(pair.id);
                  } else {
                    setSelectedLeft(pair.id);
                  }
                }}
                className={`w-full px-4 py-3.5 rounded-xl border text-right text-sm sm:text-base flex items-center justify-between gap-3 transition-colors cursor-pointer ${cls}`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold shrink-0">
                    ({PAIR_BADGE_LABELS[idx] || idx + 1})
                  </span>
                  <span>{pair.left}</span>
                </span>
                {checked ? (
                  isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )
                ) : linkedRight ? (
                  <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Column B */}
        <div className="space-y-3">
          <p className="text-sm font-bold text-ink border-b border-border-hairline pb-2">
            العمود (ب)
          </p>
          {rightItems.map((pair) => {
            const linkedLeftId = Object.keys(matches).find((k) => matches[k] === pair.id);
            const linkedLeftIdx = linkedLeftId ? pairOrderIds.indexOf(linkedLeftId) : -1;
            const isCorrect = checked && linkedLeftId === pair.id;
            const isWrong = checked && linkedLeftId !== undefined && linkedLeftId !== pair.id;
            const colorCls =
              linkedLeftIdx >= 0 ? PAIR_COLORS[linkedLeftIdx % PAIR_COLORS.length] : '';

            let cls = selectedLeft
              ? 'bg-canvas border-accent/60 border-dashed text-ink hover:bg-accent-soft'
              : 'bg-canvas border-border-hairline text-ink';
            if (checked) {
              cls = isCorrect
                ? 'bg-success-soft border-success text-success font-semibold'
                : isWrong
                  ? 'bg-danger-soft border-danger text-danger font-semibold'
                  : 'bg-canvas border-border-hairline text-ink-muted';
            } else if (linkedLeftId) {
              cls = `${colorCls} font-semibold`;
            }

            return (
              <button
                key={pair.id}
                type="button"
                disabled={checked}
                onClick={() => handleRightClick(pair.id)}
                className={`w-full px-4 py-3.5 rounded-xl border text-right text-sm sm:text-base flex items-center justify-between gap-3 transition-colors ${
                  checked ? 'cursor-default' : 'cursor-pointer'
                } ${cls}`}
              >
                <span>{pair.right}</span>
                {linkedLeftIdx >= 0 && (
                  <span className="font-mono text-xs font-bold shrink-0 px-2 py-0.5 rounded bg-surface/70">
                    {PAIR_BADGE_LABELS[linkedLeftIdx] || linkedLeftIdx + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer / Result */}
      <div className="pt-4 border-t border-border-hairline flex flex-wrap items-center justify-between gap-4">
        {checked ? (
          <div className="space-y-1">
            <p
              className={`text-base font-extrabold ${
                correctCount === total ? 'text-success' : 'text-accent'
              }`}
            >
              النتيجة: {toArabicDigits(correctCount)} / {toArabicDigits(total)}{' '}
              {correctCount === total ? '— ممتاز! جميع التوصيلات صحيحة' : '— راجع الإجابات الصحيحة أدناه'}
            </p>
            {correctCount < total && (
              <p className="text-xs text-ink-muted">
                التوصيل الصحيح:{' '}
                {activity.pairs.map((p) => `${p.left} ← ${p.right}`).join(' · ')}
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-ink-muted tabular-nums">
            {selectedLeft
              ? 'الآن انقر على الإجابة المناسبة في العمود (ب)'
              : `تم توصيل ${toArabicDigits(matchedCount)} من ${toArabicDigits(total)}`}
          </p>
        )}

        <div className="flex items-center gap-2">
          {!checked ? (
            <button
              type="button"
              disabled={matchedCount === 0}
              onClick={() => {
                setChecked(true);
                recordLabCompletion('matching');
                if (correctCount === total) playCelebrationSound();
                else playCorrectSound();
              }}
              className="px-6 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default"
            >
              تصحيح التوصيل
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMatches({});
                setChecked(false);
                setSelectedLeft(null);
              }}
              className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
            >
              حاول مرة أخرى
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PassageBoard({ activity }: { activity: PassageActivity }) {
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [writtenAnswers, setWrittenAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    stopSpeaking();
    setSpeaking(false);
    setMcqAnswers({});
    setWrittenAnswers({});
    setChecked(false);
    return () => stopSpeaking();
  }, [activity.id]);

  const isEn = activity.lang === 'en';
  const letters = isEn ? ENGLISH_OPTION_LETTERS : ARABIC_OPTION_LETTERS;

  const evalResults = activity.questions.map((q) => {
    if (q.type === 'mcq') {
      const val = mcqAnswers[q.id];
      return { q, ok: val === q.correctOptionIndex, answered: val !== undefined };
    }
    const raw = writtenAnswers[q.id] || '';
    const graded = gradeWrittenAnswer(
      {
        id: q.id,
        gradeId: '',
        subjectId: activity.subjectId,
        term: 'term1',
        type: 'qa',
        difficulty: 'medium',
        prompt: q.prompt,
        answer: q.answer,
        acceptedAnswers: q.acceptedAnswers,
        keywords: q.keywords,
      },
      raw,
    );
    return {
      q,
      ok: graded.status === 'correct',
      partial: graded.status === 'partial',
      answered: raw.trim().length > 0,
    };
  });

  const correctTotal = evalResults.filter((r) => r.ok).length;

  return (
    <div className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            {SUBJECT_MAP[activity.subjectId]?.name || activity.subjectId} · {activity.gradeLabel} · {activity.sourceStyle}
          </p>
          <h3 className="font-display text-xl font-bold text-ink">{activity.title}</h3>
        </div>

        <button
          type="button"
          onClick={() => {
            if (speaking) {
              stopSpeaking();
              setSpeaking(false);
            } else {
              const started = speakText(activity.passage, activity.lang);
              setSpeaking(started);
            }
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-hairline text-xs font-semibold text-ink hover:border-accent hover:text-accent transition-colors cursor-pointer"
        >
          {speaking ? (
            <>
              <VolumeX className="w-4 h-4" aria-hidden="true" />
              إيقاف القراءة
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              استمع للقطعة بالصوت
            </>
          )}
        </button>
      </div>

      {/* Authentic Exam Passage Frame */}
      <div
        dir={isEn ? 'ltr' : 'rtl'}
        className={`rounded-xl bg-[#FAFCFB] border-2 border-ink/20 p-5 sm:p-6 leading-[2] text-base sm:text-lg text-ink font-medium ${
          isEn ? 'text-left' : 'text-right'
        }`}
      >
        {activity.passage}
      </div>

      {/* Connected Questions */}
      <div className="space-y-5">
        {evalResults.map(({ q, ok, partial, answered }, idx) => (
          <div
            key={q.id}
            className="space-y-3 pb-5 border-b border-border-hairline/80 last:border-b-0 last:pb-0"
          >
            <p
              dir={isEn ? 'ltr' : 'rtl'}
              className={`font-semibold text-ink text-sm sm:text-base ${
                isEn ? 'text-left' : 'text-right'
              }`}
            >
              {toArabicDigits(idx + 1)}) {q.prompt}
            </p>

            {q.type === 'mcq' && q.options ? (
              <div
                dir={isEn ? 'ltr' : 'rtl'}
                className="grid grid-cols-1 sm:grid-cols-2 gap-2"
              >
                {q.options.map((opt, optIdx) => {
                  const selected = mcqAnswers[q.id] === optIdx;
                  const isCorrectOpt = optIdx === q.correctOptionIndex;
                  let cls = selected
                    ? 'bg-accent-soft border-accent text-accent font-semibold'
                    : 'bg-canvas border-border-hairline text-ink hover:border-accent/50';
                  if (checked) {
                    if (isCorrectOpt) cls = 'bg-success-soft border-success text-success font-semibold';
                    else if (selected) cls = 'bg-danger-soft border-danger text-danger font-semibold';
                    else cls = 'bg-canvas border-border-hairline text-ink-muted opacity-70';
                  }
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={checked}
                      onClick={() => setMcqAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={`px-3.5 py-2.5 rounded-lg border text-sm flex items-center gap-2 transition-colors ${
                        isEn ? 'text-left' : 'text-right'
                      } ${checked ? 'cursor-default' : 'cursor-pointer'} ${cls}`}
                    >
                      <span className="font-mono text-xs font-bold shrink-0">
                        ({letters[optIdx] || optIdx + 1})
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={2}
                disabled={checked}
                dir={isEn ? 'ltr' : 'rtl'}
                value={writtenAnswers[q.id] || ''}
                onChange={(e) =>
                  setWrittenAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                }
                placeholder={isEn ? 'Write your answer here...' : 'اكتب إجابتك هنا من فهمك للقطعة...'}
                className={`w-full px-4 py-2 rounded-lg border border-border-hairline bg-canvas/60 text-sm sm:text-base text-ink focus:bg-surface focus:border-accent focus:outline-none ${
                  isEn ? 'text-left' : 'text-right'
                }`}
              />
            )}

            {checked && (
              <div
                className={`rounded-lg px-4 py-2.5 text-xs sm:text-sm border ${
                  ok
                    ? 'bg-success-soft/70 border-success/30 text-success'
                    : partial
                      ? 'bg-gold-soft/70 border-gold/30 text-ink'
                      : 'bg-danger-soft/70 border-danger/30 text-danger'
                }`}
              >
                <p className="font-bold">
                  {!answered
                    ? 'لم تتم الإجابة'
                    : ok
                      ? 'إجابة صحيحة ✓'
                      : partial
                        ? 'إجابة جزئية — قارنها بالنموذج'
                        : 'راجع الإجابة النموذجية'}
                </p>
                <p className="text-ink mt-0.5">الإجابة النموذجية: {q.answer}</p>
                {q.explanation && <p className="text-ink-muted mt-0.5">{q.explanation}</p>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-border-hairline flex flex-wrap items-center justify-between gap-3">
        {checked ? (
          <p className="text-base font-extrabold text-ink">
            نتيجتك في القطعة: {toArabicDigits(correctTotal)} / {toArabicDigits(activity.questions.length)}
          </p>
        ) : (
          <p className="text-xs text-ink-muted">أجب عن جميع أسئلة القطعة ثم اضغط تصحيح.</p>
        )}

        {!checked ? (
          <button
            type="button"
            onClick={() => {
              setChecked(true);
              recordLabCompletion('passage');
              if (correctTotal === activity.questions.length) playCelebrationSound();
              else playCorrectSound();
            }}
            className="px-6 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            تصحيح أسئلة القطعة
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setMcqAnswers({});
              setWrittenAnswers({});
              setChecked(false);
            }}
            className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </div>
  );
}

function BlankMapSvg({
  activity,
  activePin,
  answers,
  checked,
  onSelectPin,
}: {
  activity: MapActivity;
  activePin: number;
  answers: Record<number, number>;
  checked: boolean;
  onSelectPin: (num: number) => void;
}) {
  return (
    <div className="w-full rounded-xl overflow-hidden border-2 border-ink/25 bg-[#DDF0FA]">
      <svg
        viewBox="0 0 600 420"
        className="w-full h-auto block select-none"
        role="img"
        aria-label={activity.title}
      >
        {activity.mapKind === 'egypt' ? (
          <>
            {/* Sea labels area (subtle waves) */}
            <rect x="0" y="0" width="600" height="420" fill="#DDF0FA" />
            {/* Mediterranean wave lines */}
            <path d="M20 45 Q60 35 100 45 T180 45 T260 45 T340 45 T420 45" fill="none" stroke="#9FCCE3" strokeWidth="2" />
            {/* Libya & Sudan surrounding land */}
            <path d="M0 78 L112 78 L112 375 L0 375 Z" fill="#EFECE2" stroke="#D1CBB9" strokeWidth="1" />
            <path d="M112 375 L465 375 L480 420 L0 420 L0 375 Z" fill="#EFECE2" stroke="#D1CBB9" strokeWidth="1" />
            {/* Egypt Main Landmass */}
            <path
              d="M112 78 Q185 88 265 82 Q305 64 332 62 Q358 66 378 88 L402 108 L408 145 L428 190 L460 250 L498 310 L512 365 L480 375 L112 375 Z"
              fill="#F5E9C8"
              stroke="#6B5C3E"
              strokeWidth="2.5"
            />
            {/* Sinai Peninsula */}
            <path
              d="M396 84 L452 72 L475 110 L466 150 L432 182 L404 128 Z"
              fill="#F2E2B6"
              stroke="#6B5C3E"
              strokeWidth="2.2"
            />
            {/* Nile Delta */}
            <path
              d="M286 67 Q325 58 362 72 L342 128 L314 128 Z"
              fill="#C7E6B6"
              stroke="#5A8E4A"
              strokeWidth="1.5"
            />
            {/* Nile River */}
            <path
              d="M332 126 C340 165 322 200 338 238 C355 272 346 310 330 338"
              fill="none"
              stroke="#2C82C9"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Lake Nasser */}
            <ellipse cx="326" cy="356" rx="18" ry="22" fill="#2C82C9" opacity="0.85" />
            {/* Suez Canal dashed blue line */}
            <path
              d="M380 76 L392 128"
              fill="none"
              stroke="#1E68A8"
              strokeWidth="3"
              strokeDasharray="5 3"
            />
            {/* Compass rose */}
            <g transform="translate(55, 130)">
              <circle r="22" fill="#FFFFFF" opacity="0.85" stroke="#6B5C3E" strokeWidth="1" />
              <text x="0" y="-6" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#13221F">ش</text>
              <line x1="0" y1="2" x2="0" y2="14" stroke="#13221F" strokeWidth="1.5" />
              <line x1="-10" y1="8" x2="10" y2="8" stroke="#13221F" strokeWidth="1" />
            </g>
          </>
        ) : (
          <>
            <rect x="0" y="0" width="600" height="420" fill="#DDF0FA" />
            {/* North Africa / Arab African Wing */}
            <path
              d="M80 120 Q150 92 225 108 L268 135 L312 125 L340 165 L350 250 L325 320 L240 310 L170 290 L105 265 L75 215 Z"
              fill="#F5E9C8"
              stroke="#6B5C3E"
              strokeWidth="2.2"
            />
            {/* Arab Asian Wing (Arabian Peninsula + Levant + Iraq) */}
            <path
              d="M358 108 L430 92 L475 112 L495 160 L542 195 L520 265 L455 292 L398 282 L365 210 Z"
              fill="#EFE0B2"
              stroke="#6B5C3E"
              strokeWidth="2.2"
            />
            {/* Strait highlights */}
            <line x1="115" y1="100" x2="132" y2="112" stroke="#1E68A8" strokeWidth="4" />
            <line x1="365" y1="258" x2="395" y2="275" stroke="#1E68A8" strokeWidth="4" />
            <line x1="488" y1="175" x2="508" y2="188" stroke="#1E68A8" strokeWidth="4" />
            {/* Europe silhouette */}
            <path d="M90 0 L410 0 L390 60 L260 66 L150 86 L90 70 Z" fill="#E8EAE6" stroke="#C5C9C1" strokeWidth="1" />
          </>
        )}

        {/* Interactive Numbered Pins */}
        {activity.pins.map((pin) => {
          const cx = (pin.x / 100) * 600;
          const cy = (pin.y / 100) * 420;
          const isActive = activePin === pin.number;
          const picked = answers[pin.number];
          const isCorrect = checked && picked === pin.correctOptionIndex;
          const isWrong = checked && picked !== pin.correctOptionIndex;

          let fill = '#15489E';
          if (checked) fill = isCorrect ? '#047857' : isWrong ? '#B91C1C' : '#64748B';
          else if (isActive) fill = '#0F6A5B';
          else if (picked !== undefined) fill = '#A67921';

          return (
            <g
              key={pin.number}
              transform={`translate(${cx}, ${cy})`}
              onClick={() => onSelectPin(pin.number)}
              className="cursor-pointer"
            >
              {isActive && (
                <circle r="24" fill={fill} opacity="0.22" />
              )}
              <circle r={isActive ? 18 : 15} fill={fill} stroke="#FFFFFF" strokeWidth="2.5" />
              <text
                x="0"
                y="5"
                textAnchor="middle"
                fontSize="13"
                fontWeight="bold"
                fill="#FFFFFF"
                style={{ fontFamily: 'Cairo, sans-serif' }}
              >
                {toArabicDigits(pin.number)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function MapBoard({ activity }: { activity: MapActivity }) {
  const [activePinNum, setActivePinNum] = useState<number>(activity.pins[0]?.number || 1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    setActivePinNum(activity.pins[0]?.number || 1);
    setAnswers({});
    setChecked(false);
  }, [activity.id, activity.pins]);

  const activePin = activity.pins.find((p) => p.number === activePinNum) || activity.pins[0];
  const answeredCount = Object.keys(answers).length;
  const correctCount = activity.pins.filter((p) => answers[p.number] === p.correctOptionIndex).length;

  return (
    <div className="bg-surface border border-border-hairline rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-hairline pb-4">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            الدراسات الاجتماعية · {activity.gradeLabel}
          </p>
          <h3 className="font-display text-xl font-bold text-ink">{activity.title}</h3>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">{activity.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAnswers({});
            setChecked(false);
            setActivePinNum(activity.pins[0]?.number || 1);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-hairline text-xs font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          إعادة الخريطة
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <BlankMapSvg
            activity={activity}
            activePin={activePinNum}
            answers={answers}
            checked={checked}
            onSelectPin={(num) => setActivePinNum(num)}
          />
          <p className="text-xs text-ink-muted text-center">
            انقر على أي رقم داخل الخريطة (من {toArabicDigits(1)} إلى {toArabicDigits(activity.pins.length)}) لتحديد الإجابة الصحيحة له.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {/* Quick Pin Selector */}
          <div className="flex flex-wrap gap-2">
            {activity.pins.map((p) => {
              const isAct = p.number === activePinNum;
              const picked = answers[p.number];
              const isOk = checked && picked === p.correctOptionIndex;
              const isBad = checked && picked !== p.correctOptionIndex;

              let cls = 'bg-surface-muted text-ink border-transparent';
              if (checked) {
                cls = isOk
                  ? 'bg-success-soft text-success border-success'
                  : isBad
                    ? 'bg-danger-soft text-danger border-danger'
                    : 'bg-surface-muted text-ink-muted border-transparent';
              } else if (isAct) {
                cls = 'bg-accent text-white border-accent';
              } else if (picked !== undefined) {
                cls = 'bg-gold-soft text-gold border-gold/40';
              }

              return (
                <button
                  key={p.number}
                  type="button"
                  onClick={() => setActivePinNum(p.number)}
                  className={`w-10 h-10 rounded-lg border font-mono text-sm font-bold transition-colors cursor-pointer ${cls}`}
                >
                  {toArabicDigits(p.number)}
                </button>
              );
            })}
          </div>

          {/* Active Pin Question */}
          {activePin && (
            <div className="bg-canvas border border-border-hairline rounded-xl p-5 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-bold text-accent">
                  السؤال ({toArabicDigits(activePin.number)}) على الخريطة
                </p>
                <p className="font-display text-base font-bold text-ink leading-relaxed">
                  {activePin.prompt}
                </p>
                {!checked && (
                  <p className="text-[11px] text-ink-muted">تلميح: {activePin.hint}</p>
                )}
              </div>

              <div className="space-y-2">
                {activePin.options.map((opt, idx) => {
                  const selected = answers[activePin.number] === idx;
                  const isCorrectOpt = idx === activePin.correctOptionIndex;
                  let cls = selected
                    ? 'bg-accent-soft border-accent text-accent font-semibold'
                    : 'bg-surface border-border-hairline text-ink hover:border-accent/50';
                  if (checked) {
                    if (isCorrectOpt) cls = 'bg-success-soft border-success text-success font-semibold';
                    else if (selected) cls = 'bg-danger-soft border-danger text-danger font-semibold';
                    else cls = 'bg-surface border-border-hairline text-ink-muted opacity-70';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        setAnswers((prev) => ({ ...prev, [activePin.number]: idx }));
                        // Auto-advance to next unanswered pin for smooth UX
                        const nextUnanswered = activity.pins.find(
                          (p) => p.number > activePin.number && answers[p.number] === undefined,
                        );
                        if (nextUnanswered) {
                          window.setTimeout(() => setActivePinNum(nextUnanswered.number), 220);
                        }
                      }}
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-right text-sm flex items-center justify-between gap-2 transition-colors ${
                        checked ? 'cursor-default' : 'cursor-pointer'
                      } ${cls}`}
                    >
                      <span>{opt}</span>
                      {checked && isCorrectOpt && (
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      {checked && selected && !isCorrectOpt && (
                        <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {checked ? (
              <p className="text-base font-extrabold text-ink">
                الدرجة: {toArabicDigits(correctCount)} / {toArabicDigits(activity.pins.length)}
              </p>
            ) : (
              <span className="text-xs text-ink-muted tabular-nums">
                أجبت عن {toArabicDigits(answeredCount)} من {toArabicDigits(activity.pins.length)}
              </span>
            )}

            {!checked ? (
              <button
                type="button"
                disabled={answeredCount === 0}
                onClick={() => {
                  setChecked(true);
                  recordLabCompletion('map');
                  if (correctCount === activity.pins.length) playCelebrationSound();
                  else playCorrectSound();
                }}
                className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-default"
              >
                تصحيح الخريطة
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setChecked(false);
                }}
                className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                إعادة التدريب
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Model Legend shown after grading */}
      {checked && (
        <div className="pt-4 border-t border-border-hairline grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {activity.pins.map((p) => (
            <div key={p.number} className="px-3 py-2 rounded-lg bg-accent-soft/50 text-ink">
              <strong className="ml-1">({toArabicDigits(p.number)})</strong>
              {p.answer}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function InteractiveExamLab({ gradeId }: { gradeId: string }) {
  const [section, setSection] = useState<LabSection>('matching');

  const prioritizedMatching = useMemo(() => {
    const forGrade = MATCHING_ACTIVITIES.filter((a) => a.gradeIds.includes(gradeId));
    const rest = MATCHING_ACTIVITIES.filter((a) => !a.gradeIds.includes(gradeId));
    return [...forGrade, ...rest];
  }, [gradeId]);

  const prioritizedPassages = useMemo(() => {
    const forGrade = PASSAGE_ACTIVITIES.filter((a) => a.gradeIds.includes(gradeId));
    const rest = PASSAGE_ACTIVITIES.filter((a) => !a.gradeIds.includes(gradeId));
    return [...forGrade, ...rest];
  }, [gradeId]);

  const [selectedMatchId, setSelectedMatchId] = useState(prioritizedMatching[0]?.id || MATCHING_ACTIVITIES[0].id);
  const [selectedPassageId, setSelectedPassageId] = useState(prioritizedPassages[0]?.id || PASSAGE_ACTIVITIES[0].id);
  const [selectedMapId, setSelectedMapId] = useState(MAP_ACTIVITIES[0].id);

  useEffect(() => {
    setSelectedMatchId(prioritizedMatching[0]?.id || MATCHING_ACTIVITIES[0].id);
    setSelectedPassageId(prioritizedPassages[0]?.id || PASSAGE_ACTIVITIES[0].id);
  }, [gradeId, prioritizedMatching, prioritizedPassages]);

  const currentMatch = MATCHING_ACTIVITIES.find((a) => a.id === selectedMatchId) || prioritizedMatching[0];
  const currentPassage = PASSAGE_ACTIVITIES.find((a) => a.id === selectedPassageId) || prioritizedPassages[0];
  const currentMap = MAP_ACTIVITIES.find((a) => a.id === selectedMapId) || MAP_ACTIVITIES[0];

  return (
    <div className="space-y-6">
      {/* Sub-navigation for the 3 Interactive Lab Formats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            id: 'matching' as const,
            title: 'توصيل العمودين (أ و ب)',
            subtitle: `${toArabicDigits(MATCHING_ACTIVITIES.length)} تدريبات تفاعلية`,
            icon: Link2,
          },
          {
            id: 'passages' as const,
            title: 'قراءة متحررة ونحو',
            subtitle: `${toArabicDigits(PASSAGE_ACTIVITIES.length)} قطع عربي وإنجليزي بالصوت`,
            icon: BookOpenText,
          },
          {
            id: 'maps' as const,
            title: 'الخريطة الصماء التفاعلية',
            subtitle: 'خريطة مصر والوطن العربي',
            icon: MapPin,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`p-4 rounded-xl border text-right flex items-center gap-3.5 transition-colors cursor-pointer ${
                active
                  ? 'bg-accent-soft border-accent text-accent'
                  : 'bg-surface border-border-hairline text-ink hover:border-accent/50'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                  active ? 'bg-accent text-white' : 'bg-surface-muted text-ink-muted'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold">{item.title}</p>
                <p className="text-xs text-ink-muted mt-0.5">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {section === 'matching' && currentMatch && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {prioritizedMatching.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedMatchId(act.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  act.id === currentMatch.id
                    ? 'bg-accent text-white'
                    : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {act.title}
              </button>
            ))}
          </div>
          <MatchingBoard activity={currentMatch} />
        </div>
      )}

      {section === 'passages' && currentPassage && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {prioritizedPassages.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedPassageId(act.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  act.id === currentPassage.id
                    ? 'bg-accent text-white'
                    : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {act.title}
              </button>
            ))}
          </div>
          <PassageBoard activity={currentPassage} />
        </div>
      )}

      {section === 'maps' && currentMap && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {MAP_ACTIVITIES.map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => setSelectedMapId(act.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  act.id === currentMap.id
                    ? 'bg-accent text-white'
                    : 'bg-surface border border-border-hairline text-ink-muted hover:text-ink'
                }`}
              >
                {act.title}
              </button>
            ))}
          </div>
          <MapBoard activity={currentMap} />
        </div>
      )}
    </div>
  );
}
