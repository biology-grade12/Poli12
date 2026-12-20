import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractYearAndRound,
  parseBulkQuestions,
  parseCorrectToken,
  resolveChapterId,
  resolveSectionId,
  resolveSubjectId,
  SAMPLE_JSON_TEMPLATE,
  SAMPLE_TEXT_TEMPLATE,
} from './bulkImportParser.ts';

test('parseCorrectToken handles English, Kurdish, and numeric answers', () => {
  assert.equal(parseCorrectToken('A'), 0);
  assert.equal(parseCorrectToken('b'), 1);
  assert.equal(parseCorrectToken('ج'), 2);
  assert.equal(parseCorrectToken('د'), 3);
  assert.equal(parseCorrectToken(2), 2);
  assert.equal(parseCorrectToken('4'), 3);
  assert.equal(parseCorrectToken('Z'), null);
});

test('extractYearAndRound extracts Kurdish and Western digits accurately', () => {
  assert.deepEqual(extractYearAndRound('پرسیاری ٢٠٢٤ خولی دووەم', 2025, 'خولی ١'), {
    year: 2024,
    round: 'خولی ٢',
  });
  assert.deepEqual(extractYearAndRound('(2021 بەرایی)', 2025, 'خولی ١'), {
    year: 2021,
    round: 'بەرایی',
  });
});

test('resolvers map Kurdish and English subject, chapter, and section names accurately', () => {
  assert.equal(resolveSubjectId('بیرکاری'), 'math');
  assert.equal(resolveSubjectId('فیزیا'), 'physics');
  assert.equal(resolveChapterId('physics', 'بەشی ٢'), 'phy-c2');
  assert.equal(resolveChapterId('math', 'بەندی ٣'), 'math-c3');
  assert.deepEqual(resolveSectionId('physics', 'phy-c2', 'کەرتی 2.1'), {
    chapterId: 'phy-c2',
    sectionId: 'phy-2-1',
  });
  assert.deepEqual(resolveSectionId('math', undefined, '3.2'), {
    chapterId: 'math-c3',
    sectionId: 'math-3-2',
  });
});

test('parseBulkQuestions auto-distributes multi-subject plain text with ZERO required defaults', () => {
  const res = parseBulkQuestions(SAMPLE_TEXT_TEMPLATE);
  assert.equal(res.formatDetected, 'text');
  assert.equal(res.errors.length, 0);
  assert.equal(res.questions.length, 3);
  assert.equal(res.distribution.length, 3);

  assert.equal(res.questions[0].subjectId, 'physics');
  assert.equal(res.questions[0].chapterId, 'phy-c7');
  assert.equal(res.questions[0].sectionId, 'phy-7-3');
  assert.equal(res.questions[0].correctIndex, 1);
  assert.equal(res.questions[0].year, 2025);

  assert.equal(res.questions[1].subjectId, 'physics');
  assert.equal(res.questions[1].chapterId, 'phy-c5');
  assert.equal(res.questions[1].sectionId, 'phy-5-1');
  assert.equal(res.questions[1].correctIndex, 2);
  assert.equal(res.questions[1].year, 2021);
  assert.equal(res.questions[1].round, 'خولی ٢');

  assert.equal(res.questions[2].subjectId, 'math');
  assert.equal(res.questions[2].chapterId, 'math-c3');
  assert.equal(res.questions[2].sectionId, 'math-3-1');
  assert.equal(res.questions[2].correctIndex, 0);
  assert.equal(res.questions[2].year, 2019);
});

test('parseBulkQuestions auto-distributes nested multi-subject JSON and pipe headers with ZERO defaults', () => {
  const ok = parseBulkQuestions(SAMPLE_JSON_TEMPLATE);
  assert.equal(ok.formatDetected, 'json');
  assert.equal(ok.errors.length, 0);
  assert.equal(ok.questions.length, 2);
  assert.equal(ok.distribution.length, 2);
  assert.equal(ok.questions[0].subjectId, 'math');
  assert.equal(ok.questions[0].chapterId, 'math-c1');
  assert.equal(ok.questions[0].sectionId, 'math-1-1');
  assert.equal(ok.questions[1].subjectId, 'physics');
  assert.equal(ok.questions[1].chapterId, 'phy-c2');
  assert.equal(ok.questions[1].sectionId, 'phy-2-1');

  const dictJson = JSON.stringify({
    'فیزیا': {
      'بەشی ١': {
        '1.2': [
          { prompt: 'چەقەتاودان', choices: ['a', 'b', 'c', 'd'], correct: 'B', year: 2018 },
        ],
      },
    },
  });
  const dictRes = parseBulkQuestions(dictJson);
  assert.equal(dictRes.errors.length, 0);
  assert.equal(dictRes.questions.length, 1);
  assert.equal(dictRes.questions[0].subjectId, 'physics');
  assert.equal(dictRes.questions[0].sectionId, 'phy-1-2');
  assert.equal(dictRes.questions[0].year, 2018);

  const pipeText = `[بیرکاری | بەشی ٢ | کەرتی 2.3 | 2020 خولی ٢]
1. نموونە؟
A) 1
B) 2
C) *3
D) 4`;
  const pipeRes = parseBulkQuestions(pipeText);
  assert.equal(pipeRes.errors.length, 0);
  assert.equal(pipeRes.questions[0].subjectId, 'math');
  assert.equal(pipeRes.questions[0].chapterId, 'math-c2');
  assert.equal(pipeRes.questions[0].sectionId, 'math-2-3');
  assert.equal(pipeRes.questions[0].year, 2020);
  assert.equal(pipeRes.questions[0].correctIndex, 2);
});

test('parseBulkQuestions skips excluded 2025-2026 chapters automatically', () => {
  const excludedJson = JSON.stringify([
    { subject: 'math', chapter: '6', prompt: 'قوچەکی', choices: ['a', 'b', 'c', 'd'], correct: 'A' },
    { subject: 'physics', chapter: '8', prompt: 'گەردیلەیی', choices: ['a', 'b', 'c', 'd'], correct: 'B' },
    { subject: 'physics', chapter: '1', section: '1.1', prompt: 'گۆشە خێرایی', choices: ['a', 'b', 'c', 'd'], correct: 'C' },
  ]);
  const res = parseBulkQuestions(excludedJson);
  assert.equal(res.excludedSkipped, 2);
  assert.equal(res.questions.length, 1);
  assert.equal(res.questions[0].subjectId, 'physics');
});

test('parseBulkQuestions parses a 1,500-question single-paste multi-chapter batch cleanly', () => {
  const items = Array.from({ length: 1500 }, (_, i) => ({
    subject: i % 2 === 0 ? 'math' : 'physics',
    chapter: i % 2 === 0 ? String((i % 5) + 1) : String((i % 7) + 1),
    prompt: `پرسیاری ژمارە ${i + 1}`,
    choices: ['أ', 'ب', 'ج', 'د'],
    correct: ['A', 'B', 'C', 'D'][i % 4],
    year: 2015 + (i % 11),
    round: i % 2 === 0 ? 'خولی ١' : 'خولی ٢',
  }));
  const res = parseBulkQuestions(JSON.stringify(items));
  assert.equal(res.errors.length, 0);
  assert.equal(res.questions.length, 1500);
  assert.ok(res.distribution.length >= 12);
});
