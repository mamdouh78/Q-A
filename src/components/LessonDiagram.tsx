import { Download, FlaskConical, Maximize2, Printer, Share2, Sparkles, Sun, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useRef, useState } from 'react';
import {
  exportSvgElementAsPng,
  exportSvgElementAsSvg,
  renderSvgToPngDataUrl,
  shareImageBlobOrFallback,
  triggerPrintImageDataUrl,
} from '../lib/printAndExport';
import { RealAfricaAtlas, RealArabWorldAtlas, RealEgyptAtlas, RealWorldAtlas } from './RealAtlasMaps';
import { SOCIAL_HISTORY_EXTRA_IDS, renderSocialHistoryOrExtraDiagram } from './SocialHistoryDiagrams';

interface LessonDiagramProps {
  lessonId: string;
  page?: 0 | 1;
  subjectId?: string;
  title?: string;
  isTermSummary?: boolean;
}

export function LessonDiagram({
  lessonId,
  page = 0,
  subjectId,
  title = '',
  isTermSummary = false,
}: LessonDiagramProps) {
  const [rxMode, setRxMode] = useState<'single' | 'double'>('single');
  const [photoLit, setPhotoLit] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [diagramZoom, setDiagramZoom] = useState(1);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportedPreview, setExportedPreview] = useState<{ url: string; blob?: Blob; filename: string } | null>(null);
  const diagramContainerRef = useRef<HTMLDivElement>(null);

  const findDiagramSvg = (): SVGSVGElement | null => {
    const root = diagramContainerRef.current;
    if (!root) return null;
    return (
      root.querySelector<SVGSVGElement>('svg[role="img"]') ||
      root.querySelector<SVGSVGElement>('svg[viewBox]')
    );
  };

  const handleExportDiagram = async (format: 'png' | 'svg') => {
    const svg = findDiagramSvg();
    if (!svg) {
      setExportNotice('تعذّر العثور على الرسم للتصدير.');
      return;
    }
    const safeSlug = (title || lessonId || 'diagram')
      .replace(/[^\w\u0600-\u06FF-]+/g, '-')
      .slice(0, 42);
    const filename = `alidrisi-${safeSlug}.${format}`;
    if (format === 'svg') {
      const res = await exportSvgElementAsSvg(svg, filename, title || headerLabel);
      if (res.ok) {
        setExportNotice('تم تصدير الرسم بصيغة SVG ✓');
        window.setTimeout(() => setExportNotice(null), 4000);
      }
      return;
    }

    const res = await exportSvgElementAsPng(svg, filename, title || headerLabel);
    if (res.ok) {
      if (res.dataUrl) {
        setExportedPreview({ url: res.dataUrl, blob: res.blob, filename });
      }
      setExportNotice('تم تصدير الرسم كصورة PNG عالية الدقة ✓');
      window.setTimeout(() => setExportNotice(null), 4500);
    } else {
      setExportNotice('تعذّر تصدير الرسم على هذا المتصفح.');
    }
  };

  const handlePrintDiagram = async () => {
    const svg = findDiagramSvg();
    if (!svg) {
      setExportNotice('تعذّر العثور على الرسم للطباعة.');
      return;
    }
    const pngUrl = await renderSvgToPngDataUrl(svg, 3);
    if (!pngUrl) {
      setExportNotice('تعذّر تجهيز الرسم للطباعة — جرّب زر «تصدير الرسم» ثم اطبع الصورة.');
      return;
    }
    triggerPrintImageDataUrl(pngUrl, title || headerLabel, (msg) => setExportNotice(msg));
  };

  const renderSvg = () => {
    if (SOCIAL_HISTORY_EXTRA_IDS.has(lessonId)) {
      return renderSocialHistoryOrExtraDiagram(lessonId);
    }
    switch (lessonId) {
      // ---------- SCIENCE REACTIONS (3M) ----------
      case 'sb-3m-sc-reactions':
        return (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E]">
                <FlaskConical className="w-4 h-4 shrink-0" aria-hidden="true" />
                رسم تفاعلي للتفاعل الكيميائي
              </span>
              <div className="inline-flex items-center gap-1 p-0.5 bg-white border border-[#CBD5E1] rounded-lg">
                <button
                  type="button"
                  onClick={() => setRxMode('single')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    rxMode === 'single' ? 'bg-[#0F766E] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  إحلال بسيط (Zn + 2HCl)
                </button>
                <button
                  type="button"
                  onClick={() => setRxMode('double')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                    rxMode === 'double' ? 'bg-[#15489E] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  تعادل مزدوج (NaOH + HCl)
                </button>
              </div>
            </div>

            <svg viewBox="0 0 420 185" className="w-full h-auto block" role="img" aria-label="رسم توضيحي للتفاعل الكيميائي">
              <rect x="4" y="4" width="412" height="177" rx="16" fill="#F0FDFA" stroke="#99F6E4" strokeWidth="2" />

              {rxMode === 'single' ? (
                <>
                  {/* Left Beaker: Reactants */}
                  <text x="105" y="26" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0F766E">
                    المتفاعلات (قبل التفاعل)
                  </text>
                  <path d="M62 46 H148 L158 142 C159 150, 152 156, 144 156 H66 C58 156, 51 150, 52 142 Z" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2.5" />
                  <path d="M56 108 H154 L157 142 C158 149, 152 154, 144 154 H66 C58 154, 52 149, 53 142 Z" fill="#CCFBF1" />
                  {/* Zn Atom + 2HCl */}
                  <circle cx="84" cy="130" r="14" fill="#64748B" stroke="#334155" strokeWidth="2" />
                  <text x="84" y="134" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF">Zn</text>
                  <circle cx="122" cy="130" r="11" fill="#F43F5E" />
                  <text x="122" y="134" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFFFF">H</text>
                  <circle cx="140" cy="130" r="11" fill="#22C55E" />
                  <text x="140" y="134" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFFFF">Cl</text>
                  <text x="105" y="173" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">
                    Zn + 2HCl
                  </text>

                  {/* Reaction Arrow */}
                  <path d="M180 100 H234 L226 92 M234 100 L226 108" fill="none" stroke="#EA580C" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="207" y="84" textAnchor="middle" fontSize="10" fontWeight="800" fill="#C2410C">
                    إحلال بسيط
                  </text>

                  {/* Right Beaker: Products + H2 Bubbles */}
                  <text x="315" y="26" textAnchor="middle" fontSize="12" fontWeight="800" fill="#15489E">
                    النواتج (تصاعد H₂↑)
                  </text>
                  <path d="M272 46 H358 L368 142 C369 150, 362 156, 354 156 H276 C268 156, 261 150, 262 142 Z" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" />
                  <path d="M266 108 H364 L367 142 C368 149, 362 154, 354 154 H276 C268 154, 262 149, 263 142 Z" fill="#DBEAFE" />
                  {/* Animated rising H2 bubbles */}
                  <circle cx="300" cy="95" r="6" fill="#FB7185" className="science-bubble" />
                  <circle cx="322" cy="82" r="7.5" fill="#F43F5E" className="science-bubble" style={{ animationDelay: '0.4s' }} />
                  <circle cx="338" cy="98" r="5" fill="#FDA4AF" className="science-bubble" style={{ animationDelay: '0.8s' }} />
                  <text x="322" y="64" textAnchor="middle" fontSize="11" fontWeight="900" fill="#E11D48">
                    H₂ ↑ غاز يشتعل بفرقعة
                  </text>
                  {/* ZnCl2 */}
                  <circle cx="297" cy="132" r="13" fill="#64748B" />
                  <text x="297" y="136" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">Zn</text>
                  <circle cx="319" cy="132" r="10.5" fill="#22C55E" />
                  <text x="319" y="136" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">Cl</text>
                  <circle cx="339" cy="132" r="10.5" fill="#22C55E" />
                  <text x="339" y="136" textAnchor="middle" fontSize="9" fontWeight="900" fill="#FFFFFF">Cl</text>
                  <text x="315" y="173" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">
                    ZnCl₂ + H₂↑
                  </text>
                </>
              ) : (
                <>
                  {/* Double Replacement: Acid + Alkali = Salt + Water */}
                  <text x="210" y="26" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#15489E">
                    تفاعل التعادل (إحلال مزدوج): حمض + قلوي ⬅ ملح + ماء
                  </text>
                  {/* NaOH */}
                  <rect x="24" y="48" width="110" height="62" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.2" />
                  <text x="79" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0284C7">قلوي</text>
                  <circle cx="56" cy="90" r="12" fill="#8B5CF6" />
                  <text x="56" y="94" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">Na</text>
                  <circle cx="96" cy="90" r="12" fill="#0EA5E9" />
                  <text x="96" y="94" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFFFF">OH</text>
                  <text x="148" y="85" textAnchor="middle" fontSize="18" fontWeight="900" fill="#334155">+</text>
                  {/* HCl */}
                  <rect x="160" y="48" width="102" height="62" rx="12" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.2" />
                  <text x="211" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#E11D48">حمض</text>
                  <circle cx="191" cy="90" r="12" fill="#F43F5E" />
                  <text x="191" y="94" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">H</text>
                  <circle cx="229" cy="90" r="12" fill="#10B981" />
                  <text x="229" y="94" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF">Cl</text>
                  {/* Arrow */}
                  <path d="M272 79 H300 L294 73 M300 79 L294 85" fill="none" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Products: NaCl + H2O */}
                  <rect x="308" y="44" width="94" height="72" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="2.2" />
                  <text x="355" y="66" textAnchor="middle" fontSize="11" fontWeight="900" fill="#047857">ملح + ماء</text>
                  <text x="355" y="86" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F172A">NaCl + H₂O</text>
                  <text x="355" y="104" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#065F46">تبادل الأيونات</text>

                  {/* Bottom Swap Arcs */}
                  <path d="M56 116 C56 150, 229 150, 229 116" fill="none" stroke="#8B5CF6" strokeWidth="2.5" strokeDasharray="4 3" />
                  <path d="M96 116 C96 138, 191 138, 191 116" fill="none" stroke="#F43F5E" strokeWidth="2.5" strokeDasharray="4 3" />
                  <text x="210" y="167" textAnchor="middle" fontSize="11" fontWeight="800" fill="#334155">
                    Na يرتبط مع Cl (ملح طعام) · و H يرتبط مع OH (ماء متعادل)
                  </text>
                </>
              )}
            </svg>
          </div>
        );

      // ---------- PHOTOSYNTHESIS REACTION (5P) ----------
      case 'sb-5p-sc-photo':
        return (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#15803D]">
                <Sun className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                تفاعل البناء الضوئي في الورقة الخضراء
              </span>
              <button
                type="button"
                onClick={() => setPhotoLit((v) => !v)}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  photoLit
                    ? 'bg-[#FEF08A] text-[#854D0E] border border-[#FACC15]'
                    : 'bg-[#1E293B] text-white border border-[#334155]'
                }`}
              >
                {photoLit ? '☀️ ضوء الشمس موجود (التفاعل يعمل)' : '🌑 بدون شمس (يتوقف التفاعل)'}
              </button>
            </div>

            <svg viewBox="0 0 420 185" className="w-full h-auto block" role="img" aria-label="رسم توضيحي لتفاعل البناء الضوئي">
              <rect x="4" y="4" width="412" height="177" rx="16" fill={photoLit ? '#F0FDF4' : '#F1F5F9'} stroke="#BBF7D0" strokeWidth="2" />
              {/* Sun */}
              {photoLit && (
                <>
                  <circle cx="56" cy="42" r="22" fill="#FACC15" stroke="#EAB308" strokeWidth="2" />
                  <path d="M78 52 L138 82" stroke="#F59E0B" strokeWidth="3" strokeDasharray="5 4" />
                  <text x="56" y="76" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#B45309">طاقة الضوء</text>
                </>
              )}
              {/* Leaf */}
              <path
                d="M140 98 C155 48, 250 48, 278 96 C250 144, 155 144, 140 98 Z"
                fill={photoLit ? '#22C55E' : '#EAB308'}
                stroke="#15803D"
                strokeWidth="3"
              />
              <line x1="142" y1="98" x2="275" y2="96" stroke="#DCFCE7" strokeWidth="2.5" />
              <text x="208" y="88" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">
                الكلوروفيل
              </text>
              <text x="208" y="113" textAnchor="middle" fontSize="10" fontWeight="800" fill="#F0FDF4">
                {photoLit ? 'يصنع الغذاء الآن' : 'ورقة مصفرة'}
              </text>

              {/* Inputs */}
              <rect x="18" y="118" width="96" height="48" rx="10" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="2" />
              <text x="66" y="138" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#0369A1">ماء + أملاح</text>
              <text x="66" y="154" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#64748B">من الجذور (H₂O)</text>

              <rect x="155" y="12" width="112" height="32" rx="9" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
              <text x="211" y="32" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#334155">ثاني أكسيد الكربون CO₂</text>

              {/* Outputs */}
              <path d="M284 96 H312 L306 90 M312 96 L306 102" fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="316" y="42" width="88" height="46" rx="10" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
              <text x="360" y="62" textAnchor="middle" fontSize="11" fontWeight="900" fill="#047857">أكسجين O₂</text>
              <text x="360" y="78" textAnchor="middle" fontSize="9" fontWeight="700" fill="#059669">للتنفس ↑</text>

              <rect x="316" y="104" width="88" height="48" rx="10" fill="#FEF9C3" stroke="#F59E0B" strokeWidth="2" />
              <text x="360" y="124" textAnchor="middle" fontSize="11" fontWeight="900" fill="#B45309">سكر جلوكوز</text>
              <text x="360" y="140" textAnchor="middle" fontSize="9" fontWeight="700" fill="#92400E">غذاء النبات</text>
            </svg>
          </div>
        );

      // ---------- CONCAVE MIRROR OPTICS (3M) ----------
      case 'sb-3m-sc-mirrors':
        return (
          <svg viewBox="0 0 420 180" className="w-full h-auto block" role="img" aria-label="مسارات الأشعة في المرآة المقعرة">
            <rect x="4" y="4" width="412" height="172" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            <text x="210" y="24" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1E40AF">
              رسم الأشعة في المرآة المقعرة (نق = ٢ × ع)
            </text>
            {/* Principal axis */}
            <line x1="28" y1="100" x2="365" y2="100" stroke="#64748B" strokeWidth="2" strokeDasharray="5 4" />
            {/* Concave mirror */}
            <path d="M352 40 Q374 100 352 160" fill="none" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
            {/* Points P, F, C */}
            <circle cx="363" cy="100" r="4" fill="#1E3A8A" />
            <text x="363" y="116" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E3A8A">ق</text>
            <circle cx="255" cy="100" r="4.5" fill="#DC2626" />
            <text x="255" y="116" textAnchor="middle" fontSize="11" fontWeight="900" fill="#DC2626">ب (البؤرة)</text>
            <circle cx="147" cy="100" r="4.5" fill="#047857" />
            <text x="147" y="116" textAnchor="middle" fontSize="11" fontWeight="900" fill="#047857">م (مركز التكور)</text>
            {/* Parallel incoming ray -> reflects through F */}
            <line x1="55" y1="62" x2="357" y2="62" stroke="#F59E0B" strokeWidth="2.8" />
            <line x1="357" y1="62" x2="180" y2="146" stroke="#EF4444" strokeWidth="2.8" />
            {/* Object at C */}
            <line x1="147" y1="100" x2="147" y2="54" stroke="#0F172A" strokeWidth="3.5" />
            <polygon points="147,48 142,57 152,57" fill="#0F172A" />
            <text x="147" y="42" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0F172A">الجسم</text>
            {/* Dimension arrows for ع and نق */}
            <line x1="255" y1="138" x2="363" y2="138" stroke="#DC2626" strokeWidth="2" />
            <text x="309" y="153" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#DC2626">ع (البعد البؤري)</text>
            <line x1="147" y1="162" x2="363" y2="162" stroke="#047857" strokeWidth="2" />
            <text x="255" y="173" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#047857">نق = ٢ × ع (نصف القطر)</text>
          </svg>
        );

      // ---------- ANIMAL ADAPTATIONS (4P) ----------
      case 'sb-4p-sc-adapt':
        return (
          <svg viewBox="0 0 420 170" className="w-full h-auto block" role="img" aria-label="رسم مقارنة التكيف التركيبي والتكيف السلوكي">
            <rect x="4" y="4" width="412" height="162" rx="16" fill="#F0FDF4" stroke="#86EFAC" strokeWidth="2" />
            {/* Left Card: Structural */}
            <rect x="16" y="16" width="186" height="138" rx="12" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2" />
            <text x="109" y="36" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">تكيّف تركيبي (في الجسم)</text>
            {/* Cute Fox big ears */}
            <polygon points="75,54 88,82 68,80" fill="#FDBA74" stroke="#C2410C" strokeWidth="2" />
            <polygon points="143,54 130,82 150,80" fill="#FDBA74" stroke="#C2410C" strokeWidth="2" />
            <circle cx="109" cy="88" r="22" fill="#FED7AA" stroke="#C2410C" strokeWidth="2" />
            <circle cx="101" cy="84" r="2.5" fill="#1E293B" />
            <circle cx="117" cy="84" r="2.5" fill="#1E293B" />
            <circle cx="109" cy="94" r="3" fill="#7C2D12" />
            <text x="109" y="130" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#334155">أذنا ثعلب الفنك الكبيرتان</text>
            <text x="109" y="145" textAnchor="middle" fontSize="9.5" fill="#64748B">لتبريد الجسم في الصحراء</text>

            {/* Right Card: Behavioral */}
            <rect x="218" y="16" width="186" height="138" rx="12" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2" />
            <text x="311" y="36" textAnchor="middle" fontSize="12" fontWeight="900" fill="#B45309">تكيّف سلوكي (تصرف)</text>
            {/* Migrating birds */}
            <path d="M258 76 Q270 64 282 76 Q294 64 306 76" fill="none" stroke="#15489E" strokeWidth="3" strokeLinecap="round" />
            <path d="M312 66 Q322 56 332 66 Q342 56 352 66" fill="none" stroke="#15489E" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M284 96 H344 L336 90 M344 96 L336 102" fill="none" stroke="#EA580C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <text x="311" y="130" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#334155">هجرة الطيور والاختباء</text>
            <text x="311" y="145" textAnchor="middle" fontSize="9.5" fill="#64748B">حركة يختارها الحيوان</text>
          </svg>
        );

      // ---------- MATH: MAKE 10 (1P) ----------
      case 'sb-1p-ma-add10':
        return (
          <svg viewBox="0 0 420 165" className="w-full h-auto block" role="img" aria-label="رسم تكوين العشرة">
            <rect x="4" y="4" width="412" height="157" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            <text x="210" y="25" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#15489E">
              ٨ + ٥ = (٨ + ٢) + ٣ = ١٠ + ٣ = ١٣
            </text>
            {/* 10-Frame box */}
            <rect x="28" y="42" width="210" height="90" rx="10" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" />
            <text x="133" y="148" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15489E">بيت العشرة الكامل (١٠)</text>
            {[0, 1, 2, 3, 4].map((c) => (
              <circle key={`t-${c}`} cx={52 + c * 40} cy={66} r="13" fill="#3B82F6" />
            ))}
            {[0, 1, 2].map((c) => (
              <circle key={`b1-${c}`} cx={52 + c * 40} cy={108} r="13" fill="#3B82F6" />
            ))}
            {/* 2 Golden moved dots completing 10 */}
            {[3, 4].map((c) => (
              <circle key={`b2-${c}`} cx={52 + c * 40} cy={108} r="13" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            ))}
            <text x="258" y="93" textAnchor="middle" fontSize="22" fontWeight="900" fill="#1E293B">+</text>
            {/* Remaining 3 dots */}
            <rect x="278" y="42" width="116" height="90" rx="10" fill="#FEF9C3" stroke="#F59E0B" strokeWidth="2.2" />
            {[0, 1, 2].map((c) => (
              <circle key={`r-${c}`} cx={302 + c * 34} cy={87} r="12" fill="#F59E0B" />
            ))}
            <text x="336" y="148" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">الباقي (٣)</text>
          </svg>
        );

      // ---------- MATH: REGROUPING (2P) ----------
      case 'sb-2p-ma-regroup':
        return (
          <svg viewBox="0 0 420 165" className="w-full h-auto block" role="img" aria-label="رسم إعادة التجميع في الجمع">
            <rect x="4" y="4" width="412" height="157" rx="16" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="2" />
            <text x="210" y="25" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">
              ٣٨ + ٢٦ = ٦٤ (نرحّل عشرة من الآحاد للعشرات!)
            </text>
            {/* Tens House */}
            <rect x="36" y="42" width="150" height="98" rx="12" fill="#FFFFFF" stroke="#15489E" strokeWidth="2" />
            <text x="111" y="60" textAnchor="middle" fontSize="11" fontWeight="800" fill="#15489E">بيت العشرات (١ + ٣ + ٢ = ٦)</text>
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={50 + i * 20} y={72} width="12" height="54" rx="3" fill="#3B82F6" />
            ))}
            <rect x={152} y={72} width="14" height="54" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
            {/* Arrow */}
            <path d="M236 88 H194 L202 82 M194 88 L202 94" fill="none" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="214" y="75" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#B45309">+١٠</text>
            {/* Ones House */}
            <rect x="242" y="42" width="142" height="98" rx="12" fill="#FFFFFF" stroke="#0D9488" strokeWidth="2" />
            <text x="313" y="60" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0D9488">بيت الآحاد (٨ + ٦ = ١٤)</text>
            <text x="313" y="88" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F172A">نُبقي ٤ فقط</text>
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} x={274 + i * 22} y={102} width="14" height="14" rx="3" fill="#14B8A6" />
            ))}
          </svg>
        );

      // ---------- MATH: DISTRIBUTIVE PROPERTY (3P) ----------
      case 'sb-3p-ma-distributive':
        return (
          <svg viewBox="0 0 420 160" className="w-full h-auto block" role="img" aria-label="رسم خاصية التوزيع في الضرب">
            <rect x="4" y="4" width="412" height="152" rx="16" fill="#FEFCE8" stroke="#FDE047" strokeWidth="2" />
            <text x="210" y="25" textAnchor="middle" fontSize="12" fontWeight="900" fill="#854D0E">
              ٦ × ١٢ = (٦ × ١٠) + (٦ × ٢) = ٦٠ + ١٢ = ٧٢
            </text>
            <rect x="34" y="44" width="215" height="86" rx="10" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.5" />
            <text x="141" y="82" textAnchor="middle" fontSize="15" fontWeight="900" fill="#1E3A8A">٦ × ١٠ = ٦٠</text>
            <text x="141" y="104" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#1D4ED8">الجزء السهل الأول</text>
            <text x="262" y="94" textAnchor="middle" fontSize="20" fontWeight="900" fill="#334155">+</text>
            <rect x="276" y="44" width="110" height="86" rx="10" fill="#FCE7F3" stroke="#BE185D" strokeWidth="2.5" />
            <text x="331" y="82" textAnchor="middle" fontSize="14" fontWeight="900" fill="#9D174D">٦ × ٢ = ١٢</text>
            <text x="331" y="104" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#BE185D">الجزء الصغير</text>
          </svg>
        );

      // ---------- MATH: ORDER OF OPERATIONS (4P) ----------
      case 'sb-4p-ma-order-ops':
        return (
          <svg viewBox="0 0 420 170" className="w-full h-auto block" role="img" aria-label="هرم أولوية العمليات الحسابية">
            <rect x="4" y="4" width="412" height="162" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            <polygon points="210,16 320,152 100,152" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            <rect x="142" y="24" width="136" height="34" rx="10" fill="#EF4444" />
            <text x="210" y="45" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#FFFFFF">١. الأقواس ( ) أولاً</text>
            <rect x="108" y="68" width="204" height="34" rx="10" fill="#F59E0B" />
            <text x="210" y="89" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#FFFFFF">٢. الضرب × والقسمة ÷</text>
            <rect x="74" y="112" width="272" height="34" rx="10" fill="#10B981" />
            <text x="210" y="133" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#FFFFFF">٣. الجمع + والطرح - في الآخر</text>
          </svg>
        );

      // ---------- MATH: DECIMALS HOPPING (5P) ----------
      case 'sb-5p-ma-decimals':
        return (
          <svg viewBox="0 0 420 160" className="w-full h-auto block" role="img" aria-label="رسم تحريك العلامة العشرية يميناً ويساراً">
            <rect x="4" y="4" width="412" height="152" rx="16" fill="#ECFEFF" stroke="#A5F3FC" strokeWidth="2" />
            <rect x="22" y="24" width="176" height="112" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
            <text x="110" y="48" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0369A1">الضرب × ١٠ / ١٠٠</text>
            <text x="110" y="78" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0F172A">٣.٤٥ × ١٠ = ٣٤.٥</text>
            <path d="M72 95 Q110 116 146 95" fill="none" stroke="#F59E0B" strokeWidth="3" />
            <text x="110" y="122" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#B45309">العلامة تقفز يمين ➡</text>

            <rect x="222" y="24" width="176" height="112" rx="12" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
            <text x="310" y="48" textAnchor="middle" fontSize="12" fontWeight="900" fill="#6D28D9">القسمة ÷ ١٠ / ١٠٠</text>
            <text x="310" y="78" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0F172A">٥٣.١ ÷ ١٠ = ٥.٣١</text>
            <path d="M346 95 Q310 116 274 95" fill="none" stroke="#10B981" strokeWidth="3" />
            <text x="310" y="122" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#047857">⬅ العلامة تقفز يسار</text>
          </svg>
        );

      // ---------- MATH: RATIO PARTS BAR (6P) ----------
      case 'sb-6p-ma-ratio':
        return (
          <svg viewBox="0 0 420 160" className="w-full h-auto block" role="img" aria-label="رسم تقسيم أجزاء النسبة ٢ إلى ٣">
            <rect x="4" y="4" width="412" height="152" rx="16" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
            <text x="210" y="26" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#92400E">
              ٢٥٠ جنيهاً مقسّمة بنسبة ٢ : ٣ (٥ أجزاء متساوية × ٥٠ جنيهاً)
            </text>
            {[0, 1].map((i) => (
              <rect key={`a-${i}`} x={28 + i * 74} y="48" width="68" height="46" rx="8" fill="#3B82F6" />
            ))}
            {[0, 1].map((i) => (
              <text key={`at-${i}`} x={62 + i * 74} y="76" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">٥٠</text>
            ))}
            {[0, 1, 2].map((i) => (
              <rect key={`b-${i}`} x={176 + i * 74} y="48" width="68" height="46" rx="8" fill="#F59E0B" />
            ))}
            {[0, 1, 2].map((i) => (
              <text key={`bt-${i}`} x={210 + i * 74} y="76" textAnchor="middle" fontSize="13" fontWeight="900" fill="#FFFFFF">٥٠</text>
            ))}
            <text x="96" y="122" textAnchor="middle" fontSize="12" fontWeight="900" fill="#1D4ED8">نصيب الأول = ١٠٠ جنيه</text>
            <text x="284" y="122" textAnchor="middle" fontSize="12" fontWeight="900" fill="#B45309">نصيب الثاني = ١٥٠ جنيهاً</text>
          </svg>
        );

      // ---------- MATH: RATIONAL FRACTIONS (1M) ----------
      case 'sb-1m-ma-rational':
        return (
          <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="رسم توحيد المقامات في الأعداد النسبية">
            <rect x="4" y="4" width="412" height="147" rx="16" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="2" />
            <text x="210" y="25" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#312E81">
              توحيد المقامات على ١٢: (٣/٤) = ٩/١٢ · (-١/٦) = -٢/١٢
            </text>
            <rect x="30" y="46" width="360" height="36" rx="8" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect
                key={i}
                x={32 + i * 29.7}
                y="48"
                width="27"
                height="32"
                rx="4"
                fill={i < 7 ? '#4F46E5' : i < 9 ? '#FCA5A5' : '#F1F5F9'}
              />
            ))}
            <text x="210" y="114" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#1E1B4B">
              ٩ أجزاء موجبة − جزأين سالبين = ٧ / ١٢
            </text>
          </svg>
        );

      // ---------- MATH: SQUARE & CUBE ROOTS (2M) ----------
      case 'sb-2m-ma-roots':
        return (
          <svg viewBox="0 0 420 165" className="w-full h-auto block" role="img" aria-label="رسم الفرق بين الجذر التربيعي والتكعيبي">
            <rect x="4" y="4" width="412" height="157" rx="16" fill="#F5F3FF" stroke="#DDD6FE" strokeWidth="2" />
            <rect x="26" y="22" width="174" height="122" rx="12" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="2" />
            <text x="113" y="42" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#6D28D9">الجذر التربيعي (س² = ٢٥)</text>
            <rect x="82" y="54" width="60" height="60" rx="6" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.2" />
            <text x="112" y="88" textAnchor="middle" fontSize="12" fontWeight="900" fill="#4C1D95">٢٥</text>
            <text x="113" y="133" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">س = ± ٥ (حلّان!)</text>

            <rect x="220" y="22" width="174" height="122" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
            <text x="307" y="42" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0369A1">الجذر التكعيبي (س³ = -٨)</text>
            <polygon points="282,66 322,66 336,54 296,54" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
            <rect x="282" y="66" width="40" height="40" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" />
            <polygon points="322,66 336,54 336,94 322,106" fill="#7DD3FC" stroke="#0284C7" strokeWidth="2" />
            <text x="307" y="133" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">س = -٢ (يقبل السالب)</text>
          </svg>
        );

      // ---------- MATH: RIGHT TRIANGLE TRIG (3M) ----------
      case 'sb-3m-ma-trig':
        return (
          <svg viewBox="0 0 420 175" className="w-full h-auto block" role="img" aria-label="مثلث النسب المثلثية القائم">
            <rect x="4" y="4" width="412" height="167" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
            {/* Right triangle */}
            <polygon points="95,38 95,138 265,138" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="3" strokeLinejoin="round" />
            <rect x="95" y="124" width="14" height="14" fill="none" stroke="#1E3A8A" strokeWidth="2" />
            {/* Vertex labels */}
            <text x="90" y="30" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0F172A">أ</text>
            <text x="86" y="148" textAnchor="middle" fontSize="13" fontWeight="900" fill="#0F172A">ب (٩٠°)</text>
            <text x="278" y="146" textAnchor="middle" fontSize="13" fontWeight="900" fill="#DC2626">جـ</text>
            {/* Side names relative to C */}
            <text x="58" y="90" textAnchor="middle" fontSize="11" fontWeight="900" fill="#E11D48">المقابل (٦)</text>
            <text x="180" y="156" textAnchor="middle" fontSize="11" fontWeight="900" fill="#0F766E">المجاور (٨)</text>
            <text x="210" y="80" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1D4ED8">الوتر (١٠)</text>
            {/* Formulas card */}
            <rect x="292" y="28" width="112" height="122" rx="12" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2" />
            <text x="348" y="54" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#E11D48">جا = مقابل/وتر</text>
            <text x="348" y="86" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0F766E">جتا = مجاور/وتر</text>
            <text x="348" y="118" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#1D4ED8">ظا = مقابل/مجاور</text>
          </svg>
        );

      // ---------- ARABIC: LONG VOWELS / SHADDA / GRAMMAR ----------
      case 'sb-1p-ar-mudood':
        return (
          <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="رسم حروف المد الثلاثة">
            <rect x="4" y="4" width="412" height="147" rx="16" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="2" />
            <rect x="18" y="20" width="120" height="114" rx="14" fill="#FFFFFF" stroke="#EF4444" strokeWidth="2.2" />
            <text x="78" y="64" textAnchor="middle" fontSize="34" fontWeight="900" fill="#E11D48">ا</text>
            <text x="78" y="92" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0F172A">مدّ بالألف</text>
            <text x="78" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748B">قبله فتحة (بَاب)</text>

            <rect x="150" y="20" width="120" height="114" rx="14" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.2" />
            <text x="210" y="64" textAnchor="middle" fontSize="34" fontWeight="900" fill="#1D4ED8">و</text>
            <text x="210" y="92" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0F172A">مدّ بالواو</text>
            <text x="210" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748B">قبله ضمّة (تُوت)</text>

            <rect x="282" y="20" width="120" height="114" rx="14" fill="#FFFFFF" stroke="#10B981" strokeWidth="2.2" />
            <text x="342" y="64" textAnchor="middle" fontSize="34" fontWeight="900" fill="#047857">ي</text>
            <text x="342" y="92" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#0F172A">مدّ بالياء</text>
            <text x="342" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#64748B">قبله كسرة (فِيل)</text>
          </svg>
        );

      case 'sb-2p-ar-shadda':
        return (
          <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="رسم فك الشدة إلى حرفين">
            <rect x="4" y="4" width="412" height="147" rx="16" fill="#FAF5FF" stroke="#E9D5FF" strokeWidth="2" />
            <rect x="292" y="34" width="96" height="84" rx="14" fill="#8B5CF6" />
            <text x="340" y="84" textAnchor="middle" fontSize="32" fontWeight="900" fill="#FFFFFF">لِّ</text>
            <text x="340" y="106" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#EDE9FE">حرف مشدد</text>

            <path d="M276 76 H232 L240 70 M232 76 L240 82" fill="none" stroke="#6D28D9" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="254" y="62" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#6D28D9">نفكّه ٢</text>

            <rect x="132" y="34" width="88" height="84" rx="14" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2.5" />
            <text x="176" y="76" textAnchor="middle" fontSize="26" fontWeight="900" fill="#0369A1">لْ</text>
            <text x="176" y="102" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#0369A1">١. ساكن (مع قبله)</text>

            <text x="116" y="84" textAnchor="middle" fontSize="18" fontWeight="900" fill="#334155">+</text>

            <rect x="20" y="34" width="84" height="84" rx="14" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.5" />
            <text x="62" y="76" textAnchor="middle" fontSize="26" fontWeight="900" fill="#B45309">لِ</text>
            <text x="62" y="102" textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#B45309">٢. متحرك</text>
          </svg>
        );

      case 'sb-3p-en-present':
        return (
          <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="خط الزمن للمضارع المستمر">
            <rect x="4" y="4" width="412" height="147" rx="16" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="2" />
            <line x1="34" y1="95" x2="386" y2="95" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="80" cy="95" r="8" fill="#CBD5E1" />
            <text x="80" y="122" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#64748B">Past (ماضي)</text>
            <circle cx="340" cy="95" r="8" fill="#CBD5E1" />
            <text x="340" y="122" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#64748B">Future (مستقبل)</text>
            <rect x="130" y="24" width="160" height="52" rx="12" fill="#4F46E5" />
            <text x="210" y="46" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FEF08A">NOW (يحدث الآن!)</text>
            <text x="210" y="65" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#FFFFFF">am / is / are + V-ing</text>
            <circle cx="210" cy="95" r="12" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
          </svg>
        );

      case 'sb-4p-ar-mubtada':
      case 'sb-5p-ar-mafool':
      case 'sb-6p-ar-kana':
      case 'sb-1m-ar-verbs':
      case 'sb-2m-ar-naat':
      case 'sb-3m-ar-munada': {
        const titleMap: Record<string, [string, string, string]> = {
          'sb-4p-ar-mubtada': ['الجملة الاسمية (غرفتان)', 'المبتدأ (نبدأ به)', 'الخبر (اسأل: ماله؟)'],
          'sb-5p-ar-mafool': ['الجملة الفعلية (أركانها)', 'الفاعل (مين عمل؟)', 'المفعول به (اتعمل فيه إيه؟)'],
          'sb-6p-ar-kana': ['فريقا النواسخ المتعاكسان', 'كان: ترفع ١ · تنصب ٢', 'إنَّ: تنصب ١ · ترفع ٢'],
          'sb-1m-ar-verbs': ['ميزان الصحيح والمعتل', 'ردّه للماضي مع «هو»', 'به حروف «واي» = معتل!'],
          'sb-2m-ar-naat': ['سرّ التفريق الذكي', 'بعد النكرات ⬅ نعت', 'بعد المعارف ⬅ حال'],
          'sb-3m-ar-munada': ['خريطة إعراب المنادى', 'مضاف / شبيه / نكرة غ = منصوب', 'علم مفرد / نكرة مقصودة = مبني'],
        };
        const [hdr, boxA, boxB] = titleMap[lessonId] || ['القاعدة النحوية', 'الجزء الأول', 'الجزء الثاني'];
        return (
          <svg viewBox="0 0 420 150" className="w-full h-auto block" role="img" aria-label={hdr}>
            <rect x="4" y="4" width="412" height="142" rx="16" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="2" />
            <text x="210" y="28" textAnchor="middle" fontSize="13" fontWeight="900" fill="#065F46">{hdr}</text>
            <rect x="220" y="46" width="176" height="78" rx="14" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.5" />
            <text x="308" y="90" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0F766E">{boxA}</text>
            <rect x="24" y="46" width="176" height="78" rx="14" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" />
            <text x="112" y="90" textAnchor="middle" fontSize="12" fontWeight="900" fill="#15489E">{boxB}</text>
          </svg>
        );
      }

      // ---------- AL-AZHAR LESSONS ----------
      case 'sb-1p-az-quran':
      case 'sb-6p-az-sira':
      case 'sb-1m-az-fiqh':
      case 'sb-3m-az-usul':
        return (
          <svg viewBox="0 0 420 145" className="w-full h-auto block" role="img" aria-label="لوحة إسلامية تعليمية">
            <rect x="4" y="4" width="412" height="137" rx="16" fill="#F0FDF4" stroke="#86EFAC" strokeWidth="2" />
            {/* Crescent & Masjid Dome */}
            <path d="M210 24 C194 24, 184 36, 186 50 C188 62, 200 70, 214 66 C203 63, 198 54, 198 44 C198 35, 202 28, 210 24 Z" fill="#F59E0B" />
            <path d="M168 92 C168 70, 252 70, 252 92 Z" fill="#047857" />
            <rect x="160" y="92" width="100" height="22" rx="4" fill="#065F46" />
            <text x="210" y="130" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#065F46">
              منهج الأزهر الشريف · اقرأ وتدبّر وطبق في حياتك
            </text>
          </svg>
        );

      // ---------- SUBJECT-AWARE & TERM SUMMARY VISUAL BOARDS ----------
      default: {
        const lowerTitle = title.toLowerCase();
        const isGeoTopic =
          subjectId === 'social' &&
          (isTermSummary ||
            /خريطة|موقع|تضاريس|مناخ|أقاليم|نيل|قارة|وطن|مصر|بحار|محيط|زراعة|صناعة|تعدين|سكان/.test(lowerTitle));
        const isHistTopic =
          subjectId === 'social' &&
          !isGeoTopic &&
          /تاريخ|ثورة|دولة|خلافة|فتح|غزوة|حرب|حضارة|مينا|أهرام|صلاح|إدريسي|أكتوبر|محمد علي|حملة|أيوبي/.test(lowerTitle);

        if (isGeoTopic) {
          if (/(grade-3m|sb-3m)/.test(lessonId) || /عالم|قارات|أوروبا|آسيا|أمريكا|أستراليا/.test(lowerTitle)) {
            return <RealWorldAtlas />;
          }
          if (/(grade-1m|sb-1m)/.test(lessonId) || /أفريقيا|حبشة|بحيرات/.test(lowerTitle)) {
            return <RealAfricaAtlas />;
          }
          if (/(grade-6p|sb-6p|grade-2m|sb-2m)/.test(lessonId) || /وطن|عربي|مضيق|مضايق/.test(lowerTitle)) {
            return <RealArabWorldAtlas />;
          }
          return <RealEgyptAtlas mode={/معادن|طاقة|ذهب|فوسفات/.test(lowerTitle) ? 'minerals' : 'elements'} />;
        }

        if (isHistTopic) {
          return (
            <svg viewBox="0 0 420 155" className="w-full h-auto block" role="img" aria-label="لوحة تاريخية مصوّرة">
              <rect x="4" y="4" width="412" height="147" rx="16" fill="#FFFBEB" stroke="#FCD34D" strokeWidth="2" />
              <polygon points="88,112 138,44 188,112" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
              <rect x="224" y="64" width="128" height="48" rx="6" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
              <path d="M254 64 C254 34, 322 34, 322 64 Z" fill="#047857" />
              <line x1="40" y1="112" x2="380" y2="112" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
              <text x="210" y="138" textAnchor="middle" fontSize="11" fontWeight="900" fill="#78350F">
                {title ? `صور وخط زمني: ${title.slice(0, 42)}` : 'ملخص الأحداث التاريخية'}
              </text>
            </svg>
          );
        }

        if (isTermSummary) {
          return (
            <svg viewBox="0 0 420 145" className="w-full h-auto block" role="img" aria-label="خريطة مراجعة الترم الشامل">
              <rect x="4" y="4" width="412" height="137" rx="16" fill="#EFF6FF" stroke="#93C5FD" strokeWidth="2" />
              <rect x="28" y="24" width="110" height="72" rx="12" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.2" />
              <text x="83" y="56" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#15489E">١. تلخيص</text>
              <text x="83" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#475569">كل وحدات الترم</text>

              <rect x="155" y="24" width="110" height="72" rx="12" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="2.2" />
              <text x="210" y="56" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#B45309">٢. أمثلة</text>
              <text x="210" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#78350F">إزاي اتحلّت؟</text>

              <rect x="282" y="24" width="110" height="72" rx="12" fill="#ECFDF5" stroke="#10B981" strokeWidth="2.2" />
              <text x="337" y="56" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#047857">٣. تدريبات</text>
              <text x="337" y="76" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#065F46">ليلة الامتحان +٣★</text>

              <text x="210" y="124" textAnchor="middle" fontSize="11" fontWeight="900" fill="#1E3A8A">
                مراجعة الترم الكاملة — اقرأ القواعد ثم اسحب بإصبعك للتدريبات
              </text>
            </svg>
          );
        }

        const isScience = subjectId === 'science' || subjectId === 'discover';
        const isMath = subjectId === 'math';
        const isReligion =
          subjectId === 'religion' ||
          subjectId === 'christian_religion' ||
          subjectId === 'quran' ||
          subjectId === 'sira' ||
          subjectId === 'fiqh' ||
          subjectId === 'usul';

        return (
          <svg viewBox="0 0 420 140" className="w-full h-auto block" role="img" aria-label="رسم توضيحي للدرس">
            <rect
              x="4"
              y="4"
              width="412"
              height="132"
              rx="16"
              fill={isScience ? '#F0FDF4' : isMath ? '#EFF6FF' : isReligion ? '#ECFDF5' : '#F8FAFC'}
              stroke={isScience ? '#86EFAC' : isMath ? '#BFDBFE' : isReligion ? '#A7F3D0' : '#CBD5E1'}
              strokeWidth="2"
            />
            {isScience ? (
              <>
                <path d="M188 26 H232 L246 92 C248 100, 240 106, 232 106 H188 C180 106, 172 100, 174 92 Z" fill="#FFFFFF" stroke="#15803D" strokeWidth="2.5" />
                <path d="M178 72 H242 L245 92 C246 98, 240 104, 232 104 H188 C180 104, 174 98, 175 92 Z" fill="#BBF7D0" />
                <circle cx="204" cy="54" r="5" fill="#22C55E" className="science-bubble" />
                <circle cx="220" cy="44" r="6" fill="#16A34A" className="science-bubble" style={{ animationDelay: '0.5s' }} />
              </>
            ) : isMath ? (
              <>
                <rect x="132" y="26" width="156" height="72" rx="14" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" />
                <text x="210" y="68" textAnchor="middle" fontSize="22" fontWeight="900" fill="#15489E">
                  +  −  ×  ÷  =
                </text>
              </>
            ) : isReligion ? (
              <>
                <path d="M168 90 C168 62, 252 62, 252 90 Z" fill="#047857" />
                <rect x="160" y="90" width="100" height="18" rx="4" fill="#065F46" />
                <circle cx="210" cy="40" r="12" fill="#F59E0B" />
              </>
            ) : (
              <>
                <path d="M126 36 C165 26, 198 34, 210 44 L210 108 C196 98, 165 92, 126 98 Z" fill="#FFFFFF" stroke="#15489E" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M294 36 C255 26, 222 34, 210 44 L210 108 C224 98, 255 92, 294 98 Z" fill="#EFF6FF" stroke="#15489E" strokeWidth="2.5" strokeLinejoin="round" />
                <line x1="142" y1="54" x2="192" y2="57" stroke="#93C5FD" strokeWidth="3.5" strokeLinecap="round" />
                <line x1="142" y1="70" x2="188" y2="73" stroke="#BFDBFE" strokeWidth="3.5" strokeLinecap="round" />
                <circle cx="254" cy="64" r="16" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2.2" />
                <path d="M247 64 L252 69 L262 58" fill="none" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            <text x="210" y="124" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E293B">
              {page === 1
                ? 'اتبع الخطوات المرقمة لفهم طريقة الحل ببساطة'
                : 'اقرأ الفكرة ثم اسحب بإصبعك لتقليب الصفحات'}
            </text>
          </svg>
        );
      }
    }
  };

  const headerLabel =
    isTermSummary
      ? subjectId === 'social'
        ? 'خريطة أطلس حقيقية + مراجعة الترم الكامل'
        : 'مراجعة الترم الكامل وأهم النقاط'
      : lessonId.includes('-ss-map') ||
          lessonId.includes('-ss-minerals') ||
          lessonId.includes('-ss-arabmap') ||
          lessonId.includes('-ss-africa') ||
          lessonId.includes('-ss-continents') ||
          (subjectId === 'social' && /خريطة|نيل|قارة|وطن|مصر|تضاريس/.test(title))
        ? 'خريطة أطلس جغرافية حقيقية'
        : lessonId.includes('-ss-history') ||
            lessonId.includes('-ss-islamic') ||
            lessonId.includes('-ss-state') ||
            lessonId.includes('-ss-modern') ||
            (subjectId === 'social' && /تاريخ|ثورة|دولة|فتح|أكتوبر|مينا/.test(title))
          ? 'صور ولوحة تاريخية للدرس'
          : 'لوحة الشرح المصوّرة للطفل';

  return (
    <>
      <div className="bg-white/90 border border-[#E2E8F0] rounded-2xl p-3 sm:p-4 shadow-2xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#15489E]">
            <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
            {headerLabel}
          </span>
          <div className="no-print flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handlePrintDiagram()}
              title="طباعة الرسم أو الخريطة مباشرة"
              aria-label="طباعة الرسم"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/50 text-[#B45309] text-[11px] font-bold hover:bg-[#FEF3C7] transition-colors cursor-pointer"
            >
              <Printer className="w-3 h-3" aria-hidden="true" />
              طباعة الرسم
            </button>
            <button
              type="button"
              onClick={() => void handleExportDiagram('png')}
              title="تصدير الرسم كصورة PNG"
              aria-label="تصدير الرسم كصورة"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] text-[11px] font-bold hover:bg-[#047857] hover:text-white transition-colors cursor-pointer"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              تصدير الرسم
            </button>
            <button
              type="button"
              onClick={() => void handleExportDiagram('svg')}
              title="تصدير الرسم المتجه SVG"
              aria-label="تصدير الرسم SVG"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] text-[#334155] text-[11px] font-bold hover:border-[#15489E] hover:text-[#15489E] transition-colors cursor-pointer"
            >
              SVG
            </button>
            <button
              type="button"
              onClick={() => {
                setDiagramZoom(1);
                setExpanded(true);
              }}
              title="تكبير اللوحة أو الخريطة"
              aria-label="تكبير اللوحة أو الخريطة"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EEF4FF] text-[#15489E] text-[11px] font-bold hover:bg-[#15489E] hover:text-white transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" aria-hidden="true" />
              تكبير اللوحة
            </button>
          </div>
        </div>

        <div ref={diagramContainerRef}>{renderSvg()}</div>

        {(exportNotice || exportedPreview) && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-3 py-2 text-[11px] font-bold text-[#065F46]">
            <span>{exportNotice || 'الصورة جاهزة للحفظ أو المشاركة:'}</span>
            {exportedPreview && (
              <div className="flex items-center gap-2">
                <a
                  href={exportedPreview.url}
                  download={exportedPreview.filename}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#6EE7B7] text-[#047857] hover:bg-[#D1FAE5]"
                >
                  تحميل مباشر
                </a>
                {exportedPreview.blob && (
                  <button
                    type="button"
                    onClick={() =>
                      void shareImageBlobOrFallback(
                        exportedPreview.blob!,
                        exportedPreview.filename,
                        title || headerLabel,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#047857] text-white hover:opacity-90 cursor-pointer"
                  >
                    <Share2 className="w-3 h-3" aria-hidden="true" />
                    مشاركة
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setExportedPreview(null)}
                  aria-label="إغلاق المعاينة"
                  className="p-1 rounded-md hover:bg-white/60 cursor-pointer"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {expanded && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={headerLabel}
          onClick={() => setExpanded(false)}
        >
          <div
            className="bg-white border border-[#E2E8F0] rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#15489E]">
                <Sparkles className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                {headerLabel}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handlePrintDiagram()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#B45309] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  طباعة
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportDiagram('png')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-bold hover:opacity-95 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  تصدير PNG
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportDiagram('svg')}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-[#CBD5E1] text-xs font-bold text-[#0F172A] hover:border-[#15489E] cursor-pointer"
                >
                  SVG
                </button>
                <button
                  type="button"
                  onClick={() => setDiagramZoom((z) => Math.max(0.8, Math.round((z - 0.2) * 100) / 100))}
                  disabled={diagramZoom <= 0.8}
                  aria-label="تصغير اللوحة"
                  className="p-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] hover:border-[#15489E] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setDiagramZoom(1)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#CBD5E1] text-xs font-extrabold text-[#0F172A] tabular-nums cursor-pointer"
                >
                  {Math.round(diagramZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setDiagramZoom((z) => Math.min(2.2, Math.round((z + 0.2) * 100) / 100))}
                  disabled={diagramZoom >= 2.2}
                  aria-label="تكبير اللوحة"
                  className="p-1.5 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] hover:border-[#15489E] disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="إغلاق التكبير"
                  className="p-1.5 rounded-lg bg-[#FEE2E2] text-[#991B1B] hover:bg-[#FECACA] cursor-pointer mr-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-6 bg-[#FFFDF8]">
              <div
                className="mx-auto transition-all"
                style={{ width: `${Math.round(diagramZoom * 100)}%`, minWidth: '100%' }}
              >
                {renderSvg()}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
