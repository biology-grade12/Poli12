import { useState } from 'react';
import {
  Bell,
  Database,
  Download,
  Info,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Type,
  UserRound,
} from 'lucide-react';
import { APP_INFO } from '../data/curriculum';
import type {
  AppSettings,
  FontFamilyOption,
  FontSizeOption,
  HawlBdaState,
  UserProfile,
} from '../types/app';
import { validateDisplayName } from '../utils/quizLogic';

interface AccountSettingsViewProps {
  state: HawlBdaState;
  onUpdateUser: (user: UserProfile) => void | Promise<void>;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onOpenExcluded: () => void;
  onResetProgress: () => void;
  onSwitchAccount: () => void;
  onUnlockAdmin: () => void;
}

const FONT_SIZES: Array<{ value: FontSizeOption; label: string }> = [
  { value: 'sm', label: 'بچووک' },
  { value: 'md', label: 'ئاسایی' },
  { value: 'lg', label: 'گەورە' },
  { value: 'xl', label: 'زۆر گەورە' },
];

const FONT_FAMILIES: Array<{ value: FontFamilyOption; label: string; sampleClass: string }> = [
  { value: 'vazirmatn', label: 'ڤەزیرمەتن', sampleClass: 'font-vazirmatn' },
  { value: 'ibm', label: 'IBM پلێکس', sampleClass: 'font-ibm' },
  { value: 'naskh', label: 'نەسخ', sampleClass: 'font-naskh' },
];

const ACCESS_CODE = 'Akarm-admin';

