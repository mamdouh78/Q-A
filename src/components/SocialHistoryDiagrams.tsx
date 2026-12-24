import { Compass, Cpu, Dna, Landmark, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { RealAfricaAtlas, RealArabWorldAtlas, RealEgyptAtlas, RealWorldAtlas } from './RealAtlasMaps';

export function renderSocialHistoryOrExtraDiagram(lessonId: string) {
  return <SocialHistoryAndExtraBoard lessonId={lessonId} />;
}

export const SOCIAL_HISTORY_EXTRA_IDS = new Set([
  'sb-4p-ss-map',
  'sb-5p-ss-history',
  'sb-5p-ss-minerals',
  'sb-6p-ss-arabmap',
  'sb-6p-ss-islamic-history',
  'sb-1m-ss-africa',
  'sb-2m-ss-state',
  'sb-3m-ss-continents',
  'sb-3m-ss-modern',
  'sb-1p-dc-family',
  'sb-2p-dc-nile',
  'sb-3p-dc-healthy',
  'sb-4p-it-hardware',
  'sb-5p-it-network',
  'sb-6p-it-ai',
  'sb-2m-it-html',
  'sb-4p-sk-firstaid',
  'sb-5p-sk-plants',
  'sb-6p-sc-cell',
  'sb-1m-sc-atom',
  'sb-2m-sc-periodic',
  'sb-4p-en-compare',
  'sb-6p-en-past',
  'sb-3m-en-passive',
  'sb-2p-re-pillars',
  'sb-4p-cr-love',
  'sb-2m-aa-sarf',
]);

function SocialHistoryAndExtraBoard({ lessonId }: { lessonId: string }) {
  const [histTab, setHistTab] = useState<'a' | 'b'>('a');
  const [cellType, setCellType] = useState<'plant' | 'animal'>('plant');
  const [atomEl, setAtomEl] = useState<'O' | 'Na' | 'Mg'>('O');

  switch (lessonId) {
    // ================= 1. EGYPT MAP & ELEMENTS (4P) =================
    case 'sb-4p-ss-map':
      return <RealEgyptAtlas mode="elements" />;

    // ================= 2. ANCIENT EGYPT HISTORY SCENE (5P) =================
    case 'sb-5p-ss-history':
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#9A3412]">
              <Landmark className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
              لوحة تاريخية مصوّرة: مصر الفرعونية
            </span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setHistTab('a')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'a' ? 'bg-[#B45309] text-white' : 'text-[#475569]'
                }`}
              >
                الملك مينا والتاج المزدوج
              </button>
              <button
                type="button"
                onClick={() => setHistTab('b')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'b' ? 'bg-[#15489E] text-white' : 'text-[#475569]'
                }`}
              >
                أهرامات الجيزة الخالدة
              </button>
            </div>
          </div>

          <svg viewBox="0 0 420 185" className="w-full h-auto block" role="img" aria-label="صور تاريخية لمصر القديمة">
            {histTab === 'a' ? (
              <>
                <rect x="4" y="4" width="412" height="177" rx="16" fill="#FFFBEB" stroke="#FCD34D" strokeWidth="2" />
                <text x="210" y="25" textAnchor="middle" fontSize="12" fontWeight="900" fill="#92400E">
                  توحيد مملكتي الشمال والجنوب على يد الملك مينا (نعرمر ٣٢٠٠ ق.م)
                </text>
                {/* North Crown (Red) */}
                <rect x="26" y="42" width="110" height="114" rx="14" fill="#FEF2F2" stroke="#EF4444" strokeWidth="2" />
                <path d="M58 102 L65 60 L78 82 L102 82 L102 106 Z" fill="#DC2626" />
                <text x="81" y="124" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#991B1B">مملكة الشمال</text>
                <text x="81" y="140" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#7F1D1D">التاج الأحمر · البردي</text>

                {/* South Crown (White) */}
                <rect x="284" y="42" width="110" height="114" rx="14" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
                <path d="M326 106 C324 72, 332 54, 340 52 C348 54, 356 72, 354 106 Z" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" />
                <text x="339" y="124" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1E293B">مملكة الجنوب</text>
                <text x="339" y="140" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">التاج الأبيض · اللوتس</text>

                {/* Merge arrows + Double Crown */}
                <path d="M142 96 H166 M278 96 H254" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
                <rect x="166" y="40" width="88" height="120" rx="14" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
                <path d="M192 106 L196 66 L210 82 L226 82 L226 106 Z" fill="#DC2626" />
                <path d="M200 100 C200 66, 206 52, 212 50 C218 52, 222 66, 220 100 Z" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
                <text x="210" y="124" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">التاج المزدوج</text>
                <text x="210" y="142" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#92400E">مصر الموحدة (منف)</text>
              </>
            ) : (
              <>
                <rect x="4" y="4" width="412" height="177" rx="16" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
                {/* Sky */}
                <rect x="6" y="6" width="408" height="114" rx="14" fill="#DBEAFE" />
                <circle cx="68" cy="44" r="20" fill="#FACC15" />
                {/* Three Pyramids of Giza */}
                <polygon points="105,128 190,40 275,128" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
                <polygon points="190,40 275,128 220,128" fill="#D97706" />
                <polygon points="225,128 292,62 358,128" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
                <polygon points="315,128 362,84 405,128" fill="#FCD34D" stroke="#B45309" strokeWidth="1.5" />
                {/* Nile blue strip + felucca */}
                <rect x="6" y="128" width="408" height="24" fill="#38BDF8" />
                <polygon points="88,136 96,114 112,136" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.5" />
                <text x="210" y="170" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#78350F">
                  عصر الدولة القديمة (بناة الأهرام) · الهرم الأكبر للملك خوفو بالجيزة
                </text>
              </>
            )}
          </svg>
        </div>
      );

    // ================= 3. EGYPT MINERALS & ENERGY MAP (5P) =================
    case 'sb-5p-ss-minerals':
      return <RealEgyptAtlas mode="minerals" />;

    // ================= 4. ARAB WORLD MAP & 4 STRAITS (6P) =================
    case 'sb-6p-ss-arabmap':
      return <RealArabWorldAtlas />;

    // ================= 5. ISLAMIC HISTORY VISUAL SCENE (6P) =================
    case 'sb-6p-ss-islamic-history':
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#047857]">
              <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
              صور وخط زمني من التاريخ الإسلامي
            </span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setHistTab('a')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'a' ? 'bg-[#047857] text-white' : 'text-[#475569]'
                }`}
              >
                فتح مكة (٨ هـ)
              </button>
              <button
                type="button"
                onClick={() => setHistTab('b')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'b' ? 'bg-[#B45309] text-white' : 'text-[#475569]'
                }`}
              >
                صلاح الدين وقلعته (٥٨٣ هـ)
              </button>
            </div>
          </div>

          <svg viewBox="0 0 420 175" className="w-full h-auto block" role="img" aria-label="لوحة تاريخية إسلامية">
            {histTab === 'a' ? (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="2" />
                {/* Stylized Kaaba */}
                <rect x="175" y="34" width="70" height="72" rx="4" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
                <rect x="175" y="50" width="70" height="9" fill="#F59E0B" />
                <rect x="202" y="74" width="16" height="32" fill="#D97706" />
                <text x="210" y="130" textAnchor="middle" fontSize="13" fontWeight="900" fill="#065F46">
                  فتح مكة (٨ هـ) — «اذهبوا فأنتم الطلقاء»
                </text>
                <text x="210" y="150" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#047857">
                  أعظم درس في العفو عند المقدرة ودخول الناس في دين الله أفواجاً
                </text>
              </>
            ) : (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#FFFBEB" stroke="#FCD34D" strokeWidth="2" />
                {/* Citadel + Dome */}
                <rect x="120" y="64" width="180" height="58" rx="4" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
                <rect x="120" y="46" width="24" height="76" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
                <rect x="276" y="46" width="24" height="76" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
                <path d="M180 64 C180 34, 240 34, 240 64 Z" fill="#047857" />
                <text x="210" y="142" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#78350F">
                  قلعة صلاح الدين الأيوبي ومعركة حطين (٥٨٣ هـ)
                </text>
                <text x="210" y="159" textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400E">
                  تحرير بيت المقدس وحماية مصر بقلعة المقطم
                </text>
              </>
            )}
          </svg>
        </div>
      );

    // ================= 6. AFRICA & NILE BASIN MAP (1M) =================
    case 'sb-1m-ss-africa':
      return <RealAfricaAtlas />;

    // ================= 7. ISLAMIC GOLDEN AGE & AL-IDRISI MAP (2M) =================
    case 'sb-2m-ss-state':
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15489E]">
              <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
              صور تاريخية: خريطة الإدريسي وبيت الحكمة
            </span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setHistTab('a')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'a' ? 'bg-[#15489E] text-white' : 'text-[#475569]'
                }`}
              >
                خريطة الشريف الإدريسي
              </button>
              <button
                type="button"
                onClick={() => setHistTab('b')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'b' ? 'bg-[#B45309] text-white' : 'text-[#475569]'
                }`}
              >
                الأسطرلاب وبيت الحكمة
              </button>
            </div>
          </div>

          <svg viewBox="0 0 420 175" className="w-full h-auto block" role="img" aria-label="حضارة الإسلام وخريطة الإدريسي">
            <rect x="4" y="4" width="412" height="167" rx="16" fill="#FFFBEB" stroke="#FCD34D" strokeWidth="2" />
            {histTab === 'a' ? (
              <>
                <circle cx="210" cy="84" r="64" fill="#DBEAFE" stroke="#B45309" strokeWidth="5" />
                <path d="M165 65 Q210 42 252 68 Q242 108 205 124 Q170 105 165 65 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
                <path d="M196 58 Q208 82 198 118" fill="none" stroke="#0284C7" strokeWidth="3" />
                <text x="210" y="162" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">
                  خريطة العالم الدائرية للشريف الإدريسي — كتاب «نزهة المشتاق في اختراق الآفاق»
                </text>
              </>
            ) : (
              <>
                {/* Astrolabe */}
                <circle cx="120" cy="84" r="46" fill="#FEF3C7" stroke="#B45309" strokeWidth="4" />
                <circle cx="120" cy="84" r="32" fill="none" stroke="#D97706" strokeWidth="2" strokeDasharray="4 3" />
                <line x1="88" y1="62" x2="152" y2="106" stroke="#78350F" strokeWidth="3.5" />
                <text x="120" y="150" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#78350F">الأسطرلاب (مريم الأسطرلابية)</text>
                {/* Bait al-Hikma Dome + Books */}
                <rect x="242" y="64" width="128" height="58" rx="6" fill="#FFFFFF" stroke="#15489E" strokeWidth="2" />
                <path d="M270 64 C270 32, 342 32, 342 64 Z" fill="#15489E" />
                <text x="306" y="96" textAnchor="middle" fontSize="11" fontWeight="900" fill="#15489E">بيت الحكمة ببغداد</text>
                <text x="306" y="150" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#1E40AF">مركز الترجمة وابن الهيثم</text>
              </>
            )}
          </svg>
        </div>
      );

    // ================= 8. WORLD CONTINENTS MAP (3M) =================
    case 'sb-3m-ss-continents':
      return <RealWorldAtlas />;

    // ================= 9. MODERN EGYPT HISTORY (3M) =================
    case 'sb-3m-ss-modern':
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#991B1B]">
              <Landmark className="w-4 h-4 shrink-0" aria-hidden="true" />
              لوحة تاريخ مصر الحديث: ١٩١٩ وأكتوبر ١٩٧٣
            </span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setHistTab('a')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'a' ? 'bg-[#B91C1C] text-white' : 'text-[#475569]'
                }`}
              >
                عبور أكتوبر ١٩٧٣
              </button>
              <button
                type="button"
                onClick={() => setHistTab('b')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  histTab === 'b' ? 'bg-[#047857] text-white' : 'text-[#475569]'
                }`}
              >
                ثورة ١٩١٩ (وحدة الشعب)
              </button>
            </div>
          </div>

          <svg viewBox="0 0 420 175" className="w-full h-auto block" role="img" aria-label="صور تاريخ مصر الحديث">
            {histTab === 'a' ? (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="2" />
                {/* Suez Canal */}
                <rect x="6" y="102" width="170" height="44" fill="#0284C7" />
                <text x="86" y="128" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">قناة السويس</text>
                {/* Sand Barrier & Water Jet */}
                <polygon points="176,146 218,74 265,146" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
                <path d="M126 116 Q168 88 206 96" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
                <text x="220" y="64" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#B45309">فتح الساتر الترابي بالمياه</text>
                {/* Sinai & Egyptian Flag */}
                <rect x="265" y="102" width="148" height="44" fill="#FDE68A" />
                <line x1="336" y1="102" x2="336" y2="38" stroke="#1E293B" strokeWidth="3" />
                <rect x="336" y="38" width="48" height="10" fill="#DC2626" />
                <rect x="336" y="48" width="48" height="10" fill="#FFFFFF" />
                <rect x="336" y="58" width="48" height="10" fill="#0F172A" />
                <text x="336" y="130" textAnchor="middle" fontSize="10" fontWeight="900" fill="#78350F">أرض سيناء</text>
                <text x="210" y="162" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E3A8A">
                  ٦ أكتوبر ١٩٧٣ (١٠ رمضان) — عبور القناة وتحطيم خط بارليف
                </text>
              </>
            ) : (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#ECFDF5" stroke="#6EE7B7" strokeWidth="2" />
                {/* 1919 Flag with Crescent and Cross */}
                <rect x="135" y="26" width="150" height="86" rx="8" fill="#047857" stroke="#065F46" strokeWidth="2.5" />
                <path d="M196 44 C172 44, 172 94, 196 94 C180 86, 180 52, 196 44 Z" fill="#FFFFFF" />
                <rect x="226" y="48" width="8" height="40" fill="#FFFFFF" />
                <rect x="212" y="64" width="36" height="8" fill="#FFFFFF" />
                <text x="210" y="134" textAnchor="middle" fontSize="12" fontWeight="900" fill="#065F46">
                  ثورة ١٩١٩ بقيادة سعد زغلول — وحدة الهلال مع الصليب
                </text>
                <text x="210" y="153" textAnchor="middle" fontSize="10" fontWeight="700" fill="#047857">
                  مشاركة كل طوائف الشعب والمرأة المصرية ⬅ تصريح ٢٨ فبراير ١٩٢٢
                </text>
              </>
            )}
          </svg>
        </div>
      );

    // ================= 10. SCIENCE: CELL (6P) · ATOM (1M) · PERIODIC (2M) =================
    case 'sb-6p-sc-cell':
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
              <Dna className="w-4 h-4 shrink-0" aria-hidden="true" />
              قارن بالرسم: الخلية النباتية vs الحيوانية
            </span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setCellType('plant')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  cellType === 'plant' ? 'bg-[#15803D] text-white' : 'text-[#475569]'
                }`}
              >
                خلية نباتية
              </button>
              <button
                type="button"
                onClick={() => setCellType('animal')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  cellType === 'animal' ? 'bg-[#EA580C] text-white' : 'text-[#475569]'
                }`}
              >
                خلية حيوانية
              </button>
            </div>
          </div>

          <svg viewBox="0 0 420 175" className="w-full h-auto block" role="img" aria-label="رسم الخلية">
            {cellType === 'plant' ? (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#F0FDF4" stroke="#86EFAC" strokeWidth="2" />
                <rect x="112" y="22" width="196" height="122" rx="22" fill="#DCFCE7" stroke="#15803D" strokeWidth="6" />
                <circle cx="164" cy="70" r="22" fill="#8B5CF6" />
                <text x="164" y="74" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">النواة</text>
                <ellipse cx="250" cy="76" rx="34" ry="24" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
                <text x="250" y="80" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#0369A1">فجوة كبيرة</text>
                <ellipse cx="160" cy="118" rx="16" ry="8" fill="#16A34A" />
                <ellipse cx="242" cy="120" rx="16" ry="8" fill="#F59E0B" />
                <text x="210" y="160" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#14532D">
                  لها جدار خلوي سميك + بلاستيدات خضراء + فجوة عصارية كبيرة
                </text>
              </>
            ) : (
              <>
                <rect x="4" y="4" width="412" height="167" rx="16" fill="#FFF7ED" stroke="#FDBA74" strokeWidth="2" />
                <ellipse cx="210" cy="84" rx="96" ry="58" fill="#FFEDD5" stroke="#EA580C" strokeWidth="3.5" />
                <circle cx="205" cy="78" r="24" fill="#8B5CF6" />
                <text x="205" y="82" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">النواة</text>
                <ellipse cx="262" cy="96" rx="16" ry="8" fill="#F59E0B" />
                <text x="262" y="114" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#9A3412">ميتوكوندريا</text>
                <text x="210" y="160" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#9A3412">
                  غشاء بلازمي مرن بدون جدار خلوي وبدون بلاستيدات خضراء
                </text>
              </>
            )}
          </svg>
        </div>
      );

    case 'sb-1m-sc-atom': {
      const cfg =
        atomEl === 'O'
          ? { title: 'الأكسجين O₈ (K=2, L=6)', p: '8p⁺', n: '8n⁰', shells: [2, 6] }
          : atomEl === 'Na'
            ? { title: 'الصوديوم Na₁₁ (K=2, L=8, M=1)', p: '11p⁺', n: '12n⁰', shells: [2, 8, 1] }
            : { title: 'الماغنسيوم Mg₁₂ (K=2, L=8, M=2)', p: '12p⁺', n: '12n⁰', shells: [2, 8, 2] };
      return (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#15489E]">رسم تفاعلي للتوزيع الإلكتروني في الذرة</span>
            <div className="inline-flex gap-1 bg-white border border-[#CBD5E1] rounded-lg p-0.5">
              {(['O', 'Na', 'Mg'] as const).map((el) => (
                <button
                  key={el}
                  type="button"
                  onClick={() => setAtomEl(el)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    atomEl === el ? 'bg-[#15489E] text-white' : 'text-[#475569]'
                  }`}
                >
                  {el}
                </button>
              ))}
            </div>
          </div>

          <svg viewBox="0 0 420 170" className="w-full h-auto block" role="img" aria-label="تركيب الذرة">
            <rect x="4" y="4" width="412" height="162" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            <text x="295" y="44" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1E40AF">{cfg.title}</text>
            <text x="295" y="74" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#DC2626">البروتونات (+): {cfg.p}</text>
            <text x="295" y="96" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#475569">النيوترونات (±): {cfg.n}</text>
            <text x="295" y="122" textAnchor="middle" fontSize="10" fontWeight="800" fill="#047857">
              {cfg.shells.length === 2 ? 'K=2 · L=6 (لافلز نشط)' : `K=2 · L=8 · M=${cfg.shells[2]} (فلز نشط)`}
            </text>

            {/* Nucleus & Orbits */}
            <circle cx="110" cy="86" r="18" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
            <text x="110" y="90" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">نواة +</text>
            <circle cx="110" cy="86" r="34" fill="none" stroke="#64748B" strokeWidth="1.5" strokeDasharray="3 2" />
            <circle cx="110" cy="86" r="52" fill="none" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="3 2" />
            {cfg.shells.length === 3 && (
              <circle cx="110" cy="86" r="70" fill="none" stroke="#16A34A" strokeWidth="1.8" />
            )}
            {/* Sample Electrons */}
            <circle cx="110" cy="52" r="4" fill="#15489E" />
            <circle cx="110" cy="120" r="4" fill="#15489E" />
            <circle cx="58" cy="86" r="4" fill="#0284C7" />
            <circle cx="162" cy="86" r="4" fill="#0284C7" />
            {cfg.shells.length === 3 && <circle cx="180" cy="86" r="5" fill="#16A34A" />}
          </svg>
        </div>
      );
    }

    case 'sb-2m-sc-periodic':
      return (
        <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="الجدول الدوري الحديث">
          <rect x="4" y="4" width="412" height="147" rx="16" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <text x="210" y="24" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F172A">
            خريطة الجدول الدوري الحديث (١١٨ عنصراً مرتبة بالعدد الذري)
          </text>
          {/* Left S-block Metals */}
          <rect x="24" y="40" width="76" height="82" rx="8" fill="#FEE2E2" stroke="#EF4444" strokeWidth="2" />
          <text x="62" y="76" textAnchor="middle" fontSize="10" fontWeight="900" fill="#991B1B">الفئة s (يسار)</text>
          <text x="62" y="94" textAnchor="middle" fontSize="9" fontWeight="800" fill="#B91C1C">فلزات نشطة ١A, ٢A</text>
          {/* Middle D-block */}
          <rect x="110" y="64" width="128" height="58" rx="8" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
          <text x="174" y="92" textAnchor="middle" fontSize="10" fontWeight="900" fill="#92400E">الفئة d (الوسط)</text>
          <text x="174" y="108" textAnchor="middle" fontSize="9" fontWeight="800" fill="#B45309">العناصر الانتقالية</text>
          {/* Right P-block */}
          <rect x="248" y="40" width="102" height="82" rx="8" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
          <text x="299" y="76" textAnchor="middle" fontSize="10" fontWeight="900" fill="#1E40AF">الفئة p (يمين)</text>
          <text x="299" y="94" textAnchor="middle" fontSize="9" fontWeight="800" fill="#1D4ED8">لافلزات وهالوجينات</text>
          {/* Noble Gases column */}
          <rect x="358" y="34" width="42" height="88" rx="8" fill="#DCFCE7" stroke="#16A34A" strokeWidth="2" />
          <text x="379" y="74" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#14532D">خاملة</text>
          <text x="379" y="92" textAnchor="middle" fontSize="9" fontWeight="800" fill="#15803D">٠ / ١٨</text>
          <text x="210" y="140" textAnchor="middle" fontSize="10" fontWeight="800" fill="#334155">
            الصف الأفقي = رقم الدورة (عدد المستويات) · العمود الرأسي = رقم المجموعة
          </text>
        </svg>
      );

    // ================= 11. ICT DIAGRAMS (4P -> 2M) =================
    case 'sb-4p-it-hardware':
      return (
        <svg viewBox="0 0 420 150" className="w-full h-auto block" role="img" aria-label="دورة الإدخال والمعالجة والإخراج">
          <rect x="4" y="4" width="412" height="142" rx="16" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="276" y="34" width="122" height="78" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.5" />
          <text x="337" y="58" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0369A1">١. وحدات الإدخال</text>
          <text x="337" y="80" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">لوحة المفاتيح · الفأرة</text>
          <text x="337" y="96" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">الميكروفون · الكاميرا</text>

          <path d="M272 73 H250" stroke="#0F172A" strokeWidth="3" />
          <rect x="148" y="30" width="102" height="86" rx="14" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <text x="199" y="64" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FACC15">٢. المعالج</text>
          <text x="199" y="84" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">CPU</text>
          <text x="199" y="102" textAnchor="middle" fontSize="9" fontWeight="700" fill="#94A3B8">عقل الكمبيوتر</text>

          <path d="M144 73 H122" stroke="#0F172A" strokeWidth="3" />
          <rect x="20" y="34" width="102" height="78" rx="12" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.5" />
          <text x="71" y="58" textAnchor="middle" fontSize="11" fontWeight="900" fill="#15803D">٣. الإخراج</text>
          <text x="71" y="80" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">الشاشة · الطابعة</text>
          <text x="71" y="96" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#334155">السماعات</text>
          <text x="210" y="134" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#1E293B">
            تدفق البيانات: إدخال ⬅ معالجة في CPU ⬅ إخراج على الشاشة أو الورق
          </text>
        </svg>
      );

    case 'sb-5p-it-network':
      return (
        <svg viewBox="0 0 420 150" className="w-full h-auto block" role="img" aria-label="شبكة الإنترنت والأمان الرقمي">
          <rect x="4" y="4" width="412" height="142" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
          <rect x="155" y="24" width="110" height="44" rx="10" fill="#15489E" />
          <text x="210" y="50" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">الراوتر (Router)</text>
          <line x1="175" y1="68" x2="88" y2="104" stroke="#0284C7" strokeWidth="2.5" strokeDasharray="4 3" />
          <line x1="245" y1="68" x2="332" y2="104" stroke="#0284C7" strokeWidth="2.5" strokeDasharray="4 3" />
          <rect x="36" y="102" width="104" height="32" rx="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
          <text x="88" y="122" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369A1">الكمبيوتر والتابلت</text>
          <rect x="274" y="102" width="118" height="32" rx="8" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
          <text x="333" y="122" textAnchor="middle" fontSize="10" fontWeight="900" fill="#047857">كلمة سر قوية: K!9#mQ2</text>
        </svg>
      );

    case 'sb-6p-it-ai':
    case 'sb-2m-it-html': {
      const isHtml = lessonId === 'sb-2m-it-html';
      return (
        <div className="bg-[#F8FAFC] border border-[#CBD5E1] rounded-2xl p-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#15489E] text-white flex items-center justify-center shrink-0">
            <Cpu className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="text-xs space-y-1">
            <p className="font-extrabold text-[#0F172A]">
              {isHtml ? 'مثال عملي لبناء صفحة ويب:' : 'مسار تفكير الخوارزمية والذكاء الاصطناعي:'}
            </p>
            <p className="font-bold text-[#15489E]" dir={isHtml ? 'ltr' : 'rtl'}>
              {isHtml
                ? '<html> <body> <h1>مرحباً</h1> <p>نص الصفحة</p> </body> </html>'
                : '١) بيانات مدخلة ⬅ ٢) خوارزمية خطوات مرتبة ⬅ ٣) قرار ذكي من الـ AI'}
            </p>
          </div>
        </div>
      );
    }

    // ================= 12. DISCOVER & SKILLS & ENGLISH & RELIGION =================
    case 'sb-1p-dc-family':
    case 'sb-2p-dc-nile':
    case 'sb-3p-dc-healthy':
    case 'sb-4p-sk-firstaid':
    case 'sb-5p-sk-plants':
      return (
        <svg viewBox="0 0 420 140" className="w-full h-auto block" role="img" aria-label="لوحة توضيحية مصوّرة">
          <rect x="4" y="4" width="412" height="132" rx="16" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="2" />
          {lessonId === 'sb-2p-dc-nile' ? (
            <>
              <rect x="24" y="34" width="110" height="72" rx="12" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
              <text x="79" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">ثلج (صلب)</text>
              <text x="79" y="88" textAnchor="middle" fontSize="9.5" fill="#475569">شكل ثابت</text>
              <rect x="155" y="34" width="110" height="72" rx="12" fill="#DBEAFE" stroke="#2563EB" strokeWidth="2" />
              <text x="210" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E40AF">ماء (سائل)</text>
              <text x="210" y="88" textAnchor="middle" fontSize="9.5" fill="#475569">فرعا دمياط ورشيد</text>
              <rect x="286" y="34" width="110" height="72" rx="12" fill="#F1F5F9" stroke="#64748B" strokeWidth="2" />
              <text x="341" y="66" textAnchor="middle" fontSize="12" fontWeight="900" fill="#334155">بخار (غاز)</text>
              <text x="341" y="88" textAnchor="middle" fontSize="9.5" fill="#475569">يصعد بالتسخين</text>
            </>
          ) : (
            <>
              <circle cx="210" cy="54" r="24" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.5" />
              <text x="210" y="60" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0F766E">
                {lessonId === 'sb-4p-sk-firstaid' ? '١٢٣' : lessonId === 'sb-3p-dc-healthy' ? '♥' : '★'}
              </text>
              <text x="210" y="106" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F172A">
                {lessonId === 'sb-1p-dc-family'
                  ? 'عائلتي المتعاونة + المعلم + الطبيب + المهندس = مجتمع سعيد'
                  : lessonId === 'sb-3p-dc-healthy'
                    ? 'القلب يضخ الدم · البروتين للعضلات · الفيتامينات للوقاية · ٨ أكواب ماء'
                    : lessonId === 'sb-4p-sk-firstaid'
                      ? 'حقيبة الإسعافات: شاش + مطهر + ضمادة + كمادات باردة + طوارئ ١٢٣'
                      : 'أصيص مثقوب لتصريف الماء + ري معتدل صباحاً ومساءً + ضوء الشمس'}
              </text>
            </>
          )}
        </svg>
      );

    case 'sb-4p-en-compare':
    case 'sb-6p-en-past':
    case 'sb-3m-en-passive':
      return (
        <svg viewBox="0 0 420 140" className="w-full h-auto block" role="img" aria-label="English Visual Grammar">
          <rect x="4" y="4" width="412" height="132" rx="16" fill="#F5F3FF" stroke="#DDD6FE" strokeWidth="2" />
          {lessonId === 'sb-4p-en-compare' ? (
            <>
              <rect x="52" y="76" width="54" height="36" rx="8" fill="#A78BFA" />
              <text x="79" y="126" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4C1D95">Cat (tall)</text>
              <rect x="176" y="54" width="60" height="58" rx="8" fill="#8B5CF6" />
              <text x="206" y="126" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4C1D95">Camel (taller than)</text>
              <rect x="302" y="28" width="66" height="84" rx="8" fill="#6D28D9" />
              <text x="335" y="126" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#4C1D95">Giraffe (the tallest)</text>
            </>
          ) : (
            <>
              <text x="210" y="52" textAnchor="middle" fontSize="13" fontWeight="900" fill="#4C1D95">
                {lessonId === 'sb-6p-en-past'
                  ? 'Yesterday / Last week / Ago ⬅ Verb-ed (أو تصريف ثاني)'
                  : 'المفعول + (am / is / are / was / were) + P.P.'}
              </text>
              <text x="210" y="88" textAnchor="middle" fontSize="11.5" fontWeight="800" fill="#6D28D9">
                {lessonId === 'sb-6p-en-past'
                  ? 'Did / didn’t + Infinitive (المصدر النظيف دائماً!)'
                  : 'The Pyramids were built by Ancient Egyptians.'}
              </text>
            </>
          )}
        </svg>
      );

    case 'sb-2p-re-pillars':
    case 'sb-4p-cr-love':
    case 'sb-2m-aa-sarf':
    default:
      return (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl p-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#047857] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-[#065F46] leading-relaxed">
            {lessonId === 'sb-2p-re-pillars'
              ? 'أركان الإسلام الخمسة: ١) الشهادتان ٢) إقام الصلاة ٣) إيتاء الزكاة ٤) صوم رمضان ٥) حج البيت'
              : lessonId === 'sb-4p-cr-love'
                ? 'المحبة الحقيقية: نرحب بالجميع، نساعد المحتاج كالسامري الصالح، ونتسامح بمحبة وسلام.'
                : 'الميزان الصرفي: الفاء = الحرف ١ الأصلي · العين = الحرف ٢ · اللام = الحرف ٣ (استخراج = استفعال)'}
          </p>
        </div>
      );
  }
}
