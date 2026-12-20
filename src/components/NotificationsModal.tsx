import { Bell, CheckCheck, Clock, ShieldCheck, X, FileCheck2 } from 'lucide-react';
import type { NotificationItem } from '../types/app';

interface NotificationsModalProps {
  open: boolean;
  notifications: NotificationItem[];
  notificationsEnabled: boolean;
  dailyReminderTime: string;
  onClose: () => void;
  onMarkAllRead: () => void;
  onToggleEnabled: () => void;
  onChangeReminderTime: (time: string) => void;
}

export function NotificationsModal({
  open,
  notifications,
  notificationsEnabled,
  dailyReminderTime,
  onClose,
  onMarkAllRead,
  onToggleEnabled,
  onChangeReminderTime,
}: NotificationsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="ئاگادارییەکان"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white dark:bg-[#162131] rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-700/60 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-slate-600 rounded-full mx-auto mt-3" />

        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
              ئاگاداری و بیرخەرەوەکان
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 whitespace-nowrap"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>هەمووی خوێنرایەوە</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="داخستن"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Daily reminder quick setting */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50 dark:bg-[#101A28] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={onToggleEnabled}
              className="w-4 h-4 accent-indigo-600 rounded"
            />
            <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
              بیرخەرەوەی ڕۆژانەی خوێندن
            </span>
          </label>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
            <Clock className="w-4 h-4 text-slate-400" />
            <input
              type="time"
              value={dailyReminderTime}
              disabled={!notificationsEnabled}
              onChange={(e) => onChangeReminderTime(e.target.value)}
              className="px-2 py-1 rounded-lg bg-white dark:bg-[#1B283B] border border-slate-200 dark:border-slate-700 text-xs disabled:opacity-50"
            />
          </div>
        </div>

        {/* Notifications list */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {notifications.map((item) => {
            const Icon =
              item.category === 'syllabus'
                ? ShieldCheck
                : item.category === 'exam'
                ? FileCheck2
                : Clock;
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3.5 border transition ${
                  item.read
                    ? 'bg-slate-50/70 dark:bg-[#121C2A] border-slate-200/70 dark:border-slate-800'
                    : 'bg-indigo-50/70 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-500/30'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Icon
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      item.category === 'syllabus'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-indigo-600 dark:text-indigo-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {item.title}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                        {item.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
