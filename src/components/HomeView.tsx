import { useMemo } from 'react';
import {
  Bell,
  ChevronLeft,
  Flame,
  Lock,
  Megaphone,
  PenSquare,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { APP_INFO, EXCLUDED_TOPICS, SUBJECTS } from '../data/curriculum';
import type { Question, SubjectId, UserProfile } from '../types/app';
import {
  calculateReadinessPercent,
  calculateSubsetProgress,
} from '../utils/quizLogic';
import { toKurdishDigits } from '../utils/storage';
import { BrandEmblem, SubjectArtwork } from './SubjectIcons';

interface HomeViewProps {
  user: UserProfile;
  questions: Question[];
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean }>;
  lockedSubjects: SubjectId[];
  announcement: string;
  streakDays: number;
  unreadNotifications: number;
  onOpenNotifications: () => void;
  onSelectSubject: (subjectId: SubjectId, focusChapterId?: string) => void;
  onLockedSubjectClick: (subjectName: string) => void;
  onStartQuickQuiz: () => void;
  onOpenAllSubjects: () => void;
  onOpenExcludedList: () => void;
  onOpenAccount: () => void;
}

export function HomeView({
  user,
  questions,
  answeredQuestions,
  lockedSubjects,
  announcement,
  streakDays,
  unreadNotifications,
  onOpenNotifications,
  onSelectSubject,
  onLockedSubjectClick,
  onStartQuickQuiz,
  onOpenAllSubjects,
  onOpenExcludedList,
  onOpenAccount,
}: HomeViewProps) {
  const lockedSet = useMemo(() => new Set(lockedSubjects), [lockedSubjects]);

  const readinessPercent = useMemo(
    () => calculateReadinessPercent(questions, answeredQuestions),
    [questions, answeredQuestions]
  );

  const questionsBySubject = useMemo(() => {
    const map: Record<string, Question[]> = {};
    for (const q of questions) {
      if (!map[q.subjectId]) map[q.subjectId] = [];
      map[q.subjectId].push(q);
    }
    return map;
  }, [questions]);

  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (readinessPercent / 100) * ringCircumference;

  return (
    <div className="space-y-5 pb-4">
      {/* Top greeting header — exact match to reference Light & Dark screenshots */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenAccount}
          className="flex items-center gap-3 text-right hover:opacity-90 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl p-1 -m-1"
          aria-label="هەژماری بەکارهێنەر"
        >
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white flex items-center justify-center shadow-sm shrink-0 border-2 border-white dark:border-slate-700">
            <UserRound className="w-5 h-5" />
          </div>
          <div className="leading-tight min-w-0">
            <div className="text-xs text-slate-500 dark:text-slate-400">سڵاو،</div>
            <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
              {user.name}!
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative w-11 h-11 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label={`ئاگادارییەکان (${unreadNotifications} نەخوێندراوە)`}
        >
          <Bell className="w-5 h-5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {unreadNotifications}
            </span>
          )}
        </button>
      </div>

      {/* Centered hero emblem & title */}
      <div className="flex flex-col items-center text-center pt-1 pb-1">
        <BrandEmblem className="w-14 h-14 sm:w-16 sm:h-16 mb-2.5" />
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {APP_INFO.englishName}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {APP_INFO.name} · پۆلی ١٢ی زانستی · {APP_INFO.examRange}
        </p>
      </div>

      {/* Optional admin announcement banner */}
      {announcement.trim() && (
        <div className="rounded-2xl bg-indigo-50/90 dark:bg-indigo-500/12 border border-indigo-200 dark:border-indigo-500/30 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-medium">
          <Megaphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>{announcement}</span>
        </div>
      )}

      {/* Readiness progress card with circular ring + streak */}
      <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 shadow-sm p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 52 52" className="w-12 h-12 -rotate-90 absolute inset-0" aria-hidden="true">
              <circle
                cx="26"
                cy="26"
                r={ringRadius}
                fill="none"
                strokeWidth="5"
                className="stroke-slate-200 dark:stroke-slate-700/80"
              />
              <circle
                cx="26"
                cy="26"
                r={ringRadius}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-[#3B82F6] dark:stroke-[#60A5FA] transition-all duration-500"
              />
            </svg>
            <span dir="ltr" className="relative text-[11px] font-bold text-slate-800 dark:text-slate-100 tabular-nums">
              {readinessPercent}%
            </span>
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 dark:text-white text-sm sm:text-base tabular-nums flex items-center gap-1.5">
              <span>ڕێژەی ئامادەکاری:</span>
              <span dir="ltr" className="text-blue-600 dark:text-sky-400">{readinessPercent}%</span>
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
              {toKurdishDigits(questions.length)} پرسیاری وزاری چالاک لە یەک شوێندا
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold text-sm sm:text-base shrink-0 tabular-nums">
          <Flame className="w-4 h-4 fill-current" />
          <span>{toKurdishDigits(streakDays)} ڕۆژ</span>
        </div>
      </div>

      {/* Subjects Grid — exact vibrant 2-column cards on mobile, 4-column on xl desktop */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">بابەتەکان</h2>
          <button
            type="button"
            onClick={onOpenAllSubjects}
            className="text-sm font-medium text-blue-600 dark:text-sky-400 hover:underline whitespace-nowrap"
          >
            بینینی هەموو
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
          {SUBJECTS.map((subject) => {
            const isLocked = lockedSet.has(subject.id);
            const subQs = questionsBySubject[subject.id] ?? [];
            const prog = calculateSubsetProgress(subQs, answeredQuestions);
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() =>
                  isLocked ? onLockedSubjectClick(subject.name) : onSelectSubject(subject.id)
                }
                aria-label={isLocked ? `${subject.name} - بەم زوانە` : subject.name}
                className={`group relative overflow-hidden rounded-2xl p-4 min-h-[108px] text-right shadow-md transition-all flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-indigo-500 ${
                  isLocked
                    ? 'bg-gradient-to-br from-slate-500 to-slate-600 dark:from-slate-700 dark:to-slate-800 text-white/90 opacity-85 hover:opacity-95'
                    : `bg-gradient-to-br ${subject.gradientClass} text-white hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]`
                }`}
              >
                <div className="relative z-10 min-w-0 flex flex-col justify-center">
                  <div className="text-base sm:text-lg font-bold leading-snug">{subject.name}</div>
                  {isLocked ? (
                    <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-amber-200">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>بەم زوانە</span>
                    </div>
                  ) : (
                    <>
                      <div className="text-[11px] sm:text-xs text-white/85 mt-1 leading-snug">
                        {toKurdishDigits(subject.chapters.length)} بەش · {toKurdishDigits(subQs.length)} پرسیار
                      </div>
                      {prog.answered > 0 && (
                        <div className="mt-2 w-20 h-1.5 rounded-full bg-white/25 overflow-hidden">
                          <div
                            className="h-full bg-white rounded-full transition-all"
                            style={{ width: `${Math.min(100, prog.percent)}%` }}
                          />
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className={`shrink-0 transition-transform ${isLocked ? 'opacity-45 grayscale' : 'opacity-95 group-hover:scale-105'}`}>
                  <SubjectArtwork id={subject.id} className="w-11 h-11 sm:w-12 sm:h-12" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Quiz CTA row — matches reference mockup */}
      <button
        type="button"
        onClick={onStartQuickQuiz}
        className="w-full rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 shadow-sm p-4 flex items-center justify-between gap-3 hover:border-indigo-300 dark:hover:border-indigo-500/50 transition text-right"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
            <PenSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-900 dark:text-white text-sm sm:text-base">
              تاقیکردنەوەی خێرا (Quiz)
            </div>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              پوختەی پرسیارە وزارییەکان لە هەموو بابەتەکان (بەبێ تەرککراوەکان)
            </div>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-slate-400 shrink-0" />
      </button>

      {/* Excluded Syllabus transparency link */}
      <button
        type="button"
        onClick={onOpenExcludedList}
        className="w-full rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-emerald-50 dark:hover:bg-emerald-500/15 transition"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              تەرککراوەکانی {APP_INFO.academicYear} لادراون ({toKurdishDigits(EXCLUDED_TOPICS.length)} بابەت)
            </div>
            <div className="text-[11px] sm:text-xs text-emerald-700/80 dark:text-emerald-300/80">
              کلیک بکە بۆ بینینی لیستی فەرمی بابەتە داوانەکراوەکان
            </div>
          </div>
        </div>
        <ChevronLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
      </button>
    </div>
  );
}
