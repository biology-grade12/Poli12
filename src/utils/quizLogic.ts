import type {
  ExamRound,
  ExcludedTopic,
  Question,
  QuizResult,
  Subject,
  SubjectId,
} from '../types/app';

export interface ActiveQuizFilter {
  subjectId?: SubjectId;
  chapterId?: string;
  sectionId?: string;
  year?: number;
  round?: ExamRound;
  bookmarkedIds?: string[];
  limit?: number;
}

/**
 * Verifies that a question belongs strictly to an active (non-excluded)
 * subject, chapter, and section in the 2025-2026 official syllabus.
 */
export function isQuestionInActiveSyllabus(
  question: Question,
  subjects: Subject[],
  excludedTopics: ExcludedTopic[] = []
): boolean {
  const subject = subjects.find((s) => s.id === question.subjectId);
  if (!subject) return false;

  const chapter = subject.chapters.find((c) => c.id === question.chapterId);
  if (!chapter || chapter.excluded) return false;

  const section = chapter.sections.find((sec) => sec.id === question.sectionId);
  if (!section || section.excluded) return false;

  // Extra safety guard against explicit excluded keywords inside same subject
  const blocked = excludedTopics.some(
    (ex) =>
      ex.subjectId === question.subjectId &&
      (chapter.title.includes(ex.topicTitle) || section.title.includes(ex.topicTitle))
  );

  return !blocked;
}

/**
 * Returns only verified, active-syllabus questions.
 */
export function getActiveQuestions(
  questions: Question[],
  subjects: Subject[],
  excludedTopics: ExcludedTopic[] = []
): Question[] {
  return questions.filter((q) => isQuestionInActiveSyllabus(q, subjects, excludedTopics));
}

/**
 * Filters active questions by subject, chapter, section, year, round, or bookmarks.
 */
export function filterQuestions(
  questions: Question[],
  subjects: Subject[],
  filter: ActiveQuizFilter,
  excludedTopics: ExcludedTopic[] = []
): Question[] {
  let result = getActiveQuestions(questions, subjects, excludedTopics);

  if (filter.subjectId) {
    result = result.filter((q) => q.subjectId === filter.subjectId);
  }
  if (filter.chapterId) {
    result = result.filter((q) => q.chapterId === filter.chapterId);
  }
  if (filter.sectionId) {
    result = result.filter((q) => q.sectionId === filter.sectionId);
  }
  if (filter.year) {
    result = result.filter((q) => q.year === filter.year);
  }
  if (filter.round) {
    result = result.filter((q) => q.round === filter.round);
  }
  if (filter.bookmarkedIds) {
    const bookmarkSet = new Set(filter.bookmarkedIds);
    result = result.filter((q) => bookmarkSet.has(q.id));
  }
  if (filter.limit && filter.limit > 0) {
    result = result.slice(0, filter.limit);
  }

  return result;
}

/**
 * Grades a completed quiz or practice session cleanly.
 */
export function gradeQuiz(
  questions: Question[],
  answers: Record<string, number>
): { totalQuestions: number; correctCount: number; wrongCount: number; unansweredCount: number; scorePercent: number } {
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    return { totalQuestions: 0, correctCount: 0, wrongCount: 0, unansweredCount: 0, scorePercent: 0 };
  }

  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;

  for (const q of questions) {
    const chosen = answers[q.id];
    if (chosen === undefined || chosen === null) {
      unansweredCount += 1;
    } else if (chosen === q.correctIndex) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const scorePercent = Math.round((correctCount / totalQuestions) * 100);
  return { totalQuestions, correctCount, wrongCount, unansweredCount, scorePercent };
}

/**
 * Calculates overall readiness percentage across active questions.
 */
export function calculateReadinessPercent(
  questions: Question[],
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean }>
): number {
  if (questions.length === 0) return 0;
  const correctIds = questions.filter((q) => answeredQuestions[q.id]?.correct).length;
  return Math.round((correctIds / questions.length) * 100);
}

/**
 * Calculates mastery percentage for a specific chapter or subject subset.
 */
export function calculateSubsetProgress(
  subsetQuestions: Question[],
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean }>
): { answered: number; correct: number; total: number; percent: number } {
  const total = subsetQuestions.length;
  if (total === 0) return { answered: 0, correct: 0, total: 0, percent: 0 };

  let answered = 0;
  let correct = 0;
  for (const q of subsetQuestions) {
    const record = answeredQuestions[q.id];
    if (record) {
      answered += 1;
      if (record.correct) correct += 1;
    }
  }
  return {
    answered,
    correct,
    total,
    percent: Math.round((answered / total) * 100),
  };
}

/**
 * Updates daily study streak based on ISO YYYY-MM-DD strings.
 */
