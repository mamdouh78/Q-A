export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface MatchingActivity {
  id: string;
  title: string;
  gradeIds: string[]; // grades where this activity fits best
  gradeLabel: string;
  subjectId: string;
  sourceStyle: string;
  pairs: MatchingPair[];
  tip: string;
}

export interface PassageSubQuestion {
  id: string;
  type: 'mcq' | 'written';
  prompt: string;
  options?: string[];
  correctOptionIndex?: number;
  acceptedAnswers?: string[];
  keywords?: string[];
  answer: string;
  explanation?: string;
}

export interface PassageActivity {
  id: string;
  title: string;
  gradeIds: string[];
  gradeLabel: string;
  subjectId: string;
  lang: 'ar' | 'en';
  sourceStyle: string;
  passage: string;
  questions: PassageSubQuestion[];
}

export interface MapPinQuestion {
  number: number;
  x: number; // 0-100 percentage inside viewBox 0..600 x 0..420
  y: number;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  answer: string;
  hint: string;
}

export interface MapActivity {
  id: string;
  mapKind: 'egypt' | 'arab_world';
  title: string;
  subtitle: string;
  gradeLabel: string;
  pins: MapPinQuestion[];
}

export interface MonthlyExamDefinition {
  id: string;
  monthLabel: string;
  term: 'term1' | 'term2';
  description: string;
  targetCount: number;
  durationMinutes: number;
  totalMarks: number;
}

export const MONTHLY_EXAM_BLUEPRINTS: MonthlyExamDefinition[] = [
  {
    id: 'month-oct',
    monthLabel: 'اختبار شهر أكتوبر',
    term: 'term1',
    description: 'تقييم الشهر الأول للترم الأول — أسئلة موضوعية وكتابية على الوحدات الأولى.',
    targetCount: 10,
    durationMinutes: 15,
    totalMarks: 15,
  },
  {
    id: 'month-nov',
    monthLabel: 'اختبار شهر نوفمبر',
    term: 'term1',
    description: 'تقييم الشهر الثاني للترم الأول — مراجعة شاملة استعداداً لامتحان نصف العام.',
    targetCount: 12,
    durationMinutes: 18,
    totalMarks: 15,
  },
  {
    id: 'month-feb',
    monthLabel: 'اختبار شهر فبراير',
    term: 'term2',
    description: 'تقييم الشهر الأول للترم الثاني — قياس الفهم والتطبيق السريع.',
    targetCount: 10,
    durationMinutes: 15,
    totalMarks: 15,
  },
  {
    id: 'month-mar',
    monthLabel: 'اختبار شهر مارس',
    term: 'term2',
    description: 'تقييم الشهر الثاني للترم الثاني — أسئلة بنمط الوزارة والأضواء.',
    targetCount: 12,
    durationMinutes: 18,
    totalMarks: 15,
  },
  {
    id: 'month-apr',
    monthLabel: 'مراجعة شهر أبريل (ما قبل النهائي)',
    term: 'term2',
    description: 'بروفة نهائية قبل امتحانات آخر العام مع تصحيح تلقائي وشهادة تقدير.',
    targetCount: 14,
    durationMinutes: 20,
    totalMarks: 20,
  },
];

