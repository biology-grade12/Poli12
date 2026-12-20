import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  HelpCircle,
  Lock,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { AVAILABLE_YEARS, EXCLUDED_TOPICS, SUBJECTS } from '../data/curriculum';
import { FORMULAS } from '../data/formulas';
import type { FormulaItem, Question, Subject } from '../types/app';
import { calculateSubsetProgress } from '../utils/quizLogic';
import { toKurdishDigits } from '../utils/storage';
import { ChapterIcon, SubjectArtwork } from './SubjectIcons';
import { MathFormula, MathText } from './MathText';

interface SubjectDetailViewProps {
  subject: Subject;
  allQuestions: Question[];
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean }>;
  lockedSubjects: Subject['id'][];
  initialExpandedChapterId?: string;
  onBack: () => void;
  onStartChapterQuiz: (chapterId: string) => void;
  onStartSectionQuiz: (chapterId: string, sectionId: string) => void;
  onStartSubjectExam: () => void;
  onStartYearExam: (year: number) => void;
  onOpenBookmarks: () => void;
  onSwitchSubject: (subjectId: Subject['id']) => void;
  onLockedSubjectClick: (subjectName: string) => void;
}

type DetailTab = 'chapters' | 'exams' | 'formulas';

export function SubjectDetailView({
  subject,
  allQuestions,
  answeredQuestions,
  lockedSubjects,
  initialExpandedChapterId,
  onBack,
  onStartChapterQuiz,
  onStartSectionQuiz,
  onStartSubjectExam,
  onStartYearExam,
  onOpenBookmarks,
  onSwitchSubject,
  onLockedSubjectClick,
}: SubjectDetailViewProps) {
  const lockedSet = useMemo(() => new Set(lockedSubjects), [lockedSubjects]);
  const [activeTab, setActiveTab] = useState<DetailTab>('chapters');
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(
    initialExpandedChapterId ?? subject.chapters[0]?.id ?? null
  );
  const [showOnlyUnfinished, setShowOnlyUnfinished] = useState(false);

  const subjectQuestions = useMemo(
    () => allQuestions.filter((q) => q.subjectId === subject.id),
    [allQuestions, subject.id]
  );

  const subjectProgress = useMemo(
    () => calculateSubsetProgress(subjectQuestions, answeredQuestions),
    [subjectQuestions, answeredQuestions]
  );

  const subjectFormulas = useMemo<FormulaItem[]>(
    () => FORMULAS.filter((f) => f.subjectId === subject.id),
    [subject.id]
  );

  const excludedForSubject = useMemo(
    () => EXCLUDED_TOPICS.filter((ex) => ex.subjectId === subject.id),
    [subject.id]
  );

  const yearsWithQuestions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const q of subjectQuestions) {
      if (q.year > 0) {
        counts.set(q.year, (counts.get(q.year) ?? 0) + 1);
      }
    }
    return AVAILABLE_YEARS.filter((y) => counts.has(y)).map((year) => ({
      year,
      count: counts.get(year) ?? 0,
    }));
  }, [subjectQuestions]);

  const displayedChapters = useMemo(() => {
    if (!showOnlyUnfinished) return subject.chapters;
    return subject.chapters.filter((ch) => {
      const chQs = subjectQuestions.filter((q) => q.chapterId === ch.id);
      const prog = calculateSubsetProgress(chQs, answeredQuestions);
      return prog.percent < 100;
    });
  }, [subject.chapters, subjectQuestions, answeredQuestions, showOnlyUnfinished]);

  return (
    <div className="space-y-4 pb-24">
      {/* Header matching Chapter detail mockups */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 transition shrink-0"
            aria-label="گەڕانەوە"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              بەشەکانی {subject.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              پۆلی ١٢ی زانستی · پرسیارە وزارییەکان (٢٠١٣ - ٢٠٢٦)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenBookmarks}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 transition"
            aria-label="پرسیارە پاشەکەوتکراوەکان"
          >
            <Bookmark className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowOnlyUnfinished((prev) => !prev)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition ${
              showOnlyUnfinished
                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800/80'
            }`}
            aria-label="فلتەرکردنی بەشە تەواونەکراوەکان"
            title="تەنها بەشە تەواونەکراوەکان پیشان بدە"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Quick horizontal subject switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SUBJECTS.map((s) => {
          const isLocked = lockedSet.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                if (isLocked) {
                  onLockedSubjectClick(s.name);
                  return;
                }
                onSwitchSubject(s.id);
                setExpandedChapterId(s.chapters[0]?.id ?? null);
                setActiveTab('chapters');
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                s.id === subject.id
                  ? `bg-gradient-to-l ${s.gradientClass} text-white shadow-sm`
                  : isLocked
                  ? 'bg-slate-100 dark:bg-[#101A28] text-slate-400 dark:text-slate-500 border border-slate-200/70 dark:border-slate-800'
                  : 'bg-white dark:bg-[#162131] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/60 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isLocked && <Lock className="w-3 h-3" />}
              <span>{s.shortName}</span>
              {isLocked && <span className="text-[10px]">(بەم زوانە)</span>}
            </button>
          );
        })}
      </div>

      {/* Hero gradient subject banner */}
      <div
        className={`rounded-2xl bg-gradient-to-br ${subject.gradientClass} text-white p-5 shadow-lg space-y-4`}
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl sm:text-2xl font-extrabold">
              {subject.name} - پۆلی ١٢
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-1 tabular-nums">
              {toKurdishDigits(subject.chapters.length)} بەش چالاک · {toKurdishDigits(subjectQuestions.length)} پرسیاری وزاری
              {excludedForSubject.length > 0 && (
                <span> · {toKurdishDigits(excludedForSubject.length)} تەرککراو لادراون</span>
              )}
            </p>
          </div>
          <SubjectArtwork id={subject.id} className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
            <span>ڕێژەی خوێندن</span>
            <span className="tabular-nums">{toKurdishDigits(subjectProgress.percent)}٪ تەواو بووە</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, subjectProgress.percent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Segmented tabs matching screenshot */}
      <div
        className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/75 dark:bg-[#162131] border border-slate-200/60 dark:border-slate-700/60"
        role="tablist"
        aria-label="بەشەکانی بابەت"
      >
        {(
          [
            { id: 'chapters', label: 'بەشەکان' },
            { id: 'exams', label: 'تاقیکردنەوەکان' },
            { id: 'formulas', label: 'فۆرمولەکان' },
          ] as Array<{ id: DetailTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
              activeTab === tab.id
                ? 'bg-white dark:bg-[#233247] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Chapters & Sections (بەند و کەرتەکان) */}
      {activeTab === 'chapters' && (
        <div className="space-y-3">
          {displayedChapters.map((chapter) => {
            const chapterQs = subjectQuestions.filter((q) => q.chapterId === chapter.id);
            const prog = calculateSubsetProgress(chapterQs, answeredQuestions);
            const isExpanded = expandedChapterId === chapter.id;

            return (
              <div
                key={chapter.id}
                className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 shadow-sm overflow-hidden transition"
              >
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <ChapterIcon symbol={chapter.iconSymbol} className={subject.iconBgClass} />
                      <div className="min-w-0">
                        {chapter.unitLabel && (
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                            {chapter.unitLabel}
                          </div>
                        )}
                        <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base leading-snug">
                          {chapter.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {toKurdishDigits(chapter.sections.length)} کەرت · {toKurdishDigits(chapterQs.length)} پرسیاری وزاری
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                      aria-expanded={isExpanded}
                      aria-label={`کردنەوەی کەرتەکانی ${chapter.title}`}
                    >
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                  </div>

                  {/* Progress bar + action button row matching mockup */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex-1 min-w-[140px] space-y-1.5">
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            prog.percent >= 100
                              ? 'bg-emerald-500'
                              : `bg-gradient-to-l ${subject.gradientClass}`
                          }`}
                          style={{ width: `${Math.min(100, prog.percent)}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        {prog.percent >= 100 ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            ١٠٠٪ تەواوکراوە
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                            {toKurdishDigits(prog.percent)}٪ شیکارکراوە ({toKurdishDigits(prog.answered)}/{toKurdishDigits(prog.total)})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedChapterId(isExpanded ? null : chapter.id)}
                        className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition whitespace-nowrap"
                      >
                        کەرتەکان
                      </button>
                      <button
                        type="button"
                        disabled={chapterQs.length === 0}
                        onClick={() => onStartChapterQuiz(chapter.id)}
                        className={`h-9 px-3.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-l ${subject.gradientClass} flex items-center gap-1.5 hover:brightness-110 disabled:opacity-40 transition whitespace-nowrap`}
                      >
                        {prog.answered > 0 ? <HelpCircle className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{prog.answered > 0 ? 'پرسیارەکان' : 'دەستپێکردن'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Section-by-Section (کەرتەکان) list */}
                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-[#101A28]/70 divide-y divide-slate-200/60 dark:divide-slate-800">
                    {chapter.sections.map((section) => {
                      const secQs = chapterQs.filter((q) => q.sectionId === section.id);
                      const secProg = calculateSubsetProgress(secQs, answeredQuestions);
                      return (
                        <div
                          key={section.id}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 flex items-baseline gap-2">
                              <span dir="ltr" className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">
                                {section.code}
                              </span>
                              <span>{section.title}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                              {secQs.length > 0
                                ? `${toKurdishDigits(secQs.length)} پرسیار · ${toKurdishDigits(secProg.percent)}٪ شیکارکراوە`
                                : 'لە بەشی تاقیکردنەوەی بەندەکە بەردەستە'}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={secQs.length === 0}
                            onClick={() => onStartSectionQuiz(chapter.id, section.id)}
                            className="h-8 px-3 rounded-lg bg-white dark:bg-[#1B283B] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-indigo-400 disabled:opacity-40 transition whitespace-nowrap shrink-0"
                          >
                            کویز
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* Transparent note showing excluded chapters omitted from this subject */}
          {excludedForSubject.length > 0 && (
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/20 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <div className="font-bold">تەرککراوەکانی {subject.name} (لادراون لە ئەسیلەکان):</div>
              {excludedForSubject.map((ex) => (
                <div key={ex.id}>
                  • {ex.sectionLabel}: {ex.topicTitle} ({ex.pages})
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Ministerial Exams by Year */}
      {activeTab === 'exams' && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={onStartSubjectExam}
            className={`w-full rounded-2xl bg-gradient-to-l ${subject.gradientClass} text-white p-4 flex items-center justify-between gap-3 shadow-md hover:brightness-110 transition text-right`}
          >
            <div>
              <div className="font-bold text-base">تاقیکردنەوەی گشتی وزاری ({subject.name})</div>
              <div className="text-xs text-white/85 mt-0.5 tabular-nums">
                ٤٠ پرسیاری هەڵبژێردراو لە کۆی {toKurdishDigits(subjectQuestions.length)} پرسیار بە کاتی دیاریکراو
              </div>
            </div>
            <FileCheck2 className="w-6 h-6 shrink-0" />
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {yearsWithQuestions.map(({ year, count }) => (
              <button
                key={year}
                type="button"
                onClick={() => onStartYearExam(year)}
                className="rounded-xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 flex items-center justify-between gap-3 hover:border-indigo-400 transition text-right"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm sm:text-base tabular-nums">
                    ئەسیلەی ساڵی {toKurdishDigits(year)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {toKurdishDigits(count)} پرسیار لەم بابەتەدا
                  </div>
                </div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                  دەستپێکردن
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Formulas & Rules */}
      {activeTab === 'formulas' && (
        <div className="space-y-3">
          {subjectFormulas.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
              هیچ فۆرمولەیەکی تۆمارکراو بۆ ئەم بابەتە نییە.
            </div>
          ) : (
            subjectFormulas.map((formula) => (
              <div
                key={formula.id}
                className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 space-y-2 shadow-sm"
              >
                <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  {formula.title}
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] px-3 py-2.5 border border-slate-200/60 dark:border-slate-800">
                  <MathFormula expression={formula.expression} className="text-base sm:text-lg" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <MathText text={formula.description} />
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Subject General Ministerial Exam CTA — inline on desktop (zero overlap), docked cleanly on mobile */}
      <div className="pt-2 lg:pt-3">
        <button
          type="button"
          onClick={onStartSubjectExam}
          className="w-full h-12 rounded-xl bg-slate-900 dark:bg-gradient-to-l dark:from-[#6C4AD6] dark:to-[#4A32A8] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md hover:brightness-110 active:scale-[0.99] transition"
        >
          <FileCheck2 className="w-4 h-4" />
          <span>تاقیکردنەوەی وزاری گشتی ({subject.shortName})</span>
        </button>
      </div>
    </div>
  );
}
