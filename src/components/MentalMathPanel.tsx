import { Award, Calculator, CheckCircle2, Play, RotateCcw, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import {
  pickPraisePhrase,
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
  speakEncouragement,
} from '../lib/soundEffects';
import { speakSmart } from '../lib/speech';
import { addBonusStars } from '../lib/starBank';
import { CelebrationOverlay, type CelebrationMode } from './CelebrationOverlay';

type MathMode = 'table' | 'drill';
type OpKind = 'mul' | 'add' | 'sub' | 'div';

const MASTERED_TABLES_PREFIX = 'alidrisi_mul_mastered_v1_';

function loadMasteredTables(studentId?: string | null): number[] {
  try {
    const raw = localStorage.getItem(`${MASTERED_TABLES_PREFIX}${studentId || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

function saveMasteredTable(tableNum: number, studentId?: string | null): number[] {
  const prev = loadMasteredTables(studentId);
  if (prev.includes(tableNum)) return prev;
  const next = [...prev, tableNum];
  try {
    localStorage.setItem(`${MASTERED_TABLES_PREFIX}${studentId || 'guest'}`, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

interface DrillQuestion {
  prompt: string;
  answer: number;
  options: number[];
}

function makeDrillQuestion(op: OpKind, selectedTable: number): DrillQuestion {
  let a = 1;
  let b = 1;
  let answer = 0;
  let symbol = '×';

  if (op === 'mul') {
    a = selectedTable === 0 ? Math.floor(Math.random() * 10) + 2 : selectedTable;
    b = Math.floor(Math.random() * 11) + 2;
    answer = a * b;
    symbol = '×';
  } else if (op === 'add') {
    a = Math.floor(Math.random() * 45) + 5;
    b = Math.floor(Math.random() * 45) + 5;
    answer = a + b;
    symbol = '+';
  } else if (op === 'sub') {
    a = Math.floor(Math.random() * 60) + 20;
    b = Math.floor(Math.random() * (a - 5)) + 3;
    answer = a - b;
    symbol = '−';
  } else {
    b = selectedTable === 0 ? Math.floor(Math.random() * 9) + 2 : selectedTable;
    answer = Math.floor(Math.random() * 10) + 2;
    a = b * answer;
    symbol = '÷';
  }

  const wrongSet = new Set<number>([answer]);
  while (wrongSet.size < 4) {
    const delta = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const cand = Math.max(0, answer + delta * (op === 'mul' ? 2 : 1));
    if (cand !== answer) wrongSet.add(cand);
  }
  const options = Array.from(wrongSet).sort(() => Math.random() - 0.5);

  return {
    prompt: `${toArabicDigits(a)} ${symbol} ${toArabicDigits(b)} = ؟`,
    answer,
    options,
  };
}

export function MentalMathPanel({ studentId }: { studentId?: string | null }) {
  const [mode, setMode] = useState<MathMode>('table');
  const [tableNum, setTableNum] = useState<number>(6);
  const [op, setOp] = useState<OpKind>('mul');
  const [drillTable, setDrillTable] = useState<number>(0); // 0 = random mixed tables
  const [currentQ, setCurrentQ] = useState<DrillQuestion>(() => makeDrillQuestion('mul', 0));
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [streakInTable, setStreakInTable] = useState<number>(0);
  const [masteredTables, setMasteredTables] = useState<number[]>(() =>
    loadMasteredTables(studentId),
  );
  const [celebration, setCelebration] = useState<{
    key: number;
    mode: CelebrationMode;
    message: string;
  }>({ key: 0, mode: 'mini', message: '' });

  const triggerCelebration = (mode: CelebrationMode, customMsg?: string, speak = false) => {
    const msg = customMsg || pickPraisePhrase(mode);
    setCelebration((prev) => ({ key: prev.key + 1, mode, message: msg }));
    if (speak) speakEncouragement(msg);
  };

  const tableRows = useMemo(
    () => Array.from({ length: 12 }, (_, i) => ({ n: i + 1, res: tableNum * (i + 1) })),
    [tableNum],
  );

  const speakRow = (a: number, b: number, res: number) => {
    speakSmart(`${a} في ${b} يساوي ${res}`, { lang: 'ar', rate: 0.92 });
  };

  const speakWholeTable = () => {
    const line = tableRows
      .slice(0, 12)
      .map((r) => `${tableNum} في ${r.n} يساوي ${r.res}`)
      .join('. ');
    speakSmart(`جدول ضرب ${tableNum}. ${line}`, { lang: 'ar', rate: 0.92 });
  };

  const handlePick = (opt: number) => {
    if (picked !== null) return;
    setPicked(opt);
    const ok = opt === currentQ.answer;
    const nextTotal = total + 1;
    const nextScore = ok ? score + 1 : score;
    setTotal(nextTotal);
    setScore(nextScore);
    if (ok) {
      const nextStreak = streakInTable + 1;
      setStreakInTable(nextStreak);
      if (op === 'mul' && drillTable > 0 && nextStreak === 5 && !masteredTables.includes(drillTable)) {
        const updated = saveMasteredTable(drillTable, studentId);
        setMasteredTables(updated);
        addBonusStars(3, studentId);
        playCelebrationSound(true);
        triggerCelebration(
          'big',
          `مبروك! أتقنت جدول ${toArabicDigits(drillTable)} وحصلت على شارة الإتقان (+٣ نجوم)!`,
          true,
        );
      } else if (nextScore > 0 && nextScore % 5 === 0) {
        addBonusStars(2, studentId);
        playCelebrationSound(true);
        triggerCelebration('big', `برافو! ${toArabicDigits(nextScore)} إجابات صحيحة (+٢ نجوم)!`, true);
      } else {
        playCorrectSound();
        triggerCelebration('mini');
      }
    } else {
      setStreakInTable(0);
      playWrongSound();
    }
    window.setTimeout(() => {
      setPicked(null);
      setCurrentQ(makeDrillQuestion(op, drillTable));
    }, 650);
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
          <div className="w-10 h-10 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              مدرّب جدول الضرب الناطق والحساب الذهني
            </h2>
            <p className="text-xs text-ink-muted tabular-nums">
              اضغط على أي سطر لسماع النطق · الجداول المتقنة: {toArabicDigits(masteredTables.length)} من ١٢
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-surface-muted rounded-lg">
          <button
            type="button"
            onClick={() => setMode('table')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'table' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            استعراض الجداول
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('drill');
              setStreakInTable(0);
              setCurrentQ(makeDrillQuestion(op, drillTable));
              setPicked(null);
            }}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'drill' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
            }`}
          >
            تدريب سريع
          </button>
        </div>
      </div>

      {mode === 'table' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
              const mastered = masteredTables.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => setTableNum(n)}
                  className={`relative w-11 h-11 rounded-xl font-mono text-sm font-bold transition-colors cursor-pointer ${
                    tableNum === n
                      ? 'bg-accent text-white shadow-xs'
                      : mastered
                        ? 'bg-gold-soft border border-gold/50 text-gold'
                        : 'bg-canvas border border-border-hairline text-ink hover:border-accent'
                  }`}
                >
                  {toArabicDigits(n)}
                  {mastered && (
                    <Award
                      className={`w-3.5 h-3.5 absolute -top-1 -left-1 ${
                        tableNum === n ? 'text-white' : 'text-gold'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {tableRows.map((row) => (
              <button
                key={row.n}
                type="button"
                onClick={() => speakRow(tableNum, row.n, row.res)}
                className="rounded-xl bg-canvas border border-border-hairline hover:border-accent hover:bg-accent-soft/40 px-3.5 py-2.5 flex items-center justify-between text-sm font-bold tabular-nums transition-colors cursor-pointer"
                title="اضغط لسماع النطق"
              >
                <span className="text-ink inline-flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                  {toArabicDigits(tableNum)} × {toArabicDigits(row.n)}
                </span>
                <span className="text-accent font-mono">= {toArabicDigits(row.res)}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={speakWholeTable}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-soft text-accent text-xs sm:text-sm font-bold hover:bg-accent hover:text-white transition-colors cursor-pointer"
            >
              <Volume2 className="w-4 h-4" aria-hidden="true" />
              اسمع جدول {toArabicDigits(tableNum)} كاملاً
            </button>

            <button
              type="button"
              onClick={() => {
                setOp('mul');
                setDrillTable(tableNum);
                setStreakInTable(0);
                setCurrentQ(makeDrillQuestion('mul', tableNum));
                setMode('drill');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              اختبر نفسك في جدول {toArabicDigits(tableNum)}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'mul' as const, label: 'ضرب (×)' },
                { id: 'add' as const, label: 'جمع (+)' },
                { id: 'sub' as const, label: 'طرح (−)' },
                { id: 'div' as const, label: 'قسمة (÷)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOp(item.id);
                    setCurrentQ(makeDrillQuestion(item.id, drillTable));
                    setPicked(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    op === item.id
                      ? 'bg-[#15489E] text-white'
                      : 'bg-canvas border border-border-hairline text-ink'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="text-success">
                صحيح: {toArabicDigits(score)} / {toArabicDigits(total)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setScore(0);
                  setTotal(0);
                  setCurrentQ(makeDrillQuestion(op, drillTable));
                }}
                className="text-ink-muted hover:text-ink inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                تصفير
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-canvas border border-border-hairline p-6 text-center">
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-ink tabular-nums" dir="ltr">
              {currentQ.prompt}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {currentQ.options.map((opt) => {
              const isOk = opt === currentQ.answer;
              const isPick = picked === opt;
              let cls =
                'bg-surface border-border-hairline text-ink hover:border-accent hover:bg-accent-soft/40';
              if (picked !== null) {
                if (isOk) cls = 'bg-success-soft border-success text-success';
                else if (isPick) cls = 'bg-danger-soft border-danger text-danger';
                else cls = 'bg-surface border-border-hairline opacity-50';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={picked !== null}
                  onClick={() => handlePick(opt)}
                  className={`py-4 rounded-xl border-2 font-mono text-xl font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default tabular-nums ${cls}`}
                >
                  {toArabicDigits(opt)}
                  {picked !== null && isOk && <CheckCircle2 className="w-4 h-4" />}
                  {picked !== null && isPick && !isOk && <XCircle className="w-4 h-4" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