export const MATCHING_ACTIVITIES: MatchingActivity[] = [
  {
    id: 'match-1p-ar',
    title: 'صل أسماء الإشارة بالكلمة المناسبة',
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p'],
    gradeLabel: 'الصفوف الأولى الابتدائية',
    subjectId: 'arabic',
    sourceStyle: 'أسلوب الأضواء',
    tip: 'انقر على اسم الإشارة في العمود (أ) ثم انقر على الكلمة المناسبة له في العمود (ب).',
    pairs: [
      { id: 'p1', left: 'هذا', right: 'تلميذٌ مجتهدٌ (مفرد مذكر)' },
      { id: 'p2', left: 'هذه', right: 'شجرةٌ مثمرةٌ (مفردة مؤنثة)' },
      { id: 'p3', left: 'هؤلاء', right: 'تلاميذُ متفوقون (جمع عاقل)' },
      { id: 'p4', left: 'نحن', right: 'ضمير متكلم للجمع' },
    ],
  },
  {
    id: 'match-4p-sc',
    title: 'صل العضو أو الجهاز بالوظيفة الصحيحة',
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    gradeLabel: 'الرابع الابتدائي',
    subjectId: 'science',
    sourceStyle: 'كتاب الوزارة',
    tip: 'اختر المصطلح من العمود (أ) ثم وصّله بوظيفته في العمود (ب).',
    pairs: [
      { id: 'p1', left: 'القلب', right: 'ضخ الدم إلى جميع أجزاء الجسم' },
      { id: 'p2', left: 'الرئتان', right: 'تبادل الغازات أثناء التنفس' },
      { id: 'p3', left: 'المعدة', right: 'هضم الطعام باستخدام العصارة المعدية' },
      { id: 'p4', left: 'المخ', right: 'مركز التحكم الرئيسي في الجسم' },
    ],
  },
  {
    id: 'match-4p-ss',
    title: 'صل عناصر الخريطة بأهميتها',
    gradeIds: ['grade-4p', 'grade-5p'],
    gradeLabel: 'الرابع والخامس الابتدائي',
    subjectId: 'social',
    sourceStyle: 'أسلوب الأستاذ',
    tip: 'تذكّر الفرق بين مقياس الرسم ومفتاح الخريطة ووردة البوصلة.',
    pairs: [
      { id: 'p1', left: 'عنوان الخريطة', right: 'يوضّح الموضوع الذي تتناوله الخريطة' },
      { id: 'p2', left: 'مفتاح الخريطة', right: 'يفسّر معاني الألوان والرموز داخل الخريطة' },
      { id: 'p3', left: 'وردة البوصلة', right: 'تحدّد الاتجاهات الأصلية والفرعية' },
      { id: 'p4', left: 'مقياس الرسم', right: 'النسبة بين المسافة على الخريطة والطبيعة' },
    ],
  },
  {
    id: 'match-5p-ma',
    title: 'صل العملية الرياضية بالناتج الصحيح',
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    gradeLabel: 'الصفوف العليا الابتدائية',
    subjectId: 'math',
    sourceStyle: 'نماذج الوزارة',
    tip: 'احسب كل عملية في ذهنك أو على ورقة خارجية ثم وصلها بالناتج.',
    pairs: [
      { id: 'p1', left: '٤٫٦ × ١٠', right: '٤٦' },
      { id: 'p2', left: '١٢ × ٥', right: '٦٠' },
      { id: 'p3', left: '٣٫٥ + ٢٫٢٥', right: '٥٫٧٥' },
      { id: 'p4', left: '٧٢ ÷ ٨', right: '٩' },
    ],
  },
  {
    id: 'match-prep-sc',
    title: 'صل العالم أو الكمية الفيزيائية بما يناسبها',
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    gradeLabel: 'المرحلة الإعدادية',
    subjectId: 'science',
    sourceStyle: 'نماذج الشهادة الإعدادية',
    tip: 'ركز في الفرق بين وحدات السرعة والعجلة والقوة.',
    pairs: [
      { id: 'p1', left: 'السرعة', right: 'وحدتها متر / ثانية (م/ث)' },
      { id: 'p2', left: 'العجلة', right: 'وحدتها متر / ثانية² (م/ث²)' },
      { id: 'p3', left: 'القوة', right: 'وحدتها النيوتن (N)' },
      { id: 'p4', left: 'الشغل والطاقة', right: 'وحدتهما الجول (J)' },
    ],
  },
  {
    id: 'match-ict',
    title: 'صل مكون الحاسب أو المصطلح بوصفه',
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    gradeLabel: 'ابتدائي وإعدادي',
    subjectId: 'ict',
    sourceStyle: 'كتاب الوزارة',
    tip: 'ميّز بين وحدات الإدخال والإخراج ووحدة المعالجة.',
    pairs: [
      { id: 'p1', left: 'لوحة المفاتيح', right: 'وحدة إدخال للنصوص والأرقام' },
      { id: 'p2', left: 'الطابعة', right: 'وحدة إخراج ورقية للمستندات' },
      { id: 'p3', left: 'HTML', right: 'لغة بناء هيكل صفحات الويب' },
      { id: 'p4', left: 'شكل المعين', right: 'رمز اتخاذ القرار في خرائط التدفق' },
    ],
  },
];

