import type { VisualBooklet } from './visualBookletTypes';

/**
 * English, Science, Discover, Social Studies, Religion (Islam & Christian), ICT & Skills
 * curated multi-page visual booklets mapped strictly per Egyptian textbook grade (2026/2027).
 */
export const VISUAL_BOOKLETS_OTHER_SUBJECTS: VisualBooklet[] = [
  // ===================== ENGLISH — GRADE 1P..3P =====================
  {
    id: 'vb-en-13p-verb-be',
    title: 'Pronouns & Verb to Be (am / is / are)',
    subtitle: 'الصفوف الأولى (١–٣ ابتدائي) · اللغة الإنجليزية',
    subjectId: 'english',
    stageIds: ['lower_primary'],
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p'],
    term: 'term1',
    matchKeywords: ['am', 'is', 'are', 'pronouns', 'الضمائر'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'Verb to Be — am / is / are',
        bannerSubtitle: 'فعل يكون مع الضمائر السبعة بطريقة سهلة جداً',
        bannerTone: 'purple',
        branches: [
          {
            title: 'am / is (المفرد و I)',
            tone: 'purple',
            definition: 'تأتي مع I والمفرد العاقل وغير العاقل',
            pills: [
              { text: 'I am', sub: 'أنا أكون', explain: 'I am happy. (I دائماً تأخذ am)' },
              { text: 'He is', sub: 'هو يكون', explain: 'He is a boy.' },
              { text: 'She is / It is', explain: 'She is a doctor. It is a cat.' },
            ],
          },
          {
            title: 'are (الجمع و You)',
            tone: 'orange',
            definition: 'تأتي مع الجمع ومع ضمير المخاطب You',
            pills: [
              { text: 'We are', sub: 'نحن نكون', explain: 'We are friends.' },
              { text: 'They are', sub: 'هم يكونون', explain: 'They are students.' },
              { text: 'You are', sub: 'أنت / أنتم', explain: 'You are smart!' },
            ],
          },
        ],
        breakdownTitle: 'حروف الجر للمكان (in / on / under)',
        breakdownRows: [
          {
            label: 'in (داخل)',
            tone: 'teal',
            items: [{ text: 'in the box', explain: 'الشيء موجود بداخل الصندوق.' }],
          },
          {
            label: 'on (على)',
            tone: 'blue',
            items: [{ text: 'on the desk', explain: 'الشيء ملامس لسطح المكتب.' }],
          },
          {
            label: 'under (تحت)',
            tone: 'red',
            items: [{ text: 'under the chair', explain: 'الشيء أسفل الكرسي.' }],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'اختبر نفسك في Verb to Be',
        bannerSubtitle: 'اختر الفعل الصحيح لكل جملة',
        bannerTone: 'purple',
        quickQuiz: [
          {
            prompt: 'She ___ my sister.',
            options: ['am', 'is', 'are'],
            correctIndex: 1,
            explanation: 'الضمير She مفرد، ويأخذ is دائماً.',
          },
          {
            prompt: 'They ___ playing in the park.',
            options: ['am', 'is', 'are'],
            correctIndex: 2,
            explanation: 'الضمير They جمع، ويأخذ are.',
          },
        ],
      },
    ],
  },

  // ===================== ENGLISH — GRADE 4P..6P =====================
  {
    id: 'vb-en-46p-tenses',
    title: 'Present Simple vs. Past Simple',
    subtitle: 'الصفوف العليا (٤–٦ ابتدائي) · اللغة الإنجليزية',
    subjectId: 'english',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    term: 'all',
    matchKeywords: ['present', 'past', 'simple', 'زمن', 'المضارع', 'الماضي'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'Present Simple × Past Simple',
        bannerSubtitle: 'مقارنة سريعة بين العادات اليومية والأحداث المنتهية',
        bannerTone: 'purple',
        branches: [
          {
            title: 'Present Simple (المضارع البسيط)',
            tone: 'teal',
            definition: 'للحقائق والعادات اليومية المتكررة',
            pills: [
              { text: 'He / She / It + V(s/es)', explain: 'مثل: She reads every day.' },
              { text: 'I / We / They / You + V', explain: 'بدون s: We play football.' },
              { text: 'always · usually · every', explain: 'كلمات دالة على الزمن.' },
            ],
          },
          {
            title: 'Past Simple (الماضي البسيط)',
            tone: 'orange',
            definition: 'لحدث بدأ وانتهى في الماضي',
            pills: [
              { text: 'Regular: V + ed', explain: 'مثل: play → played, visit → visited.' },
              { text: 'Irregular: يُحفظ كما هو', explain: 'مثل: go → went, eat → ate.' },
              { text: 'yesterday · last · ago', explain: 'كلمات دالة على الماضي.' },
            ],
          },
        ],
        breakdownTitle: 'طريقة النفي والسؤال',
        breakdownRows: [
          {
            label: 'المضارع البسيط',
            tone: 'teal',
            items: [
              { text: 'do / does + مصدر', explain: 'He doesn’t play. Does he play?' },
            ],
          },
          {
            label: 'الماضي البسيط',
            tone: 'orange',
            items: [
              { text: 'did / didn’t + مصدر', explain: 'She didn’t go. Did she go?' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'Quick Grammar Check',
        bannerSubtitle: 'تذكّر: بعد do / does / did يأتي الفعل في المصدر!',
        bannerTone: 'blue',
        quickQuiz: [
          {
            prompt: 'Ali ___ to school yesterday.',
            options: ['go', 'went', 'goes'],
            correctIndex: 1,
            explanation: 'وجود كلمة yesterday يدل على الماضي البسيط (went).',
          },
          {
            prompt: 'She doesn’t ___ milk.',
            options: ['drinks', 'drank', 'drink'],
            correctIndex: 2,
            explanation: 'بعد doesn’t نرجع الفعل للمصدر بدون s.',
          },
        ],
      },
    ],
  },

  // ===================== ENGLISH — PREP 1M..3M =====================
  {
    id: 'vb-en-prep-passive-if',
    title: 'If Conditionals & Passive Voice',
    subtitle: 'المرحلة الإعدادية (١–٣ إعدادي) · اللغة الإنجليزية',
    subjectId: 'english',
    stageIds: ['preparatory'],
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['passive', 'conditional', 'if', 'comparative', 'مبني للمجهول', 'قاعدة'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'Passive Voice & If Conditionals',
        bannerSubtitle: 'أهم قاعدتين تتكرران في امتحانات الإعدادية',
        bannerTone: 'purple',
        branches: [
          {
            title: 'Active × Passive (المبني للمجهول)',
            tone: 'blue',
            definition: 'Object + be + Past Participle (p.p.)',
            pills: [
              { text: 'Present: am/is/are + p.p.', explain: 'The cake is made by Mom.' },
              { text: 'Past: was/were + p.p.', explain: 'The Pyramids were built long ago.' },
              { text: 'Future: will be + p.p.', explain: 'The exam will be checked tomorrow.' },
            ],
          },
          {
            title: 'If Conditionals (0 & 1)',
            tone: 'orange',
            definition: 'ربط الشرط بالنتيجة بسهولة',
            pills: [
              { text: 'Zero: If + Present → Present', explain: 'حقائق علمية: If you heat ice, it melts.' },
              { text: 'First: If + Present → will + V', explain: 'محتمل الحدوث: If you study, you will pass.' },
            ],
          },
        ],
        breakdownTitle: 'مقارنة الصفات (Comparison)',
        breakdownRows: [
          {
            label: 'صفة قصيرة',
            tone: 'teal',
            items: [
              { text: 'taller than', explain: 'مقارنة بين اثنين (+er than).' },
              { text: 'the tallest', explain: 'تفضيل بين أكثر من اثنين (the + est).' },
            ],
          },
          {
            label: 'صفة طويلة',
            tone: 'purple',
            items: [
              { text: 'more interesting than', explain: 'أكثر من مقطع صوتي.' },
              { text: 'the most interesting', explain: 'صيغة التفضيل للصفات الطويلة.' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'Prep English Practice',
        bannerSubtitle: 'اختر الشكل الصحيح للفعل',
        bannerTone: 'purple',
        quickQuiz: [
          {
            prompt: 'English ___ all over the world.',
            options: ['speaks', 'is spoken', 'spoke'],
            correctIndex: 1,
            explanation: 'الجملة مبنية للمجهول في المضارع البسيط (is + p.p.).',
          },
          {
            prompt: 'If he runs fast, he ___ the bus.',
            options: ['catches', 'will catch', 'caught'],
            correctIndex: 1,
            explanation: 'الحالة الشرطية الأولى: will + المصدر.',
          },
        ],
      },
    ],
  },

  // ===================== SCIENCE / DISCOVER — LOWER PRIMARY =====================
  {
    id: 'vb-dc-13p-senses',
    title: 'حواس الإنسان وحاجات الكائن الحي',
    subtitle: 'الصفوف الأولى (١–٣ ابتدائي) · اكتشف (متعدد التخصصات)',
    subjectId: 'discover',
    stageIds: ['lower_primary'],
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p'],
    term: 'term1',
    matchKeywords: ['الحواس', 'اكتشف', 'الكائنات', 'جسم', 'النبات'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الكائنات الحية وحواس الإنسان',
        bannerSubtitle: 'كيف نعيش ونتفاعل مع البيئة من حولنا؟',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'احتياجات الكائن الحي الأساسية',
            tone: 'emerald',
            definition: 'أشياء لا يستطيع أن يعيش بدونها',
            pills: [
              { text: 'الهواء (الأكسجين)', explain: 'للتنفس وبقاء الخلايا حية.' },
              { text: 'الماء', explain: 'يشكّل معظم جسم الكائن الحي.' },
              { text: 'الغذاء والمأوى', explain: 'للحصول على الطاقة والحماية.' },
            ],
          },
          {
            title: 'الحواس الخمس',
            tone: 'orange',
            definition: 'ترسل الإشارات إلى المخ لفهم ما حولنا',
            pills: [
              { text: 'البصر (العين)', explain: 'نرى بها الألوان والأشكال.' },
              { text: 'السمع (الأذن)', explain: 'نميّز بها الأصوات.' },
              { text: 'الشم · التذوق · اللمس', explain: 'الأنف · اللسان · الجلد.' },
            ],
          },
        ],
        breakdownTitle: 'أجزاء النبات الرئيسية ووظيفتها',
        breakdownRows: [
          {
            label: 'الجذر',
            tone: 'gold',
            items: [{ text: 'يمتص الماء والأملاح من التربة ويثبت النبات' }],
          },
          {
            label: 'الساق',
            tone: 'blue',
            items: [{ text: 'ينقل الماء والأملاح لأعلى ويحمل الأوراق' }],
          },
          {
            label: 'الورقة',
            tone: 'emerald',
            items: [{ text: 'مصنع الغذاء بعملية البناء الضوئي في وجود الشمس' }],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'نشاط سريع في اكتشف',
        bannerSubtitle: 'اضغط على الإجابة الصحيحة',
        bannerTone: 'teal',
        quickQuiz: [
          {
            prompt: 'أي جزء في النبات يصنع الغذاء؟',
            options: ['الجذر', 'الساق', 'الورقة'],
            correctIndex: 2,
            explanation: 'الورقة تحتوي على الكلوروفيل وتقوم بالبناء الضوئي.',
          },
        ],
      },
    ],
  },

  // ===================== SCIENCE — GRADE 4P..6P =====================
  {
    id: 'vb-sc-46p-matter-energy',
    title: 'حالات المادة وتحولات الطاقة',
    subtitle: 'الصفوف العليا (٤–٦ ابتدائي) · العلوم',
    subjectId: 'science',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    term: 'all',
    matchKeywords: ['المادة', 'صلبة', 'سائلة', 'غازية', 'الطاقة', 'الكهرباء', 'الغذاء'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'حالات المادة وتحولاتها',
        bannerSubtitle: 'الصلبة · السائلة · الغازية بتأثير الحرارة',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'مقارنة الحالات الثلاث',
            tone: 'emerald',
            definition: 'تختلف في الشكل والحجم وتقارب الجسيمات',
            pills: [
              { text: 'صلبة', sub: 'شكل وحجم ثابتان', explain: 'جسيماتها متراصة جداً (مثل: الثلج، الحديد).' },
              { text: 'سائلة', sub: 'حجم ثابت وشكل متغيّر', explain: 'تأخذ شكل الإناء (مثل: الماء، الزيت).' },
              { text: 'غازية', sub: 'شكل وحجم متغيّران', explain: 'جسيماتها حرة الحركة (مثل: البخار، الهواء).' },
            ],
          },
          {
            title: 'تأثير الحرارة',
            tone: 'orange',
            definition: 'التسخين يباعد الجسيمات والتبريد يقاربها',
            pills: [
              { text: 'انصهار', sub: 'صلب ← سائل', explain: 'تسخين الثلج يتحول إلى ماء.' },
              { text: 'تبخّر', sub: 'سائل ← غاز', explain: 'غليان الماء يتحول إلى بخار.' },
              { text: 'تكاثف / تجمّد', explain: 'بالتبريد يرجع الغاز سائلاً والسائل صلباً.' },
            ],
          },
        ],
        breakdownTitle: 'أمثلة تحولات الطاقة المهمة',
        breakdownRows: [
          {
            label: 'المصباح',
            tone: 'gold',
            items: [{ text: 'كهربائية ← ضوئية + حرارية' }],
          },
          {
            label: 'المروحة',
            tone: 'blue',
            items: [{ text: 'كهربائية ← حركية' }],
          },
          {
            label: 'الشمس والخلية',
            tone: 'emerald',
            items: [{ text: 'ضوئية (شمسية) ← كهربائية أو كيميائية بالنبات' }],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'مراجعة علوم سريعة',
        bannerSubtitle: 'اضغط على الإجابة الصحيحة',
        bannerTone: 'emerald',
        quickQuiz: [
          {
            prompt: 'تحول بخار الماء إلى قطرات ماء بالتبريد يسمى:',
            options: ['انصهاراً', 'تبخراً', 'تكاثفاً'],
            correctIndex: 2,
            explanation: 'التكاثف هو تحول الغاز إلى سائل عند التبريد.',
          },
          {
            prompt: 'المادة التي تأخذ شكل الإناء الذي توضع فيه وحجمها ثابت:',
            options: ['صلبة', 'سائلة', 'غازية'],
            correctIndex: 1,
            explanation: 'السوائل لها حجم ثابت وشكل متغيّر.',
          },
        ],
      },
    ],
  },

  // ===================== SCIENCE — PREP 1M..3M =====================
  {
    id: 'vb-sc-prep-physics',
    title: 'الكثافة والسرعة والتفاعلات الكيميائية',
    subtitle: 'المرحلة الإعدادية (١–٣ إعدادي) · العلوم',
    subjectId: 'science',
    stageIds: ['preparatory'],
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['الكثافة', 'السرعة', 'التفاعل', 'الذرة', 'المرايا', 'العدسات', 'الطاقة'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'مثلثات القوانين في العلوم',
        bannerSubtitle: 'الكثافة · السرعة · الطاقة الميكانيكية',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'السرعة والكثافة',
            tone: 'blue',
            definition: 'أكثر قانونين في المسائل الحسابية',
            pills: [
              { text: 'السرعة (ع) = ف ÷ ز', explain: 'المسافة ÷ الزمن (م/ث أو كم/س).' },
              { text: 'الكثافة (ث) = ك ÷ ح', explain: 'الكتلة ÷ الحجم (جم/سم³).' },
              { text: 'العجلة = (ع٢ − ع١) ÷ ز', explain: 'معدل تغيّر السرعة في الزمن.' },
            ],
          },
          {
            title: 'أنواع التفاعلات الكيميائية',
            tone: 'orange',
            definition: 'كسر روابط وتكوين روابط جديدة',
            pills: [
              { text: 'انحلال حراري', explain: 'تفكك المركب بالحرارة إلى أبسط.' },
              { text: 'إحلال بسيط / مزدوج', explain: 'يحل عنصر أنشط محل عنصر أقل نشاطاً.' },
              { text: 'أكسدة واختزال', explain: 'فقد إلكترونات (أكسدة) واكتساب (اختزال).' },
            ],
          },
        ],
        breakdownTitle: 'التفريق السريع بين الفلزات واللافلزات',
        breakdownRows: [
          {
            label: 'الفلزات',
            tone: 'teal',
            items: [
              { text: 'لها بريق معدني' },
              { text: 'جيدة التوصيل للحرارة والكهرباء' },
              { text: 'تفقد إلكترونات ← أيون موجب' },
            ],
          },
          {
            label: 'اللافلزات',
            tone: 'red',
            items: [
              { text: 'ليس لها بريق' },
              { text: 'رديئة التوصيل (عدا الجرافيت)' },
              { text: 'تكتسب إلكترونات ← أيون سالب' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'تدرّب على مسائل العلوم',
        bannerSubtitle: 'ركّز في وحدات القياس',
        bannerTone: 'teal',
        quickQuiz: [
          {
            prompt: 'سيارة تقطع ١٠٠ متر في ٥ ثوانٍ، سرعتها تساوي:',
            options: ['٥٠٠ م/ث', '٢٠ م/ث', '٩٥ م/ث'],
            correctIndex: 1,
            explanation: 'السرعة = المسافة ÷ الزمن = ١٠٠ ÷ ٥ = ٢٠ م/ث.',
          },
        ],
      },
    ],
  },

  // ===================== SOCIAL STUDIES — UPPER PRIMARY & PREP =====================
  {
    id: 'vb-ss-46p-egypt',
    title: 'جغرافية مصر والاتجاهات ومصادر الطاقة',
    subtitle: 'الصفوف العليا (٤–٦ ابتدائي) · الدراسات الاجتماعية',
    subjectId: 'social',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    term: 'all',
    matchKeywords: ['مصر', 'خريطة', 'الاتجاهات', 'الطاقة', 'المناخ', 'النيل'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'أساسيات الخريطة ومصادر الطاقة',
        bannerSubtitle: 'خريطة واحدة تختصر لك نصف منهج الدراسات',
        bannerTone: 'gold',
        branches: [
          {
            title: 'مصادر الطاقة المتجددة (نظيفة)',
            tone: 'emerald',
            definition: 'لا تنفد ولا تلوّث البيئة',
            pills: [
              { text: 'الطاقة الشمسية', sub: 'محطة بنبان بأسوان', explain: 'توليد الكهرباء من الشمس.' },
              { text: 'طاقة الرياح', sub: 'جبل الزيت والزعفرانة', explain: 'نظيفة ومتجددة.' },
              { text: 'المياه (كهرومائية)', sub: 'السد العالي', explain: 'طاقة متجددة من اندفاع المياه.' },
            ],
          },
          {
            title: 'مصادر الطاقة غير المتجددة',
            tone: 'red',
            definition: 'تنفد بكثرة الاستخدام وتلوث البيئة',
            pills: [
              { text: 'الفحم', explain: 'أكثر مصادر الطاقة تلوثاً للبيئة.' },
              { text: 'البترول', explain: 'يستخرج من خليج السويس والصحراء الغربية.' },
              { text: 'الغاز الطبيعي', explain: 'أقلها تلوثاً (حقل ظهر).' },
            ],
          },
        ],
        breakdownTitle: 'الاتجاهات الأساسية على الخريطة',
        breakdownRows: [
          {
            label: 'الأصلية',
            tone: 'blue',
            items: [
              { text: 'الشمال (فوق — البحر المتوسط)' },
              { text: 'الجنوب (تحت — السودان)' },
              { text: 'الشرق (يمين — البحر الأحمر)' },
              { text: 'الغرب (يسار — ليبيا)' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'سؤال خرائط سريع',
        bannerSubtitle: 'الصفوف العليا — دراسات اجتماعية',
        bannerTone: 'gold',
        quickQuiz: [
          {
            prompt: 'أي مما يلي من مصادر الطاقة المتجددة النظيفة؟',
            options: ['الفحم', 'الشمس والرياح', 'البترول'],
            correctIndex: 1,
            explanation: 'الشمس والرياح والمياه طاقات متجددة لا تلوث البيئة.',
          },
        ],
      },
    ],
  },

  {
    id: 'vb-ss-prep-history',
    title: 'أبرز المحطات التاريخية والأقاليم المناخية',
    subtitle: 'المرحلة الإعدادية (١–٣ إعدادي) · الدراسات الاجتماعية',
    subjectId: 'social',
    stageIds: ['preparatory'],
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['مناخ', 'أقاليم', 'حضارة', 'حرب', 'ثورة', 'تاريخ', 'عثمانيون', 'محمد علي'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الأقاليم المناخية الحارة والمعتدلة',
        bannerSubtitle: 'مقارنة الحرارة والأمطار بوضوح تام',
        bannerTone: 'gold',
        branches: [
          {
            title: 'الإقليم الاستوائي والمداري',
            tone: 'emerald',
            definition: 'مناطق حارة بالقرب من خط الاستواء',
            pills: [
              { text: 'الاستوائي', explain: 'حرارة مرتفعة وأمطار غزيرة طوال العام.' },
              { text: 'المداري', explain: 'حار ممطر صيفاً، جاف شتاءً.' },
              { text: 'الموسمي', explain: 'أمطار غزيرة صيفاً، تنمو به حشائش السافانا.' },
            ],
          },
          {
            title: 'البحر المتوسط والصيني',
            tone: 'blue',
            definition: 'معتدلة دافئة (عروض ٣٠° – ٤٥°)',
            pills: [
              { text: 'البحر المتوسط', sub: 'غرب القارات', explain: 'حار جاف صيفاً، دافئ ممطر شتاءً!' },
              { text: 'الصيني', sub: 'شرق القارات', explain: 'حار صيفاً، منخفض شتاءً، ممطر طوال العام.' },
            ],
          },
        ],
        breakdownTitle: 'تسلسل محطات تاريخية كبرى في مصر',
        breakdownRows: [
          {
            label: 'العصور القديمة',
            tone: 'gold',
            items: [
              { text: 'توحيد القطرين ٣٢٠٠ ق.م', explain: 'على يد الملك مينا (نعرمر).' },
              { text: 'بناء الأهرامات', explain: 'عصر الدولة القديمة.' },
            ],
          },
          {
            label: 'التاريخ الحديث',
            tone: 'red',
            items: [
              { text: 'ثورة ١٩١٩', explain: 'بقيادة سعد زغلول ضد الاحتلال.' },
              { text: 'ثورة ٢٣ يوليو ١٩٥٢', explain: 'تحقيق الاستقلال وبناء السد العالي.' },
              { text: 'انتصار أكتوبر ١٩٧٣', explain: 'عبور قناة السويس واسترداد سيناء.' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'مراجعة دراسات إعدادية',
        bannerSubtitle: 'ميّز بين البحر المتوسط والصيني',
        bannerTone: 'gold',
        quickQuiz: [
          {
            prompt: 'إقليم مناخي يتميّز بأنه «حار جاف صيفاً، دافئ ممطر شتاءً»:',
            options: ['الاستوائي', 'البحر المتوسط', 'الصيني'],
            correctIndex: 1,
            explanation: 'هذا هو مناخ إقليم البحر المتوسط الذي تقع فيه شمال مصر.',
          },
        ],
      },
    ],
  },

  // ===================== RELIGION (ISLAMIC) =====================
  {
    id: 'vb-re-pillars',
    title: 'أركان الإسلام وأركان الإيمان',
    subtitle: 'التربية الدينية الإسلامية · مقارنة شجرية لجميع الصفوف',
    subjectId: 'religion',
    stageIds: ['lower_primary', 'upper_primary', 'preparatory'],
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['أركان', 'الإسلام', 'الإيمان', 'الصلاة', 'الوضوء', 'الزكاة', 'الصوم'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'أركان الإسلام × أركان الإيمان',
        bannerSubtitle: 'الأعمال الظاهرة (٥) × عقائد القلب (٦)',
        bannerTone: 'teal',
        branches: [
          {
            title: 'أركان الإسلام (٥ أركان)',
            tone: 'teal',
            definition: 'أعمال ظاهرة يقوم بها المسلم',
            pills: [
              { text: '١. الشهادتان', explain: 'أشهد أن لا إله إلا الله وأن محمداً رسول الله.' },
              { text: '٢. إقام الصلاة', explain: 'خمس صلوات مفروضة في اليوم والليلة.' },
              { text: '٣. إيتاء الزكاة', explain: 'حق الفقير في مال القادر.' },
              { text: '٤. صوم رمضان · ٥. حج البيت' },
            ],
          },
          {
            title: 'أركان الإيمان (٦ أركان)',
            tone: 'emerald',
            definition: 'يقين وتصديق بالقلب',
            pills: [
              { text: '١. الإيمان بالله · ٢. ملائكته' },
              { text: '٣. كتبه · ٤. رسله' },
              { text: '٥. اليوم الآخر' },
              { text: '٦. القدر خيره وشره' },
            ],
          },
        ],
        goldenRule: {
          title: 'لا تخلط بين العددين',
          body: 'أركان الإسلام = ٥ (تبدأ بالشهادتين) · أركان الإيمان = ٦ (تبدأ بالإيمان بالله).',
        },
      },
      {
        pageNumber: 2,
        bannerTitle: 'سؤال سريع في التربية الدينية',
        bannerSubtitle: 'اضغط على الإجابة الصحيحة',
        bannerTone: 'emerald',
        quickQuiz: [
          {
            prompt: 'عدد أركان الإيمان في الإسلام:',
            options: ['٥ أركان', '٦ أركان', '٧ أركان'],
            correctIndex: 1,
            explanation: 'أركان الإيمان ستة: بالله وملائكته وكتبه ورسله واليوم الآخر والقدر.',
          },
        ],
      },
    ],
  },

  // ===================== CHRISTIAN RELIGION =====================
  {
    id: 'vb-cr-values',
    title: 'المحبة والأخلاق الحميدة والوصايا',
    subtitle: 'التربية الدينية المسيحية · جميع الصفوف',
    subjectId: 'christian_religion',
    stageIds: ['lower_primary', 'upper_primary', 'preparatory'],
    gradeIds: ['grade-1p', 'grade-2p', 'grade-3p', 'grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['المحبة', 'الوصايا', 'الأعياد', 'الرحمة', 'مسيحية'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'قيم المحبة والرحمة في المسيحية',
        bannerSubtitle: 'الأقوال والأفعال التي تبني مجتمعاً متماسكاً',
        bannerTone: 'purple',
        branches: [
          {
            title: 'المحبة والعطاء',
            tone: 'purple',
            definition: 'أسمى الفضائل وأساس التعامل بين الناس',
            pills: [
              { text: 'محبة الله والآخرين' },
              { text: 'مساعدة المحتاجين' },
              { text: 'التسامح والعفو' },
            ],
          },
          {
            title: 'الصدق والأمانة',
            tone: 'blue',
            definition: 'التزام الخلق الطيب في البيت والمدرسة',
            pills: [
              { text: 'برّ الوالدين وإكرامهما' },
              { text: 'قول الصدق دائماً' },
              { text: 'احترام المعلم والزملاء' },
            ],
          },
        ],
        goldenRule: {
          title: 'رسالة الدرس',
          body: 'عامل الآخرين كما تحب أن يعاملوك: بالاحترام واللطف والتعاون والصدق.',
        },
      },
    ],
  },

  // ===================== ICT — GRADE 4P..6P & PREP =====================
  {
    id: 'vb-ict-devices-safety',
    title: 'مكوّنات الحاسب والأمان على الإنترنت',
    subtitle: 'تكنولوجيا المعلومات والاتصالات · الصفوف العليا والإعدادية',
    subjectId: 'ict',
    stageIds: ['upper_primary', 'preparatory'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p', 'grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['إدخال', 'إخراج', 'الإنترنت', 'الأمان', 'البرمجيات', 'تكنولوجيا', 'الحاسب'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'أجهزة الإدخال × أجهزة الإخراج',
        bannerSubtitle: 'كيف تدخل البيانات وكيف تخرج من الكمبيوتر؟',
        bannerTone: 'blue',
        branches: [
          {
            title: 'أجهزة الإدخال (Input)',
            tone: 'blue',
            definition: 'تُدخل البيانات إلى الحاسب',
            pills: [
              { text: 'لوحة المفاتيح (Keyboard)', explain: 'لإدخال الحروف والأرقام.' },
              { text: 'الفأرة (Mouse)', explain: 'للتحكم والنقر والتحديد.' },
              { text: 'الميكروفون والكاميرا', explain: 'لإدخال الصوت والصورة.' },
            ],
          },
          {
            title: 'أجهزة الإخراج (Output)',
            tone: 'orange',
            definition: 'تُخرج المعلومات للمستخدم',
            pills: [
              { text: 'الشاشة (Monitor)', explain: 'تعرض النصوص والصور والفيديو.' },
              { text: 'الطابعة (Printer)', explain: 'تُخرج المعلومات على ورق.' },
              { text: 'السماعات (Speakers)', explain: 'تُخرج الصوت.' },
            ],
          },
        ],
        breakdownTitle: 'قواعد الأمان الرقمي (احمِ نفسك أونلاين)',
        breakdownRows: [
          {
            label: 'افعل',
            tone: 'emerald',
            items: [
              { text: 'كلمة مرور قوية' },
              { text: 'اسأل ولي أمرك قبل مشاركة بياناتك' },
              { text: 'احظر وأبلغ عن أي إزعاج' },
            ],
          },
          {
            label: 'لا تفعل',
            tone: 'red',
            items: [
              { text: 'لا تشارك عنوانك أو رقمك' },
              { text: 'لا تضغط على روابط مجهولة' },
            ],
          },
        ],
      },
      {
        pageNumber: 2,
        bannerTitle: 'اختبر معرفتك التكنولوجية',
        bannerSubtitle: 'اضغط على الإجابة الصحيحة',
        bannerTone: 'blue',
        quickQuiz: [
          {
            prompt: 'الطابعة (Printer) تعتبر من وحدات:',
            options: ['الإدخال', 'الإخراج'],
            correctIndex: 1,
            explanation: 'الطابعة تُخرج الملفات والمعلومات من الجهاز إلى الورق.',
          },
        ],
      },
    ],
  },

  // ===================== SKILLS — GRADE 4P..6P =====================
  {
    id: 'vb-skills-env-work',
    title: 'المهارات المهنية وحماية البيئة',
    subtitle: 'المهارات المهنية · الصفوف العليا (٤–٦ ابتدائي)',
    subjectId: 'skills',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    term: 'all',
    matchKeywords: ['إعادة التدوير', 'البيئة', 'المهارات', 'الميزانية', 'المهن', 'الغذاء الصحي'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'القاعدة الثلاثية لحماية البيئة (3Rs)',
        bannerSubtitle: 'الحد من النفايات وإعادة الاستخدام والتدوير',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'إعادة الاستخدام (Reuse)',
            tone: 'teal',
            definition: 'استعمال الشيء نفسه لأكثر من غرض',
            pills: [
              { text: 'برطمان زجاجي لحفظ الأدوات' },
              { text: 'حقائب قماش للتسوّق' },
            ],
          },
          {
            title: 'إعادة التدوير (Recycle)',
            tone: 'orange',
            definition: 'تحويل المخلفات لمنتجات جديدة تماماً',
            pills: [
              { text: 'صهر الزجاج لصنع عبوات جديدة' },
              { text: 'تحويل الورق القديم لكراسات' },
            ],
          },
        ],
        goldenRule: {
          title: 'خطوات المذاكرة والتخطيط الناجح',
          body: 'حدد الأولويات ← قسّم المهمة لأجزاء صغيرة ← حافظ على وقت راحة قصير ← راجع وتأكد من إنجازك.',
        },
      },
    ],
  },
];
