import { useMemo, useState } from 'react';
import { toArabicDigits } from '../data/grades';
import type { ScienceSimId } from '../data/scienceLabData';
import { playCorrectSound, playWrongSound } from '../lib/soundEffects';

export function ExtraScienceSimulation({ simId }: { simId: Exclude<ScienceSimId, 'circuit' | 'water' | 'matter'> }) {
  switch (simId) {
    case 'magnet':
      return <MagnetSim />;
    case 'plant':
      return <PlantSim />;
    case 'force':
      return <ForceSim />;
    case 'optics':
      return <OpticsSim />;
    case 'solar':
      return <SolarSim />;
    case 'foodchain':
      return <FoodChainSim />;
    case 'acidbase':
      return <AcidBaseSim />;
    case 'body':
      return <BodySim />;
    case 'thermal':
      return <ThermalSim />;
  }
}

// 1. Magnets & Magnetic Attraction / Poles
function MagnetSim() {
  const [rightPole, setRightPole] = useState<'S' | 'N'>('S');
  const [pickedId, setPickedId] = useState<string>('nail');

  const objects = [
    { id: 'nail', name: 'مسمار حديد', magnetic: true, desc: 'الحديد مادة مغناطيسية تنجذب بقوة نحو المغناطيس.' },
    { id: 'clip', name: 'مشبك ورق معدني', magnetic: true, desc: 'مصنوع من الصلب (الحديد) لذلك ينجذب فوراً.' },
    { id: 'wood', name: 'مكعب خشب', magnetic: false, desc: 'الخشب مادة غير مغناطيسية فلا ينجذب للمغناطيس.' },
    { id: 'plastic', name: 'مسطرة بلاستيك', magnetic: false, desc: 'البلاستيك عازل وغير مغناطيسي.' },
    { id: 'alu', name: 'ملعقة ألمنيوم', magnetic: false, desc: 'الألمنيوم معدن لكنه غير مغناطيسي فلا ينجذب!' },
    { id: 'glass', name: 'كرة زجاجية', magnetic: false, desc: 'الزجاج مادة غير مغناطيسية لا يتأثر بالمجال.' },
  ];

  const activeObj = objects.find((o) => o.id === pickedId) ?? objects[0];
  const attractsPoles = rightPole === 'S';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
      <div className="lg:col-span-7 rounded-2xl border border-border-hairline bg-canvas p-4 space-y-3">
        <svg viewBox="0 0 360 155" className="w-full h-auto max-h-48" role="img" aria-label="تجربة المغناطيس">
          <rect x="0" y="0" width="360" height="155" rx="14" fill="#F8FAFC" />
          {/* Left Magnet (fixed N facing right) */}
          <rect x="28" y="42" width="54" height="44" rx="6" fill="#2563EB" />
          <rect x="82" y="42" width="54" height="44" rx="6" fill="#DC2626" />
          <text x="55" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">S</text>
          <text x="109" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">N</text>

          {/* Interaction arrows */}
          <text x="180" y="68" textAnchor="middle" fill={attractsPoles ? '#059669' : '#DC2626'} fontSize="22" fontWeight="900">
            {attractsPoles ? '→  ←' : '←  →'}
          </text>
          <text x="180" y="102" textAnchor="middle" fill={attractsPoles ? '#047857' : '#B91C1C'} fontSize="13" fontWeight="800">
            {attractsPoles ? 'تجاذب (أقطاب مختلفة)' : 'تنافر (أقطاب متشابهة)'}
          </text>

          {/* Right Magnet (flip N/S) */}
          <g transform={`translate(${attractsPoles ? 0 : 18}, 0)`}>
            <rect x="224" y="42" width="54" height="44" rx="6" fill={rightPole === 'S' ? '#2563EB' : '#DC2626'} />
            <rect x="278" y="42" width="54" height="44" rx="6" fill={rightPole === 'S' ? '#DC2626' : '#2563EB'} />
            <text x="251" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">{rightPole}</text>
            <text x="305" y="70" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">{rightPole === 'S' ? 'N' : 'S'}</text>
          </g>

          {/* Material test bar */}
          <text x="180" y="138" textAnchor="middle" fill="#334155" fontSize="12" fontWeight="700">
            اختبار الجسم: {activeObj.name} ← {activeObj.magnetic ? 'ينجذب ✓' : 'لا ينجذب ✗'}
          </text>
        </svg>

        <button
          type="button"
          onClick={() => {
            setRightPole((p) => (p === 'S' ? 'N' : 'S'));
            playCorrectSound();
          }}
          className="w-full py-2.5 px-4 rounded-xl bg-[#15489E] text-white text-xs sm:text-sm font-extrabold cursor-pointer hover:opacity-90"
        >
          اقلب قطب المغناطيس الأيمن (حالياً: {rightPole === 'S' ? 'جنوبي S' : 'شمالي N'})
        </button>
      </div>

      <div className="lg:col-span-5 space-y-3">
        <p className="text-xs font-extrabold text-ink">اختر جسماً لتختبر هل يجذبه المغناطيس:</p>
        <div className="grid grid-cols-2 gap-2">
          {objects.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                setPickedId(o.id);
                if (o.magnetic) playCorrectSound();
                else playWrongSound();
              }}
              className={`px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer text-right transition-colors ${
                pickedId === o.id
                  ? o.magnetic
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                    : 'bg-rose-50 border-rose-500 text-rose-900'
                  : 'bg-canvas border-border-hairline text-ink hover:border-ink/40'
              }`}
            >
              {o.name}
            </button>
          ))}
        </div>
        <div className={`rounded-xl p-3.5 border text-xs leading-relaxed ${activeObj.magnetic ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-amber-50 border-amber-200 text-amber-950'}`}>
          <strong>النتيجة:</strong> {activeObj.desc}
        </div>
      </div>
    </div>
  );
}

