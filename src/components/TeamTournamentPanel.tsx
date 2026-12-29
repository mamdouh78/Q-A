import {
  Award,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SUBJECT_MAP, toArabicDigits } from '../data/grades';
import { saveCertificateToAlbum } from '../lib/certificateAlbum';
import {
  playCelebrationSound,
  playCorrectSound,
  playWrongSound,
} from '../lib/soundEffects';
import type { GradeDefinition, StudyQuestion } from '../types';

const TEAM_COLORS = [
  { name: 'الأخضر', hex: '#0F6A5B', soft: '#E6F4F1', text: '#0B5246' },
  { name: 'البرتقالي', hex: '#DC6B2F', soft: '#FDF0E7', text: '#9A3D12' },
  { name: 'الأزرق', hex: '#2563EB', soft: '#EBF2FF', text: '#1E40AF' },
  { name: 'البنفسجي', hex: '#6D28D9', soft: '#F3E8FF', text: '#5B21B6' },
];

interface TeamEntry {
  id: number;
  name: string;
  score: number;
  correct: number;
}

interface TeamTournamentPanelProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  defaultGradeId: string;
}

export function TeamTournamentPanel({
  grades,
  questions,
  defaultGradeId,
}: TeamTournamentPanelProps) {
  const [phase, setPhase] = useState<'setup' | 'play' | 'result'>('setup');
  const [teamCount, setTeamCount] = useState<2 | 3 | 4>(2);
  const [teamNames, setTeamNames] = useState<string[]>([
    'فريق النجوم',
    'فريق الأبطال',
    'فريق الصقور',
    'فريق الإبداع',
  ]);
  const [gradeId, setGradeId] = useState(defaultGradeId);
  const [subjectId, setSubjectId] = useState('all');
  const [roundsPerTeam, setRoundsPerTeam] = useState(3);
  const [turnSeconds, setTurnSeconds] = useState(20);

  const [teams, setTeams] = useState<TeamEntry[]>([]);
  const [deck, setDeck] = useState<StudyQuestion[]>([]);
  const [turnIdx, setTurnIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [savedToAlbum, setSavedToAlbum] = useState(false);

  const activeGrade = grades.find((g) => g.id === gradeId) || grades[0];

  const availablePool = useMemo(() => {
    return questions.filter((q) => {
      if (q.type !== 'mcq' || !q.options || q.options.length < 2 || typeof q.correctOptionIndex !== 'number') return false;
      if (gradeId !== 'all' && q.gradeId !== gradeId) return false;
      if (subjectId !== 'all' && q.subjectId !== subjectId) return false;
      return true;
    });
  }, [questions, gradeId, subjectId]);

  const currentTeam = teams.length > 0 ? teams[turnIdx % teams.length] : null;
  const currentTeamColor = TEAM_COLORS[(turnIdx % Math.max(1, teams.length)) % TEAM_COLORS.length];
  const currentQuestion = deck[turnIdx] || null;
  const totalTurns = teams.length * roundsPerTeam;

  useEffect(() => {
    if (phase !== 'play' || pickedOption !== null || turnSeconds <= 0) return;
    if (timeLeft <= 0) {
      playWrongSound();
      setPickedOption(-1);
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [phase, pickedOption, timeLeft, turnSeconds]);

  const startTournament = () => {
    const needed = teamCount * roundsPerTeam;
    const basePool =
      availablePool.length > 0
        ? availablePool
        : questions.filter(
            (q) =>
              q.type === 'mcq' &&
              q.options &&
              q.options.length >= 2 &&
              typeof q.correctOptionIndex === 'number',
          );
    if (basePool.length === 0) return;

    const shuffled = [...basePool].sort(() => Math.random() - 0.5);
    const chosen: StudyQuestion[] = [];
    for (let i = 0; i < needed; i += 1) {
      chosen.push(shuffled[i % shuffled.length]);
    }

    setTeams(
      Array.from({ length: teamCount }, (_, i) => ({
        id: i,
        name: teamNames[i]?.trim() || `فريق ${toArabicDigits(i + 1)}`,
        score: 0,
        correct: 0,
      })),
    );
    setDeck(chosen);
    setTurnIdx(0);
    setPickedOption(null);
    setTimeLeft(turnSeconds);
    setSavedToAlbum(false);
    setPhase('play');
  };

  const handlePickOption = (optIdx: number) => {
    if (pickedOption !== null || !currentQuestion || !currentTeam) return;
    setPickedOption(optIdx);
    const isCorrect = optIdx === currentQuestion.correctOptionIndex;
    if (isCorrect) {
      playCorrectSound();
      const speedBonus = turnSeconds > 0 && timeLeft >= Math.ceil(turnSeconds * 0.5) ? 5 : 0;
      const gain = 10 + speedBonus;
      setTeams((prev) =>
        prev.map((t) =>
          t.id === currentTeam.id
            ? { ...t, score: t.score + gain, correct: t.correct + 1 }
            : t,
        ),
      );
    } else {
      playWrongSound();
    }
  };

  const handleNextTurn = () => {
    if (turnIdx + 1 >= totalTurns) {
      playCelebrationSound();
      setPhase('result');
      return;
    }
    setTurnIdx((i) => i + 1);
    setPickedOption(null);
    setTimeLeft(turnSeconds);
  };

  const sortedWinners = useMemo(
    () => [...teams].sort((a, b) => b.score - a.score || b.correct - a.correct),
    [teams],
  );

  const handleSaveWinnerCert = () => {
    const winner = sortedWinners[0];
    if (!winner || savedToAlbum) return;
    saveCertificateToAlbum({
      studentName: winner.name,
      gradeName: activeGrade?.shortName || 'كل الصفوف',
      title: 'كأس بطولة الفرق — الإدريسي',
      reason: `حصل على المركز الأول في مسابقة ${toArabicDigits(teamCount)} فرق بنتيجة متميزة!`,
      scoreLabel: `${toArabicDigits(winner.score)} نقطة · ${toArabicDigits(winner.correct)} إجابة صحيحة`,
      kind: 'tournament',
    });
    setSavedToAlbum(true);
  };

  if (phase === 'setup') {
    return (
      <section className="max-w-3xl mx-auto bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#DC6B2F] text-white flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
              بطولة الفرق على نفس الجهاز
            </h2>
            <p className="text-xs text-ink-muted">
              تنافس جماعي حي بين ٢ إلى ٤ فرق للمنزل أو الفصل مع مؤقّت جولة وكأس الفوز
            </p>
          </div>
        </div>

        {/* Team count */}
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-ink">عدد الفرق المتنافسة</p>
          <div className="grid grid-cols-3 gap-2">
            {([2, 3, 4] as const).map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setTeamCount(cnt)}
                className={`py-2.5 rounded-xl border-2 text-sm font-extrabold cursor-pointer transition-colors ${
                  teamCount === cnt
                    ? 'bg-[#DC6B2F] border-[#DC6B2F] text-white'
                    : 'bg-canvas border-border-hairline text-ink hover:border-[#DC6B2F]'
                }`}
              >
                {toArabicDigits(cnt)} فرق
              </button>
            ))}
          </div>
        </div>

        {/* Editable Team Names */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Array.from({ length: teamCount }, (_, i) => (
            <label
              key={i}
              className="flex items-center gap-2 rounded-xl border border-border-hairline bg-canvas p-2.5"
            >
              <span
                className="w-4 h-4 rounded-full shrink-0"
                style={{ backgroundColor: TEAM_COLORS[i].hex }}
              />
              <input
                type="text"
                value={teamNames[i]}
                onChange={(e) => {
                  const val = e.target.value;
                  setTeamNames((prev) => prev.map((n, idx) => (idx === i ? val : n)));
                }}
                maxLength={22}
                placeholder={`اسم الفريق ${toArabicDigits(i + 1)}`}
                className="flex-1 bg-transparent text-xs sm:text-sm font-bold text-ink focus:outline-none"
              />
            </label>
          ))}
        </div>

        {/* Grade, Subject, Rounds & Timer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink-muted">الصف</span>
            <select
              value={gradeId}
              onChange={(e) => {
                setGradeId(e.target.value);
                setSubjectId('all');
              }}
              className="w-full px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink"
            >
              {grades.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.shortName}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink-muted">المادة</span>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink"
            >
              <option value="all">كل المواد</option>
              {(activeGrade?.subjectIds || []).map((sid) => (
                <option key={sid} value={sid}>
                  {SUBJECT_MAP[sid]?.shortName || sid}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink-muted">الأسئلة لكل فريق</span>
            <select
              value={roundsPerTeam}
              onChange={(e) => setRoundsPerTeam(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink"
            >
              <option value={2}>سؤالان</option>
              <option value={3}>٣ أسئلة</option>
              <option value={5}>٥ أسئلة</option>
              <option value={8}>٨ أسئلة</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-bold text-ink-muted">مؤقّت الجولة</span>
            <select
              value={turnSeconds}
              onChange={(e) => setTurnSeconds(Number(e.target.value))}
              className="w-full px-2.5 py-2 rounded-xl border border-border-hairline bg-canvas text-xs font-bold text-ink"
            >
              <option value={15}>١٥ ثانية</option>
              <option value={20}>٢٠ ثانية</option>
              <option value={30}>٣٠ ثانية</option>
              <option value={0}>مفتوح</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={startTournament}
          className="w-full py-3 rounded-xl bg-[#DC6B2F] text-white font-display text-base font-extrabold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
        >
          <Play className="w-5 h-5" aria-hidden="true" />
          ابدأ البطولة الآن!
        </button>
      </section>
    );
  }

  if (phase === 'result') {
    const champion = sortedWinners[0];
    return (
      <section className="max-w-2xl mx-auto bg-[#FAF7EE] text-[#13221F] border-2 border-[#D9B768] rounded-3xl p-6 sm:p-8 text-center space-y-5">
        <Trophy className="w-16 h-16 text-[#D97706] mx-auto" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-xs font-extrabold text-[#9A6B16]">بطل الجولة</p>
          <h2 className="font-display text-3xl font-extrabold text-[#0F6A5B]">
            {champion?.name}
          </h2>
          <p className="text-sm font-bold text-[#475569] tabular-nums">
            {toArabicDigits(champion?.score || 0)} نقطة · {toArabicDigits(champion?.correct || 0)} إجابة صحيحة
          </p>
        </div>

        <div className="space-y-2 text-right">
          {sortedWinners.map((t, idx) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-xl bg-white border border-[#E2D9C5] px-4 py-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-extrabold" style={{ backgroundColor: TEAM_COLORS[t.id].hex }}>
                  {toArabicDigits(idx + 1)}
                </span>
                <span className="font-display font-extrabold text-sm">{t.name}</span>
              </div>
              <span className="font-display font-extrabold text-sm tabular-nums" style={{ color: TEAM_COLORS[t.id].hex }}>
                {toArabicDigits(t.score)} نقطة
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            disabled={savedToAlbum}
            onClick={handleSaveWinnerCert}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#A67921] text-white text-xs sm:text-sm font-bold disabled:opacity-60 cursor-pointer"
          >
            <Award className="w-4 h-4" />
            {savedToAlbum ? 'تم حفظ الكأس في الألبوم ✓' : 'حفظ شهادة البطل بالألبوم'}
          </button>
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F6A5B] text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            بطولة جديدة
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-3xl mx-auto space-y-4">
      {/* Live Scoreboard */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {teams.map((t, idx) => {
          const col = TEAM_COLORS[idx];
          const isTurn = idx === turnIdx % teams.length;
          return (
            <div
              key={t.id}
              className={`rounded-2xl border-2 p-2.5 text-center transition-transform ${
                isTurn ? 'scale-[1.03] shadow-sm' : 'opacity-85'
              }`}
              style={{
                borderColor: isTurn ? col.hex : '#E2E8F0',
                backgroundColor: isTurn ? col.soft : '#FFFFFF',
              }}
            >
              <p className="text-xs font-extrabold truncate" style={{ color: col.text }}>
                {t.name}
              </p>
              <p className="font-display text-2xl font-extrabold tabular-nums text-[#13221F]">
                {toArabicDigits(t.score)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Question Card */}
      {currentQuestion && currentTeam && (
        <div
          className="bg-surface border-2 rounded-2xl p-5 sm:p-6 space-y-4"
          style={{ borderColor: currentTeamColor.hex }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span
              className="px-3 py-1 rounded-full text-white"
              style={{ backgroundColor: currentTeamColor.hex }}
            >
              دور: {currentTeam.name}
            </span>
            <span className="text-ink-muted tabular-nums">
              سؤال {toArabicDigits(turnIdx + 1)} / {toArabicDigits(totalTurns)}
            </span>
            {turnSeconds > 0 && (
              <span
                className={`inline-flex items-center gap-1 tabular-nums ${
                  timeLeft <= 5 ? 'text-rose-600' : 'text-ink'
                }`}
              >
                <Clock className="w-4 h-4" />
                {toArabicDigits(timeLeft)} ث
              </span>
            )}
          </div>

          <h3 className="font-display text-lg sm:text-xl font-extrabold text-ink leading-relaxed">
            {currentQuestion.prompt}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(currentQuestion.options || []).map((opt, oi) => {
              const isRight = oi === currentQuestion.correctOptionIndex;
              const isPicked = pickedOption === oi;
              let cls = 'bg-canvas border-border-hairline text-ink hover:border-accent';
              if (pickedOption !== null) {
                if (isRight) cls = 'bg-emerald-50 border-emerald-600 text-emerald-900';
                else if (isPicked) cls = 'bg-rose-50 border-rose-600 text-rose-900';
              }
              return (
                <button
                  key={oi}
                  type="button"
                  disabled={pickedOption !== null}
                  onClick={() => handlePickOption(oi)}
                  className={`p-3.5 rounded-xl border-2 text-right text-sm font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors ${cls}`}
                >
                  <span>{opt}</span>
                  {pickedOption !== null && isRight && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  {pickedOption !== null && isPicked && !isRight && (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {pickedOption !== null && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-hairline">
              <p className="text-xs font-bold text-ink-muted">
                {pickedOption === currentQuestion.correctOptionIndex
                  ? `إجابة رائعة يا ${currentTeam.name}!`
                  : pickedOption === -1
                    ? 'انتهى الوقت!'
                    : 'حاول في الجولة القادمة!'}
              </p>
              <button
                type="button"
                onClick={handleNextTurn}
                className="px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                style={{ backgroundColor: currentTeamColor.hex }}
              >
                {turnIdx + 1 >= totalTurns ? 'عرض الكأس والفائز 🏆' : 'الدور التالي ←'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
