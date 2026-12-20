import type { SubjectId } from '../types/app';

export function BrandEmblem({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-2xl bg-gradient-to-br from-[#2B4363] to-[#1A2B42] dark:from-[#263C59] dark:to-[#162438] shadow-lg shadow-slate-900/20 border border-white/15 flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="w-[64%] h-[64%]" fill="none">
        <path
          d="M24 9L7 17.5L24 26L41 17.5L24 9Z"
          fill="white"
          fillOpacity="0.96"
        />
        <path
          d="M12.5 22.5V31.2C12.5 31.2 17.5 35.5 24 35.5C30.5 35.5 35.5 31.2 35.5 31.2V22.5L24 28.2L12.5 22.5Z"
          fill="white"
          fillOpacity="0.82"
        />
        <path
          d="M39 18.8V29.5"
          stroke="#93C5FD"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="39" cy="31" r="2.2" fill="#93C5FD" />
      </svg>
    </div>
  );
}

export function SubjectArtwork({ id, className = 'w-11 h-11' }: { id: SubjectId; className?: string }) {
  switch (id) {
    case 'math':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M9 37H39" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M13 39V10" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M13 34C21 34 25 26 33 13" stroke="white" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M23 13L30 29M23 13L16 29" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.72" />
          <circle cx="23" cy="12" r="2.3" fill="white" />
        </svg>
      );
    case 'physics':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <ellipse cx="24" cy="24" rx="17" ry="7.2" stroke="white" strokeWidth="2.2" strokeOpacity="0.9" transform="rotate(35 24 24)" />
          <ellipse cx="24" cy="24" rx="17" ry="7.2" stroke="white" strokeWidth="2.2" strokeOpacity="0.9" transform="rotate(-35 24 24)" />
          <ellipse cx="24" cy="24" rx="17" ry="7.2" stroke="white" strokeWidth="2.2" strokeOpacity="0.65" />
          <circle cx="24" cy="24" r="3.6" fill="#FDE68A" />
          <circle cx="37" cy="18" r="2.1" fill="white" />
          <circle cx="11" cy="30" r="2.1" fill="white" />
        </svg>
      );
    case 'chemistry':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M19 10H29M21 10V20L12.5 34.5C11.4 36.4 12.8 38.8 15 38.8H33C35.2 38.8 36.6 36.4 35.5 34.5L27 20V10" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.8 31H32.2L34.3 34.7C34.9 35.8 34.1 37.2 32.8 37.2H15.2C13.9 37.2 13.1 35.8 13.7 34.7L15.8 31Z" fill="white" fillOpacity="0.38" />
          <circle cx="22" cy="33.5" r="1.8" fill="white" />
          <circle cx="27.5" cy="27.5" r="1.6" fill="white" fillOpacity="0.85" />
          <circle cx="35" cy="14" r="2.4" stroke="white" strokeWidth="1.8" />
          <path d="M35 16.4V20.5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.7" />
        </svg>
      );
    case 'biology':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M16 10C16 20 32 20 32 30C32 34 29 37 25 38" stroke="white" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M32 10C32 20 16 20 16 30C16 34 19 37 23 38" stroke="#DCFCE7" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M18 14H30M18 24H30M18 33H30" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M31 35C36 33 40 28 40 22C34 23 30 27 29 33" fill="#BBF7D0" fillOpacity="0.75" />
        </svg>
      );
    case 'kurdish':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M10 15.5C15.5 13 21 13.8 24 17C27 13.8 32.5 13 38 15.5V35.5C32.5 33 27 33.8 24 37C21 33.8 15.5 33 10 35.5V15.5Z" fill="white" fillOpacity="0.22" stroke="white" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 17V37" stroke="white" strokeWidth="2.2" />
          <path d="M29 13L38 8L35 17L29 21L27 19L29 13Z" fill="#FEF3C7" stroke="white" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'english':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M11 16C11 12.7 13.7 10 17 10H31C34.3 10 37 12.7 37 16V27C37 30.3 34.3 33 31 33H21L13 38.5V33C11.8 32 11 29.7 11 27V16Z" fill="white" fillOpacity="0.25" stroke="white" strokeWidth="2.3" strokeLinejoin="round" />
          <text x="24" y="25" textAnchor="middle" fill="white" fontSize="12" fontWeight="700" fontFamily="system-ui, sans-serif">
            ABC
          </text>
        </svg>
      );
    case 'arabic':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <rect x="11" y="10" width="26" height="28" rx="4" fill="white" fillOpacity="0.2" stroke="white" strokeWidth="2.3" />
          <path d="M17 18H31M17 24H31M17 30H25" stroke="white" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="30" cy="30" r="2.2" fill="#BAE6FD" />
        </svg>
      );
    case 'islamic':
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 9C24 9 13 18 13 28V37H35V28C35 18 24 9 24 9Z" fill="white" fillOpacity="0.22" stroke="white" strokeWidth="2.3" strokeLinejoin="round" />
          <rect x="20" y="21" width="8" height="8" rx="1" stroke="#FDE68A" strokeWidth="2" />
          <rect x="20" y="21" width="8" height="8" rx="1" stroke="#FDE68A" strokeWidth="2" transform="rotate(45 24 25)" />
        </svg>
      );
  }
}

export function ChapterIcon({ symbol, className = '' }: { symbol: string; className?: string }) {
  return (
    <div
      className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold shrink-0 select-none ${className}`}
      dir="ltr"
      aria-hidden="true"
    >
      {symbol}
    </div>
  );
}
