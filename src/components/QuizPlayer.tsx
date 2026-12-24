import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Lightbulb,
  RotateCcw,
  Trophy,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { SUBJECT_MAP } from '../data/curriculum';
import type { Question, QuizConfig, QuizResult } from '../types/app';
import { formatTimer, gradeQuiz } from '../utils/quizLogic';
import { formatQuestionMeta, toKurdishDigits } from '../utils/storage';
import { MathText } from './MathText';

function resolveAssetUrl(url: string): string {
  if (/^(https?:|data:|blob:|\/\/)/i.test(url)) {
    return url;
  }
  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${url.replace(/^(\.\/|\/)+/, '')}`;
}

interface QuizPlayerProps {
  config: QuizConfig;
  questions: Question[];
  bookmarks: string[];
  instantFeedback: boolean;
  onToggleBookmark: (questionId: string) => void;
  onRecordAnswer: (questionId: string, selectedIndex: number, correct: boolean) => void;
  onCompleteQuiz: (result: QuizResult) => void;
  onExit: () => void;
}

const CHOICE_LETTERS_RTL = ['أ', 'ب', 'ج', 'د'];
const CHOICE_LETTERS_LTR = ['A', 'B', 'C', 'D'];

export function QuizPlayer({
  config,
  questions,
  bookmarks,
  instantFeedback,
  onToggleBookmark,
  onRecordAnswer,
  onCompleteQuiz,
  onExit,
}: QuizPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    config.mode === 'exam' && config.timeLimitSeconds ? config.timeLimitSeconds : null
  );
  const recordedResultRef = useRef(false);

  const currentQuestion = questions[currentIndex];
  const isLtr = currentQuestion?.dir === 'ltr';
  const isBookmarked = currentQuestion ? bookmarks.includes(currentQuestion.id) : false;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const subject = currentQuestion ? SUBJECT_MAP[currentQuestion.subjectId] : undefined;
  const chapterTitle = useMemo(() => {
    if (!currentQuestion || !subject) return '';
    return subject.chapters.find((c) => c.id === currentQuestion.chapterId)?.title ?? '';
  }, [currentQuestion, subject]);

  const sectionTitle = useMemo(() => {
    if (!currentQuestion || !subject) return '';
    for (const ch of subject.chapters) {
      if (ch.id === currentQuestion.chapterId) {
        return ch.sections.find((s) => s.id === currentQuestion.sectionId)?.title ?? '';
      }
    }
    return '';
  }, [currentQuestion, subject]);

  const graded = useMemo(() => gradeQuiz(questions, answers), [questions, answers]);

  // Timer effect
  useEffect(() => {
    if (submitted) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [submitted]);

  // Auto-submit on timer expire
  useEffect(() => {
    if (remainingSeconds === 0 && !submitted) {
      handleSubmit();
    }
  }, [remainingSeconds, submitted]);

  const handleSelectChoice = (choiceIdx: number) => {
    if (!currentQuestion || submitted) return;
    if (config.mode === 'practice' && instantFeedback && answers[currentQuestion.id] !== undefined) {
      return;
    }

    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: choiceIdx }));
    const isCorrect = choiceIdx === currentQuestion.correctIndex;
    onRecordAnswer(currentQuestion.id, choiceIdx, isCorrect);

    if (config.mode === 'practice' && instantFeedback) {
      setShowSolution(true);
    }
  };

  const handleSubmit = () => {
    if (recordedResultRef.current) return;
    recordedResultRef.current = true;
    setSubmitted(true);
    const result: QuizResult = {
      id: `res-${Date.now()}`,
      title: config.title,
      subjectId: config.subjectId,
      chapterId: config.chapterId,
      sectionId: config.sectionId,
      mode: config.mode,
      totalQuestions: graded.totalQuestions,
      correctCount: graded.correctCount,
      scorePercent: graded.scorePercent,
      durationSeconds: elapsedSeconds,
      completedAt: new Date().toISOString(),
      answers,
      questionIds: questions.map((q) => q.id),
    };
    onCompleteQuiz(result);
  };

  const handleRestart = () => {
    recordedResultRef.current = false;
    setCurrentIndex(0);
    setAnswers({});
    setSubmitted(false);
    setShowSolution(false);
    setElapsedSeconds(0);
    setRemainingSeconds(
      config.mode === 'exam' && config.timeLimitSeconds ? config.timeLimitSeconds : null
    );
  };

  if (questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <p className="text-base text-slate-600 dark:text-slate-300">
          هیچ پرسیارێک لەم بەشەدا نەدۆزرایەوە.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
        >
          گەڕانەوە
        </button>
      </div>
    );
  }

  // RESULTS VIEW
  if (submitted) {
    const passed = graded.scorePercent >= 50;
    return (
      <div className="max-w-3xl mx-auto space-y-5 pb-12">
        <div className="rounded-3xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 shadow-lg p-6 sm:p-8 text-center space-y-4">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
              passed
                ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'
                : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'
            }`}
          >
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {passed ? 'دەستخۆش! ئەنجامێکی باشە' : 'هەوڵ بدە، دڵنیابە سەردەکەویت!'}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{config.title}</p>
          </div>

          <div className="text-5xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums py-1">
            {toKurdishDigits(graded.scorePercent)}٪
          </div>

          <div className="grid grid-cols-3 gap-3 pt-2 max-w-md mx-auto">
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 p-3">
              <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {toKurdishDigits(graded.correctCount)}
              </div>
              <div className="text-xs text-emerald-800/80 dark:text-emerald-300/80">دروست</div>
            </div>
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 p-3">
              <div className="text-xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                {toKurdishDigits(graded.wrongCount)}
              </div>
              <div className="text-xs text-rose-800/80 dark:text-rose-300/80">هەڵە</div>
            </div>
            <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3">
              <div className="text-xl font-bold text-slate-700 dark:text-slate-200 tabular-nums" dir="ltr">
                {formatTimer(elapsedSeconds)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">کات</div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-3">
            <button
              type="button"
              onClick={handleRestart}
              className="h-11 px-5 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white font-semibold text-sm flex items-center gap-2 hover:brightness-110 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>دووبارەکردنەوە</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="h-11 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              گەڕانەوە بۆ بەشەکان
            </button>
          </div>
        </div>

        {/* Full Answer Review */}
        <div className="space-y-3">
          <h3 className="font-bold text-base text-slate-900 dark:text-white px-1">
            پێداچوونەوە و شیکاری هەموو پرسیارەکان
          </h3>
          {questions.map((q, idx) => {
            const chosen = answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            const letters = q.dir === 'ltr' ? CHOICE_LETTERS_LTR : CHOICE_LETTERS_RTL;
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    پرسیاری {toKurdishDigits(idx + 1)} · {formatQuestionMeta(q.year, q.round)}
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isCorrect
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        دروست
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        {chosen === undefined ? 'وەڵام نەدراوەتەوە' : 'هەڵە'}
                      </>
                    )}
                  </span>
                </div>

                <div
                  dir={q.dir === 'ltr' ? 'ltr' : 'rtl'}
                  className={`text-sm sm:text-base font-medium text-slate-900 dark:text-white leading-relaxed ${
                    q.dir === 'ltr' ? 'text-left' : 'text-right'
                  }`}
                >
                  <MathText text={q.prompt} />
                </div>

                {q.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setZoomedImage(q.imageUrl ? resolveAssetUrl(q.imageUrl) : null)}
                    className="rounded-xl bg-white border border-slate-200 p-2 inline-block hover:ring-2 hover:ring-indigo-400 transition"
                    aria-label="گەورەکردنی وێنەی پرسیار"
                  >
                    <img
                      src={resolveAssetUrl(q.imageUrl)}
                      alt={`وێنەی پرسیاری ${idx + 1}`}
                      className="max-h-52 w-auto object-contain rounded-lg mx-auto"
                    />
                  </button>
                )}

                <div className="text-xs sm:text-sm space-y-1">
                  <div className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    وەڵامی ڕاست ({letters[q.correctIndex]}):{' '}
                    <MathText text={q.choices[q.correctIndex]} />
                  </div>
                  {chosen !== undefined && chosen !== q.correctIndex && (
                    <div className="text-rose-600 dark:text-rose-400">
                      وەڵامەکەت ({letters[chosen]}): <MathText text={q.choices[chosen]} />
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] p-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-200/60 dark:border-slate-800">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 ml-1">شیکار:</span>
                  <MathText text={q.explanation} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ACTIVE QUIZ PLAYER
  const letters = isLtr ? CHOICE_LETTERS_LTR : CHOICE_LETTERS_RTL;
  const revealFeedback =
    config.mode === 'practice' && instantFeedback && currentAnswer !== undefined;

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-10">
      {/* Top quiz bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onExit}
          className="h-10 px-3 rounded-xl flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
        >
          <ArrowRight className="w-4 h-4" />
          <span>دەرچوون</span>
        </button>

        <div className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          {toKurdishDigits(currentIndex + 1)} / {toKurdishDigits(questions.length)}
        </div>

        <div className="flex items-center gap-2">
          <div
            dir="ltr"
            className={`h-9 px-3 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-mono font-semibold tabular-nums ${
              remainingSeconds !== null && remainingSeconds < 60
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300'
                : 'bg-white dark:bg-[#162131] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/60'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimer(remainingSeconds ?? elapsedSeconds)}</span>
          </div>

          <button
            type="button"
            onClick={() => onToggleBookmark(currentQuestion.id)}
            aria-label={isBookmarked ? 'لابردن لە پاشەکەوت' : 'پاشەکەوتکردنی پرسیار'}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition ${
              isBookmarked
                ? 'bg-amber-50 border-amber-300 text-amber-600 dark:bg-amber-500/20 dark:border-amber-500/40 dark:text-amber-300'
                : 'bg-white dark:bg-[#162131] border-slate-200/80 dark:border-slate-700/60 text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Progress strip */}
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 bg-gradient-to-l ${
            subject?.gradientClass ?? 'from-[#6C4AD6] to-[#4A32A8]'
          }`}
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="rounded-3xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 shadow-sm p-5 sm:p-7 space-y-5">
        {/* Quiet unboxed metadata line */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {subject?.name}
            </span>
            <span>·</span>
            <span className="tabular-nums">{formatQuestionMeta(currentQuestion.year, currentQuestion.round)}</span>
            <span>·</span>
            <span>{currentQuestion.difficulty}</span>
          </div>
          {sectionTitle && (
            <span className="truncate max-w-full sm:max-w-[260px]" title={chapterTitle}>
              {sectionTitle}
            </span>
          )}
        </div>

        {/* Question Prompt with Official KaTeX Fractions */}
        <div
          dir={isLtr ? 'ltr' : 'rtl'}
          className={`text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-loose ${
            isLtr ? 'text-left' : 'text-right'
          }`}
        >
          <MathText text={currentQuestion.prompt} />
        </div>

        {/* Real PDF Diagram / Figure (white surface keeps dark-mode diagrams crisp & legible) */}
        {currentQuestion.imageUrl && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() =>
                setZoomedImage(
                  currentQuestion.imageUrl ? resolveAssetUrl(currentQuestion.imageUrl) : null
                )
              }
              className="group relative rounded-2xl bg-white border border-slate-200 p-2.5 sm:p-3 shadow-sm hover:ring-2 hover:ring-indigo-400 transition max-w-full"
              aria-label="گەورەکردنی وێنە"
            >
              <img
                src={resolveAssetUrl(currentQuestion.imageUrl)}
                alt="وێنەی ڕوونکردنەوەی پرسیار"
                className="max-h-[280px] sm:max-h-[320px] w-auto object-contain rounded-lg mx-auto"
              />
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 mt-1.5 opacity-80 group-hover:opacity-100">
                <ZoomIn className="w-3.5 h-3.5" />
                کلیک بکە بۆ گەورەکردنی وێنەکە
              </span>
            </button>
          </div>
        )}

        {/* Choices */}
        <div className="grid grid-cols-1 gap-2.5">
          {currentQuestion.choices.map((choice, idx) => {
            const isSelected = currentAnswer === idx;
            const isCorrectChoice = idx === currentQuestion.correctIndex;

            let stateClass =
              'border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#101A28]/70 text-slate-900 dark:text-slate-100 hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-indigo-500/10';

            if (revealFeedback) {
              if (isCorrectChoice) {
                stateClass =
                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-950 dark:text-emerald-100';
              } else if (isSelected && !isCorrectChoice) {
                stateClass =
                  'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-950 dark:text-rose-100';
              } else {
                stateClass =
                  'border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-[#101A28]/40 text-slate-500 dark:text-slate-400 opacity-80';
              }
            } else if (isSelected) {
              stateClass =
                'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-950 dark:text-indigo-100 ring-1 ring-indigo-500/30';
            }

            return (
              <button
                key={idx}
                type="button"
                dir={isLtr ? 'ltr' : 'rtl'}
                onClick={() => handleSelectChoice(idx)}
                className={`w-full min-h-[54px] px-4 py-3 rounded-2xl border-2 transition flex items-center justify-between gap-3 ${
                  isLtr ? 'text-left' : 'text-right'
                } ${stateClass}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      revealFeedback && isCorrectChoice
                        ? 'bg-emerald-500 text-white'
                        : revealFeedback && isSelected && !isCorrectChoice
                        ? 'bg-rose-500 text-white'
                        : isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-[#1E2C40] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {letters[idx]}
                  </span>
                  <span className="text-base sm:text-[1.08rem] font-medium leading-relaxed">
                    <MathText text={choice} />
                  </span>
                </div>

                {revealFeedback && isCorrectChoice && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
                {revealFeedback && isSelected && !isCorrectChoice && (
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Solution toggle / auto-explanation */}
        {(revealFeedback || (config.mode === 'practice' && showSolution)) && (
          <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200/70 dark:border-indigo-500/25 p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-bold text-indigo-800 dark:text-indigo-300">
              <Lightbulb className="w-4 h-4" />
              <span>شیکاری زانستی</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
              <MathText text={currentQuestion.explanation} />
            </p>
          </div>
        )}

        {config.mode === 'practice' && !revealFeedback && (
          <button
            type="button"
            onClick={() => setShowSolution((prev) => !prev)}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1.5"
          >
            <Lightbulb className="w-4 h-4" />
            <span>{showSolution ? 'شاردنەوەی شیکار' : 'پیشاندانی ڕێنمایی و شیکار'}</span>
          </button>
        )}
      </div>

      {/* Question Navigator dots (sliding window if >25 questions) */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {(() => {
          const windowSize = 20;
          const total = questions.length;
          const useWindow = total > 25;
          const start = useWindow
            ? Math.max(0, Math.min(total - windowSize, currentIndex - Math.floor(windowSize / 2)))
            : 0;
          const end = useWindow ? Math.min(total, start + windowSize) : total;
          return (
            <>
              {questions.slice(start, end).map((q, offset) => {
                const idx = start + offset;
                const ans = answers[q.id];
                const active = idx === currentIndex;
                const statusClass =
                  ans === undefined
                    ? 'bg-white dark:bg-[#162131] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    : config.mode === 'practice' && instantFeedback
                    ? ans === q.correctIndex
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : 'bg-rose-500 text-white border-rose-500'
                    : 'bg-indigo-600 text-white border-indigo-600';
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowSolution(false);
                    }}
                    aria-label={`پرسیاری ${idx + 1}`}
                    className={`w-8 h-8 rounded-lg border text-xs font-semibold tabular-nums transition ${statusClass} ${
                      active ? 'ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-[#0D1520]' : ''
                    }`}
                  >
                    {toKurdishDigits(idx + 1)}
                  </button>
                );
              })}
              {useWindow && (
                <select
                  aria-label="بازدان بۆ پرسیار"
                  value={currentIndex}
                  onChange={(e) => {
                    setCurrentIndex(Number(e.target.value));
                    setShowSolution(false);
                  }}
                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#162131] text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums"
                >
                  {questions.map((_, idx) => (
                    <option key={idx} value={idx}>
                      #{toKurdishDigits(idx + 1)}
                    </option>
                  ))}
                </select>
              )}
            </>
          );
        })()}
      </div>

      {/* Prev / Next / Submit */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => {
            setCurrentIndex((i) => Math.max(0, i - 1));
            setShowSolution(false);
          }}
          className="h-12 px-5 rounded-xl bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <ArrowRight className="w-4 h-4" />
          <span>پێشوو</span>
        </button>

        {currentIndex < questions.length - 1 ? (
          <button
            type="button"
            onClick={() => {
              setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
              setShowSolution(false);
            }}
            className="flex-1 h-12 px-5 rounded-xl bg-gradient-to-l from-[#6C4AD6] to-[#4A32A8] text-white text-sm font-semibold flex items-center justify-center gap-1.5 hover:brightness-110 transition"
          >
            <span>پرسیاری داهاتوو</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="flex-1 h-12 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>کۆتایی و بینینی ئەنجام</span>
          </button>
        )}
      </div>

      {/* Fullscreen Diagram Zoom Modal */}
      {zoomedImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomedImage(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="داخستنی وێنە"
            className="fixed top-4 left-4 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
          >
            <X className="w-6 h-6" />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            className="rounded-2xl bg-white p-3 sm:p-4 max-w-[95vw] max-h-[88vh] shadow-2xl overflow-auto"
          >
            <img
              src={zoomedImage}
              alt="وێنەی گەورەکراو"
              className="max-w-full max-h-[80vh] w-auto h-auto object-contain mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
