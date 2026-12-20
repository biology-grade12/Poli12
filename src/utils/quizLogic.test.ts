import test from 'node:test';
import assert from 'node:assert/strict';
import { EXCLUDED_TOPICS, SUBJECTS } from '../data/curriculum';
import { QUESTIONS } from '../data/questions';
import type { Question } from '../types/app';
import {
  calculateAverageScore,
  calculateReadinessPercent,
  calculateSubsetProgress,
  computeUpdatedStreak,
  filterQuestions,
  formatTimer,
  getActiveQuestions,
  gradeQuiz,
  isQuestionInActiveSyllabus,
  pickQuizSessionQuestions,
  searchCatalog,
  validateDisplayName,
} from './quizLogic';

test('every built-in question maps strictly to an active non-excluded chapter and section', () => {
  assert.ok(QUESTIONS.length >= 50, 'Expected substantial active question bank across 8 subjects');
  for (const q of QUESTIONS) {
    assert.equal(
      isQuestionInActiveSyllabus(q, SUBJECTS, EXCLUDED_TOPICS),
      true,
      `Question ${q.id} failed active syllabus check (${q.subjectId}/${q.chapterId}/${q.sectionId})`
    );
  }
});

test('excluded 2025-2026 chapters (Math 6/7, Bio 9/10, Chem 7/8, Phy 8/9, Eng Unit 7/8, Arabic Unit 5) are absent from curriculum', () => {
  const math = SUBJECTS.find((s) => s.id === 'math')!;
  assert.equal(math.chapters.length, 5);
  assert.equal(
    math.chapters.find((c) => c.id === 'math-c5')!.sections.some((sec) => sec.code === '5.4'),
    false
  );

  const bio = SUBJECTS.find((s) => s.id === 'biology')!;
  assert.equal(bio.chapters.some((c) => c.number === '٩' || c.number === '١٠'), false);

  const chem = SUBJECTS.find((s) => s.id === 'chemistry')!;
  assert.equal(chem.chapters.some((c) => c.number === '٧' || c.number === '٨'), false);
  assert.equal(chem.chapters.some((c) => c.number === '٩' && c.sections.length >= 4), true);

  const phy = SUBJECTS.find((s) => s.id === 'physics')!;
  assert.equal(phy.chapters.some((c) => c.number === '٨' || c.number === '٩'), false);

  const en = SUBJECTS.find((s) => s.id === 'english')!;
  assert.equal(en.chapters.some((c) => c.title.includes('Unit 7') || c.title.includes('Unit 8')), false);

  const ar = SUBJECTS.find((s) => s.id === 'arabic')!;
  assert.equal(ar.chapters.some((c) => c.title.includes('الخامسة') || c.title.includes('العباسي')), false);
});

test('isQuestionInActiveSyllabus rejects synthetic questions targeting excluded chapters', () => {
  const fakeExcludedQuestion: Question = {
    id: 'fake-math-c6',
    subjectId: 'math',
    chapterId: 'math-c6',
    sectionId: 'math-6-1',
    year: 2020,
    round: 'خولی ١',
    prompt: 'Excluded conic section question',
    choices: ['a', 'b', 'c', 'd'],
    correctIndex: 0,
    explanation: 'Excluded',
    difficulty: 'ئاسان',
  };
  assert.equal(isQuestionInActiveSyllabus(fakeExcludedQuestion, SUBJECTS, EXCLUDED_TOPICS), false);

  const active = getActiveQuestions([fakeExcludedQuestion, QUESTIONS[0]], SUBJECTS, EXCLUDED_TOPICS);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, QUESTIONS[0].id);
});

test('filterQuestions accurately filters by subject, chapter, section, year, and bookmarks', () => {
  const mathOnly = filterQuestions(QUESTIONS, SUBJECTS, { subjectId: 'math' }, EXCLUDED_TOPICS);
  assert.ok(mathOnly.length >= 15);
  assert.ok(mathOnly.every((q) => q.subjectId === 'math'));

  const year2024 = filterQuestions(QUESTIONS, SUBJECTS, { year: 2024 }, EXCLUDED_TOPICS);
  assert.ok(year2024.length >= 5);
  assert.ok(year2024.every((q) => q.year === 2024));

  const bookmarked = filterQuestions(
    QUESTIONS,
    SUBJECTS,
    { bookmarkedIds: [QUESTIONS[0].id, QUESTIONS[QUESTIONS.length - 1].id] },
    EXCLUDED_TOPICS
  );
  assert.equal(bookmarked.length, 2);
});

