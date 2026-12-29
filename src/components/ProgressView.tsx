import {
  ArrowLeft,
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Cloud,
  Flame,
  Link2,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SUBJECT_MAP, TERM_LABELS, toArabicDigits } from '../data/grades';
import {
  type StudentBadge,
  buildParentOverviewWhatsAppText,
  buildWhatsAppShareUrl,
  computeHonorSummary,
  loadActivityStats,
} from '../lib/achievements';
import type {
  GradeDefinition,
  QuestionProgress,
  QuizAttempt,
  StudentProfile,
  StudyQuestion,
} from '../types';
import { loadCompletedStudyBookIds } from '../data/studyBooksData';
import { CertificateAlbumPanel } from './CertificateAlbumPanel';
import { CertificatePanel } from './CertificatePanel';
import { HomeRewardsPanel } from './HomeRewardsPanel';
import { MistakeNotebookPanel } from './MistakeNotebookPanel';
import { StudyPlannerPanel } from './StudyPlannerPanel';
import { WeeklyReportCardPanel } from './WeeklyReportCardPanel';
import { resolveStudentShowcase } from '../lib/studentBadgeShowcase';
import {
  StudentBadgeHalo,
  StudentNameBadgesInline,
  useStudentShowcaseRevision,
} from './StudentBadgeHalo';

interface ProgressViewProps {
  grades: GradeDefinition[];
  questions: StudyQuestion[];
  students: StudentProfile[];
  activeStudent: StudentProfile | null;
  allProgressDocs: Record<string, QuestionProgress>;
  quizAttempts: QuizAttempt[];
  isSignedIn: boolean;
  onSignIn: () => void;
  onOpenStudents: () => void;
  onSelectStudent: (studentId: string | null) => void;
  onOpenGrade: (gradeId: string) => void;
  onOpenBookmarked: () => void;
  onOpenReview: () => void;
  onRecordAnswer: (q: StudyQuestion, isCorrect: boolean) => void;
  onReviewInStudyBook?: (q: StudyQuestion) => void;
  onOpenShowcase?: (studentId?: string) => void;
  initialTab?: ProgressTab;
}

export type ProgressTab = 'kids' | 'weekly' | 'badges' | 'rewards' | 'certificate' | 'album' | 'planner' | 'mistakes' | 'history';

function renderBadgeIcon(key: StudentBadge['iconKey']) {
  switch (key) {
    case 'star':
      return <Star className="w-5 h-5" aria-hidden="true" />;
    case 'trophy':
      return <Trophy className="w-5 h-5" aria-hidden="true" />;
    case 'flame':
      return <Flame className="w-5 h-5" aria-hidden="true" />;
    case 'map':
      return <MapPin className="w-5 h-5" aria-hidden="true" />;
    case 'book':
      return <BookOpen className="w-5 h-5" aria-hidden="true" />;
    case 'link':
      return <Link2 className="w-5 h-5" aria-hidden="true" />;
    case 'zap':
      return <Zap className="w-5 h-5" aria-hidden="true" />;
    case 'shield':
      return <ShieldCheck className="w-5 h-5" aria-hidden="true" />;
  }
}

function formatArabicDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

