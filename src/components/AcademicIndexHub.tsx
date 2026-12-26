import { BookOpen, Calendar, CheckCircle2, ChevronLeft, Filter, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEAR, SUBJECT_MAP, STAGE_GROUPS, toArabicDigits } from '../data/grades';
import type { GradeDefinition, StudyTerm, TermFilter } from '../types';

export function getCurrentSchoolTerm(): TermFilter {
  const month = new Date().getMonth() + 1;
  // Feb (2) to June (6) -> Term 2. July/Aug/Sept/Oct/Nov/Dec/Jan -> Term 1 (or default term1).
  if (month >= 2 && month <= 6) {
    return 'term2';
  }
  return 'term1';
}

interface AcademicIndexHubProps {
  grades: GradeDefinition[];
  selectedGradeId: string;
  selectedTerm: TermFilter;
  onChangeGrade: (gradeId: string) => void;
  onChangeTerm: (term: TermFilter) => void;
  onOpenStudyBook: (gradeId?: string, subjectId?: string, term?: StudyTerm) => void;
  onOpenExamCenter: (gradeId?: string, term?: TermFilter) => void;
}

export function AcademicIndexHub({
  grades,
  selectedGradeId,
  selectedTerm,
  onChangeGrade,
  onChangeTerm,
  onOpenStudyBook,
  onOpenExamCenter,
}: AcademicIndexHubProps) {
  const currentGrade = grades.find((g) => g.id === selectedGradeId) || grades[3] || grades[0];
  const [activeStageId, setActiveStageId] = useState<string>(() => currentGrade?.stageId || 'upper_primary');
  const autoTerm = useMemo(() => getCurrentSchoolTerm(), []);

  useEffect(() => {
    if (currentGrade?.stageId && currentGrade.stageId !== 'custom') {
      setActiveStageId(currentGrade.stageId);
    }
  }, [currentGrade?.stageId]);

  const stageGrades = useMemo(
    () => grades.filter((g) => (g.stageId ? g.stageId === activeStageId : true)),
    [grades, activeStageId],
  );

  return (
    <section className="bg-surface border border-border-hairline rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border-hairline">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#15489E]/10 text-[#15489E] flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-ink">
                الفهرس الدراسي الشامل — العام {ACADEMIC_YEAR}
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-accent-soft text-accent">
                {autoTerm === 'term2' ? 'الترم الثاني الحالي' : 'الترم الأول الحالي'}
              </span>
            </div>
            <p className="text-xs text-ink-muted mt-0.5">
              فهرس تلقائي مرتب حسب الترم والوقت الدراسي — جميع دروس وملخصات الترمين جاهزة للتحميل والمذاكرة.
            </p>
          </div>
        </div>

        {/* Term Switcher */}
        <div className="flex items-center gap-1 bg-surface-muted p-1 rounded-xl border border-border-hairline self-start md:self-auto">
          <button
            type="button"
            onClick={() => onChangeTerm('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              selectedTerm === 'all'
                ? 'bg-[#15489E] text-white shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            الترمين معاً
          </button>
          <button
            type="button"
            onClick={() => onChangeTerm('term1')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              selectedTerm === 'term1'
                ? 'bg-[#15489E] text-white shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            الترم الأول
          </button>
          <button
            type="button"
            onClick={() => onChangeTerm('term2')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              selectedTerm === 'term2'
                ? 'bg-[#15489E] text-white shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            الترم الثاني (مفعل)
          </button>
        </div>
      </div>

      {/* Stage Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {STAGE_GROUPS.map((stage) => {
          const isActive = activeStageId === stage.id;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setActiveStageId(stage.id)}
              className={`p-3 rounded-xl border text-right transition-all cursor-pointer flex flex-col justify-between ${
                isActive
                  ? 'bg-[#15489E] text-white border-[#15489E] shadow-sm'
                  : 'bg-canvas text-ink border-border-hairline hover:border-accent'
              }`}
            >
              <span className="font-display text-sm font-extrabold">{stage.title}</span>
              <span className={`text-[11px] mt-1 ${isActive ? 'text-blue-100' : 'text-ink-muted'}`}>
                {stage.subtitle}
              </span>
            </button>
          );
        })}
      </div>

      {/* Grades Grid for Active Stage */}
      <div className="space-y-3">
        <p className="text-xs font-bold text-ink-muted">اختر الصف الدراسي لتصفح فهرس المواد وملخصات الترمين:</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {stageGrades.map((grade) => {
            const isSelected = grade.id === selectedGradeId;
            return (
              <div
                key={grade.id}
                onClick={() => onChangeGrade(grade.id)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'bg-accent-soft/70 border-accent text-accent shadow-xs'
                    : 'bg-canvas border-border-hairline hover:border-accent hover:bg-surface'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-extrabold text-ink">{grade.name}</span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-xs">
                        ✓
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted mt-1 line-clamp-2">{grade.description}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border-hairline/60">
                  <span className="text-[11px] font-bold text-accent">
                    {toArabicDigits(grade.subjectIds.length)} مواد رئيسية وأزهرية
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeGrade(grade.id);
                        onOpenStudyBook(grade.id, 'all', selectedTerm === 'all' ? 'term2' : selectedTerm);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#15489E] text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                    >
                      كتاب المراجعة
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeGrade(grade.id);
                        onOpenExamCenter(grade.id, selectedTerm);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-accent text-white text-[11px] font-bold hover:opacity-90 cursor-pointer"
                    >
                      الاختبارات
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Subject Chips for Active Grade */}
      <div className="pt-2 border-t border-border-hairline space-y-2">
        <p className="text-xs font-bold text-ink">
          مواد الصف الحالي ({currentGrade.name}) — انقر لتصفح ملخصات المادة:
        </p>
        <div className="flex flex-wrap gap-2">
          {currentGrade.subjectIds.map((subjId) => {
            const sub = SUBJECT_MAP[subjId];
            if (!sub) return null;
            return (
              <button
                key={subjId}
                type="button"
                onClick={() => onOpenStudyBook(currentGrade.id, subjId, selectedTerm === 'all' ? 'term2' : selectedTerm)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer hover:scale-102"
                style={{
                  backgroundColor: sub.softBgHex,
                  borderColor: `${sub.accentHex}40`,
                  color: sub.textHex,
                }}
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                {sub.name}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
