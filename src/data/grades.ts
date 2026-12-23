import type { DifficultyLevel, GradeDefinition, MasteryStatus, QuestionType, SubjectDefinition, TermFilter } from '../types';

export const ACADEMIC_YEAR = '٢٠٢٦/٢٠٢٧';

export const SUBJECTS: SubjectDefinition[] = [
  {
    id: 'arabic',
    name: 'اللغة العربية',
    shortName: 'عربي',
    code: 'AR',
    accentHex: '#0F6A5B',
    softBgHex: '#E6F2EF',
    textHex: '#0B5246',
  },
  {
    id: 'math',
    name: 'الرياضيات',
    shortName: 'رياضيات',
    code: 'MA',
    accentHex: '#1E4E79',
    softBgHex: '#E8F0F7',
    textHex: '#163B5C',
  },
  {
    id: 'english',
    name: 'اللغة الإنجليزية',
    shortName: 'إنجليزي',
    code: 'EN',
    accentHex: '#5B4B8A',
    softBgHex: '#EFECF6',
    textHex: '#433668',
  },
  {
    id: 'discover',
    name: 'متعدد التخصصات (اكتشف)',
    shortName: 'اكتشف',
    code: 'DC',
    accentHex: '#0D7490',
    softBgHex: '#E6F4F7',
    textHex: '#0A586E',
  },
  {
    id: 'science',
    name: 'العلوم',
    shortName: 'علوم',
    code: 'SC',
    accentHex: '#15803D',
    softBgHex: '#E7F5EC',
    textHex: '#11632F',
  },
  {
    id: 'social',
    name: 'الدراسات الاجتماعية',
    shortName: 'دراسات',
    code: 'SS',
    accentHex: '#A16207',
    softBgHex: '#F9F2E2',
    textHex: '#7A4905',
  },
  {
    id: 'religion',
    name: 'التربية الدينية الإسلامية',
    shortName: 'دين إسلامي',
    code: 'RE',
    accentHex: '#0F766E',
    softBgHex: '#E6F4F2',
    textHex: '#0A544E',
  },
  {
    id: 'christian_religion',
    name: 'التربية الدينية المسيحية',
    shortName: 'دين مسيحي',
    code: 'CR',
    accentHex: '#4F46E5',
    softBgHex: '#EEF2FF',
    textHex: '#3730A3',
  },
  {
    id: 'ict',
    name: 'تكنولوجيا المعلومات والاتصالات',
    shortName: 'تكنولوجيا',
    code: 'IT',
    accentHex: '#334155',
    softBgHex: '#EBEEF2',
    textHex: '#1E293B',
  },
  {
    id: 'skills',
    name: 'المهارات المهنية',
    shortName: 'مهارات',
    code: 'SK',
    accentHex: '#9A3412',
    softBgHex: '#F9ECE7',
    textHex: '#7C2D12',
  },
  // ---- Official Al-Azhar Curriculum Subjects ----
  {
    id: 'quran',
    name: 'القرآن الكريم وتجويده (أزهري)',
    shortName: 'قرآن وتجويد',
    code: 'QR',
    accentHex: '#047857',
    softBgHex: '#ECFDF5',
    textHex: '#065F46',
  },
  {
    id: 'sira',
    name: 'التربية الإسلامية والسيرة الأزهرية',
    shortName: 'إسلامي أزهري',
    code: 'SI',
    accentHex: '#15803D',
    softBgHex: '#F0FDF4',
    textHex: '#166534',
  },
  {
    id: 'fiqh',
    name: 'الفقه (أزهري)',
    shortName: 'الفقه',
    code: 'FQ',
    accentHex: '#0F766E',
    softBgHex: '#F0FDFA',
    textHex: '#115E59',
  },
  {
    id: 'usul',
    name: 'أصول الدين (توحيد وتفسير وحديث)',
    shortName: 'أصول الدين',
    code: 'US',
    accentHex: '#166534',
    softBgHex: '#ECFDF5',
    textHex: '#14532D',
  },
  {
    id: 'azhar_arabic',
    name: 'اللغة العربية الأزهرية (نحو وصرف ومطالعة)',
    shortName: 'عربي أزهري',
    code: 'AA',
    accentHex: '#0F6A5B',
    softBgHex: '#E6F2EF',
    textHex: '#0B5246',
  },
];

export const SUBJECT_MAP: Record<string, SubjectDefinition> = Object.fromEntries(
  SUBJECTS.map((s) => [s.id, s]),
);