export function ProgressView({
  grades,
  questions,
  students,
  activeStudent,
  allProgressDocs,
  quizAttempts,
  isSignedIn,
  onSignIn,
  onOpenStudents,
  onSelectStudent,
  onOpenGrade,
  onOpenBookmarked,
  onOpenReview,
  onRecordAnswer,
  onReviewInStudyBook,
  onOpenShowcase,
  initialTab,
}: ProgressViewProps) {
  const showcaseRev = useStudentShowcaseRevision();
  void showcaseRev;
  const [activeTab, setActiveTab] = useState<ProgressTab>(initialTab || 'kids');
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [reportScope, setReportScope] = useState<string>('all');
  const [examFilter, setExamFilter] = useState<'all' | 'midyear'>('all');
  const [activityStats, setActivityStats] = useState(() => loadActivityStats());

  useEffect(() => {
    const refresh = () => setActivityStats(loadActivityStats());
    window.addEventListener('alidrisi:stats-updated', refresh);
    return () => window.removeEventListener('alidrisi:stats-updated', refresh);
  }, []);

  const gradeNameMap = Object.fromEntries(grades.map((g) => [g.id, g.shortName]));

  const scopedProgressList = Object.values(allProgressDocs).filter((p) => {
    if (reportScope === 'all') return true;
    return p.studentId === reportScope;
  });

  const progressByQuestion: Record<string, QuestionProgress> = {};
  scopedProgressList.forEach((p) => {
    const prev = progressByQuestion[p.questionId];
    if (!prev || p.mastery === 'mastered') {
      progressByQuestion[p.questionId] = p;
    }
  });

  const masteredCount = Object.values(progressByQuestion).filter((p) => p.mastery === 'mastered').length;
  const reviewCount = Object.values(progressByQuestion).filter((p) => p.mastery === 'review').length;
  const bookmarkedCount = Object.values(progressByQuestion).filter((p) => p.bookmarked).length;

  const scopedAttempts = quizAttempts.filter((a) => {
    if (reportScope !== 'all' && a.studentId !== reportScope) return false;
    if (examFilter === 'midyear' && a.examCategory !== 'midyear') return false;
    return true;
  });

  const totalAttempts = scopedAttempts.length;
  const avgScore =
    totalAttempts > 0
      ? Math.round(scopedAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / totalAttempts)
      : 0;

  const honor = useMemo(
    () => computeHonorSummary(Object.values(progressByQuestion), scopedAttempts, activityStats),
    [progressByQuestion, scopedAttempts, activityStats],
  );

  const scopeLabel =
    reportScope === 'all'
      ? activeStudent?.name || 'جميع الأبناء'
      : students.find((s) => s.id === reportScope)?.name || 'الطالب';

  const parentShareUrl = buildWhatsAppShareUrl(
    buildParentOverviewWhatsAppText({
      scopeName: scopeLabel,
      masteredCount,
      reviewCount,
      totalAttempts,
      avgScore,
      levelTitle: honor.levelTitle,
      streakDays: honor.streakDays,
      unlockedBadges: honor.unlockedCount,
      totalBadges: honor.badges.length,
    }),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Compact Header */}
      <div className="print-hide-when-cert flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
            لوحة المتابعة والأبناء والشرف
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted">
            المستوى {toArabicDigits(honor.level)} ({honor.levelTitle}) · {toArabicDigits(honor.xp)} نقطة ·{' '}
            سلسلة {toArabicDigits(honor.streakDays)} يوم
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            {students.length === 0 ? 'إضافة طالب' : 'إدارة الأبناء'}
          </button>

          <a
            href={parentShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#15803D] text-white text-xs sm:text-sm font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            واتساب
          </a>

          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface border border-border-hairline text-xs sm:text-sm font-semibold text-ink hover:border-accent hover:text-accent transition-colors whitespace-nowrap cursor-pointer"
            >
              <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
              مزامنة
            </button>
          )}
        </div>
      </div>

      {/* Slim 4-Metric Strip */}
      <section className="print-hide-when-cert grid grid-cols-2 lg:grid-cols-4 bg-surface border border-border-hairline rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-border-hairline">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">مُتقَن</span>
          <span className="font-display text-lg font-extrabold text-accent tabular-nums">
            {toArabicDigits(masteredCount)}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">للمراجعة</span>
          <span className="font-display text-lg font-extrabold text-danger tabular-nums">
            {toArabicDigits(reviewCount)}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">محفوظة</span>
          <span className="font-display text-lg font-extrabold text-gold tabular-nums">
            {toArabicDigits(bookmarkedCount)}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs text-ink-muted">
            متوسط ({toArabicDigits(totalAttempts)})
          </span>
          <span className="font-display text-lg font-extrabold text-ink tabular-nums">
            {totalAttempts > 0 ? `${toArabicDigits(avgScore)}٪` : '—'}
          </span>
        </div>
      </section>

      {/* Main Internal Tabs — No More Endless Scrolling */}
      <div className="print-hide-when-cert flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-surface-muted rounded-xl">
          {[
            { id: 'kids' as const, label: `الأبناء والدوري (${toArabicDigits(students.length)})` },
            { id: 'weekly' as const, label: 'التقرير الأسبوعي' },
            { id: 'badges' as const, label: `الشارات (${toArabicDigits(honor.unlockedCount)}/${toArabicDigits(honor.badges.length)})` },
            { id: 'rewards' as const, label: 'المكافآت' },
            { id: 'certificate' as const, label: 'شهادة التفوق' },
            { id: 'album' as const, label: 'ألبوم الشهادات' },
            { id: 'planner' as const, label: 'خطة المذاكرة' },
            { id: 'mistakes' as const, label: `كراسة الأخطاء (${toArabicDigits(reviewCount)})` },
            { id: 'history' as const, label: `السجل والصفوف` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-surface text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {students.length > 0 && (
          <select
            value={reportScope}
            onChange={(e) => setReportScope(e.target.value)}
            aria-label="نطاق التقرير"
            className="px-3 py-2 rounded-lg border border-border-hairline bg-surface text-xs font-semibold text-ink cursor-pointer"
          >
            <option value="all">جميع الأبناء</option>
            {students.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* ================= TAB 1: KIDS & SIBLING LEADERBOARD ================= */}
      {activeTab === 'kids' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-4">
            {students.length === 0 ? (
              <div className="bg-surface border border-border-hairline rounded-2xl p-8 text-center space-y-3">
                <Users className="w-9 h-9 text-ink-muted/50 mx-auto" aria-hidden="true" />
                <p className="text-base font-bold text-ink">لم تتم إضافة أبناء بعد</p>
                <p className="text-xs sm:text-sm text-ink-muted max-w-md mx-auto">
                  أضف أسماء أبنائك ليظهر لك دوري الإخوة التنافسي وتقارير كل طفل بشكل منفصل.
                </p>
                <button
                  type="button"
                  onClick={onOpenStudents}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  إضافة طالب الآن
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {students.map((st) => {
                  const stProg = Object.values(allProgressDocs).filter((p) => p.studentId === st.id);
                  const stAttempts = quizAttempts.filter((a) => a.studentId === st.id);
                  const stAvg =
                    stAttempts.length > 0
                      ? Math.round(
                          stAttempts.reduce((acc, a) => acc + a.scorePercent, 0) / stAttempts.length,
                        )
                      : null;
                  const stMastered = stProg.filter((p) => p.mastery === 'mastered').length;
                  const stSnapshot = resolveStudentShowcase(st.id, stProg, stAttempts, activityStats);
                  const isActive = activeStudent?.id === st.id;

                  return (
                    <article
                      key={st.id}
                      className={`rounded-xl border p-4 space-y-3 ${
                        isActive
                          ? 'bg-[#F0F5FC] border-[#15489E]/40'
                          : 'bg-surface border-border-hairline'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <StudentBadgeHalo
                            studentName={st.name}
                            snapshot={stSnapshot}
                            size="sm"
                            onClick={onOpenShowcase ? () => onOpenShowcase(st.id) : undefined}
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1">
                              <h2 className="text-sm font-bold text-ink truncate">{st.name}</h2>
                              <StudentNameBadgesInline snapshot={stSnapshot} maxBadges={2} />
                            </div>
                            <p className="text-[11px] font-semibold text-gold truncate">
                              {stSnapshot.displayTitle}
                            </p>
                            <p className="text-[11px] text-ink-muted truncate">
                              {gradeNameMap[st.gradeId] || st.gradeId}
                              {st.religion === 'islam'
                                ? ' · دين إسلامي'
                                : st.religion === 'christian'
                                  ? ' · دين مسيحي'
                                  : ''}
                            </p>
                          </div>
                        </div>
                        {stAvg !== null && (
                          <span className="font-display text-base font-extrabold text-accent tabular-nums shrink-0">
                            {toArabicDigits(stAvg)}٪
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-ink-muted border-y border-border-hairline py-2 tabular-nums">
                        <span>{toArabicDigits(stAttempts.length)} اختبارات</span>
                        <span>{toArabicDigits(stMastered)} مُتقَن</span>
                        <span>{toArabicDigits(stSnapshot.unlockedBadges.length)} وسام</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectStudent(st.id)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-[#15489E] text-white'
                              : 'bg-accent-soft text-accent hover:bg-accent hover:text-white'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          {isActive ? 'الطالب النشط' : 'دخول باسم الطالب'}
                        </button>
                        {onOpenShowcase && (
                          <button
                            type="button"
                            onClick={() => onOpenShowcase(st.id)}
                            title="تخصيص صورة البطل وهالة الأوسمة"
                            aria-label={`هالة أوسمة ${st.name}`}
                            className="p-2 rounded-lg bg-gold-soft border border-gold/30 text-gold hover:bg-gold hover:text-white transition-colors cursor-pointer shrink-0"
                          >
                            <Sparkles className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Quick Shortcuts */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onOpenBookmarked}
                className="flex items-center justify-between p-4 bg-surface border border-border-hairline rounded-xl hover:border-accent/40 text-right cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Bookmark className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-ink">الأسئلة المحفوظة</p>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {toArabicDigits(bookmarkedCount)} سؤال
                    </p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-ink-muted shrink-0" />
              </button>

              <button
                type="button"
                onClick={onOpenReview}
                className="flex items-center justify-between p-4 bg-surface border border-border-hairline rounded-xl hover:border-accent/40 text-right cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <RotateCcw className="w-5 h-5 text-danger shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-bold text-ink">تحتاج مراجعة</p>
                    <p className="text-[11px] text-ink-muted tabular-nums">
                      {toArabicDigits(reviewCount)} سؤال
                    </p>
                  </div>
                </div>
                <ArrowLeft className="w-4 h-4 text-ink-muted shrink-0" />
              </button>
            </div>
          </div>

          {/* Sibling Leaderboard Card */}
          <section className="lg:col-span-5 bg-surface border border-border-hairline rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border-hairline flex items-center gap-2">
              <Trophy className="w-5 h-5 text-gold shrink-0" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-ink">
                دوري الإخوة والمنافسة الإيجابية
              </h2>
            </div>

            {students.length < 2 ? (
              <div className="p-6 text-center text-xs sm:text-sm text-ink-muted leading-relaxed">
                أضف طالبين أو أكثر لفتح الترتيب التنافسي بين الأبناء وحساب نقاط كل بطل.
              </div>
            ) : (
              <div className="divide-y divide-border-hairline">
                {[...students]
                  .map((st) => {
                    const stProg = Object.values(allProgressDocs).filter((p) => p.studentId === st.id);
                    const stAtt = quizAttempts.filter((a) => a.studentId === st.id);
                    const stMastered = stProg.filter((p) => p.mastery === 'mastered').length;
                    const stHigh = stAtt.filter((a) => a.scorePercent >= 85).length;
                    const points = stMastered * 15 + stAtt.length * 35 + stHigh * 25;
                    const stSnapshot = resolveStudentShowcase(st.id, stProg, stAtt, activityStats);
                    return { st, stMastered, stAttCount: stAtt.length, points, stSnapshot };
                  })
                  .sort((a, b) => b.points - a.points || b.stMastered - a.stMastered)
                  .map((row, rankIdx) => (
                    <div
                      key={row.st.id}
                      className={`px-4 py-3 flex items-center justify-between gap-2.5 ${
                        rankIdx === 0 ? 'bg-gold-soft/35' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-6 h-6 rounded-full font-mono text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                            rankIdx === 0
                              ? 'bg-gold text-white'
                              : rankIdx === 1
                                ? 'bg-accent-soft text-accent'
                                : 'bg-surface-muted text-ink-muted'
                          }`}
                        >
                          {toArabicDigits(rankIdx + 1)}
                        </span>
                        <StudentBadgeHalo
                          studentName={row.st.name}
                          snapshot={row.stSnapshot}
                          size="xs"
                          isLeader={rankIdx === 0}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-ink truncate">
                              {row.st.name}
                              {rankIdx === 0 ? ' · المتصدّر' : ''}
                            </p>
                            <StudentNameBadgesInline snapshot={row.stSnapshot} maxBadges={2} showCount={false} />
                          </div>
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {toArabicDigits(row.stMastered)} مُتقَن · {toArabicDigits(row.stAttCount)} اختبارات
                          </p>
                        </div>
                      </div>
                      <span className="font-display text-sm font-extrabold text-accent tabular-nums shrink-0">
                        {toArabicDigits(row.points)} ن
                      </span>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= TAB 2: WEEKLY SHAREABLE REPORT CARD ================= */}
      {activeTab === 'weekly' && (() => {
        const targetStudent =
          reportScope === 'all'
            ? activeStudent
            : students.find((s) => s.id === reportScope) || activeStudent;
        const completedCount = loadCompletedStudyBookIds(targetStudent?.id).length;
        return (
          <WeeklyReportCardPanel
            student={targetStudent}
            fallbackName={scopeLabel}
            grades={grades}
            progressList={Object.values(progressByQuestion)}
            attempts={scopedAttempts}
            completedBookCount={completedCount}
            generalStreakDays={honor.streakDays}
          />
        );
      })()}

      {/* ================= TAB 3: HONOR BOARD & 10 BADGES ================= */}
      {activeTab === 'badges' && (() => {
        const targetStudent =
          reportScope === 'all'
            ? activeStudent
            : students.find((s) => s.id === reportScope) || activeStudent;
        const heroSnapshot = resolveStudentShowcase(
          targetStudent?.id,
          Object.values(progressByQuestion),
          scopedAttempts,
          activityStats,
        );
        return (
        <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
          {/* Featured Hero Halo Stage */}
          <div className="rounded-2xl border border-gold/30 bg-gradient-to-l from-gold-soft/65 via-canvas to-accent-soft/45 p-5 flex flex-col md:flex-row items-center justify-between gap-5">
            <StudentBadgeHalo
              studentName={targetStudent?.name || scopeLabel}
              snapshot={heroSnapshot}
              size="lg"
              showNameRibbon
              showEditHint={Boolean(onOpenShowcase)}
              onClick={onOpenShowcase ? () => onOpenShowcase(targetStudent?.id) : undefined}
            />
            <div className="space-y-2.5 text-center md:text-right flex-1 max-w-md">
              <p className="text-xs font-bold text-gold">منصّة البطل وهالة الأوسمة</p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-ink">
                {targetStudent?.name || scopeLabel} بين أوسمته!
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                كل وسام أو ملصق تفتحه يظهر تلقائياً في الهالة حول صورتك — يمكنك رفع صورتك أو اختيار شخصية، وتغيير شكل الإطار، وتحميل «بطاقة البطل» لمشاركتها مع الأسرة.
              </p>
              <p className="text-xs font-bold text-accent tabular-nums">
                {toArabicDigits(heroSnapshot.unlockedBadges.length)} من{' '}
                {toArabicDigits(heroSnapshot.allBadges.length)} وساماً مفتوحاً ·{' '}
                {heroSnapshot.rankTier.label}
              </p>
              {onOpenShowcase && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenShowcase(targetStudent?.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs sm:text-sm font-bold hover:bg-accent-hover cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    تخصيص الصورة والأوسمة وتحميل البطاقة
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gold-soft text-gold flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-ink">
                  لوحة الشرف — {honor.levelTitle} (المستوى {toArabicDigits(honor.level)})
                </h2>
                <p className="text-xs text-ink-muted tabular-nums">
                  {toArabicDigits(honor.xp)} / {toArabicDigits(honor.nextLevelXp)} نقطة ·{' '}
                  {toArabicDigits(honor.unlockedCount)} من {toArabicDigits(honor.badges.length)} شارة
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 bg-gold-soft/60 px-3.5 py-2 rounded-xl text-xs font-bold text-ink tabular-nums">
              <Flame className="w-4 h-4 text-gold" aria-hidden="true" />
              سلسلة {toArabicDigits(honor.streakDays)} يوم
            </div>
          </div>

          <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gold rounded-full transition-transform origin-right duration-300"
              style={{ transform: `scaleX(${honor.levelProgressPercent / 100})` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {honor.badges.map((badge) => (
              <div
                key={badge.id}
                className={`rounded-xl border p-3.5 space-y-2 ${
                  badge.unlocked
                    ? 'bg-[#F3F8F6] border-accent/40'
                    : 'bg-canvas border-border-hairline opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      badge.unlocked ? 'bg-accent text-white' : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    {renderBadgeIcon(badge.iconKey)}
                  </div>
                  <span className="text-[11px] font-mono font-bold text-ink-muted tabular-nums">
                    {badge.progressLabel}
                  </span>
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-ink">{badge.title}</h3>
                  <p className="text-[11px] text-ink-muted leading-snug mt-0.5">
                    {badge.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
        );
      })()}

      {/* ================= TAB 3: HOME REWARDS ================= */}
      {activeTab === 'rewards' && <HomeRewardsPanel currentXp={honor.xp} />}

      {/* ================= TAB 4: HONOR CERTIFICATE ================= */}
      {activeTab === 'certificate' && (
        <CertificatePanel
          defaultStudentName={activeStudent?.name || (reportScope !== 'all' ? scopeLabel : 'بطل الإدريسي')}
          gradeName={
            (activeStudent && gradeNameMap[activeStudent.gradeId]) ||
            grades.find((g) => g.id === (activeStudent?.gradeId || 'grade-4p'))?.name ||
            'المنهج المصري'
          }
          level={honor.level}
          levelTitle={honor.levelTitle}
          xp={honor.xp}
          masteredCount={masteredCount}
          streakDays={honor.streakDays}
        />
      )}

      {/* ================= TAB: CERTIFICATE ALBUM ================= */}
      {activeTab === 'album' && (
        <CertificateAlbumPanel
          studentFilterId={reportScope}
          onCreateNew={() => setActiveTab('certificate')}
        />
      )}

      {/* ================= TAB 5: STUDY PLANNER ================= */}
      {activeTab === 'planner' && (
        <StudyPlannerPanel
          grades={grades}
          defaultGradeId={activeStudent?.gradeId || grades[3]?.id || grades[0]?.id || 'grade-4p'}
          onStartStudyGrade={onOpenGrade}
        />
      )}

      {/* ================= TAB 4: MISTAKE NOTEBOOK ================= */}
      {activeTab === 'mistakes' && (
        <MistakeNotebookPanel
          questions={questions}
          progressMap={progressByQuestion}
          onRecordAnswer={onRecordAnswer}
          onReviewInStudyBook={onReviewInStudyBook}
        />
      )}

      {/* ================= TAB 5: GRADE PROGRESS & EXAM HISTORY ================= */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className="lg:col-span-6 bg-surface border border-border-hairline rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-border-hairline">
              <h2 className="font-display text-base font-bold text-ink">
                نسبة الإتقان حسب الصف الدراسي
              </h2>
            </div>
            <div className="divide-y divide-border-hairline max-h-[380px] overflow-y-auto">
              {grades.map((grade) => {
                const gQuestions = questions.filter((q) => q.gradeId === grade.id);
                const total = gQuestions.length;
                const mastered = gQuestions.filter(
                  (q) => progressByQuestion[q.id]?.mastery === 'mastered',
                ).length;
                const percent = total > 0 ? Math.round((mastered / total) * 100) : 0;

                return (
                  <button
                    key={grade.id}
                    type="button"
                    onClick={() => onOpenGrade(grade.id)}
                    className="w-full px-5 py-3 text-right hover:bg-canvas transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs sm:text-sm font-semibold text-ink">{grade.name}</span>
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        {toArabicDigits(mastered)} / {toArabicDigits(total)} · {toArabicDigits(percent)}٪
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-transform origin-right"
                        style={{ transform: `scaleX(${percent / 100})` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="lg:col-span-6 bg-surface border border-border-hairline rounded-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-border-hairline flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-ink">سجل الاختبارات</h2>
              <div className="inline-flex items-center gap-1 p-0.5 bg-surface-muted rounded-lg">
                <button
                  type="button"
                  onClick={() => setExamFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    examFilter === 'all' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setExamFilter('midyear')}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    examFilter === 'midyear' ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted'
                  }`}
                >
                  نصف العام
                </button>
              </div>
            </div>

            {scopedAttempts.length === 0 ? (
              <div className="p-8 text-center my-auto space-y-2">
                <CheckCircle2 className="w-7 h-7 text-ink-muted/50 mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-ink">لا توجد نتائج اختبارات بعد</p>
              </div>
            ) : (
              <div className="divide-y divide-border-hairline max-h-[380px] overflow-y-auto">
                {scopedAttempts.slice(0, 20).map((attempt) => {
                  const subName =
                    attempt.subjectId === 'all'
                      ? 'شامل'
                      : SUBJECT_MAP[attempt.subjectId]?.shortName || attempt.subjectId;
                  const gName =
                    attempt.gradeId === 'all'
                      ? 'جميع الصفوف'
                      : gradeNameMap[attempt.gradeId] || attempt.gradeId;

                  return (
                    <div
                      key={attempt.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-ink truncate">
                          {attempt.examTitle || `${gName} · ${subName}`}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">
                          {attempt.studentName ? `${attempt.studentName} · ` : ''}
                          {TERM_LABELS[attempt.term]} · {formatArabicDate(attempt.createdAt)}
                        </p>
                      </div>
                      <div className="text-left shrink-0 tabular-nums">
                        <p
                          className={`font-display text-base font-bold ${
                            attempt.scorePercent >= 70 ? 'text-success' : 'text-danger'
                          }`}
                        >
                          {toArabicDigits(attempt.scorePercent)}٪
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
