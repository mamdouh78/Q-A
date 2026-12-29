import type { VisualBooklet } from './visualBookletTypes';

/**
 * Expanded hand-crafted visual exam-review booklets covering key Egyptian curriculum lessons
 * across Arabic, Math, Science, Social Studies, and English (strictly per grade, 2026/2027).
 */
export const VISUAL_BOOKLETS_EXAM_EXPANSION: VisualBooklet[] = [
  // ===================== ARABIC — GRADE 4P: علامات الإعراب =====================
  {
    id: 'vb-ar-4p-irab-signs',
    title: 'علامات الإعراب (الرفع)',
    subtitle: 'الصف الرابع الابتدائي · اللغة العربية',
    subjectId: 'arabic',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p'],
    term: 'term1',
    matchKeywords: ['علامات', 'الرفع', 'الإعراب', 'المبتدأ', 'الفاعل'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'علامات رفع المبتدأ والخبر والفاعل',
        bannerSubtitle: 'الصف الرابع الابتدائي · القاعدة الكاملة في ورقة واحدة',
        bannerTone: 'teal',
        breakdownTitle: 'متى يرفع الاسم بالضمة أو الألف أو الواو؟',
        breakdownRows: [
          {
            label: 'الضمة (أصلية)',
            note: 'مفرد / تكسير / مؤنث سالم',
            tone: 'teal',
            items: [
              { text: 'العلمُ نورٌ', explain: 'العلمُ: مبتدأ مرفوع وعلامة رفعه الضمة لأنه مفرد.' },
              { text: 'الأشجارُ مثمرةٌ', explain: 'الأشجارُ: جمع تكسير مرفوع بالضمة.' },
              { text: 'المعلماتُ مخلصاتٌ', explain: 'المعلماتُ: جمع مؤنث سالم مرفوع بالضمة.' },
            ],
          },
          {
            label: 'الألف (فرعية)',
            note: 'المثنى',
            tone: 'orange',
            items: [
              { text: 'التلميذانِ مجتهدانِ', explain: 'مثنى مرفوع وعلامة رفعه الألف.' },
              { text: 'فاز اللاعبانِ', explain: 'اللاعبانِ: فاعل مرفوع بالألف لأنه مثنى.' },
            ],
          },
          {
            label: 'الواو (فرعية)',
            note: 'جمع المذكر السالم',
            tone: 'blue',
            items: [
              { text: 'المصريونَ مخلصونَ', explain: 'جمع مذكر سالم مرفوع بالواو.' },
              { text: 'نجحَ المجتهدونَ', explain: 'المجتهدونَ: فاعل مرفوع بالواو.' },
            ],
          },
        ],
        goldenRule: {
          title: 'سر الامتحان السريع',
          body: 'قبل أن تحدّد علامة الرفع اسأل نفسك: هل الكلمة مفرد/تكسير/مؤنث سالم (ضمة)؟ مثنى (ألف)؟ مذكر سالم (واو)؟',
        },
      },
      {
        pageNumber: 2,
        bannerTitle: 'اختبر نفسك في علامات الرفع',
        bannerSubtitle: 'اضغط على الإجابة الصحيحة',
        bannerTone: 'orange',
        quickQuiz: [
          {
            prompt: 'علامة رفع كلمة «الفلاحون» في: زرعَ الفلاحونَ الأرضَ:',
            options: ['الضمة', 'الألف', 'الواو'],
            correctIndex: 2,
            explanation: 'لأنها جمع مذكر سالم فيُرفع بالواو.',
          },
          {
            prompt: 'علامة رفع كلمة «الكتابان» في: الكتابانِ مفيدانِ:',
            options: ['الألف', 'الضمة', 'الكسرة'],
            correctIndex: 0,
            explanation: 'لأنها مثنى والمثنى يُرفع بالألف.',
          },
        ],
      },
    ],
  },

  // ===================== ARABIC — GRADE 6P: الأسماء الخمسة والأفعال الخمسة =====================
  {
    id: 'vb-ar-6p-five-nouns',
    title: 'الأسماء الخمسة والأفعال الخمسة',
    subtitle: 'الصف السادس الابتدائي · اللغة العربية',
    subjectId: 'arabic',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-6p'],
    term: 'term2',
    matchKeywords: ['الأسماء الخمسة', 'الأفعال الخمسة', 'أبوك', 'أخوك'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الأسماء الخمسة × الأفعال الخمسة',
        bannerSubtitle: 'لا تخلط بينهما أبداً في الإعراب!',
        bannerTone: 'teal',
        branches: [
          {
            title: 'الأسماء الخمسة',
            tone: 'teal',
            definition: 'أب · أخ · حم · فو · ذو (بمعنى صاحب)',
            pills: [
              { text: 'ترفع بالواو', sub: 'أبوكَ كريمٌ' },
              { text: 'تنصب بالألف', sub: 'احترمْ أباكَ' },
              { text: 'تجر بالياء', sub: 'سلّمتُ على أبيكَ' },
            ],
            tipTitle: 'شرط الإعراب بالحروف',
            tipBody: 'مفردة · مضافة لغير ياء المتكلم · «فو» بدون ميم.',
          },
          {
            title: 'الأفعال الخمسة',
            tone: 'orange',
            definition: 'كل فعل مضارع اتصل بألف الاثنين أو واو الجماعة أو ياء المخاطبة',
            pills: [
              { text: 'ترفع بثبوت النون', sub: 'يكتبونَ' },
              { text: 'تنصب بحذف النون', sub: 'لن يكتبوا' },
              { text: 'تجزم بحذف النون', sub: 'لم يكتبوا' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== ARABIC — GRADE 1M: همزة القطع وألف الوصل =====================
  {
    id: 'vb-ar-1m-hamza',
    title: 'همزة القطع وألف الوصل',
    subtitle: 'الصف الأول الإعدادي · اللغة العربية',
    subjectId: 'arabic',
    stageIds: ['preparatory'],
    gradeIds: ['grade-1m'],
    term: 'term1',
    matchKeywords: ['همزة القطع', 'ألف الوصل', 'الهمزة', 'القطع', 'الوصل'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'همزة القطع وألف الوصل',
        bannerSubtitle: 'جرّب وضع حرف (و) قبل الكلمة لتعرف فوراً!',
        bannerTone: 'blue',
        branches: [
          {
            title: 'همزة القطع (أ - إ - آ)',
            tone: 'blue',
            definition: 'تُنطق في أول الكلام وفي وسطه وتُرسم الهمزة',
            pills: [
              { text: 'كل الحروف (ما عدا ال)', sub: 'إلى · أن · أو' },
              { text: 'الأسماء', sub: 'أحمد · أم · إنسان' },
              { text: 'الفعل المضارع كله', sub: 'أكتب · أشرب · أستخرج' },
            ],
          },
          {
            title: 'ألف الوصل (ا)',
            tone: 'emerald',
            definition: 'تُنطق في أول الكلام وتسقط في وسطه بدون همزة',
            pills: [
              { text: 'ال التعريف', sub: 'الكتاب · المدرسة' },
              { text: 'الأسماء التسعة', sub: 'اسم · ابن · ابنة · اثنان' },
              { text: 'أمر الثلاثي والخماسي والسداسي', sub: 'اكتب · انطلق · استخرج' },
            ],
          },
        ],
        goldenRule: {
          title: 'اختبار الواو السحري',
          body: 'ضع (و) قبل الكلمة: لو نطقت الهمزة فهي قطع (وأحمد) · لو اختفت في النطق فهي وصل (واكتب).',
        },
      },
    ],
  },

  // ===================== ARABIC — GRADE 3M: الممنوع من الصرف =====================
  {
    id: 'vb-ar-3m-mamnu',
    title: 'الممنوع من الصرف',
    subtitle: 'الصف الثالث الإعدادي · اللغة العربية',
    subjectId: 'arabic',
    stageIds: ['preparatory'],
    gradeIds: ['grade-3m'],
    term: 'term1',
    matchKeywords: ['الممنوع من الصرف', 'صيغة منتهى الجموع', 'ممنوع'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الممنوع من الصرف',
        bannerSubtitle: 'يُمنع من التنوين ويُجرّ بالفتحة (بشرط!)',
        bannerTone: 'red',
        breakdownTitle: 'أشهر ما يأتي في امتحان الشهادة الإعدادية',
        breakdownRows: [
          {
            label: 'صيغة منتهى الجموع',
            tone: 'teal',
            items: [
              { text: 'مساجد · مدارس', sub: 'بعد الألف حرفان' },
              { text: 'مصابيح · مفاتيح', sub: 'بعد الألف 3 أوسطها ساكن' },
            ],
          },
          {
            label: 'ألف التأنيث',
            tone: 'orange',
            items: [
              { text: 'كبرى · صغرى · دنيا', sub: 'مقصورة' },
              { text: 'صحراء · علماء · خضراء', sub: 'ممدودة' },
            ],
          },
          {
            label: 'أعلام وصفات',
            tone: 'purple',
            items: [
              { text: 'أحمد · عمر · مصر', sub: 'أعلام' },
              { text: 'أعظم · أفضل · جوعان', sub: 'صفات' },
            ],
          },
        ],
        goldenRule: {
          title: 'الجر بالفتحة أم بالكسرة؟',
          body: 'إذا تجرّد من (ال) والإضافة يُجرّ بالفتحة: صلّيتُ في مساجدَ · وإذا عُرّف بـ(ال) أو أُضيف يُجرّ بالكسرة: في المساجدِ.',
        },
      },
    ],
  },

  // ===================== MATH — GRADE 4P: الكسور الاعتيادية والعشرية =====================
  {
    id: 'vb-math-4p-fractions',
    title: 'الكسور الاعتيادية والعشرية',
    subtitle: 'الصف الرابع الابتدائي · الرياضيات',
    subjectId: 'math',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p'],
    term: 'term2',
    matchKeywords: ['كسر', 'كسور', 'عشري', 'اعتيادي', 'البسط', 'المقام'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الكسور الاعتيادية × الكسور العشرية',
        bannerSubtitle: 'تحويل الكسور ومقارنتها ببساطة',
        bannerTone: 'blue',
        branches: [
          {
            title: 'كسر اعتيادي (بسط / مقام)',
            tone: 'blue',
            definition: 'يتكون من بسط فوق ومقام تحت',
            pills: [
              { text: 'كسر حقيقي: 3/4', sub: 'البسط أصغر من المقام' },
              { text: 'كسر غير حقيقي: 5/3', sub: 'البسط ≥ المقام' },
              { text: 'عدد كسري: 2 و 1/4', sub: 'صحيح + كسر' },
            ],
          },
          {
            title: 'كسر عشري (بفاصلة .)',
            tone: 'orange',
            definition: 'مقامه 10 أو 100 أو 1000',
            pills: [
              { text: '1/10 = 0.1', sub: 'جزء من عشرة' },
              { text: '1/4 = 0.25', sub: 'ربع = ٢٥ من مئة' },
              { text: '1/2 = 0.5', sub: 'نصف = ٥ من عشرة' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== MATH — GRADE 3M: حساب المثلثات =====================
  {
    id: 'vb-math-3m-trig',
    title: 'حساب المثلثات (جا · جتا · ظا)',
    subtitle: 'الصف الثالث الإعدادي · الرياضيات',
    subjectId: 'math',
    stageIds: ['preparatory'],
    gradeIds: ['grade-3m'],
    term: 'term1',
    matchKeywords: ['المثلثات', 'جا', 'جتا', 'ظا', 'المقابل', 'المجاور', 'الوتر'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'النسب المثلثية للزاوية الحادة',
        bannerSubtitle: 'جا · جتا · ظا في المثلث القائم الزاوية',
        bannerTone: 'blue',
        breakdownTitle: 'القوانين الثلاثة الذهبية',
        breakdownRows: [
          {
            label: 'جا هـ (sin)',
            tone: 'teal',
            items: [
              { text: 'المقابل ÷ الوتر', explain: 'الضلع المقابل للزاوية هـ مقسوماً على أطول ضلع (الوتر).' },
              { text: 'جا 30° = 1/2', sub: 'زاوية مشهورة' },
            ],
          },
          {
            label: 'جتا هـ (cos)',
            tone: 'orange',
            items: [
              { text: 'المجاور ÷ الوتر', explain: 'الضلع المجاور للزاوية هـ مقسوماً على الوتر.' },
              { text: 'جتا 60° = 1/2', sub: 'زاوية مشهورة' },
            ],
          },
          {
            label: 'ظا هـ (tan)',
            tone: 'purple',
            items: [
              { text: 'المقابل ÷ المجاور', explain: 'وتساوي أيضاً جا هـ ÷ جتا هـ.' },
              { text: 'ظا 45° = 1', sub: 'زاوية مشهورة' },
            ],
          },
        ],
        goldenRule: {
          title: 'علاقة الزاويتين المتتامتين (مجموعهما 90°)',
          body: 'إذا كان أ + ب = 90° فإن: جا أ = جتا ب دائماً · ومثلها جا 30° = جتا 60° = 0.5.',
        },
      },
    ],
  },

  // ===================== SCIENCE — GRADE 4P: التكيف والبقاء =====================
  {
    id: 'vb-sci-4p-adaptation',
    title: 'التكيّف التركيبي والسلوكي',
    subtitle: 'الصف الرابع الابتدائي · العلوم',
    subjectId: 'science',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p'],
    term: 'term1',
    matchKeywords: ['التكيف', 'تركيبي', 'سلوكي', 'ثعلب', 'البطريق'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'التكيّف التركيبي × التكيّف السلوكي',
        bannerSubtitle: 'كيف تحافظ الكائنات الحية على بقائها؟',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'تكيّف تركيبي (في الجسم)',
            tone: 'emerald',
            definition: 'تغيّر يحدث في تركيب جسم الحيوان ليلائم بيئته',
            pills: [
              { text: 'الفراء الأبيض للدب القطبي', explain: 'للتدفئة والتخفّي وسط الثلج.' },
              { text: 'الأذن الطويلة لثعلب الفنك', explain: 'لتبريد جسمه في الصحراء الحارة.' },
              { text: 'أشواك الصبار وجذوره العميقة', explain: 'لحفظ الماء ومنع أكله.' },
            ],
          },
          {
            title: 'تكيّف سلوكي (في التصرف)',
            tone: 'orange',
            definition: 'تغيّر في سلوك أو تصرف الحيوان للنجاة',
            pills: [
              { text: 'اللهاث عند الكلاب والثعالب', explain: 'لخفض درجة حرارة الجسم.' },
              { text: 'الاختباء في الجحور نهاراً', explain: 'هرباً من حرارة الصحراء.' },
              { text: 'هجرة الطيور شتاءً', explain: 'بحثاً عن الدفء والغذاء.' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== SCIENCE — GRADE 3M: المرايا والعدسات =====================
  {
    id: 'vb-sci-3m-mirrors',
    title: 'المرايا والعدسات (انعكاس × انكسار)',
    subtitle: 'الصف الثالث الإعدادي · العلوم',
    subjectId: 'science',
    stageIds: ['preparatory'],
    gradeIds: ['grade-3m'],
    term: 'term1',
    matchKeywords: ['المرايا', 'العدسات', 'انعكاس', 'انكسار', 'البؤرة'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'المرايا الكرية × العدسات',
        bannerSubtitle: 'مقارنة سريعة للامتحان بين الانعكاس والانكسار',
        bannerTone: 'emerald',
        branches: [
          {
            title: 'المرآة (تعكس الضوء)',
            tone: 'teal',
            definition: 'سطح عاكس يرتد عنه الضوء في نفس الوسط',
            pills: [
              { text: 'مقعّرة (مجمّعة)', sub: 'تستخدم في المصابيح والفرن الشمسي' },
              { text: 'محدّبة (مفرّقة)', sub: 'مرآة السيارة الجانبية' },
              { text: 'الزاوية السقوط = الانعكاس', sub: 'القانون الأول' },
            ],
          },
          {
            title: 'العدسة (تكسر الضوء)',
            tone: 'blue',
            definition: 'وسط شفاف يكسر الضوء عند المرور خلاله',
            pills: [
              { text: 'محدّبة (مجمّعة)', sub: 'تعالج طول النظر' },
              { text: 'مقعّرة (مفرّقة)', sub: 'تعالج قصر النظر' },
              { text: 'بعد بؤري ع = نق ÷ 2', sub: 'قانون مهم' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== SOCIAL STUDIES — GRADE 6P: تضاريس ومناخ الوطن العربي =====================
  {
    id: 'vb-soc-6p-arab-world',
    title: 'الوطن العربي: الموقع والمناخ',
    subtitle: 'الصف السادس الابتدائي · الدراسات الاجتماعية',
    subjectId: 'social',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-6p'],
    term: 'term1',
    matchKeywords: ['الوطن العربي', 'الأقاليم المناخية', 'البحر المتوسط', 'الصحراوي'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'الأقاليم المناخية بالوطن العربي',
        bannerSubtitle: 'أين يقع كل إقليم وما أهم نباتاته؟',
        bannerTone: 'gold',
        breakdownTitle: 'الأقاليم الثلاثة الرئيسية',
        breakdownRows: [
          {
            label: 'إقليم البحر المتوسط',
            tone: 'teal',
            items: [
              { text: 'الأطراف الشمالية', explain: 'معتدل ممطر شتاءً وحار جاف صيفاً.' },
              { text: 'الزيتون والأرز والصنوبر', sub: 'غابات معتدلة' },
            ],
          },
          {
            label: 'الإقليم الصحراوي',
            tone: 'orange',
            items: [
              { text: 'معظم مساحة الوطن العربي', explain: 'شديد الحرارة صيفاً وشديد البرودة شتاءً.' },
              { text: 'الصبار والتين الشوكي', sub: 'نباتات صحراوية' },
            ],
          },
          {
            label: 'الإقليم المداري',
            tone: 'emerald',
            items: [
              { text: 'الأطراف الجنوبية', explain: 'حار ممطر صيفاً ومعتدل جاف شتاءً.' },
              { text: 'حشائش السافانا', sub: 'مراعٍ طبيعية' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== ENGLISH — GRADE 4P..6P: Comparatives & Superlatives =====================
  {
    id: 'vb-en-46p-comparative',
    title: 'Comparatives & Superlatives',
    subtitle: 'الصفوف العليا (٤–٦ ابتدائي) · اللغة الإنجليزية',
    subjectId: 'english',
    stageIds: ['upper_primary'],
    gradeIds: ['grade-4p', 'grade-5p', 'grade-6p'],
    term: 'term1',
    matchKeywords: ['comparative', 'superlative', 'than', 'the most', 'مقارنة'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'Comparative vs. Superlative',
        bannerSubtitle: 'مقارنة بين اثنين × التفضيل بين مجموعة',
        bannerTone: 'purple',
        branches: [
          {
            title: 'Comparative (مقارنة بين 2)',
            tone: 'purple',
            definition: 'Short adj + er + than  |  more + long adj + than',
            pills: [
              { text: 'taller than', sub: 'أطول من' },
              { text: 'more expensive than', sub: 'أغلى من' },
              { text: 'better / worse than', sub: 'شاذة' },
            ],
          },
          {
            title: 'Superlative (تفضيل من مجموعة)',
            tone: 'orange',
            definition: 'the + short adj + est  |  the most + long adj',
            pills: [
              { text: 'the tallest', sub: 'الأطول' },
              { text: 'the most beautiful', sub: 'الأجمل' },
              { text: 'the best / the worst', sub: 'شاذة' },
            ],
          },
        ],
      },
    ],
  },

  // ===================== ENGLISH — GRADE 1M..3M: Passive Voice =====================
  {
    id: 'vb-en-13m-passive',
    title: 'Active vs. Passive Voice',
    subtitle: 'المرحلة الإعدادية (١–٣ إعدادي) · اللغة الإنجليزية',
    subjectId: 'english',
    stageIds: ['preparatory'],
    gradeIds: ['grade-1m', 'grade-2m', 'grade-3m'],
    term: 'all',
    matchKeywords: ['passive', 'active', 'المبني للمجهول', 'past participle'],
    pages: [
      {
        pageNumber: 1,
        bannerTitle: 'Passive Voice (المبني للمجهول)',
        bannerSubtitle: 'ابدأ بالمفعول + verb to be المناسب + التصريف الثالث P.P.',
        bannerTone: 'purple',
        breakdownTitle: 'أهم ٣ صيغ في الامتحان',
        breakdownRows: [
          {
            label: 'Present Simple',
            tone: 'teal',
            items: [
              { text: 'am / is / are + P.P.', explain: 'English is spoken in many countries.' },
            ],
          },
          {
            label: 'Past Simple',
            tone: 'orange',
            items: [
              { text: 'was / were + P.P.', explain: 'The Pyramids were built by ancient Egyptians.' },
            ],
          },
          {
            label: 'Future (will)',
            tone: 'blue',
            items: [
              { text: 'will be + P.P.', explain: 'The homework will be finished tomorrow.' },
            ],
          },
        ],
      },
    ],
  },
];
