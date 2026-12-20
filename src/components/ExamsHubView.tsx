import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, FileCheck2, Filter, History, ShieldCheck } from 'lucide-react';
import { APP_INFO, AVAILABLE_YEARS, EXCLUDED_TOPICS, SUBJECTS } from '../data/curriculum';
import type { ExamRound, Question, QuizResult, SubjectId } from '../types/app';
import { calculateAverageScore, filterQuestions, pickQuizSessionQuestions } from '../utils/quizLogic';
import { toKurdishDigits } from '../utils/storage';

interface ExamsHubViewProps {
  questions: Question[];
  quizHistory: QuizResult[];
  lockedSubjects: SubjectId[];
  initialTab?: 'builder' | 'history' | 'excluded';
  onStartCustomQuiz: (params: {
    title: string;
    subtitle: string;
    subjectId?: SubjectId;
    year?: number;
    round?: ExamRound;
    mode: 'practice' | 'exam';
    questions: Question[];
  }) => void;
}

const ROUNDS: Array<ExamRound | 'all'> = ['all', 'خولی ١', 'خولی ٢', 'تەواوکەری خولی ٢', 'بەرایی', 'بانکی بیرکاری'];

export function ExamsHubView({
  questions,
  quizHistory,
  lockedSubjects,
  initialTab = 'builder',
  onStartCustomQuiz,
}: ExamsHubViewProps) {
  const lockedSet = useMemo(() => new Set(lockedSubjects), [lockedSubjects]);
  const [subTab, setSubTab] = useState<'builder' | 'history' | 'excluded'>(initialTab);
  const [selectedSubject, setSelectedSubject] = useState<SubjectId | 'all'>('all');
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedRound, setSelectedRound] = useState<ExamRound | 'all'>('all');
  const [questionCount, setQuestionCount] = useState<number>(20);
  const [mode, setMode] = useState<'practice' | 'exam'>('exam');

  const matchedQuestions = useMemo(
    () =>
      filterQuestions(
        questions,
        SUBJECTS,
        {
          subjectId: selectedSubject === 'all' ? undefined : selectedSubject,
          year: selectedYear === 'all' ? undefined : selectedYear,
          round: selectedRound === 'all' ? undefined : selectedRound,
        },
        EXCLUDED_TOPICS
      ),
    [questions, selectedSubject, selectedYear, selectedRound]
  );

  const avgScore = useMemo(() => calculateAverageScore(quizHistory), [quizHistory]);

  return (
    <div className="space-y-5 pb-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          تاقیکردنەوە وزارییەکان
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          دروستکردنی کویز بەپێی بابەت، ساڵ ({APP_INFO.examRange}) و خول — بەبێ بابەتە تەرککراوەکان
        </p>
      </div>

      {/* Sub-navigation segmented tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-[#162131] border border-slate-200/60 dark:border-slate-700/60">
        {(
          [
            { id: 'builder', label: 'دروستکردن' },
            { id: 'history', label: `مێژوو (${toKurdishDigits(quizHistory.length)})` },
            { id: 'excluded', label: 'تەرککراوەکان' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`py-2.5 px-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#233247] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Custom Exam Builder */}
      {subTab === 'builder' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <Filter className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>دیاریکردنی تایبەتمەندییەکان</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="exam-subject" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  بابەت
                </label>
                <select
                  id="exam-subject"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value as SubjectId | 'all')}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">هەموو بابەتە کراوەکان</option>
                  {SUBJECTS.map((s) => {
                    const isLocked = lockedSet.has(s.id);
                    return (
                      <option key={s.id} value={s.id} disabled={isLocked}>
                        {s.name}{isLocked ? ' (بەم زوانە)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label htmlFor="exam-year" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  ساڵی وزاری
                </label>
                <select
                  id="exam-year"
                  value={selectedYear}
                  onChange={(e) =>
                    setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="all">هەموو ساڵەکان (٢٠١٣ - ٢٠٢٦)</option>
                  {AVAILABLE_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {toKurdishDigits(y)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="exam-round" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  خول
                </label>
                <select
                  id="exam-round"
                  value={selectedRound}
                  onChange={(e) => setSelectedRound(e.target.value as ExamRound | 'all')}
                  className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {ROUNDS.map((r) => (
                    <option key={r} value={r}>
                      {r === 'all' ? 'هەموو خولەکان' : r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Mode selector */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={`p-3 rounded-xl border-2 text-right transition ${
                  mode === 'exam'
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  تاقیکردنەوەی کاتدیاریکراو
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  وەڵامەکان لە کۆتاییدا پیشان دەدرێن
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`p-3 rounded-xl border-2 text-right transition ${
                  mode === 'practice'
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  ڕاهێنان و فێربوون
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  شیکاری ڕاستەوخۆ دوای هەر وەڵامێک
                </div>
              </button>
            </div>

            {/* Question Count Selector */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ژمارەی پرسیارەکان لەم تاقیکردنەوەیەدا
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[10, 20, 30, 50].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`h-10 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition ${
                      questionCount === cnt
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {toKurdishDigits(cnt)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                پرسیاری بەردەست:{' '}
                <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                  {toKurdishDigits(matchedQuestions.length)}
                </span>
                <span className="text-xs text-slate-400 mr-1.5">
                  ({toKurdishDigits(Math.min(questionCount, matchedQuestions.length))} پرسیار هەڵدەبژێردرێت)
                </span>
              </div>

              <button
                type="button"
                disabled={matchedQuestions.length === 0}
                onClick={() => {
                  const chosen = pickQuizSessionQuestions(matchedQuestions, questionCount, {});
                  onStartCustomQuiz({
                    title:
                      selectedSubject === 'all'
                        ? 'تاقیکردنەوەی گشتی وزاری'
                        : `تاقیکردنەوەی ${SUBJECTS.find((s) => s.id === selectedSubject)?.name ?? ''}`,
                    subtitle: `${selectedYear === 'all' ? '٢٠١٣ - ٢٠٢٦' : toKurdishDigits(selectedYear)} · ${
                      selectedRound === 'all' ? 'هەموو خولەکان' : selectedRound
                    }`,
                    subjectId: selectedSubject === 'all' ? undefined : selectedSubject,
                    year: selectedYear === 'all' ? undefined : selectedYear,
                    round: selectedRound === 'all' ? undefined : selectedRound,
                    mode,
                    questions: chosen,
                  });
                }}
                className="h-11 px-6 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white font-semibold text-sm flex items-center gap-2 hover:brightness-110 disabled:opacity-40 transition"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>دەستپێکردنی تاقیکردنەوە</span>
              </button>
            </div>
          </div>

          {/* Quick Year Shortcuts */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>دەستپێکردنی خێرا بەپێی ساڵ</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019].map((yr) => {
                const yrQs = questions.filter((q) => q.year === yr);
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={yrQs.length === 0}
                    onClick={() =>
                      onStartCustomQuiz({
                        title: `ئەسیلە وزارییەکانی ساڵی ${toKurdishDigits(yr)}`,
                        subtitle: 'هەموو بابەتەکان (بەبێ تەرککراوەکان)',
                        year: yr,
                        mode: 'practice',
                        questions: pickQuizSessionQuestions(yrQs, 30, {}, Date.now() % Math.max(1, yrQs.length)),
                      })
                    }
                    className="rounded-xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-3 text-right hover:border-indigo-400 disabled:opacity-40 transition"
                  >
                    <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {toKurdishDigits(yr)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {toKurdishDigits(yrQs.length)} پرسیار
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: History */}
      {subTab === 'history' && (
        <div className="space-y-3">
          {quizHistory.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 flex items-center justify-between">
              <div className="text-sm font-medium text-slate-600 dark:text-slate-300">
                تێکڕای نمرەی تاقیکردنەوەکانت
              </div>
              <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {toKurdishDigits(avgScore)}٪
              </div>
            </div>
          )}

          {quizHistory.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-8 text-center space-y-2">
              <History className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                هێشتا هیچ تاقیکردنەوەیەکت تەواو نەکردووە.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {quizHistory.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {toKurdishDigits(item.correctCount)} / {toKurdishDigits(item.totalQuestions)} دروست ·{' '}
                      {item.mode === 'exam' ? 'تاقیکردنەوە' : 'ڕاهێنان'}
                    </div>
                  </div>
                  <div
                    className={`text-lg font-extrabold tabular-nums ${
                      item.scorePercent >= 50
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {toKurdishDigits(item.scorePercent)}٪
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Official 2025-2026 Excluded Syllabus Table */}
      {subTab === 'excluded' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
              ئەم خشتەیە بە تەواوی لەسەر بنەمای لیستی فەرمی بابەتە داوانەکراوەکانی ساڵی خوێندنی{' '}
              <strong>{APP_INFO.academicYear}</strong> (خولی یەکەم و دووەم) ڕێکخراوە. هیچ پرسیارێک لەم
              بابەتانە لەناو کویز و تاقیکردنەوەکاندا نەهێڵراوەتەوە.
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {EXCLUDED_TOPICS.map((topic) => (
              <div key={topic.id} className="p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {topic.subjectName} · {topic.sectionLabel}
                  </div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {topic.topicTitle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {topic.pages}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                  لادراوە
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