export function AccountSettingsView({
  state,
  onUpdateUser,
  onUpdateSettings,
  onOpenExcluded,
  onResetProgress,
  onSwitchAccount,
  onUnlockAdmin,
}: AccountSettingsViewProps) {
  const user = state.user ?? { name: 'میوان', provider: 'guest' as const, createdAt: '' };
  const [nameInput, setNameInput] = useState(user.name);
  const [nameMsg, setNameMsg] = useState('');
  const [nameError, setNameError] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [noteReply, setNoteReply] = useState('');

  const handleSaveName = async () => {
    const check = validateDisplayName(nameInput);
    if (!check.valid) {
      setNameError(true);
      setNameMsg(check.error ?? 'ناوەکە دروست نییە.');
      return;
    }
    setSavingName(true);
    setNameError(false);
    setNameMsg('');
    try {
      await onUpdateUser({ ...user, name: nameInput.trim() });
      setNameMsg(
        user.provider === 'google' && user.uid
          ? 'ناوەکەت لە هەژماری Firebase نوێکرایەوە.'
          : 'ناوەکەت بە سەرکەوتوویی نوێکرایەوە.'
      );
      window.setTimeout(() => setNameMsg(''), 2500);
    } catch {
      setNameError(true);
      setNameMsg('نەتوانرا ناوەکە لە داتابەیس نوێ بکرێتەوە. تکایە دووبارە هەوڵ بدەرەوە.');
    } finally {
      setSavingName(false);
    }
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = noteInput.trim();
    if (!val) return;
    if (val === ACCESS_CODE) {
      setNoteInput('');
      setNoteReply('');
      onUnlockAdmin();
      return;
    }
    setNoteReply('باشە');
    window.setTimeout(() => setNoteReply(''), 3000);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hawl-bda-backup-v${APP_INFO.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const providerLabel =
    user.provider === 'google' && user.uid
      ? 'Google Account · پاشەکەوتکراوە لە داتابەیسی لۆگین'
      : user.provider === 'google'
      ? 'Google Account (ناوخۆیی)'
      : user.provider === 'apple'
      ? 'Apple ID (ناوخۆیی)'
      : 'دۆخی میوان (تەنها لەسەر ئەم ئامێرە)';

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          هەژمار و ڕێکخستنەکان
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          دۆخی رووناک/تاریک، فۆنت، ئاگادارییەکان و زانیاری داتابەیس
        </p>
      </div>

      {/* Account Card */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          {user.photoURL && !avatarBroken ? (
            <img
              src={user.photoURL}
              alt={user.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
              className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white flex items-center justify-center shrink-0">
              <UserRound className="w-7 h-7" />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-lg font-bold text-slate-900 dark:text-white truncate">
              {user.name}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {providerLabel}
              {user.email ? ` · ${user.email}` : ''}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <input
            type="text"
            aria-label="دەستکاریکردنی ناو"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            maxLength={32}
            className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            disabled={savingName}
            onClick={() => void handleSaveName()}
            className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold transition whitespace-nowrap"
          >
            {savingName ? 'پاشەکەوت دەکرێت...' : 'پاشەکەوتکردنی ناو'}
          </button>
        </div>
        {nameMsg && (
          <p
            className={`text-xs font-medium ${
              nameError ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {nameMsg}
          </p>
        )}

        <button
          type="button"
          onClick={onSwitchAccount}
          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>چوونە دەرەوە / گۆڕینی هەژمار (Google / میوان)</span>
        </button>
      </section>

      {/* Theme & Font */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-5 shadow-sm">
        <div className="space-y-2.5">
          <div className="font-bold text-sm text-slate-900 dark:text-white">
            ڕووکاری شاشە (دۆخی تاریک / رووناک)
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'dark' })}
              className={`h-12 rounded-xl border-2 flex items-center justify-center gap-2 text-sm font-semibold transition ${
                state.settings.theme === 'dark'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Moon className="w-4 h-4" />
              <span>تاریک</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ theme: 'light' })}
              className={`h-12 rounded-xl border-2 flex items-center justify-center gap-2 text-sm font-semibold transition ${
                state.settings.theme === 'light'
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sun className="w-4 h-4" />
              <span>رووناک</span>
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
            <Type className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>قەبارەی فۆنت</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {FONT_SIZES.map((sz) => (
              <button
                key={sz.value}
                type="button"
                onClick={() => onUpdateSettings({ fontSize: sz.value })}
                className={`py-2.5 rounded-xl border text-xs font-semibold transition ${
                  state.settings.fontSize === sz.value
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="font-bold text-sm text-slate-900 dark:text-white">جۆری فۆنتی کوردی</div>
          <div className="grid grid-cols-3 gap-2">
            {FONT_FAMILIES.map((ff) => (
              <button
                key={ff.value}
                type="button"
                onClick={() => onUpdateSettings({ fontFamily: ff.value })}
                className={`py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold transition ${ff.sampleClass} ${
                  state.settings.fontFamily === ff.value
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {ff.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Notifications & Practice Behavior */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-4 shadow-sm">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
          <Bell className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>ئاگاداری و ڕاهێنان</span>
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-slate-700 dark:text-slate-300">
            چالاککردنی ئاگاداری و بیرخەرەوەی ڕۆژانە
          </span>
          <input
            type="checkbox"
            checked={state.settings.notificationsEnabled}
            onChange={(e) => onUpdateSettings({ notificationsEnabled: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-700 dark:text-slate-300">کاتی بیرخەرەوەی ڕۆژانە</span>
          <input
            type="time"
            value={state.settings.dailyReminderTime}
            disabled={!state.settings.notificationsEnabled}
            onChange={(e) => onUpdateSettings({ dailyReminderTime: e.target.value })}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm disabled:opacity-50"
          />
        </div>

        <label className="flex items-center justify-between gap-3 cursor-pointer">
          <span className="text-sm text-slate-700 dark:text-slate-300">
            پیشاندانی ڕاستەوخۆی وەڵام و شیکار لە دۆخی ڕاهێناندا
          </span>
          <input
            type="checkbox"
            checked={state.settings.instantFeedbackInPractice}
            onChange={(e) => onUpdateSettings({ instantFeedbackInPractice: e.target.checked })}
            className="w-5 h-5 accent-indigo-600 rounded"
          />
        </label>
      </section>

      {/* Database & Data Management */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
          <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>داتابەیسی {APP_INFO.databaseName}</span>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          هەموو پێشکەوتن و پرسیارە پاشەکەوتکراوەکانت لەسەر ئەم ئامێرە پارێزراون. دەتوانیت هەر کاتێک
          پاشەکەوتێک (Backup) دابەزێنیت.
        </p>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleExportBackup}
            className="h-10 px-4 rounded-xl bg-slate-100 dark:bg-[#1E2C40] text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Download className="w-4 h-4" />
            <span>دابەزاندنی Backup</span>
          </button>

          <button
            type="button"
            onClick={onOpenExcluded}
            className="h-10 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>لیستی تەرککراوەکان</span>
          </button>

          {!showResetConfirm ? (
            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="h-10 px-4 rounded-xl text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>سڕینەوەی پێشکەوتن</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetConfirm(false);
                }}
                className="h-10 px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                دڵنیام، بسڕێتەوە
              </button>
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                پاشگەزبوونەوە
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About Hawl Bda */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-2.5 shadow-sm">
        <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
          <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span>دەربارەی ئەپەکە</span>
        </div>
        <dl className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs sm:text-sm pt-1">
          <dt className="text-slate-500 dark:text-slate-400">ناوی ئەپ</dt>
          <dd className="font-bold text-slate-900 dark:text-white">
            {APP_INFO.name} ({APP_INFO.englishName})
          </dd>

          <dt className="text-slate-500 dark:text-slate-400">دروستکەر</dt>
          <dd className="font-bold text-slate-900 dark:text-white">{APP_INFO.creator}</dd>

          <dt className="text-slate-500 dark:text-slate-400">ئامانج</dt>
          <dd className="font-bold text-slate-900 dark:text-white">{APP_INFO.purpose}</dd>

          <dt className="text-slate-500 dark:text-slate-400">ڤێرژن</dt>
          <dd className="font-bold text-slate-900 dark:text-white tabular-nums">{APP_INFO.version}</dd>

          <dt className="text-slate-500 dark:text-slate-400">داتابەیس</dt>
          <dd className="font-bold text-slate-900 dark:text-white">{APP_INFO.databaseName}</dd>

          <dt className="text-slate-500 dark:text-slate-400">ساڵی مەنهەج</dt>
          <dd className="font-bold text-slate-900 dark:text-white">{APP_INFO.academicYear}</dd>
        </dl>
      </section>
      {/* Normal profile note / name confirmation box */}
      <section className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-3 shadow-sm">
        <label htmlFor="student-note-name" className="block font-bold text-sm text-slate-900 dark:text-white">
          ناوت بنووسە
        </label>
        <form onSubmit={handleNoteSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="student-note-name"
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="ناوت بنووسە..."
            autoComplete="off"
            className="flex-1 h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="h-10 px-5 rounded-xl bg-slate-800 dark:bg-slate-700 hover:opacity-90 text-white text-sm font-semibold transition whitespace-nowrap"
          >
            ناردن
          </button>
        </form>
        {noteReply && (
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            {noteReply}
          </p>
        )}
      </section>
    </div>
  );
}
