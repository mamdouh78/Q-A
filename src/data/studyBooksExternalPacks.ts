import type {
  ExamQaFlashcard,
  ExternalComparison,
  FillRuleChallenge,
  StudyBookLesson,
  VocabBankItem,
} from './studyBooksTypes';

interface ExternalPack {
  keywords?: string[];
  subjectIds: string[];
  stage?: 'primary' | 'prep' | 'all';
  comparisons?: ExternalComparison[];
  examQaBank?: ExamQaFlashcard[];
  vocabBank?: VocabBankItem[];
  fillRulePrompt?: FillRuleChallenge;
}

const EXTERNAL_BOOK_PACKS: ExternalPack[] = [
  // ---------- ARABIC GRAMMAR & VOCAB ----------
  {
    subjectIds: ['arabic', 'azhar_arabic'],
    keywords: ['كان', 'إن', 'نواسخ', 'مبتدأ', 'خبر', 'جملة اسمية', 'نحو'],
    stage: 'all',
    comparisons: [
      {
        topic: 'مقارنة الكتب الخارجية الذهبية: كان وأخواتها vs إنَّ وأخواتها',
        leftTitle: 'كان وأخواتها (أفعال ناسخة)',
        leftText: 'تدخل على الجملة الاسمية فترفع المبتدأ ويُسمى اسمها، وتنصب الخبر ويُسمى خبرها (مثل: كان الجوُّ معتدلاً).',
        rightTitle: 'إنَّ وأخواتها (حروف ناسخة)',
        rightText: 'تدخل على الجملة الاسمية فتنصب المبتدأ ويُسمى اسمها، وترفع الخبر ويُسمى خبرها (مثل: إنَّ الجوَّ معتدلٌ).',
      },
    ],
    examQaBank: [
      {
        tag: 'تكة الامتحان',
        question: 'كيف تفرّق بسرعة بين «أصبح» التامة والناقصة أو اسم كان وخبرها؟',
        answer: 'احذف «كان» أو «إنَّ»؛ إذا عادت الجملة مبتدأ وخبراً تامي المعنى فما بعدهما اسمهما وخبرهما.',
      },
      {
        tag: 'قانون',
        question: 'ما علامة نصب جمع المؤنث السالم في اسم إنَّ أو خبر كان؟',
        answer: 'يُنصب وعلامة نصبه الكسرة نيابةً عن الفتحة (تكة متكررة في امتحانات الأضواء وسلاح التلميذ!).',
      },
    ],
    vocabBank: [
      { term: 'أضحى / أمسى / بات', meaning: 'أفعال ناسخة تدل على التوقيت', extra: 'ترفع الاسم وتنصب الخبر' },
      { term: 'لعلّ / ليت', meaning: 'لعلّ للترجي · ليت للتمني', extra: 'من أخوات إنَّ الناصبة' },
      { term: 'المفعول المطلق', meaning: 'اسم منصوب مأخوذ من لفظ الفعل', extra: 'تأكيد للفعل أو بيان نوعه' },
    ],
    fillRulePrompt: {
      title: 'أكمل القاعدة النحوية (من ملخص سلاح التلميذ / الأضواء)',
      before: '«كان وأخواتها» أفعال ناسخة ',
      blankAnswer: 'ترفع المبتدأ وتنصب الخبر',
      after: '، بينما «إنَّ وأخواتها» حروف ناسخة تفعل العكس.',
      options: ['ترفع المبتدأ وتنصب الخبر', 'تنصب المبتدأ وترفع الخبر', 'تجرّ المضاف إليه', 'تجزم الفعل المضارع'],
    },
  },
  {
    subjectIds: ['arabic', 'azhar_arabic'],
    keywords: ['نعت', 'حال', 'معرب', 'مبني', 'منادى', 'فعل', 'صحيح', 'معتل', 'مفعول', 'مد', 'همزة'],
    stage: 'all',
    comparisons: [
      {
        topic: 'الفرق الذهبي في النحو: النعت vs الحال',
        leftTitle: 'النعت (الصفة)',
        leftText: 'يتبع المنعوت في التعريف والتنكير والإعراب (جاء طالبٌ مجتهدٌ · جاء الطالبُ المجتهدُ).',
        rightTitle: 'الحال',
        rightText: 'اسم نكرة منصوب دائماً يبيّن هيئة صاحبه المعرفة وقت الفعل (جاء الطالبُ مبتسماً).',
      },
    ],
    examQaBank: [
      {
        tag: 'قانون',
        question: 'القاعدة الذهبية في الجمل وأشباه الجمل بعد النكرات وبعد المعارف؟',
        answer: 'الجمل وأشباه الجمل بعد النكرات صفات (نعوت)، وبعد المعارف أحوال!',
      },
      {
        tag: 'تكة الامتحان',
        question: 'لماذا نردّ الفعل للماضي مع الضمير «هو» قبل تحديد الصحيح والمعتل؟',
        answer: 'لأن أحرف المضارعة (أنيت) وتاء التأنيث والضمائر لا تُحسب من أصل الفعل (مثل: يقف ⬅ وقف = مثال معتل).',
      },
    ],
    vocabBank: [
      { term: 'السابق / المتفوّق', meaning: 'المجدّ المبادر للخير', extra: 'مضادها: المتأخر / المتكاسل' },
      { term: 'ثريّة / غنيّة', meaning: 'مليئة ومزدحمة بالخيرات', extra: 'مضادها: فقيرة / مجدبة' },
      { term: 'يتّسم بـ', meaning: 'يتميّز ويتّصف بـ', extra: 'مفرد سمات: سِمَة' },
    ],
    fillRulePrompt: {
      title: 'أكمل القاعدة الذهبية',
      before: 'الجمل وأشباه الجمل بعد النكرات صفات، وبعد المعارف ',
      blankAnswer: 'أحوال',
      after: ' دائماً.',
      options: ['أحوال', 'مضاف إليه', 'مفعول لأجله', 'مبتدأ مؤخر'],
    },
  },
  // ---------- MATH ----------
  {
    subjectIds: ['math'],
    stage: 'primary',
    comparisons: [
      {
        topic: 'مقارنة المعاصر والأضواء: القيمة المكانية vs قيمة الرقم',
        leftTitle: 'القيمة المكانية (اسم البيت)',
        leftText: 'نكتب اسم الخانة بالكلمات مثل: آحاد، عشرات، مئات، ألوف، عشرات الألوف، مئات الألوف.',
        rightTitle: 'قيمة الرقم (الرقم بالأصفار)',
        rightText: 'نكتب الرقم ومعه أصفار على يمينه حسب موقعه (مثل ٧ في المئات = ٧٠٠، وفي الألوف = ٧٠٠٠).',
      },
      {
        topic: 'مقارنة القوانين الهندسية: المحيط vs المساحة',
        leftTitle: 'المحيط (السور الخارجي)',
        leftText: 'مجموع أطوال أضلاع الشكل من الخارج؛ محيط المستطيل = (الطول + العرض) × ٢.',
        rightTitle: 'المساحة (البلاط بالداخل)',
        rightText: 'عدد الوحدات المربعة داخل الشكل؛ مساحة المستطيل = الطول × العرض.',
      },
    ],
    examQaBank: [
      {
        tag: 'قانون',
        question: 'ما هي القاعدة في ترتيب العمليات الحسابية إذا اجتمعت الأقواس والضرب والجمع؟',
        answer: '١) الأقواس أولاً · ٢) الضرب أو القسمة من اليسار لليمين (أو حسب كتابة المسألة) · ٣) الجمع أو الطرح.',
      },
      {
        tag: 'تكة الامتحان',
        question: 'ما الفرق بين العامل المشترك الأكبر (ع.م.أ) والمضاعف المشترك الأصغر (م.م.أ)؟',
        answer: 'العدد ١ هو العامل المشترك لكل الأعداد، أما الصفر (٠) فهو المضاعف المشترك لكل الأعداد.',
      },
    ],
    vocabBank: [
      { term: '١ كيلومتر / ١ متر', meaning: '١ كم = ١٠٠٠ م · ١ م = ١٠٠ سم', extra: 'عند التحويل للكبير نقسم، وللصغير نضرب' },
      { term: '١ لتر / ١ كجم', meaning: '١ لتر = ١٠٠٠ ملل · ١ كجم = ١٠٠٠ جم', extra: 'وحدات السعة والكتلة' },
      { term: 'العدد الأوّلي', meaning: 'له عاملان فقط (نفسه والواحد)', extra: 'أصغر عدد أولي هو ٢ (والوحيد الزوجي)' },
    ],
    fillRulePrompt: {
      title: 'أكمل القانون الرياضي (من كتاب المعاصر)',
      before: 'محيط المستطيل = (الطول + العرض) × ',
      blankAnswer: '٢',
      after: '، بينما مساحة المستطيل = الطول × العرض.',
      options: ['٢', '٤', 'الطول', '١٠'],
    },
  },
  {
    subjectIds: ['math'],
    stage: 'prep',
    comparisons: [
      {
        topic: 'مقارنة المعاصر للإعدادي: التشابه vs التطابق',
        leftTitle: 'التطابق (≅)',
        leftText: 'يتساوى الشكلان في قياسات الزوايا وأطوال الأضلاع المناظرة تماماً (نفس الشكل ونفس الحجم).',
        rightTitle: 'التشابه (~)',
        rightText: 'تتساوى قياسات الزوايا المناظرة وتتناسب أطوال الأضلاع المناظرة (نفس الشكل ولو اختلف الحجم).',
      },
    ],
    examQaBank: [
      {
        tag: 'قانون',
        question: 'ما مجموع قياسات الزوايا الداخلة للمضلع ذي (ن) ضلعاً ومجموع زواياه الخارجة؟',
        answer: 'مجموع الداخلة = (ن - ٢) × ١٨٠° · أما مجموع الخارجة لأي مضلع محدب = ٣٦٠° دائماً!',
      },
      {
        tag: 'تكة الامتحان',
        question: 'في نظرية فيثاغورس: متى نجمع مربعي الضلعين ومتى نطرح؟',
        answer: 'نجمع إذا كان المطلوب إيجاد «الوتر» (أطول ضلع)، ونطرح من مربع الوتر إذا كان المطلوب أحد ضلعي القائمة.',
      },
    ],
    vocabBank: [
      { term: 'ميل المستقيم', meaning: '(ص٢ - ص١) ÷ (س٢ - س١)', extra: 'المتوازيان ميلهما متساوٍ · المتعامدان حاصل ضربهما = -١' },
      { term: 'المتباينة المثلثية', meaning: 'مجموع أي ضلعين أكبر من الثالث', extra: 'قاعدة تحقق رسم المثلث' },
    ],
    fillRulePrompt: {
      title: 'أكمل قانون الهندسة (من كتاب المعاصر)',
      before: 'في المثلث القائم الزاوية، مربع طول الوتر يساوي ',
      blankAnswer: 'مجموع مربعي طولي ضلعي القائمة',
      after: '.',
      options: [
        'مجموع مربعي طولي ضلعي القائمة',
        'الفرق بين ضلعي القائمة',
        'نصف حاصل ضرب القاعدة في الارتفاع',
        'محيط المثلث × ٢',
      ],
    },
  },
  // ---------- SCIENCE & DISCOVER ----------
  {
    subjectIds: ['science', 'discover'],
    stage: 'primary',
    comparisons: [
      {
        topic: 'مقارنة سلاح التلميذ والأضواء: الخلية النباتية vs الخلية الحيوانية',
        leftTitle: 'الخلية النباتية',
        leftText: 'تحتوي على جدار خلوي (يعطيها شكلاً محدداً) وبلاستيدات خضراء (لصنع الغذاء بالبناء الضوئي) وفجوة عصارية كبيرة.',
        rightTitle: 'الخلية الحيوانية',
        rightText: 'لا تحتوي على جدار خلوي ولا بلاستيدات خضراء، ولها غشاء خلوي مرن وفجوات عصارية صغيرة.',
      },
      {
        topic: 'التغير الفيزيائي vs التغير الكيميائي',
        leftTitle: 'التغير الفيزيائي',
        leftText: 'تغير في الشكل الظاهري أو الحالة فقط دون تكوين مادة جديدة (انصهار الثلج، ذوبان السكر، قص الورق).',
        rightTitle: 'التغير الكيميائي',
        leftText2: '',
        rightText: 'تغير في تركيب المادة ينتج عنه مادة جديدة بصفات جديدة (صدأ الحديد، احتراق الخشب، عفن الخبز).',
      } as unknown as ExternalComparison,
    ],
    examQaBank: [
      {
        tag: 'علل',
        question: 'علل: يستطيع النبات صنع غذائه بنفسه بينما يعتمد الحيوان على غيره؟',
        answer: 'لأن خلايا النبات تحتوي على بلاستيدات خضراء بها مادة الكلوروفيل التي تمتص ضوء الشمس للقيام بالبناء الضوئي.',
      },
      {
        tag: 'ماذا يحدث لو',
        question: 'ماذا يحدث عند ارتفاع درجة حرارة المادة أو تسخين السائل باستمرار؟',
        answer: 'تزداد طاقة حركة الجزيئات وتتباعد عن بعضها، فينصهر الصلب أو يتبخر السائل (تمدد حراري).',
      },
    ],
    vocabBank: [
      { term: 'التكيّف التركيبي', meaning: 'تغيّر في تركيب جسم الكائن', extra: 'مثل خف الجمل أو فراء الدب القطبي' },
      { term: 'التكيّف السلوكي', meaning: 'تغيّر في سلوك وتصرف الكائن', extra: 'مثل هجرة الطيور أو الاختباء في الجحور' },
      { term: 'الميتوكوندريا', meaning: 'مركز إنتاج الطاقة في الخلية', extra: 'تتم فيها عملية التنفس الخلوي' },
    ],
    fillRulePrompt: {
      title: 'أكمل القاعدة العلمية (سلاح التلميذ)',
      before: 'تحتاج عملية البناء الضوئي إلى ضوء الشمس والماء وغاز ',
      blankAnswer: 'ثاني أكسيد الكربون',
      after: '، وينتج عنها السكر وغاز الأكسجين.',
      options: ['ثاني أكسيد الكربون', 'النيتروجين', 'الأكسجين', 'الهيليوم'],
    },
  },
  {
    subjectIds: ['science'],
    stage: 'prep',
    comparisons: [
      {
        topic: 'مقارنة كتاب الامتحان: السرعة المنتظمة vs غير المنتظمة',
        leftTitle: 'السرعة المنتظمة',
        leftText: 'يقطع فيها الجسم مسافات متساوية في أزمنة متساوية (يصعب تحقيقها عملياً لظروف الطريق).',
        rightTitle: 'السرعة المتوسطة',
        rightText: 'المسافة الكلية المقطوعة مقسومة على الزمن الكلي المستغرق لقطع هذه المسافة (عَ = ف الكلية ÷ ز الكلي).',
      },
      {
        topic: 'المرآة المقعرة vs المرآة المحدبة',
        leftTitle: 'المرآة المقعرة (المجمّعة)',
        leftText: 'سطحها العاكس جزء من السطح الداخلي للكرة، وتجمع الأشعة الضوئية الساقطة عليها.',
        rightTitle: 'المرآة المحدبة (المفرّقة)',
        rightText: 'سطحها العاكس جزء من السطح الخارجي، وتُستخدم على يسار السائق لتكوين صورة مصغّرة معتدلة.',
      },
    ],
    examQaBank: [
      {
        tag: 'علل',
        question: 'علل: توضع مرآة محدبة على يمين ويسار سائق السيارة؟',
        answer: 'لكي تكوّن صورة معتدلة ومصغّرة للطريق خلف السائق فتكشف مساحة واسعة من الشارع.',
      },
      {
        tag: 'علل',
        question: 'علل: تسبق المرحلة التحضيرية (الطور البيني) عملية الانقسام الخلوي؟',
        answer: 'لتهيئة الخلية للانقسام بمضاعفة المادة الوراثية (DNA) والقيام بالعمليات الحيوية اللازمة.',
      },
    ],
    vocabBank: [
      { term: 'التفاعل الإحلالي', meaning: 'عنصر نشط يحل محل الأقل نشاطاً', extra: 'حسب متسلسلة النشاط الكيميائي' },
      { term: 'العامل المؤكسِد', meaning: 'المادة التي تمنح الأكسجين أو تكتسب إلكترونات', extra: 'وتحدث لها عملية اختزال' },
    ],
    fillRulePrompt: {
      title: 'أكمل القانون العلمي (كتاب الامتحان)',
      before: 'السرعة (ع) تساوي حاصل قسمة المسافة (ف) على ',
      blankAnswer: 'الزمن (ز)',
      after: ' وتُقاس بوحدة م/ث أو كم/س.',
      options: ['الزمن (ز)', 'الكتلة (ك)', 'العجلة (ج)', 'التردد (ت)'],
    },
  },
  // ---------- SOCIAL STUDIES ----------
  {
    subjectIds: ['social'],
    stage: 'all',
    comparisons: [
      {
        topic: 'مقارنة كتاب الأضواء والامتحان: البحر المتوسط vs البحر الأحمر',
        leftTitle: 'البحر المتوسط (شمالاً)',
        leftText: 'سهوله الساحلية متسعة منبسطة؛ به موانئ مهمة مثل الإسكندرية وبورسعيد ودمياط.',
        rightTitle: 'البحر الأحمر (شرقاً)',
        rightText: 'سهوله الساحلية ضيقة لاقتراب جبال البحر الأحمر من الساحل، وبه شعاب مرجانية وذهب السكري.',
      },
      {
        topic: 'منابع النيل: الدائمة vs الموسمية',
        leftTitle: 'البحيرات الاستوائية (نيل أبيض)',
        leftText: 'منابع دائمة تغذي النهر طوال العام (حوالي ١٦٪) لكنها تفقد الكثير في السدود النباتية.',
        rightTitle: 'هضبة الحبشة (نيل أزرق)',
        rightText: 'منابع موسمية في الصيف تسهم بنحو ٨٤٪ من مياه النيل الواصلة لمصر!',
      },
    ],
    examQaBank: [
      {
        tag: 'بم تفسر',
        question: 'بم تفسر: الأهمية الاستراتيجية والاقتصادية لموقع مصر والوطن العربي؟',
        answer: 'لإشرافهما على بحار هامة (المتوسط والأحمر) وتحكمهما في قناة السويس والمضايق المائية التي تربط قارات العالم القديم.',
      },
      {
        tag: 'ما النتائج',
        question: 'ما النتائج المترتبة على حفر قناة السويس الجديدة وإنشاء السد العالي؟',
        answer: 'قناة السويس اختصرت زمن عبور السفن وزادت التجارة العالمية، والسد العالي حمى مصر من الفيضان والجفاف وولّد الكهرباء.',
      },
    ],
    vocabBank: [
      { term: 'مقياس الرسم', meaning: 'النسبة بين المسافة على الخريطة والطبيعة', extra: 'من العناصر الخمسة للخريطة' },
      { term: 'المضيق المائي', meaning: 'ممر مائي ضيق يصل بين مسطحين مائيين', extra: 'جبل طارق، باب المندب، هرمز' },
      { term: 'السد العالي', meaning: 'مشروع ضخم بأسوان لتخزين المياه', extra: 'كوّن بحيرة ناصر جنوباً' },
    ],
    fillRulePrompt: {
      title: 'أكمل القاعدة الجغرافية (كتاب الامتحان / الأضواء)',
      before: 'تُشير «وردة البوصلة» على الخريطة إلى الاتجاهات الأصلية الأربعة (الشمال والجنوب والشرق و',
      blankAnswer: 'الغرب',
      after: ') والاتجاهات الفرعية.',
      options: ['الغرب', 'خط الاستواء', 'مدار السرطان', 'مقياس الرسم'],
    },
  },
  // ---------- ENGLISH ----------
  {
    subjectIds: ['english'],
    stage: 'all',
    comparisons: [
      {
        topic: 'جداول المعاصر الإنجليزي: Present Simple vs Present Continuous',
        leftTitle: 'المضارع البسيط (Present Simple)',
        leftText: 'للعادات والحقائق (always / usually / every day). نضيف s/es مع (He / She / It).',
        rightTitle: 'المضارع المستمر (Present Continuous)',
        rightText: 'لحدث يقع الآن (now / look / listen). التكوين: am / is / are + verb + ing.',
      },
    ],
    examQaBank: [
      {
        tag: 'تكة الامتحان',
        question: 'لماذا يأتي الفعل في المصدر (بدون s أو ing) بعد did و does و do و can؟',
        answer: 'لأن الأفعال المساعدة القوية (do / does / did / will / can) تسحب الزوائد وتُرجع الفعل لأصله (Infinitive)!',
      },
    ],
    vocabBank: [
      { term: 'always / usually', meaning: 'دائماً / عادةً', extra: 'كلمات دالة على المضارع البسيط' },
      { term: 'yesterday / ago', meaning: 'أمس / منذ', extra: 'كلمات دالة على الماضي البسيط' },
      { term: 'environment / energy', meaning: 'البيئة / الطاقة', extra: 'مصطلحات قراءة متكررة' },
    ],
    fillRulePrompt: {
      title: 'Complete the Grammar Rule (El-Moasser)',
      before: 'After (did / didn’t / does / doesn’t), we always use the verb in the ',
      blankAnswer: 'infinitive (المصدر)',
      after: '.',
      options: ['infinitive (المصدر)', 'past participle', 'verb + ing', 'verb + s'],
    },
  },
  // ---------- RELIGION / AL-AZHAR / SKILLS / ICT ----------
  {
    subjectIds: ['religion', 'christian_religion', 'quran', 'sira', 'fiqh', 'usul', 'ict', 'skills'],
    stage: 'all',
    examQaBank: [
      {
        tag: 'تكة الامتحان',
        question: 'كيف تضمن الدرجة النهائية في أسئلة الاختيار من متعدد والصح والخطأ؟',
        answer: 'اقرأ الجملة كاملة حتى آخر كلمة ولا تتسرع إذا تغيّرت كلمة واحدة في نهاية العبارة (مثل: لا / فقط / جميع).',
      },
    ],
    fillRulePrompt: {
      title: 'أكمل القاعدة الذهبية للمراجعة',
      before: 'قبل الإجابة عن أي سؤال في الامتحان، نقرأ رأس السؤال لنهايته ونتأكد من الكلمات المفتاحية مثل (كل / ما عدا / ',
      blankAnswer: 'ليس',
      after: ').',
      options: ['ليس', 'نعم', 'أحياناً', 'سابقاً'],
    },
  },
];