// 2. Photosynthesis & Plant Growth
function PlantSim() {
  const [sun, setSun] = useState(70);
  const [water, setWater] = useState(70);
  const [co2, setCo2] = useState(60);

  const health = Math.round(Math.min(sun, water, co2) * 0.65 + ((sun + water + co2) / 3) * 0.35);
  const leafScale = 0.55 + (health / 100) * 0.65;
  const leafColor = health > 65 ? '#16A34A' : health > 35 ? '#84CC16' : '#CA8A04';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
      <div className="lg:col-span-6 rounded-2xl border border-border-hairline bg-sky-50/70 p-4">
        <svg viewBox="0 0 320 200" className="w-full h-auto max-h-56" role="img" aria-label="محاكاة البناء الضوئي">
          {/* Sun */}
          <circle cx="52" cy="44" r={16 + sun * 0.16} fill="#FACC15" opacity={0.35 + sun / 150} />
          <circle cx="52" cy="44" r="18" fill="#F59E0B" />
          {/* Soil */}
          <rect x="0" y="158" width="320" height="42" fill="#78350F" rx="6" />
          {/* Stem & Leaves */}
          <rect x="155" y={160 - 70 * leafScale} width="10" height={72 * leafScale} rx="5" fill="#15803D" />
          <ellipse cx={136} cy={140 - 44 * leafScale} rx={24 * leafScale} ry={13 * leafScale} transform={`rotate(-24 136 ${140 - 44 * leafScale})`} fill={leafColor} />
          <ellipse cx={184} cy={140 - 44 * leafScale} rx={24 * leafScale} ry={13 * leafScale} transform={`rotate(24 184 ${140 - 44 * leafScale})`} fill={leafColor} />
          <circle cx="160" cy={156 - 72 * leafScale} r={10 * leafScale} fill={health > 75 ? '#F43F5E' : leafColor} />
          {/* O2 Bubbles */}
          {health > 40 && (
            <>
              <circle cx="208" cy="70" r="8" fill="#38BDF8" opacity="0.85" />
              <text x="208" y="74" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">O₂</text>
              <circle cx="232" cy="48" r="9" fill="#0284C7" opacity="0.85" />
              <text x="232" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">O₂</text>
            </>
          )}
          {/* Status badge */}
          <text x="260" y="146" textAnchor="middle" fill="#0F172A" fontSize="11" fontWeight="800">
            النشاط: {toArabicDigits(health)}٪
          </text>
        </svg>
      </div>

      <div className="lg:col-span-6 space-y-3.5">
        {[
          { label: 'ضوء الشمس', val: sun, set: setSun, color: 'accent-amber-500' },
          { label: 'كمية الماء بالتربة', val: water, set: setWater, color: 'accent-sky-600' },
          { label: 'ثاني أكسيد الكربون (CO₂)', val: co2, set: setCo2, color: 'accent-emerald-600' },
        ].map((ctrl) => (
          <label key={ctrl.label} className="block space-y-1">
            <div className="flex justify-between text-xs font-extrabold text-ink">
              <span>{ctrl.label}</span>
              <span className="tabular-nums">{toArabicDigits(ctrl.val)}٪</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={ctrl.val}
              onChange={(e) => ctrl.set(Number(e.target.value))}
              className={`w-full cursor-pointer ${ctrl.color}`}
            />
          </label>
        ))}

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-950 leading-relaxed">
          {health >= 70
            ? 'عملية البناء الضوئي ممتازة! يُنتج النبات غذاءه (الجلوكوز) ويطلق الأكسجين بغزارة.'
            : health >= 35
              ? 'نمو متوسط. يحتاج النبات لرفع العنصر الناقص ليكبر بشكل أفضل.'
              : 'تحذير: نقص شديد في الماء أو الضوء أو الهواء يضعف النبات ويوقف النمو!'}
        </div>
      </div>
    </div>
  );
}

