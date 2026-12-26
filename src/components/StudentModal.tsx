import { Check, Pencil, Plus, Sparkles, Trash2, UserCheck, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { resolveStudentShowcase } from '../lib/studentBadgeShowcase';
import type {
  EducationTrack,
  GradeDefinition,
  QuestionProgress,
  QuizAttempt,
  StudentProfile,
  StudentReligion,
} from '../types';
import { VALIDATION } from '../types';
import {
  StudentBadgeHalo,
  StudentNameBadgesInline,
  useStudentShowcaseRevision,
} from './StudentBadgeHalo';

const RELIGION_LABELS: Record<StudentReligion, string> = {
  islam: 'تربية دينية إسلامية',
  christian: 'تربية دينية مسيحية',
};

const EDUCATION_LABELS: Record<EducationTrack, string> = {
  general: 'تعليم عام',
  azhar: 'تعليم أزهري',
};

interface StudentSwitcherModalProps {
  open: boolean;
  grades: GradeDefinition[];
  students: StudentProfile[];
  activeStudentId: string | null;
  defaultReligion?: StudentReligion;
  defaultEducationTrack?: EducationTrack;
  isParentSignedIn: boolean;
  saving: boolean;
  onClose: () => void;
  onSelectStudent: (studentId: string | null) => void;
  onSaveStudent: (
    input: {
      name: string;
      gradeId: string;
      religion: StudentReligion;
      educationTrack: EducationTrack;
      note?: string;
    },
    existingId?: string,
  ) => Promise<StudentProfile>;
  onDeleteStudent: (studentId: string) => Promise<void>;
  onSignInParent: () => void;
  onOpenShowcase?: (studentId: string) => void;
  allProgressDocs?: Record<string, QuestionProgress>;
  quizAttempts?: QuizAttempt[];
}

export function StudentSwitcherModal({
  open,
  grades,
  students,
  activeStudentId,
  defaultReligion = 'islam',
  defaultEducationTrack = 'general',
  isParentSignedIn,
  saving,
  onClose,
  onSelectStudent,
  onSaveStudent,
  onDeleteStudent,
  onSignInParent,
  onOpenShowcase,
  allProgressDocs = {},
  quizAttempts = [],
}: StudentSwitcherModalProps) {
  const showcaseRev = useStudentShowcaseRevision();
  void showcaseRev;
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<StudentProfile | null>(null);
  const [name, setName] = useState('');
  const [gradeId, setGradeId] = useState(grades[3]?.id || grades[0]?.id || 'grade-4p');
  const [religion, setReligion] = useState<StudentReligion>(defaultReligion);
  const [educationTrack, setEducationTrack] = useState<EducationTrack>(defaultEducationTrack);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDeleteId(null);
    if (students.length === 0) {
      setFormOpen(true);
      setEditing(null);
      setName('');
      setGradeId(grades[3]?.id || grades[0]?.id || 'grade-4p');
      setReligion(defaultReligion);
      setEducationTrack(defaultEducationTrack);
      setNote('');
    } else {
      setFormOpen(false);
      setEditing(null);
    }
  }, [open, students.length, grades, defaultReligion, defaultEducationTrack]);

  if (!open) return null;

  const gradeMap = Object.fromEntries(grades.map((g) => [g.id, g.name]));

  const openCreateForm = () => {
    setEditing(null);
    setName('');
    setGradeId(grades[3]?.id || grades[0]?.id || 'grade-4p');
    setReligion(defaultReligion);
    setEducationTrack(defaultEducationTrack);
    setNote('');
    setError('');
    setFormOpen(true);
  };

  const openEditForm = (st: StudentProfile) => {
    setEditing(st);
    setName(st.name);
    setGradeId(st.gradeId);
    setReligion(st.religion || defaultReligion);
    setEducationTrack(st.educationTrack || 'general');
    setNote(st.note || '');
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (cleanName.length < VALIDATION.studentNameMin) {
      setError('يرجى كتابة اسم الطالب.');
      return;
    }
    setError('');
    try {
      const finalReligion: StudentReligion = educationTrack === 'azhar' ? 'islam' : religion;
      const saved = await onSaveStudent(
        {
          name: cleanName.slice(0, VALIDATION.studentNameMax),
          gradeId,
          religion: finalReligion,
          educationTrack,
          note: note.trim().slice(0, VALIDATION.studentNoteMax) || undefined,
        },
        editing?.id,
      );
      if (!editing) {
        onSelectStudent(saved.id);
      }
      setFormOpen(false);
      setEditing(null);
      setName('');
      setNote('');
    } catch {
      setError('تعذّر حفظ بيانات الطالب، يرجى المحاولة مرة أخرى.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border-hairline rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-accent shrink-0" aria-hidden="true" />
            <h2 id="student-modal-title" className="font-display text-lg font-bold text-ink">
              حساب ولي الأمر وملفات الأبناء
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {!isParentSignedIn && (
            <div className="bg-accent-soft/70 border border-accent/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-semibold text-ink leading-relaxed">
                  كل بيانات الأبناء والدرجات والمكافآت تُحفظ تلقائياً على هذا الجهاز بدون الحاجة لتسجيل الدخول.
                </p>
                <p className="text-[11px] text-ink-muted leading-relaxed">
                  تسجيل الدخول عبر Google اختياري للمزامنة السحابية فقط (يتطلب تفعيل نطاق التطبيق داخل إعدادات Firebase Authentication).
                </p>
              </div>
              <button
                type="button"
                onClick={onSignInParent}
                className="px-4 py-2 rounded-lg bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                مزامنة عبر Google (اختياري)
              </button>
            </div>
          )}

          {/* Student List */}
          {students.length > 0 && !formOpen && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink-muted">
                  اختر الطالب النشط للدراسة وتسجيل نتائج الاختبارات باسمه:
                </p>
                <button
                  type="button"
                  onClick={openCreateForm}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:text-accent-hover whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  إضافة طالب
                </button>
              </div>

              <div className="divide-y divide-border-hairline border border-border-hairline rounded-xl overflow-hidden bg-canvas">
                {students.map((st) => {
                  const isActive = st.id === activeStudentId;
                  const confirming = confirmDeleteId === st.id;
                  const stProg = Object.values(allProgressDocs).filter((p) => p.studentId === st.id);
                  const stAtt = quizAttempts.filter((a) => a.studentId === st.id);
                  const stSnapshot = resolveStudentShowcase(st.id, stProg, stAtt);
                  return (
                    <div
                      key={st.id}
                      className={`p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 ${
                        isActive ? 'bg-accent-soft/50' : 'bg-surface'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStudent(st.id);
                          onClose();
                        }}
                        className="flex items-center gap-3 text-right flex-1 min-w-[180px] cursor-pointer"
                      >
                        <StudentBadgeHalo
                          studentName={st.name}
                          snapshot={stSnapshot}
                          size="sm"
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-bold text-ink truncate">
                              {st.name}
                              {isActive && (
                                <span className="text-xs font-semibold text-accent mr-2">· نشط الآن</span>
                              )}
                            </p>
                            <StudentNameBadgesInline snapshot={stSnapshot} maxBadges={3} />
                          </div>
                          <p className="text-[11px] font-semibold text-gold truncate">
                            {stSnapshot.displayTitle} · {stSnapshot.rankTier.label}
                          </p>
                          <p className="text-xs text-ink-muted truncate">
                            {gradeMap[st.gradeId] || st.gradeId}
                            {' · '}
                            <span
                              className={
                                st.educationTrack === 'azhar' ? 'font-bold text-emerald-700' : ''
                              }
                            >
                              {EDUCATION_LABELS[st.educationTrack || 'general']}
                            </span>
                            {st.educationTrack !== 'azhar' && st.religion
                              ? ` · ${RELIGION_LABELS[st.religion]}`
                              : ''}
                            {st.note ? ` · ${st.note}` : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {confirming ? (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                await onDeleteStudent(st.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-danger text-white text-xs font-semibold cursor-pointer"
                            >
                              تأكيد الحذف
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-lg bg-surface-muted text-ink text-xs font-semibold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </>
                        ) : (
                          <>
                            {!isActive && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectStudent(st.id);
                                  onClose();
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent-soft text-accent text-xs font-semibold hover:bg-accent hover:text-white transition-colors cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                دخول
                              </button>
                            )}
                            {onOpenShowcase && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectStudent(st.id);
                                  onClose();
                                  onOpenShowcase(st.id);
                                }}
                                aria-label={`هالة أوسمة ${st.name}`}
                                title="تخصيص صورة البطل وهالة الأوسمة"
                                className="p-1.5 rounded-lg text-gold hover:bg-gold-soft transition-colors cursor-pointer"
                              >
                                <Sparkles className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditForm(st)}
                              aria-label={`تعديل ${st.name}`}
                              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(st.id)}
                              aria-label={`حذف ${st.name}`}
                              className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeStudentId && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectStudent(null);
                    onClose();
                  }}
                  className="text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
                >
                  العودة لاستخدام وضع ولي الأمر العام (بدون اختيار طالب محدد)
                </button>
              )}
            </div>
          )}

          {/* Create / Edit Student Form */}
          {formOpen && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-ink">
                  {editing ? 'تعديل بيانات الطالب' : 'إضافة طالب / ابن جديد'}
                </h3>
                {students.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setEditing(null);
                      setError('');
                    }}
                    className="text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                  >
                    عرض القائمة
                  </button>
                )}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink">اسم الطالب بالكامل</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={VALIDATION.studentNameMax}
                  placeholder="مثال: أحمد ممدوح إدريس"
                  required
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink">الصف الدراسي</span>
                <select
                  value={gradeId}
                  onChange={(e) => setGradeId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink font-medium focus:border-accent focus:outline-none cursor-pointer"
                >
                  {grades.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-ink">نظام التعليم والمنهج</span>
                <div
                  role="radiogroup"
                  aria-label="نظام التعليم والمنهج"
                  className="grid grid-cols-2 gap-2.5"
                >
                  {(
                    [
                      { id: 'general', label: 'التعليم العام (الوزارة)' },
                      { id: 'azhar', label: 'التعليم الأزهري (الأزهر الشريف)' },
                    ] as const
                  ).map((opt) => {
                    const selected = educationTrack === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setEducationTrack(opt.id);
                          if (opt.id === 'azhar') setReligion('islam');
                        }}
                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          selected
                            ? opt.id === 'azhar'
                              ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                              : 'bg-accent text-white border-accent shadow-xs'
                            : 'bg-canvas text-ink border-border-hairline hover:border-accent/50'
                        }`}
                      >
                        <Check
                          className={`w-4 h-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`}
                          aria-hidden="true"
                        />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-ink-muted">
                  {educationTrack === 'azhar'
                    ? 'تظهر للطالب مواد الأزهر الشريف (القرآن الكريم والتجويد، الفقه، أصول الدين، السيرة، والعربي الأزهري) بجانب المواد المشتركة.'
                    : 'تظهر للطالب مواد التعليم العام المقررة من وزارة التربية والتعليم.'}
                </p>
              </div>

              {educationTrack !== 'azhar' && (
                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-ink">التربية الدينية</span>
                  <div
                    role="radiogroup"
                    aria-label="التربية الدينية"
                    className="grid grid-cols-2 gap-2.5"
                  >
                    {(
                      [
                        { id: 'islam', label: 'التربية الدينية الإسلامية' },
                        { id: 'christian', label: 'التربية الدينية المسيحية' },
                      ] as const
                    ).map((opt) => {
                      const selected = religion === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => setReligion(opt.id)}
                          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                            selected
                              ? 'bg-accent text-white border-accent shadow-xs'
                              : 'bg-canvas text-ink border-border-hairline hover:border-accent/50'
                          }`}
                        >
                          <Check
                            className={`w-4 h-4 shrink-0 ${selected ? 'opacity-100' : 'opacity-0'}`}
                            aria-hidden="true"
                          />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    تظهر للطالب مادة الدين المختارة فقط في المذاكرة والامتحانات المجمّعة.
                  </p>
                </div>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-ink">ملاحظة اختيارية (مثل: الفصل أو المدرسة)</span>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={VALIDATION.studentNoteMax}
                  placeholder="اختياري"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                />
              </label>

              {error && <p className="text-xs font-semibold text-danger">{error}</p>}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (students.length > 0) {
                      setFormOpen(false);
                      setEditing(null);
                    } else {
                      onClose();
                    }
                  }}
                  className="px-4 py-2 rounded-lg text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" aria-hidden="true" />
                  {saving ? 'جارٍ الحفظ...' : editing ? 'حفظ التعديلات' : 'حفظ والدخول باسم الطالب'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
