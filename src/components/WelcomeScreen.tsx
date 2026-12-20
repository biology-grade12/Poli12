import { useState } from 'react';
import {
  CheckCircle2,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  ArrowLeft,
  BookOpenCheck,
  Type,
} from 'lucide-react';
import { APP_INFO } from '../data/curriculum';
import type { AccountProvider, FontSizeOption, ThemeMode, UserProfile } from '../types/app';
import { validateDisplayName } from '../utils/quizLogic';
import { BrandEmblem } from './SubjectIcons';

interface WelcomeScreenProps {
  initialTheme: ThemeMode;
  initialFontSize: FontSizeOption;
  onComplete: (payload: {
    user: UserProfile;
    theme: ThemeMode;
    fontSize: FontSizeOption;
    acceptedPolicy: boolean;
  }) => void;
}

const FONT_SIZE_OPTIONS: Array<{ value: FontSizeOption; label: string; sample: string }> = [
  { value: 'sm', label: 'بچووک', sample: 'ئا' },
  { value: 'md', label: 'ئاسایی', sample: 'ئا' },
  { value: 'lg', label: 'گەورە', sample: 'ئا' },
  { value: 'xl', label: 'زۆر گەورە', sample: 'ئا' },
];

export function WelcomeScreen({ initialTheme, initialFontSize, onComplete }: WelcomeScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [acceptedPolicy, setAcceptedPolicy] = useState(true);
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [fontSize, setFontSize] = useState<FontSizeOption>(initialFontSize);
  const [selectedProvider, setSelectedProvider] = useState<AccountProvider>('guest');
  const [displayName, setDisplayName] = useState('میوان');
  const [emailInput, setEmailInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleThemeToggle = (next: ThemeMode) => {
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const handleStart = () => {
    if (!acceptedPolicy) {
      setErrorMsg('تکایە سەرەتا بە سیاسەتی ئیشکردنی ئەپەکە ڕازی ببە.');
      return;
    }

    const nameCheck = validateDisplayName(displayName);
    if (!nameCheck.valid) {
      setErrorMsg(nameCheck.error ?? 'ناوەکە دروست نییە.');
      return;
    }

    if ((selectedProvider === 'google' || selectedProvider === 'apple') && emailInput.trim() && !emailInput.includes('@')) {
      setErrorMsg('تکایە ئیمەیڵێکی دروست بنووسە یان بە میوانی بەردەوام بە.');
      return;
    }

    setErrorMsg('');
    onComplete({
      user: {
        name: displayName.trim(),
        email:
          selectedProvider === 'guest'
            ? undefined
            : emailInput.trim() ||
              (selectedProvider === 'google' ? 'student@gmail.com' : 'student@icloud.com'),
        provider: selectedProvider,
        createdAt: new Date().toISOString(),
      },
      theme,
      fontSize,
      acceptedPolicy: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] dark:bg-[#0D1520] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 transition-colors duration-200">
      <div className="w-full max-w-2xl bg-white dark:bg-[#162131] rounded-3xl shadow-xl shadow-slate-900/5 dark:shadow-black/30 border border-slate-200/80 dark:border-slate-700/60 overflow-hidden">
        {/* Progress bar */}
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 flex">
          <div
            className="h-full bg-gradient-to-l from-[#6C4AD6] to-[#2E7CC8] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        <div className="p-6 sm:p-8">
          {/* Header emblem */}
          <div className="flex flex-col items-center text-center mb-6">
            <BrandEmblem className="w-16 h-16 mb-3" />
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {APP_INFO.englishName} — {APP_INFO.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              پرسیارە وزارییەکانی پۆلی ١٢ی زانستی · {APP_INFO.examRange}
            </p>
          </div>

          {/* Step 1: Welcome & Policy */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-50 dark:bg-[#1E2C40]/70 p-4 sm:p-5 space-y-3 border border-slate-200/70 dark:border-slate-700/50">
                <div className="flex items-start gap-3">
                  <BookOpenCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-bold text-slate-900 dark:text-white text-base">
                      بەخێربێیت بۆ {APP_INFO.name}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      پڕۆژەیەک بۆ خزمەتکردن و سوودی خوێندکارانی پۆلی ١٢ی زانستی. هەموو بابەتە
                      تەرککراوەکانی ساڵی خوێندنی {APP_INFO.academicYear} بە وردی لادراون و فۆرمولە
                      بیرکاری و کیمیایییەکان بە شێوەی فەرمی ئەسیلەکان پیشان دەدرێن.
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/50 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span>دروستکەر: {APP_INFO.creator}</span>
                  <span>·</span>
                  <span>ئامانج: {APP_INFO.purpose}</span>
                  <span>·</span>
                  <span className="tabular-nums">ڤێرژن: {APP_INFO.version}</span>
                  <span>·</span>
                  <span>داتابەیس: {APP_INFO.databaseName}</span>
                </div>
              </div>

              {/* Working Policy */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#1E2C40]/70 p-4 border border-slate-200/70 dark:border-slate-700/50 space-y-2.5">
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  سیاسەتی ئیشکردن و بەکارهێنان
                </div>
                <ul className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-1.5 leading-relaxed list-disc list-inside">
                  <li>هەموو پرسیارەکان بۆ مەبەستی خوێندن و ئامادەکاری وزاری بەبێ بەرامبەر دابین کراون.</li>
                  <li>بابەتە تەرککراوەکان لە تاقیکردنەوەکان لادراون و لیستی فەرمیان لەناو ئەپەکەدا هەیە.</li>
                  <li>پێشکەوتن، پرسیارە پاشەکەوتکراوەکان و ڕێکخستنەکانت لە داتابەیسی {APP_INFO.databaseName} پارێزراو دەبن.</li>
                </ul>
                <label className="flex items-center gap-2.5 pt-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedPolicy}
                    onChange={(e) => {
                      setAcceptedPolicy(e.target.checked);
                      if (e.target.checked) setErrorMsg('');
                    }}
                    className="w-4 h-4 rounded accent-indigo-600"
                  />
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    سیاسەتی ئیشکردن و مەرجەکانی بەکارهێنان قبوڵ دەکەم
                  </span>
                </label>
              </div>

              {errorMsg && (
                <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!acceptedPolicy) {
                    setErrorMsg('تکایە سەرەتا بە سیاسەتی ئیشکردنی ئەپەکە ڕازی ببە.');
                    return;
                  }
                  setErrorMsg('');
                  setStep(2);
                }}
                className="w-full h-12 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
              >
                <span>بەردەوامبوون</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Step 2: Theme & Font */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white mb-3">
                  ڕووکاری ئەپەکە هەڵبژێرە
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleThemeToggle('dark')}
                    className={`p-4 rounded-2xl border-2 text-right transition flex flex-col gap-2 ${
                      theme === 'dark'
                        ? 'border-indigo-500 bg-[#0D1520] text-white shadow-md'
                        : 'border-slate-200 dark:border-slate-700 bg-[#141E2C] text-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <Moon className="w-5 h-5 text-sky-400" />
                      {theme === 'dark' && <CheckCircle2 className="w-5 h-5 text-indigo-400" />}
                    </div>
                    <span className="font-bold text-sm">دۆخی تاریک</span>
                    <span className="text-xs text-slate-400">ئارامە بۆ خوێندن لە شەودا</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleThemeToggle('light')}
                    className={`p-4 rounded-2xl border-2 text-right transition flex flex-col gap-2 ${
                      theme === 'light'
                        ? 'border-indigo-500 bg-white text-slate-900 shadow-md'
                        : 'border-slate-200 dark:border-slate-700 bg-[#F4F6FA] text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <Sun className="w-5 h-5 text-amber-500" />
                      {theme === 'light' && <CheckCircle2 className="w-5 h-5 text-indigo-600" />}
                    </div>
                    <span className="font-bold text-sm">دۆخی رووناک</span>
                    <span className="text-xs text-slate-500">ڕوون و پاک بۆ ڕۆژ</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 font-bold text-base text-slate-900 dark:text-white mb-3">
                  <Type className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  قەبارەی فۆنت هەڵبژێرە
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {FONT_SIZE_OPTIONS.map((opt, idx) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFontSize(opt.value)}
                      className={`py-3 px-2 rounded-xl border transition flex flex-col items-center gap-1 ${
                        fontSize === opt.value
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#1E2C40]/60 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <span
                        className="font-bold"
                        style={{ fontSize: `${15 + idx * 3}px` }}
                      >
                        {opt.sample}
                      </span>
                      <span className="text-xs font-medium whitespace-nowrap">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  گەڕانەوە
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 h-12 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:brightness-110 transition"
                >
                  <span>داهاتوو: هەژمار</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Account Selection (Google / Apple ID / Guest) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-center mb-1">
                <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                  هەژمارەکەت هەڵبژێرە
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  دەتوانیت بە گۆگڵ، ئەپڵ ئایدی یان بە شێوەی میوان دەستپێبکەیت
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider('google');
                    if (displayName === 'میوان') setDisplayName('هێمن');
                  }}
                  className={`p-3.5 rounded-2xl border-2 transition flex items-center justify-center gap-2 text-sm font-semibold ${
                    selectedProvider === 'google'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span className="whitespace-nowrap">گۆگڵ</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider('apple');
                    if (displayName === 'میوان') setDisplayName('ئارام');
                  }}
                  className={`p-3.5 rounded-2xl border-2 transition flex items-center justify-center gap-2 text-sm font-semibold ${
                    selectedProvider === 'apple'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
                  </svg>
                  <span className="whitespace-nowrap">ئەپڵ ئایدی</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider('guest');
                    if (!displayName.trim()) setDisplayName('میوان');
                  }}
                  className={`p-3.5 rounded-2xl border-2 transition flex items-center justify-center gap-2 text-sm font-semibold ${
                    selectedProvider === 'guest'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <UserRound className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">میوان</span>
                </button>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label htmlFor="welcome-name-input" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    ناوی پیشاندراو (لە سووچی شاشەی سەرەکی دەردەکەوێت)
                  </label>
                  <input
                    id="welcome-name-input"
                    type="text"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="بۆ نموونە: هێمن، ئاکار، میوان..."
                    className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#1E2C40] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                  />
                </div>

                {selectedProvider !== 'guest' && (
                  <div>
                    <label htmlFor="welcome-email-input" className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      ئیمەیڵ ({selectedProvider === 'google' ? 'Google' : 'Apple ID'}) — ئارەزوومەندانە
                    </label>
                    <input
                      id="welcome-email-input"
                      type="email"
                      dir="ltr"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={selectedProvider === 'google' ? 'name@gmail.com' : 'name@icloud.com'}
                      className="w-full h-11 px-4 rounded-xl bg-slate-50 dark:bg-[#1E2C40] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm text-left"
                    />
                  </div>
                )}

                {selectedProvider !== 'guest' && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-xl px-3 py-2 border border-amber-200/70 dark:border-amber-500/20">
                    تێبینی: هەژمارەکەت لەم قۆناغەدا لەسەر داتابەیسی ناوخۆیی ({APP_INFO.databaseName}) پاشەکەوت دەکرێت.
                  </p>
                )}
              </div>

              {errorMsg && (
                <p className="text-sm text-rose-600 dark:text-rose-400 font-medium">{errorMsg}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="h-12 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  گەڕانەوە
                </button>
                <button
                  type="button"
                  onClick={handleStart}
                  className="flex-1 h-12 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#2E7CC8] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
                >
                  <span>چوونە ژوورەوە بۆ {APP_INFO.name}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Step indicators */}
          <div className="flex items-center justify-center gap-2 mt-6">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`هەنگاوی ${n}`}
                onClick={() => setStep(n as 1 | 2 | 3)}
                className={`h-2 rounded-full transition-all ${
                  step === n ? 'w-7 bg-indigo-600 dark:bg-indigo-400' : 'w-2 bg-slate-300 dark:bg-slate-600'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
