import { Award } from 'lucide-react';
import { useState } from 'react';
import { ACADEMIC_YEAR } from '../data/grades';

export function CertificateLogoHeader({ subtitle }: { subtitle: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="relative flex items-center justify-center gap-3 w-full">
        <span
          aria-hidden="true"
          className="hidden sm:block h-px flex-1 max-w-24 bg-gradient-to-l from-amber-500/70 to-transparent"
        />
        <div className="relative p-1.5 rounded-2xl bg-white border-2 border-[#D4AF37] shadow-md">
          {imgFailed ? (
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-[#EEF2FC] text-[#15489E] flex items-center justify-center">
              <Award className="w-9 h-9" aria-hidden="true" />
            </div>
          ) : (
            <img
              src="/pwa-192x192.png"
              alt="شعار تطبيق سؤال وجواب - الإدريسي"
              width={80}
              height={80}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover block"
            />
          )}
        </div>
        <span
          aria-hidden="true"
          className="hidden sm:block h-px flex-1 max-w-24 bg-gradient-to-r from-amber-500/70 to-transparent"
        />
      </div>

      <div className="space-y-0.5">
        <p className="font-display text-sm sm:text-base font-extrabold text-[#15489E]">
          تطبيق سؤال وجواب - الإدريسي
        </p>
        <p className="text-[11px] sm:text-xs font-semibold text-[#8A6D1B]">{subtitle}</p>
      </div>
    </div>
  );
}

export function IdrisiCircularSeal({ className = 'w-26 h-26 sm:w-32 sm:h-32' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center justify-center select-none -rotate-6 ${className}`}>
      <svg
        viewBox="0 0 144 144"
        className="w-full h-full drop-shadow-xs"
        role="img"
        aria-label="ختم الإدريسي الدائري"
      >
        {/* Outer double circular stamp rings */}
        <circle
          cx="72"
          cy="72"
          r="67"
          fill="#FFFDF7"
          fillOpacity="0.94"
          stroke="#15489E"
          strokeWidth="3.5"
        />
        <circle
          cx="72"
          cy="72"
          r="60"
          fill="none"
          stroke="#15489E"
          strokeWidth="1.8"
          strokeDasharray="4 3"
        />
        <circle cx="72" cy="72" r="54" fill="none" stroke="#D4AF37" strokeWidth="1.6" />

        {/* Top stars inside circle */}
        <path
          d="M72 22 L73.8 26.2 L78.4 26.6 L74.9 29.6 L76 34 L72 31.6 L68 34 L69.1 29.6 L65.6 26.6 L70.2 26.2 Z"
          fill="#D4AF37"
        />
        <circle cx="52" cy="31" r="2" fill="#15489E" />
        <circle cx="92" cy="31" r="2" fill="#15489E" />

        {/* Upper Arabic label */}
        <text
          x="72"
          y="46"
          textAnchor="middle"
          fill="#15489E"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="Cairo, Tajawal, sans-serif"
        >
          سؤال وجواب
        </text>

        {/* Center prominent banner */}
        <rect
          x="14"
          y="53"
          width="116"
          height="36"
          rx="10"
          fill="#15489E"
          stroke="#D4AF37"
          strokeWidth="2.4"
        />
        <text
          x="72"
          y="77.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="22"
          fontWeight="900"
          fontFamily="Cairo, Tajawal, sans-serif"
        >
          الإدريسي
        </text>

        {/* Lower Arabic stamp title + academic year */}
        <text
          x="72"
          y="104"
          textAnchor="middle"
          fill="#15489E"
          fontSize="11"
          fontWeight="800"
          fontFamily="Cairo, Tajawal, sans-serif"
        >
          ختم التفوّق المعتمد
        </text>
        <text
          x="72"
          y="119"
          textAnchor="middle"
          fill="#8A6D1B"
          fontSize="9.5"
          fontWeight="700"
          fontFamily="Cairo, Tajawal, sans-serif"
        >
          {ACADEMIC_YEAR}
        </text>
      </svg>
    </div>
  );
}