// 3. Force & Friction Simulator
function ForceSim() {
  const [surface, setSurface] = useState<'ice' | 'wood' | 'sand' | 'carpet'>('wood');
  const [push, setPush] = useState(60);

  const surfaces = {
    ice: { label: 'جليد أملس', friction: 0.15, color: '#38BDF8', ground: '#E0F2FE' },
    wood: { label: 'أرض خشبية', friction: 0.4, color: '#D97706', ground: '#FEF3C7' },
    sand: { label: 'رمال ناعمة', friction: 0.72, color: '#CA8A04', ground: '#FDE68A' },
    carpet: { label: 'سجادة خشنة', friction: 0.88, color: '#B45309', ground: '#FED7AA' },
  };
  const active = surfaces[surface];
  const distanceMeters = Math.max(1, Math.round((push / 10) * (1.25 - active.friction) * 2));
  const boxX = Math.min(265, 28 + distanceMeters * 11);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border-hairline p-4" style={{ backgroundColor: active.ground }}>
        <svg viewBox="0 0 340 120" className="w-full h-auto max-h-40" role="img" aria-label="محاكاة القوة والاحتكاك">
          <line x1="20" y1="88" x2="320" y2="88" stroke={active.color} strokeWidth="6" strokeLinecap="round" />
          <rect x={boxX} y="44" width="46" height="40" rx="8" fill="#15489E" />
          <text x={boxX + 23} y="69" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">جسم</text>
          <text x="170" y="110" textAnchor="middle" fill="#0F172A" fontSize="12" fontWeight="800">
            السطح: {active.label} — المسافة المقطوعة: {toArabicDigits(distanceMeters)} متر
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-ink">اختر نوع السطح:</p>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(surfaces) as Array<keyof typeof surfaces>).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSurface(key)}
                className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                  surface === key
                    ? 'bg-[#15489E] text-white border-[#15489E]'
                    : 'bg-canvas border-border-hairline text-ink'
                }`}
              >
                {surfaces[key].label}
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-2">
          <div className="flex justify-between text-xs font-extrabold text-ink">
            <span>قوة الدفع (نيوتن):</span>
            <span className="tabular-nums text-[#15489E]">{toArabicDigits(push)} N</span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={10}
            value={push}
            onChange={(e) => setPush(Number(e.target.value))}
            className="w-full accent-[#15489E] cursor-pointer"
          />
          <p className="text-[11px] text-ink-muted leading-relaxed">
            كلما زادت خشونة السطح زاد الاحتكاك وقلّت المسافة التي يتحركها الجسم.
          </p>
        </label>
      </div>
    </div>
  );
}

// 4. Optics (Mirrors & Lenses)
function OpticsSim() {
  const [mode, setMode] = useState<'convex_lens' | 'concave_lens' | 'concave_mirror'>('convex_lens');

  const meta = {
    convex_lens: {
      title: 'عدسة محدّبة (مجمِّعة / لامّة)',
      desc: 'تكسر الأشعة الضوئية المتوازية فتتجمع في نقطة واحدة تُسمّى «البؤرة الأصلية». تُستخدم لتصحيح طول النظر.',
      rays: [
        'M 30 45 L 170 45 L 285 95',
        'M 30 95 L 285 95',
        'M 30 145 L 170 145 L 285 95',
      ],
    },
    concave_lens: {
      title: 'عدسة مقعّرة (مفرِّقة)',
      desc: 'تفرّق الأشعة الضوئية بعيداً عن بعضها عند مرورها خلالها. تُستخدم في النظارات الطبية لتصحيح قصر النظر.',
      rays: [
        'M 30 45 L 170 45 L 295 15',
        'M 30 95 L 295 95',
        'M 30 145 L 170 145 L 295 175',
      ],
    },
    concave_mirror: {
      title: 'مرآة مقعّرة (عاكسة مجمِّعة)',
      desc: 'تعكس الأشعة الساقطة عليها وتتجمع في البؤرة أمام المرآة (مثل الكشافات وأطباق التلسكوب).',
      rays: [
        'M 30 50 L 210 50 L 95 95',
        'M 30 95 L 215 95 L 95 95',
        'M 30 140 L 210 140 L 95 95',
      ],
    },
  };

  const active = meta[mode];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'convex_lens' as const, label: 'عدسة محدبة (لامّة)' },
          { id: 'concave_lens' as const, label: 'عدسة مقعرة (مفرّقة)' },
          { id: 'concave_mirror' as const, label: 'مرآة مقعرة' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer border ${
              mode === item.id ? 'bg-[#15489E] text-white border-[#15489E]' : 'bg-canvas border-border-hairline text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-slate-900 border border-slate-700 p-4">
        <svg viewBox="0 0 320 190" className="w-full h-auto max-h-52" role="img" aria-label={active.title}>
          {/* Axis */}
          <line x1="20" y1="95" x2="300" y2="95" stroke="#475569" strokeDasharray="5 5" strokeWidth="1.5" />
          {/* Optical element */}
          {mode === 'convex_lens' && (
            <ellipse cx="170" cy="95" rx="14" ry="66" fill="#38BDF8" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="2.5" />
          )}
          {mode === 'concave_lens' && (
            <path d="M 156 29 Q 170 95 156 161 L 184 161 Q 170 95 184 29 Z" fill="#38BDF8" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="2.5" />
          )}
          {mode === 'concave_mirror' && (
            <path d="M 200 29 Q 225 95 200 161" fill="none" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" />
          )}
          {/* Rays */}
          {active.rays.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {/* Focus point */}
          {mode !== 'concave_lens' && (
            <>
              <circle cx={mode === 'convex_lens' ? 285 : 95} cy="95" r="5" fill="#EF4444" />
              <text x={mode === 'convex_lens' ? 285 : 95} y="116" textAnchor="middle" fill="#FCA5A5" fontSize="11" fontWeight="800">
                البؤرة (F)
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 leading-relaxed">
        <strong>{active.title}:</strong> {active.desc}
      </div>
    </div>
  );
}

// 5. Solar System & Seasons Explorer
function SolarSim() {
  const planets = [
    { name: 'عطارد', color: '#94A3B8', fact: 'أقرب كوكب للشمس وأصغر كواكب المجموعة الشمسية.' },
    { name: 'الزهرة', color: '#F59E0B', fact: 'أسخن كوكب بسبب غلافه الجوي الكثيف.' },
    { name: 'الأرض', color: '#2563EB', fact: 'كوكبنا الوحيد المعروف بوجود الماء والحياة.' },
    { name: 'المريخ', color: '#DC2626', fact: 'الكوكب الأحمر بسبب غبار أكسيد الحديد على سطحه.' },
    { name: 'المشتري', color: '#D97706', fact: 'أكبر كوكب في المجموعة الشمسية وهو كوكب غازي.' },
    { name: 'زحل', color: '#CA8A04', fact: 'يشتهر بحلقاته الجليدية الجميلة اللامعة.' },
  ];
  const [selectedIdx, setSelectedIdx] = useState(2);
  const [season, setSeason] = useState<'summer' | 'winter'>('summer');

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-slate-950 p-4 text-white space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-amber-300">اضغط على أي كوكب لمعرفة حقيقته العلمية:</p>
          <div className="inline-flex gap-1 bg-slate-800 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSeason('summer')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${season === 'summer' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'}`}
            >
              صيف بمصر ☀
            </button>
            <button
              type="button"
              onClick={() => setSeason('winter')}
              className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${season === 'winter' ? 'bg-sky-500 text-white' : 'text-slate-300'}`}
            >
              شتاء بمصر ❄
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          {planets.map((p, idx) => (
            <button
              key={p.name}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`flex flex-col items-center gap-1.5 px-2.5 py-2 rounded-xl cursor-pointer transition-all border ${
                selectedIdx === idx ? 'bg-slate-800 border-amber-400 scale-105' : 'border-transparent hover:bg-slate-900'
              }`}
            >
              <span
                className="block rounded-full shadow-md"
                style={{
                  backgroundColor: p.color,
                  width: idx === 4 ? 38 : idx === 5 ? 34 : idx === 2 ? 28 : 22,
                  height: idx === 4 ? 38 : idx === 5 ? 34 : idx === 2 ? 28 : 22,
                }}
              />
              <span className="text-[11px] font-bold">{p.name}</span>
            </button>
          ))}
        </div>

        <div className="rounded-xl bg-slate-900 border border-slate-700 p-3 text-xs leading-relaxed">
          <strong className="text-amber-300">{planets[selectedIdx].name}:</strong> {planets[selectedIdx].fact}
          <span className="block mt-1 text-sky-300">
            {season === 'summer'
              ? 'في الصيف: يميل نصف الكرة الشمالي (مصر) نحو الشمس فيطول النهار وترتفع الحرارة.'
              : 'في الشتاء: يميل نصف الكرة الشمالي بعيداً عن الشمس فيقصر النهار وتنخفض الحرارة.'}
          </span>
        </div>
      </div>
    </div>
  );
}

// 6. Food Chain & Ecosystem Balance
function FoodChainSim() {
  const chain = [
    { id: 'plant', role: 'كائن مُنتِج', name: 'نبات القمح / العشب', info: 'يصنع غذاءه بنفسه من ضوء الشمس.' },
    { id: 'rabbit', role: 'مستهلك أولي', name: 'أرنب / جرادة', info: 'يتغذى مباشرة على النبات الأخضر.' },
    { id: 'snake', role: 'مستهلك ثانوي', name: 'ثعبان / ضفدع', info: 'يتغذى على آكلات العشب الصغيرة.' },
    { id: 'hawk', role: 'مفترس قمة', name: 'صقر / نسر', info: 'يتغذى على الحيوانات الأصغر ليحفظ التوازن.' },
    { id: 'decomp', role: 'مُحلِّلات', name: 'بكتيريا وفطريات', info: 'تعيد المغذيات إلى التربة من جديد.' },
  ];
  const [removed, setRemoved] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {chain.map((node) => {
          const isOut = removed === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setRemoved(isOut ? null : node.id)}
              className={`p-3 rounded-xl border text-right cursor-pointer transition-all space-y-1 ${
                isOut
                  ? 'bg-rose-50 border-rose-400 opacity-65 line-through'
                  : 'bg-canvas border-border-hairline hover:border-emerald-500'
              }`}
            >
              <p className="text-[10px] font-bold text-emerald-700">{node.role}</p>
              <p className="text-xs font-extrabold text-ink">{node.name}</p>
              <p className="text-[10px] text-ink-muted leading-snug">{isOut ? 'تمت إزالته!' : node.info}</p>
            </button>
          );
        })}
      </div>

      <div className={`rounded-xl border p-3.5 text-xs leading-relaxed ${removed ? 'bg-rose-50 border-rose-200 text-rose-950' : 'bg-emerald-50 border-emerald-200 text-emerald-950'}`}>
        {!removed
          ? 'السلسلة الغذائية متوازنة! اضغط على أي كائن حي لتختبر ماذا يحدث للنظام البيئي إذا اختفى.'
          : removed === 'plant'
            ? 'كارثة بيئية! باختفاء النبات المنتج يتوقف مصدر الطاقة وتنهار السلسلة كلها.'
            : removed === 'decomp'
              ? 'تتراكم البقايا الميتة وتفقد التربة خصوبتها وتتوقف دورة العناصر الغذائية.'
              : 'اختل التوازن البيئي! ستزداد أعداد الكائنات التي كانت تُفترس وتتناقص الكائنات الأعلى.'}
      </div>
    </div>
  );
}

// 7. Virtual pH Indicator Lab
function AcidBaseSim() {
  const samples = [
    { id: 'lemon', name: 'عصير ليمون', ph: 2, type: 'حمض قوي نسبياً', color: '#EF4444' },
    { id: 'vinegar', name: 'خل منزلي', ph: 3, type: 'حمض', color: '#F97316' },
    { id: 'milk', name: 'حليب طازج', ph: 6, type: 'حمض ضعيف جداً', color: '#EAB308' },
    { id: 'water', name: 'ماء نقي', ph: 7, type: 'متعادل', color: '#22C55E' },
    { id: 'soda', name: 'بيكربونات صوديوم', ph: 9, type: 'قلوي ضعيف', color: '#06B6D4' },
    { id: 'soap', name: 'محلول صابون', ph: 11, type: 'قلوي (قاعدي)', color: '#3B82F6' },
  ];
  const [activeId, setActiveId] = useState('water');
  const active = useMemo(() => samples.find((s) => s.id === activeId) ?? samples[3], [activeId]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {samples.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
              activeId === s.id ? 'bg-ink text-white border-ink' : 'bg-canvas border-border-hairline text-ink'
            }`}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-border-hairline bg-canvas p-5 space-y-3 text-center">
        <div
          className="h-14 w-full rounded-xl shadow-inner flex items-center justify-center text-white font-display font-extrabold text-lg transition-colors duration-300"
          style={{ backgroundColor: active.color }}
        >
          pH = {toArabicDigits(active.ph)} — {active.type}
        </div>
        <div className="flex justify-between text-[10px] font-bold text-ink-muted px-1">
          <span>حمضي (٠–٦)</span>
          <span>متعادل (٧)</span>
          <span>قلوي (٨–١٤)</span>
        </div>
        <p className="text-xs text-ink leading-relaxed">
          المحلول المختار: <strong>{active.name}</strong> — ورقة الكاشف تلونت باللون الظاهر لتدل على تصنيفه الكيميائي.
        </p>
      </div>
    </div>
  );
}

