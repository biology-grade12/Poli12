import { useMemo, useState } from 'react';
import { Bookmark, Play, Trash2 } from 'lucide-react';
import { SUBJECT_MAP, SUBJECTS } from '../data/curriculum';
import type { Question, SubjectId } from '../types/app';
import { formatQuestionMeta, toKurdishDigits } from '../utils/storage';
import { MathText } from './MathText';

interface BookmarksViewProps {
  questions: Question[];
  bookmarks: string[];
  onRemoveBookmark: (questionId: string) => void;
  onStartBookmarksQuiz: (subset: Question[]) => void;
}

export function BookmarksView({
  questions,
  bookmarks,
  onRemoveBookmark,
  onStartBookmarksQuiz,
}: BookmarksViewProps) {
  const [filterSubject, setFilterSubject] = useState<SubjectId | 'all'>('all');

  const bookmarkedQuestions = useMemo(() => {
    const set = new Set(bookmarks);
    return questions.filter(
      (q) => set.has(q.id) && (filterSubject === 'all' || q.subjectId === filterSubject)
    );
  }, [questions, bookmarks, filterSubject]);

  return (
    <div className="space-y-4 pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            پاشەکەوتکراوەکان
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
            {toKurdishDigits(bookmarks.length)} پرسیار پاشەکەوت کراون بۆ پێداچوونەوەی خێرا
          </p>
        </div>

        <button
          type="button"
          disabled={bookmarkedQuestions.length === 0}
          onClick={() => onStartBookmarksQuiz(bookmarkedQuestions)}
          className="h-10 px-4 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 hover:brightness-110 disabled:opacity-40 transition whitespace-nowrap"
        >
          <Play className="w-3.5 h-3.5" />
          <span>کویز لە پاشەکەوتکراوەکان</span>
        </button>
      </div>

      {/* Subject filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterSubject('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
            filterSubject === 'all'
              ? 'bg-slate-900 dark:bg-indigo-600 text-white'
              : 'bg-white dark:bg-[#162131] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/60'
          }`}
        >
          هەمووی
        </button>
        {SUBJECTS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setFilterSubject(s.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
              filterSubject === s.id
                ? `bg-gradient-to-l ${s.gradientClass} text-white`
                : 'bg-white dark:bg-[#162131] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/60'
            }`}
          >
            {s.shortName}
          </button>
        ))}
      </div>

      {bookmarkedQuestions.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-10 text-center space-y-2">
          <Bookmark className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            هیچ پرسیارێکی پاشەکەوتکراو لەم بابەتەدا نییە.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarkedQuestions.map((q) => {
            const sub = SUBJECT_MAP[q.subjectId];
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 space-y-2.5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {sub.name}
                    </span>{' '}
                    · {formatQuestionMeta(q.year, q.round)}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(q.id)}
                    aria-label="لابردن لە پاشەکەوت"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div
                  dir={q.dir === 'ltr' ? 'ltr' : 'rtl'}
                  className={`text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed ${
                    q.dir === 'ltr' ? 'text-left' : 'text-right'
                  }`}
                >
                  <MathText text={q.prompt} />
                </div>

                <div className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 font-semibold pt-1 border-t border-slate-100 dark:border-slate-800">
                  وەڵامی ڕاست: <MathText text={q.choices[q.correctIndex]} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