test('gradeQuiz computes exact counts and rounded percentage', () => {
  const sample = QUESTIONS.slice(0, 4);
  const answers: Record<string, number> = {
    [sample[0].id]: sample[0].correctIndex,
    [sample[1].id]: sample[1].correctIndex,
    [sample[2].id]: (sample[2].correctIndex + 1) % 4,
  };
  const result = gradeQuiz(sample, answers);
  assert.equal(result.totalQuestions, 4);
  assert.equal(result.correctCount, 2);
  assert.equal(result.wrongCount, 1);
  assert.equal(result.unansweredCount, 1);
  assert.equal(result.scorePercent, 50);
});

test('calculateReadinessPercent and subset progress work accurately', () => {
  const sample = QUESTIONS.slice(0, 4);
  const answered = {
    [sample[0].id]: { selectedIndex: sample[0].correctIndex, correct: true },
    [sample[1].id]: { selectedIndex: (sample[1].correctIndex + 1) % 4, correct: false },
  };
  assert.equal(calculateReadinessPercent(sample, answered), 25);
  const subset = calculateSubsetProgress(sample, answered);
  assert.equal(subset.answered, 2);
  assert.equal(subset.correct, 1);
  assert.equal(subset.total, 4);
  assert.equal(subset.percent, 50);
});

test('computeUpdatedStreak increments on consecutive days and resets after gaps', () => {
  assert.deepEqual(computeUpdatedStreak(5, '2026-12-18', '2026-12-19'), {
    streakDays: 6,
    lastStudyDate: '2026-12-19',
  });
  assert.deepEqual(computeUpdatedStreak(5, '2026-12-19', '2026-12-19'), {
    streakDays: 5,
    lastStudyDate: '2026-12-19',
  });
  assert.deepEqual(computeUpdatedStreak(5, '2026-12-10', '2026-12-19'), {
    streakDays: 1,
    lastStudyDate: '2026-12-19',
  });
});

test('formatTimer, searchCatalog, validateDisplayName, and calculateAverageScore behave properly', () => {
  assert.equal(formatTimer(125), '02:05');
  assert.equal(formatTimer(-5), '00:00');

  const searchRes = searchCatalog('2025', SUBJECTS, QUESTIONS, EXCLUDED_TOPICS);
  assert.ok(searchRes.questions.length >= 4);

  const mathRes = searchCatalog('بیرکاری', SUBJECTS, QUESTIONS, EXCLUDED_TOPICS);
  assert.equal(mathRes.subjects[0]?.id, 'math');

  assert.equal(validateDisplayName('').valid, false);
  assert.equal(validateDisplayName('ا').valid, false);
  assert.equal(validateDisplayName('هێمن').valid, true);

  assert.equal(
    calculateAverageScore([
      {
        id: '1',
        title: 't',
        mode: 'practice',
        totalQuestions: 10,
        correctCount: 8,
        scorePercent: 80,
        durationSeconds: 30,
        completedAt: '2026-12-19',
        answers: {},
        questionIds: [],
      },
      {
        id: '2',
        title: 't',
        mode: 'exam',
        totalQuestions: 10,
        correctCount: 10,
        scorePercent: 100,
        durationSeconds: 30,
        completedAt: '2026-12-19',
        answers: {},
        questionIds: [],
      },
    ]),
    90
  );
});

test('pickQuizSessionQuestions shuffles exam years randomly instead of keeping sequential order', () => {
  const sortedByYear = filterQuestions(QUESTIONS, SUBJECTS, { subjectId: 'physics' }, EXCLUDED_TOPICS)
    .sort((a, b) => b.year - a.year);
  const picked = pickQuizSessionQuestions(sortedByYear, 30, {}, 12345);
  const years = picked.map((q) => q.year);
  const isStrictlyDescending = years.every((y, i) => i === 0 || y <= years[i - 1]);
  assert.equal(isStrictlyDescending, false, 'Expected years to be shuffled randomly');
  assert.ok(new Set(years).size >= 4, 'Expected multiple exam years mixed in Physics session');
});