export const BUILT_IN_GRADES: GradeDefinition[] = [
  {
    id: 'grade-1p',
    name: 'الصف الأول الابتدائي',
    shortName: 'أولى ابتدائي',
    stageId: 'lower_primary',
    stageLabel: 'الابتدائية — الصفوف الأولى',
    yearLabel: ACADEMIC_YEAR,
    description: 'تأسيس القراءة والكتابة العربية، الأعداد والجمع والطرح، ومفاهيم اكتشف والإنجليزية.',
    subjectIds: ['arabic', 'math', 'english', 'discover', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 1,
  },
  {
    id: 'grade-2p',
    name: 'الصف الثاني الابتدائي',
    shortName: 'ثانية ابتدائي',
    stageId: 'lower_primary',
    stageLabel: 'الابتدائية — الصفوف الأولى',
    yearLabel: ACADEMIC_YEAR,
    description: 'تنمية الفهم القرائي والأساليب، القيمة المكانية والقياس، والمهارات الحياتية.',
    subjectIds: ['arabic', 'math', 'english', 'discover', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 2,
  },
  {
    id: 'grade-3p',
    name: 'الصف الثالث الابتدائي',
    shortName: 'ثالثة ابتدائي',
    stageId: 'lower_primary',
    stageLabel: 'الابتدائية — الصفوف الأولى',
    yearLabel: ACADEMIC_YEAR,
    description: 'بداية جدول الضرب والقسمة والكسور، التعبير والقواعد المبسطة، واستكشاف البيئة.',
    subjectIds: ['arabic', 'math', 'english', 'discover', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 3,
  },
  {
    id: 'grade-4p',
    name: 'الصف الرابع الابتدائي',
    shortName: 'رابعة ابتدائي',
    stageId: 'upper_primary',
    stageLabel: 'الابتدائية — الصفوف العليا',
    yearLabel: ACADEMIC_YEAR,
    description: 'انطلاق العلوم والدراسات الاجتماعية وتكنولوجيا المعلومات والمهارات المهنية.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'skills', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 4,
  },
  {
    id: 'grade-5p',
    name: 'الصف الخامس الابتدائي',
    shortName: 'خامسة ابتدائي',
    stageId: 'upper_primary',
    stageLabel: 'الابتدائية — الصفوف العليا',
    yearLabel: ACADEMIC_YEAR,
    description: 'الكسور العشرية، الأنظمة البيئية والطاقة، جغرافية وتاريخ مصر القديمة.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'skills', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 5,
  },
  {
    id: 'grade-6p',
    name: 'الصف السادس الابتدائي',
    shortName: 'سادسة ابتدائي',
    stageId: 'upper_primary',
    stageLabel: 'الابتدائية — الصفوف العليا',
    yearLabel: ACADEMIC_YEAR,
    description: 'الأعداد النسبية والمعادلات، الخلية والطاقة الحرارية، والوطن العربي جغرافياً وتاريخياً.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'skills', 'religion', 'christian_religion', 'quran', 'sira'],
    order: 6,
  },
  {
    id: 'grade-1m',
    name: 'الصف الأول الإعدادي',
    shortName: 'أولى إعدادي',
    stageId: 'preparatory',
    stageLabel: 'المرحلة الإعدادية',
    yearLabel: ACADEMIC_YEAR,
    description: 'المنهج الإعدادي المطوّر: النحو والأدب، الجبر والهندسة، الذرة والطاقة، وحضارات أفريقيا.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'religion', 'christian_religion', 'quran', 'fiqh', 'usul', 'azhar_arabic'],
    order: 7,
  },
  {
    id: 'grade-2m',
    name: 'الصف الثاني الإعدادي',
    shortName: 'ثانية إعدادي',
    stageId: 'preparatory',
    stageLabel: 'المرحلة الإعدادية',
    yearLabel: ACADEMIC_YEAR,
    description: 'الجدول الدوري والروابط الكيميائية، نظرية فيثاغورس والمثلثات، وتاريخ الدولة الإسلامية.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'religion', 'christian_religion', 'quran', 'fiqh', 'usul', 'azhar_arabic'],
    order: 8,
  },
  {
    id: 'grade-3m',
    name: 'الصف الثالث الإعدادي',
    shortName: 'ثالثة إعدادي',
    stageId: 'preparatory',
    stageLabel: 'المرحلة الإعدادية',
    yearLabel: ACADEMIC_YEAR,
    description: 'الشهادة الإعدادية: المرايا والعدسات والوراثة، الدوال وحساب المثلثات، ومصر الحديثة.',
    subjectIds: ['arabic', 'math', 'english', 'science', 'social', 'ict', 'religion', 'christian_religion', 'quran', 'fiqh', 'usul', 'azhar_arabic'],
    order: 9,
  },
];

export const STAGE_GROUPS = [
  {
    id: 'lower_primary' as const,
    title: 'المرحلة الابتدائية — الصفوف الأولى',
    subtitle: 'من الصف الأول حتى الثالث الابتدائي',
    image: '/src/assets/images/stage_primary_learning_1797686326962.jpg',
    imageAlt: 'أدوات تعلم الصفوف الأولى الابتدائية',
  },
  {
    id: 'upper_primary' as const,
    title: 'المرحلة الابتدائية — الصفوف العليا',
    subtitle: 'من الصف الرابع حتى السادس الابتدائي',
    image: '/src/assets/images/hero_egypt_study_1797686329517.jpg',
    imageAlt: 'مكتب دراسة الصفوف العليا الابتدائية',
  },
  {
    id: 'preparatory' as const,
    title: 'المرحلة الإعدادية',
    subtitle: 'من الصف الأول حتى الثالث الإعدادي (الشهادة الإعدادية)',
    image: '/src/assets/images/stage_preparatory_science_1797686327569.jpg',
    imageAlt: 'أدوات الرياضيات والعلوم للمرحلة الإعدادية',
  },
];

export const TERM_LABELS: Record<TermFilter, string> = {
  all: 'الترمين',
  term1: 'الترم الأول',
  term2: 'الترم الثاني',
};

export const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'اختيار من متعدد',
  true_false: 'صح أو خطأ',
  qa: 'سؤال وجواب',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  easy: 'سهل',
  medium: 'متوسط',
  hard: 'متقدم',
};

export const MASTERY_LABELS: Record<MasteryStatus, string> = {
  new: 'جديد',
  review: 'تحتاج مراجعة',
  learning: 'قيد التدريب',
  mastered: 'مُتقَن',
};

export function toArabicDigits(value: number | string): string {
  const map = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(value).replace(/[0-9]/g, (d) => map[Number(d)]);
}