export const PASSAGE_ACTIVITIES: PassageActivity[] = [
  {
    id: 'pas-ar-primary-1',
    title: 'قطعة قراءة متحررة — قيمة التعاون',
    gradeIds: ['grade-3p', 'grade-4p', 'grade-5p', 'grade-6p'],
    gradeLabel: 'المرحلة الابتدائية',
    subjectId: 'arabic',
    lang: 'ar',
    sourceStyle: 'أسلوب الأضواء — قراءة متحررة',
    passage:
      'في صباحِ يومٍ مشمسٍ، قرّرَ تلاميذُ الصفِّ تنظيفَ حديقةِ المدرسةِ وتزيينَها بالورودِ. تقسّمَ التلاميذُ إلى مجموعاتٍ متعاونةٍ؛ فمجموعةٌ تجمعُ الأوراقَ، وأخرى تسقي الأشجارَ، وثالثةٌ ترسمُ لوحاتٍ جميلةً عن النظافةِ. وفي نهايةِ اليومِ، شكرَهم مديرُ المدرسةِ وأثنى على عملِهم الجماعيِّ الذي جعلَ الحديقةَ لوحةً رائعةً تسرُّ الناظرين.',
    questions: [
      {
        id: 'pq1',
        type: 'mcq',
        prompt: 'مرادف كلمة «أثنى» في الفقرة هو:',
        options: ['عاتب', 'مدح وشكر', 'ترك', 'غضب'],
        correctOptionIndex: 1,
        answer: 'مدح وشكر',
        explanation: 'أثنى عليه أي مدحه وذكر محاسن عمله.',
      },
      {
        id: 'pq2',
        type: 'mcq',
        prompt: 'مضاد كلمة «نهاية» الواردة في الفقرة:',
        options: ['آخر', 'ختام', 'بداية', 'وسط'],
        correctOptionIndex: 2,
        answer: 'بداية',
      },
      {
        id: 'pq3',
        type: 'written',
        prompt: 'كيف أنجز التلاميذ تنظيف حديقة المدرسة بسرعة وإتقان؟',
        keywords: ['تعاون', 'مجموعات', 'عمل', 'جماعي', 'تقسم'],
        answer: 'تقسّموا إلى مجموعات متعاونة وعملوا بروح العمل الجماعي.',
      },
    ],
  },
  {
    id: 'pas-ar-prep-1',
    title: 'قطعة نحو وقراءة — مصر قلب الوطن العربي',
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    gradeLabel: 'المرحلة الإعدادية',
    subjectId: 'arabic',
    lang: 'ar',
    sourceStyle: 'نماذج الشهادة الإعدادية',
    passage:
      'يا شبابَ مصرَ، إنَّ وطنَكم العظيمَ ينتظرُ منكم العملَ المخلصَ والاجتهادَ المستمرَّ. فالعلمُ طريقُ التقدمِ، والأخلاقُ الكريمةُ حصنُ الأمةِ المنيعُ. احرصوا على طلبِ المعرفةِ متمسكين بقيمِكم الأصيلةِ، ليبقى وطنُنا شامخاً بين الأممِ.',
    questions: [
      {
        id: 'pq1',
        type: 'mcq',
        prompt: 'نوع المنادى في عبارة «يا شبابَ مصرَ»:',
        options: ['مفرد علم', 'نكرة مقصودة', 'مضاف', 'شبيه بالمضاف'],
        correctOptionIndex: 2,
        answer: 'منادى مضاف (منصوب وعلامة نصبه الفتحة).',
        explanation: 'أُضيف المنادى «شباب» إلى «مصر».',
      },
      {
        id: 'pq2',
        type: 'mcq',
        prompt: 'إعراب كلمة «طريقُ» في جملة «فالعلمُ طريقُ التقدمِ»:',
        options: ['مبتدأ مؤخر', 'خبر مرفوع وعلامة رفعه الضمة', 'فاعل مرفوع', 'مضاف إليه'],
        correctOptionIndex: 1,
        answer: 'خبر مرفوع وعلامة رفعه الضمة.',
      },
      {
        id: 'pq3',
        type: 'written',
        prompt: 'استخرج من القطعة: اسم «إنَّ» مع بيان علامة إعرابه.',
        acceptedAnswers: ['وطنكم', 'وطن', 'وطنكم منصوب بالفتحة', 'وطنكم الفتحة'],
        keywords: ['وطن'],
        answer: 'وطنَكم (اسم إنَّ منصوب وعلامة نصبه الفتحة، والكاف ضمير متصل في محل جر مضاف إليه).',
      },
    ],
  },
  {
    id: 'pas-en-1',
    title: 'Reading Comprehension — A Day at the Egyptian Museum',
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    gradeLabel: 'ابتدائي وإعدادي',
    subjectId: 'english',
    lang: 'en',
    sourceStyle: 'Ministry Style — Comprehension',
    passage:
      'Last Friday, Omar visited the Grand Egyptian Museum with his family. They arrived early in the morning to avoid the crowds. Omar saw amazing ancient statues and learned about King Tutankhamun. His sister took many photos of the golden treasures. Before leaving, they bought small souvenirs and promised to visit again next year.',
    questions: [
      {
        id: 'pq1',
        type: 'mcq',
        prompt: 'When did Omar visit the museum?',
        options: ['Last Monday', 'Last Friday', 'Next year', 'Yesterday evening'],
        correctOptionIndex: 1,
        answer: 'Last Friday',
      },
      {
        id: 'pq2',
        type: 'mcq',
        prompt: 'Why did they arrive early in the morning?',
        options: ['To buy food', 'To avoid the crowds', 'To sleep there', 'To meet friends'],
        correctOptionIndex: 1,
        answer: 'To avoid the crowds',
      },
      {
        id: 'pq3',
        type: 'written',
        prompt: 'What did Omar’s sister take photos of?',
        acceptedAnswers: ['golden treasures', 'the golden treasures', 'treasures'],
        keywords: ['golden', 'treasures'],
        answer: 'She took many photos of the golden treasures.',
      },
    ],
  },
];

