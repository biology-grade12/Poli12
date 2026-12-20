import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { EXCLUDED_TOPICS, SUBJECTS } from '../data/curriculum.ts';
import { QUESTIONS } from '../data/questions.ts';
import { getActiveQuestions, isQuestionInActiveSyllabus } from './quizLogic.ts';

test('question bank contains only real Math and Physics PDF questions', () => {
  assert.ok(QUESTIONS.length >= 100, `expected >=100 real questions, got ${QUESTIONS.length}`);
  const subjects = new Set(QUESTIONS.map((q) => q.subjectId));
  assert.ok(subjects.has('math'));
  assert.ok(subjects.has('physics'));
  assert.equal(subjects.size, 2);
});

test('every question passes strict 2025-2026 exclusion checks and has valid choices', () => {
  const active = getActiveQuestions(QUESTIONS, SUBJECTS, EXCLUDED_TOPICS);
  assert.equal(active.length, QUESTIONS.length, 'no excluded questions should be present');

  const ids = new Set<string>();
  for (const q of QUESTIONS) {
    assert.ok(!ids.has(q.id), `duplicate id: ${q.id}`);
    ids.add(q.id);
    assert.equal(q.source, 'pdf');
    assert.equal(isQuestionInActiveSyllabus(q, SUBJECTS, EXCLUDED_TOPICS), true);
    assert.equal(q.choices.length, 4);
    assert.equal(new Set(q.choices).size, 4, `duplicate choices in ${q.id}`);
    assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
    if (q.subjectId === 'math') {
      assert.equal(q.year, 0, `math bank question ${q.id} must not fabricate a year`);
      assert.equal(q.round, 'بانکی بیرکاری');
    } else {
      assert.ok(q.year >= 2013 && q.year <= 2026, `invalid year ${q.year} in ${q.id}`);
    }
  }
});

test('all referenced diagram images exist on disk in public/assets/diagrams', () => {
  const withImages = QUESTIONS.filter((q) => Boolean(q.imageUrl));
  assert.ok(withImages.length >= 20, `expected >=20 diagram-linked questions, got ${withImages.length}`);
  for (const q of withImages) {
    const rel = q.imageUrl!.replace(/^\//, '');
    const full = path.resolve(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(full), `missing diagram file for ${q.id}: ${full}`);
  }
});

test('all active Math (1–5) and Physics (1–7) chapters are populated with real PDF questions', () => {
  for (const subId of ['math', 'physics'] as const) {
    const sub = SUBJECTS.find((s) => s.id === subId)!;
    for (const ch of sub.chapters) {
      const count = QUESTIONS.filter((q) => q.subjectId === subId && q.chapterId === ch.id).length;
      assert.ok(count > 0, `chapter ${ch.id} has 0 questions`);
    }
  }
});