// 8. Human Senses & Body Systems
function BodySim() {
  const organs = [
    { id: 'brain', title: 'المخ والجهاز العصبي', role: 'يتحكم في التفكير والحركة والحواس الخمس.' },
    { id: 'heart', title: 'القلب والدورة الدموية', role: 'مضخة عضلية تنقل الدم والأكسجين لكل خلايا الجسم.' },
    { id: 'lungs', title: 'الرئتان والجهاز التنفسي', role: 'تأخذ الأكسجين في الشهيق وتطرد CO₂ في الزفير.' },
    { id: 'stomach', title: 'المعدة والجهاز الهضمي', role: 'تهضم الطعام وتستخلص منه الغذاء والطاقة.' },
    { id: 'senses', title: 'أعضاء الحواس الخمس', role: 'العين (البصر)، الأذن (السمع)، الأنف (الشم)، اللسان (التذوق)، الجلد (اللمس).' },
  ];
  const [idx, setIdx] = useState(0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
        {organs.map((o, i) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setIdx(i)}
            className={`p-3 rounded-xl border text-right cursor-pointer transition-colors ${
              idx === i
                ? 'bg-[#EEF4FF] border-[#15489E] text-[#15489E]'
                : 'bg-canvas border-border-hairline text-ink hover:border-ink/30'
            }`}
          >
            <p className="text-xs font-extrabold">{o.title}</p>
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-[#EEF4FF] border border-[#BFDBFE] p-4 text-xs sm:text-sm text-[#1E3A8A] leading-relaxed">
        <strong>{organs[idx].title}:</strong> {organs[idx].role}
      </div>
    </div>
  );
}

// 9. Thermal Conductors vs Insulators
function ThermalSim() {
  const materials = [
    { id: 'copper', name: 'نحاس', score: 98, type: 'موصل ممتاز للحرارة', color: '#DC2626' },
    { id: 'alu', name: 'ألمنيوم', score: 85, type: 'موصل جيد للحرارة', color: '#EA580C' },
    { id: 'iron', name: 'حديد', score: 65, type: 'موصل للحرارة', color: '#D97706' },
    { id: 'glass', name: 'زجاج', score: 25, type: 'رديء التوصيل', color: '#0EA5E9' },
    { id: 'wood', name: 'خشب', score: 10, type: 'عازل للحرارة', color: '#16A34A' },
    { id: 'plastic', name: 'بلاستيك', score: 8, type: 'عازل للحرارة', color: '#059669' },
  ];
  const [picked, setPicked] = useState('copper');
  const active = materials.find((m) => m.id === picked) ?? materials[0];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {materials.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setPicked(m.id)}
            className={`px-3 py-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
              picked === m.id ? 'bg-ink text-white border-ink' : 'bg-canvas border-border-hairline text-ink'
            }`}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border-hairline bg-canvas p-4 space-y-2.5">
        <div className="flex justify-between text-xs font-extrabold">
          <span>سرعة انتقال الحرارة في «{active.name}»:</span>
          <span style={{ color: active.color }}>{active.type}</span>
        </div>
        <div className="h-4 rounded-full bg-surface-muted overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${active.score}%`, backgroundColor: active.color }}
          />
        </div>
      </div>
    </div>
  );
}