export function computeUpdatedStreak(
  currentStreak: number,
  lastStudyDate: string,
  todayDate: string
): { streakDays: number; lastStudyDate: string } {
  if (!lastStudyDate) {
    return { streakDays: Math.max(1, currentStreak), lastStudyDate: todayDate };
  }
  if (lastStudyDate === todayDate) {
    return { streakDays: Math.max(1, currentStreak), lastStudyDate: todayDate };
  }

  const lastMs = Date.parse(`${lastStudyDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayDate}T00:00:00Z`);
  const diffDays = Math.round((todayMs - lastMs) / 86_400_000);

  if (diffDays === 1) {
    return { streakDays: currentStreak + 1, lastStudyDate: todayDate };
  }
  if (diffDays > 1) {
    return { streakDays: 1, lastStudyDate: todayDate };
  }
  return { streakDays: Math.max(1, currentStreak), lastStudyDate };
}

/**
 * Formats seconds into MM:SS countdown string.
 */
export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Searches subjects, chapters, and active questions across Kurdish/Arabic/English/years.
 */
export interface SearchResults {
  subjects: Subject[];
  chapters: Array<{ subject: Subject; chapterId: string; title: string }>;
  questions: Question[];
}

export function searchCatalog(
  rawQuery: string,
  subjects: Subject[],
  questions: Question[],
  excludedTopics: ExcludedTopic[] = []
): SearchResults {
  const query = rawQuery.trim().toLowerCase();
  if (!query) {
    return { subjects: [], chapters: [], questions: [] };
  }

  const matchedSubjects = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(query) ||
      s.shortName.toLowerCase().includes(query) ||
      s.subtitle.toLowerCase().includes(query) ||
      s.id.toLowerCase().includes(query)
  );

  const matchedChapters: SearchResults['chapters'] = [];
  for (const subject of subjects) {
    for (const ch of subject.chapters) {
      if (ch.excluded) continue;
      if (
        ch.title.toLowerCase().includes(query) ||
        ch.sections.some((sec) => !sec.excluded && sec.title.toLowerCase().includes(query))
      ) {
        matchedChapters.push({ subject, chapterId: ch.id, title: ch.title });
      }
    }
  }

  const activeQs = getActiveQuestions(questions, subjects, excludedTopics);
  const matchedQuestions = activeQs.filter(
    (q) =>
      q.prompt.toLowerCase().includes(query) ||
      q.explanation.toLowerCase().includes(query) ||
      (q.year > 0 && String(q.year).includes(query)) ||
      q.round.toLowerCase().includes(query)
  );

  return {
    subjects: matchedSubjects.slice(0, 6),
    chapters: matchedChapters.slice(0, 8),
    questions: matchedQuestions.slice(0, 12),
  };
}

/**
 * Validates guest/user display name.
 */
export function validateDisplayName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'تکایە ناوێک بنووسە بۆ بەردەوامبوون.' };
  }
  if (trimmed.length < 2) {
    return { valid: false, error: 'ناو دەبێت لانیکەم ٢ پیت بێت.' };
  }
  if (trimmed.length > 32) {
    return { valid: false, error: 'ناو دەبێت لە ٣٢ پیت زیاتر نەبێت.' };
  }
  return { valid: true };
}

/**
 * Aggregates average score across quiz history.
 */
export function calculateAverageScore(history: QuizResult[]): number {
  if (history.length === 0) return 0;
  const total = history.reduce((acc, item) => acc + item.scorePercent, 0);
  return Math.round(total / history.length);
}

/**
 * Fisher-Yates shuffle for questions so exam years appear randomly mixed instead of sequentially.
 * When `seed` is provided (> 0), produces a deterministic pseudo-random shuffle (ideal for tests).
 * When omitted, uses Math.random() for a fresh shuffle every session.
 */
export function shuffleQuestions<T>(items: T[], seed?: number): T[] {
  const arr = [...items];
  if (arr.length <= 1) return arr;

  let state = seed !== undefined ? (Math.abs(Math.floor(seed)) || 1) >>> 0 : 0;
  const nextRand = () => {
    if (seed === undefined) return Math.random();
    // Deterministic mulberry32-style step
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Selects up to `limit` questions for a quiz session:
 * 1) Shuffles both unanswered and answered pools so exam years come in random order.
 * 2) Prioritizes unanswered questions first.
 * 3) Deduplicates identical prompts within the session when possible.
 */
export function pickQuizSessionQuestions(
  pool: Question[],
  limit: number,
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean }> = {},
  seed?: number
): Question[] {
  if (pool.length === 0 || limit <= 0) return [];

  const unanswered = shuffleQuestions(
    pool.filter((q) => !answeredQuestions[q.id]),
    seed !== undefined ? seed + 17 : undefined
  );
  const answered = shuffleQuestions(
    pool.filter((q) => Boolean(answeredQuestions[q.id])),
    seed !== undefined ? seed + 53 : undefined
  );
  const combined = [...unanswered, ...answered];

  const picked: Question[] = [];
  const seenPrompts = new Set<string>();
  const deferred: Question[] = [];

  for (const q of combined) {
    const key = q.prompt.trim();
    if (!seenPrompts.has(key)) {
      seenPrompts.add(key);
      picked.push(q);
      if (picked.length === limit) return picked;
    } else {
      deferred.push(q);
    }
  }

  for (const q of deferred) {
    picked.push(q);
    if (picked.length === limit) break;
  }

  return picked;
}