export const MAP_ACTIVITIES: MapActivity[] = [
  {
    id: 'map-egypt',
    mapKind: 'egypt',
    title: 'خريطة جمهورية مصر العربية الصماء',
    subtitle: 'اختبر معرفتك بالبحار والصحاري وقناة السويس ونهر النيل كما تأتي في امتحانات الدراسات الاجتماعية.',
    gradeLabel: 'رابعة وخامسة ابتدائي · إعدادي',
    pins: [
      {
        number: 1,
        x: 50,
        y: 12,
        prompt: 'يمثل الرقم (١) على الخريطة المسطح المائي الذي يحد مصر شمالاً:',
        options: ['البحر الأحمر', 'البحر المتوسط', 'بحيرة ناصر', 'خليج العقبة'],
        correctOptionIndex: 1,
        answer: 'البحر المتوسط',
        hint: 'يقع في أقصى شمال مصر على ساحل الإسكندرية وبورسعيد.',
      },
      {
        number: 2,
        x: 78,
        y: 52,
        prompt: 'يمثل الرقم (٢) البحر الذي يحد مصر من جهة الشرق:',
        options: ['البحر المتوسط', 'البحر الأحمر', 'نهر النيل', 'البحر الأسود'],
        correctOptionIndex: 1,
        answer: 'البحر الأحمر',
        hint: 'يشتهر بالشعاب المرجانية ومدينتي الغردقة وشرم الشيخ.',
      },
      {
        number: 3,
        x: 57,
        y: 53,
        prompt: 'يمثل الرقم (٣) شريان الحياة في مصر:',
        options: ['قناة السويس', 'بحيرة قارون', 'نهر النيل', 'ترعة السلام'],
        correctOptionIndex: 2,
        answer: 'نهر النيل',
        hint: 'يمتد من الجنوب إلى الشمال ويكوّن الوادي والدلتا.',
      },
      {
        number: 4,
        x: 75,
        y: 25,
        prompt: 'يمثل الرقم (٤) شبه جزيرة تقع شمال شرق مصر:',
        options: ['شبه جزيرة سيناء', 'الصحراء الغربية', 'الصحراء الشرقية', 'دلتا النيل'],
        correctOptionIndex: 0,
        answer: 'شبه جزيرة سيناء',
        hint: 'تقع بين خليجي السويس والعقبة وتسمى أرض الفيروز.',
      },
      {
        number: 5,
        x: 64,
        y: 21,
        prompt: 'يمثل الرقم (٥) الممر الملاحي العالمي الذي يربط البحرين الأحمر والمتوسط:',
        options: ['مضيق باب المندب', 'قناة السويس', 'نهر النيل', 'بحيرة المنزلة'],
        correctOptionIndex: 1,
        answer: 'قناة السويس',
        hint: 'افتُتحت عام ١٨٦٩م وتمثل أهم ممر تجاري عالمي.',
      },
      {
        number: 6,
        x: 28,
        y: 52,
        prompt: 'يمثل الرقم (٦) أكبر صحارى مصر مساحةً وتقع غرب النيل:',
        options: ['الصحراء الشرقية', 'الصحراء الغربية', 'سيناء', 'الواحات'],
        correctOptionIndex: 1,
        answer: 'الصحراء الغربية',
        hint: 'تضم الواحات ومنخفض القطارة.',
      },
      {
        number: 7,
        x: 55,
        y: 83,
        prompt: 'يمثل الرقم (٧) أكبر بحيرة صناعية عذبة في جنوب مصر:',
        options: ['بحيرة قارون', 'بحيرة البرلس', 'بحيرة ناصر', 'بحيرة مريوط'],
        correctOptionIndex: 2,
        answer: 'بحيرة ناصر',
        hint: 'تقع خلف السد العالي في أسوان.',
      },
    ],
  },
  {
    id: 'map-arab-world',
    mapKind: 'arab_world',
    title: 'خريطة الوطن العربي والمضايق المائية',
    subtitle: 'تدريب تفاعلي على أهم البحار والمحيطات والممرات الاستراتيجية للصف السادس الابتدائي والثاني الإعدادي.',
    gradeLabel: 'سادسة ابتدائي · ثانية إعدادي',
    pins: [
      {
        number: 1,
        x: 42,
        y: 18,
        prompt: 'يمثل الرقم (١) البحر الذي يحد الوطن العربي شمالاً:',
        options: ['البحر الأحمر', 'البحر المتوسط', 'الخليج العربي', 'بحر العرب'],
        correctOptionIndex: 1,
        answer: 'البحر المتوسط',
        hint: 'تطل عليه مصر وليبيا وتونس والجزائر والمغرب.',
      },
      {
        number: 2,
        x: 13,
        y: 42,
        prompt: 'يمثل الرقم (٢) المحيط الذي يحد الوطن العربي غرباً:',
        options: ['المحيط الهندي', 'المحيط الأطلنطي', 'المحيط الهادئ', 'الخليج العربي'],
        correctOptionIndex: 1,
        answer: 'المحيط الأطلنطي',
        hint: 'تطل عليه المغرب وموريتانيا.',
      },
      {
        number: 3,
        x: 19,
        y: 23,
        prompt: 'يمثل الرقم (٣) المضيق الذي يصل البحر المتوسط بالمحيط الأطلنطي:',
        options: ['مضيق هرمز', 'مضيق جبل طارق', 'مضيق باب المندب', 'قناة السويس'],
        correctOptionIndex: 1,
        answer: 'مضيق جبل طارق',
        hint: 'تشرف عليه المغرب وإسبانيا.',
      },
      {
        number: 4,
        x: 63,
        y: 62,
        prompt: 'يمثل الرقم (٤) المضيق العربي الذي يصل البحر الأحمر بخليج عدن:',
        options: ['مضيق هرمز', 'مضيق جبل طارق', 'مضيق باب المندب', 'قناة السويس'],
        correctOptionIndex: 2,
        answer: 'مضيق باب المندب',
        hint: 'تشرف عليه اليمن وجيبوتي ويُعد مضيقاً عربياً خالصاً.',
      },
      {
        number: 5,
        x: 82,
        y: 42,
        prompt: 'يمثل الرقم (٥) المضيق الذي يصل الخليج العربي بخليج عمان:',
        options: ['مضيق هرمز', 'مضيق باب المندب', 'مضيق جبل طارق', 'قناة السويس'],
        correctOptionIndex: 0,
        answer: 'مضيق هرمز',
        hint: 'يُعد أهم ممر لتصدير النفط في العالم.',
      },
      {
        number: 6,
        x: 56,
        y: 47,
        prompt: 'يمثل الرقم (٦) البحر الذي يفصل الجناح العربي الأفريقي عن الآسيوي:',
        options: ['البحر المتوسط', 'البحر الأحمر', 'بحر العرب', 'الخليج العربي'],
        correctOptionIndex: 1,
        answer: 'البحر الأحمر',
        hint: 'يمتد بين مصر والسودان غرباً والسعودية واليمن شرقاً.',
      },
    ],
  },
];
