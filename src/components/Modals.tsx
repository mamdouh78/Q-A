import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ACADEMIC_YEAR, DIFFICULTY_LABELS, SUBJECTS, TERM_LABELS, TYPE_LABELS } from '../data/grades';
import {
  type DifficultyLevel,
  type GradeDefinition,
  type QuestionType,
  type StudyQuestion,
  type StudyTerm,
  VALIDATION,
} from '../types';

interface QuestionModalProps {
  open: boolean;
  grades: GradeDefinition[];
  defaultGradeId: string;
  defaultSubjectId?: string;
  editingQuestion: StudyQuestion | null;
  saving: boolean;
  onClose: () => void;
  onSave: (
    data: Omit<StudyQuestion, 'id' | 'isCustom' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => Promise<void>;
}

export function QuestionModal({
  open,
  grades,
  defaultGradeId,
  defaultSubjectId,
  editingQuestion,
  saving,
  onClose,
  onSave,
}: QuestionModalProps) {
  const [gradeId, setGradeId] = useState(defaultGradeId);
  const [subjectId, setSubjectId] = useState(defaultSubjectId || 'arabic');
  const [term, setTerm] = useState<StudyTerm>('term1');
  const [unitTitle, setUnitTitle] = useState('');
  const [type, setType] = useState<QuestionType>('mcq');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [prompt, setPrompt] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [correctOptionIndex, setCorrectOptionIndex] = useState(0);
  const [booleanAnswer, setBooleanAnswer] = useState(true);
  const [answer, setAnswer] = useState('');
  const [explanation, setExplanation] = useState('');
  const [hint, setHint] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingQuestion) {
      setGradeId(editingQuestion.gradeId);
      setSubjectId(editingQuestion.subjectId);
      setTerm(editingQuestion.term);
      setUnitTitle(editingQuestion.unitTitle || '');
      setType(editingQuestion.type);
      setDifficulty(editingQuestion.difficulty);
      setPrompt(editingQuestion.prompt);
      const opts = editingQuestion.options || [];
      setOptions([opts[0] || '', opts[1] || '', opts[2] || '', opts[3] || '']);
      setCorrectOptionIndex(editingQuestion.correctOptionIndex ?? 0);
      setBooleanAnswer(editingQuestion.booleanAnswer ?? true);
      setAnswer(editingQuestion.answer);
      setExplanation(editingQuestion.explanation || '');
      setHint(editingQuestion.hint || '');
    } else {
      setGradeId(defaultGradeId || grades[3]?.id || grades[0]?.id || 'grade-4p');
      setSubjectId(defaultSubjectId || 'arabic');
      setTerm('term1');
      setUnitTitle('');
      setType('mcq');
      setDifficulty('medium');
      setPrompt('');
      setOptions(['', '', '', '']);
      setCorrectOptionIndex(0);
      setBooleanAnswer(true);
      setAnswer('');
      setExplanation('');
      setHint('');
    }
  }, [open, editingQuestion, defaultGradeId, defaultSubjectId, grades]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < VALIDATION.promptMin) {
      setError('يرجى كتابة نص السؤال (٤ أحرف على الأقل).');
      return;
    }

    let finalAnswer = answer.trim();
    let finalOptions: string[] | undefined;
    let finalCorrectIdx: number | undefined;
    let finalBool: boolean | undefined;

    if (type === 'mcq') {
      const cleaned = options.map((o) => o.trim()).filter((o) => o.length > 0);
      if (cleaned.length < 2) {
        setError('يرجى إدخال خيارين على الأقل لسؤال الاختيار من متعدد.');
        return;
      }
      const mappedCorrectIdx = (() => {
        const chosenText = options[correctOptionIndex]?.trim();
        const found = cleaned.indexOf(chosenText);
        return found >= 0 ? found : 0;
      })();
      finalOptions = cleaned.slice(0, 4);
      finalCorrectIdx = mappedCorrectIdx;
      if (!finalAnswer) {
        finalAnswer = finalOptions[finalCorrectIdx];
      }
    } else if (type === 'true_false') {
      finalBool = booleanAnswer;
      if (!finalAnswer) {
        finalAnswer = booleanAnswer ? 'صح' : 'خطأ';
      }
    } else {
      if (finalAnswer.length < VALIDATION.answerMin) {
        setError('يرجى كتابة الإجابة النموذجية.');
        return;
      }
    }

    try {
      await onSave(
        {
          gradeId,
          subjectId,
          term,
          unitTitle: unitTitle.trim() || undefined,
          type,
          difficulty,
          prompt: cleanPrompt,
          options: finalOptions,
          correctOptionIndex: finalCorrectIdx,
          booleanAnswer: finalBool,
          answer: finalAnswer,
          explanation: explanation.trim() || undefined,
          hint: hint.trim() || undefined,
        },
        editingQuestion?.id,
      );
      onClose();
    } catch {
      setError('تعذّر حفظ السؤال. يرجى التحقق من البيانات والمحاولة مرة أخرى.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="question-modal-title"
    >
      <div className="bg-surface border border-border-hairline rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-surface px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4 z-10">
          <h2 id="question-modal-title" className="font-display text-lg font-bold text-ink">
            {editingQuestion ? 'تعديل السؤال' : 'إضافة سؤال جديد'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-danger-soft text-danger text-sm font-medium">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">الصف الدراسي</span>
              <select
                value={gradeId}
                onChange={(e) => setGradeId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              >
                {grades.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">المادة</span>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">الفصل الدراسي</span>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value as StudyTerm)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="term1">{TERM_LABELS.term1}</option>
                <option value="term2">{TERM_LABELS.term2}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">نوع السؤال</span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as QuestionType)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="mcq">{TYPE_LABELS.mcq}</option>
                <option value="true_false">{TYPE_LABELS.true_false}</option>
                <option value="qa">{TYPE_LABELS.qa}</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">مستوى الصعوبة</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              >
                <option value="easy">{DIFFICULTY_LABELS.easy}</option>
                <option value="medium">{DIFFICULTY_LABELS.medium}</option>
                <option value="hard">{DIFFICULTY_LABELS.hard}</option>
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">اسم الوحدة أو الدرس (اختياري)</span>
            <input
              type="text"
              maxLength={VALIDATION.unitTitleMax}
              value={unitTitle}
              onChange={(e) => setUnitTitle(e.target.value)}
              placeholder="مثال: الجملة الاسمية، المرايا والعدسات..."
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">نص السؤال *</span>
            <textarea
              required
              rows={3}
              maxLength={VALIDATION.promptMax}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="اكتب السؤال بوضوح..."
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-y"
            />
          </label>

          {type === 'mcq' && (
            <div className="space-y-2.5">
              <span className="text-xs font-semibold text-ink">الخيارات (حدد الإجابة الصحيحة)</span>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={correctOptionIndex === idx}
                    onChange={() => setCorrectOptionIndex(idx)}
                    aria-label={`تحديد الخيار ${idx + 1} كإجابة صحيحة`}
                    className="w-4 h-4 accent-accent shrink-0 cursor-pointer"
                  />
                  <input
                    type="text"
                    maxLength={VALIDATION.optionMax}
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`الخيار ${idx + 1}${idx >= 2 ? ' (اختياري)' : ' *'}`}
                    className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}

          {type === 'true_false' && (
            <div className="space-y-2">
              <span className="text-xs font-semibold text-ink">الإجابة الصحيحة</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setBooleanAnswer(true)}
                  className={`py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    booleanAnswer
                      ? 'bg-success-soft border-success text-success'
                      : 'bg-canvas border-border-hairline text-ink'
                  }`}
                >
                  صح
                </button>
                <button
                  type="button"
                  onClick={() => setBooleanAnswer(false)}
                  className={`py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                    !booleanAnswer
                      ? 'bg-danger-soft border-danger text-danger'
                      : 'bg-canvas border-border-hairline text-ink'
                  }`}
                >
                  خطأ
                </button>
              </div>
            </div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">
              الإجابة النموذجية {type === 'qa' ? '*' : '(اختياري — تُستكمل تلقائياً إن تُركت فارغة)'}
            </span>
            <textarea
              required={type === 'qa'}
              rows={2}
              maxLength={VALIDATION.answerMax}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="اكتب الإجابة المختصرة الدقيقة..."
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-y"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">شرح الإجابة (اختياري)</span>
              <textarea
                rows={2}
                maxLength={VALIDATION.explanationMax}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="وضّح خطوات الحل أو سبب الإجابة..."
                className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-y"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">تلميح مساعد (اختياري)</span>
              <textarea
                rows={2}
                maxLength={VALIDATION.hintMax}
                value={hint}
                onChange={(e) => setHint(e.target.value)}
                placeholder="مساعدة سريعة قبل كشف الإجابة..."
                className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-y"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-ink-muted hover:bg-surface-muted transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'جارٍ الحفظ...' : editingQuestion ? 'حفظ التعديلات' : 'إضافة السؤال'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface GradeModalProps {
  open: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (input: { name: string; stageLabel: string; yearLabel: string; description?: string }) => Promise<void>;
}

export function GradeModal({ open, saving, onClose, onSave }: GradeModalProps) {
  const [name, setName] = useState('');
  const [stageLabel, setStageLabel] = useState('مسار مخصص');
  const [yearLabel, setYearLabel] = useState(ACADEMIC_YEAR);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
    setStageLabel('مسار مخصص');
    setYearLabel(ACADEMIC_YEAR);
    setDescription('');
    setError('');
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < VALIDATION.gradeNameMin) {
      setError('يرجى كتابة اسم الصف الدراسي (حرفين على الأقل).');
      return;
    }
    try {
      await onSave({
        name: name.trim(),
        stageLabel: stageLabel.trim() || 'مسار مخصص',
        yearLabel: yearLabel.trim() || ACADEMIC_YEAR,
        description: description.trim() || undefined,
      });
      onClose();
    } catch {
      setError('تعذّر إضافة الصف الدراسي. يرجى المحاولة مرة أخرى.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="grade-modal-title"
    >
      <div className="bg-surface border border-border-hairline rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-border-hairline flex items-center justify-between gap-4">
          <h2 id="grade-modal-title" className="font-display text-lg font-bold text-ink">
            إضافة صف أو مسار مخصص
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-danger-soft text-danger text-sm font-medium">{error}</div>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">اسم الصف أو المسار *</span>
            <input
              required
              type="text"
              maxLength={VALIDATION.gradeNameMax}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: رياض الأطفال KG2 أو الصف الأول الثانوي"
              className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">المرحلة</span>
              <input
                type="text"
                maxLength={VALIDATION.stageLabelMax}
                value={stageLabel}
                onChange={(e) => setStageLabel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-ink">العام الدراسي</span>
              <input
                type="text"
                maxLength={VALIDATION.yearLabelMax}
                value={yearLabel}
                onChange={(e) => setYearLabel(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-ink">وصف مختصر (اختياري)</span>
            <textarea
              rows={2}
              maxLength={VALIDATION.gradeDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مثال: منهج اللغات التجريبي أو مراجعات الأزهر..."
              className="w-full px-3 py-2 rounded-lg border border-border-hairline bg-canvas text-sm text-ink focus:border-accent focus:outline-none resize-y"
            />
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border-hairline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-ink-muted hover:bg-surface-muted transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-lg bg-accent text-white text-sm font-semibold hover:bg-accent-hover disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'جارٍ الإضافة...' : 'إضافة الصف'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