// Clean up any accidental extra property in science comparison
for (const pack of EXTERNAL_BOOK_PACKS) {
  if (pack.comparisons) {
    pack.comparisons = pack.comparisons.map((c) => ({
      topic: c.topic,
      leftTitle: c.leftTitle,
      leftText: c.leftText,
      rightTitle: c.rightTitle,
      rightText: c.rightText,
    }));
  }
}

export function enrichStudyBookWithExternalContent(book: StudyBookLesson): StudyBookLesson {
  const stage: 'primary' | 'prep' = book.gradeId.endsWith('p') ? 'primary' : 'prep';
  const haystack = `${book.title} ${book.subtitle} ${book.storyIntro}`.toLowerCase();

  const matchingPacks = EXTERNAL_BOOK_PACKS.filter((p) => {
    if (!p.subjectIds.includes(book.subjectId)) return false;
    if (p.stage && p.stage !== 'all' && p.stage !== stage) return false;
    return true;
  });

  if (matchingPacks.length === 0) return book;

  // Prefer keyword-matched pack first, then fallback to first subject pack
  const keywordPack =
    matchingPacks.find((p) => p.keywords?.some((kw) => haystack.includes(kw))) || matchingPacks[0];

  const mergedComparisons =
    book.comparisons && book.comparisons.length > 0
      ? book.comparisons
      : matchingPacks.flatMap((p) => p.comparisons || []).slice(0, 2);

  const mergedExamQa =
    book.examQaBank && book.examQaBank.length > 0
      ? book.examQaBank
      : matchingPacks.flatMap((p) => p.examQaBank || []).slice(0, 4);

  const mergedVocab =
    book.vocabBank && book.vocabBank.length > 0
      ? book.vocabBank
      : matchingPacks.flatMap((p) => p.vocabBank || []).slice(0, 4);

  const mergedFillRule = book.fillRulePrompt || keywordPack?.fillRulePrompt;

  return {
    ...book,
    comparisons: mergedComparisons.length > 0 ? mergedComparisons : undefined,
    examQaBank: mergedExamQa.length > 0 ? mergedExamQa : undefined,
    vocabBank: mergedVocab.length > 0 ? mergedVocab : undefined,
    fillRulePrompt: mergedFillRule,
  };
}
