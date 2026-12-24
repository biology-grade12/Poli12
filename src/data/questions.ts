import type { Question } from '../types/app';
import { REAL_MATH_QUESTIONS } from './realMathQuestions';
import { REAL_MATH_QUESTIONS_EXTRA } from './realMathQuestionsExtra';
import { REAL_MATH_QUESTIONS_BATCH3 } from './realMathQuestionsBatch3';
import { REAL_MATH_QUESTIONS_BATCH4 } from './realMathQuestionsBatch4';
import { REAL_MATH_QUESTIONS_BATCH5 } from './realMathQuestionsBatch5';
import { REAL_MATH_QUESTIONS_BATCH6 } from './realMathQuestionsBatch6';
import { REAL_MATH_QUESTIONS_BATCH7 } from './realMathQuestionsBatch7';
import { REAL_MATH_QUESTIONS_BATCH8 } from './realMathQuestionsBatch8';
import { REAL_MATH_QUESTIONS_BATCH9 } from './realMathQuestionsBatch9';
import { REAL_MATH_QUESTIONS_BATCH10 } from './realMathQuestionsBatch10';
import { REAL_MATH_QUESTIONS_BATCH11 } from './realMathQuestionsBatch11';
import { REAL_MATH_QUESTIONS_BATCH12 } from './realMathQuestionsBatch12';
import { REAL_MATH_QUESTIONS_BATCH13 } from './realMathQuestionsBatch13';
import { REAL_MATH_QUESTIONS_BATCH14 } from './realMathQuestionsBatch14';
import { REAL_MATH_QUESTIONS_BATCH15 } from './realMathQuestionsBatch15';
import { REAL_MATH_QUESTIONS_BATCH16 } from './realMathQuestionsBatch16';
import { REAL_MATH_QUESTIONS_BATCH17 } from './realMathQuestionsBatch17';
import { REAL_MATH_QUESTIONS_BATCH18 } from './realMathQuestionsBatch18';
import { REAL_MATH_QUESTIONS_BATCH19 } from './realMathQuestionsBatch19';
import { REAL_MATH_QUESTIONS_BATCH20 } from './realMathQuestionsBatch20';
import { REAL_MATH_QUESTIONS_BATCH21 } from './realMathQuestionsBatch21';
import { REAL_PHYSICS_QUESTIONS } from './realPhysicsQuestions';
import { REAL_PHYSICS_QUESTIONS_EXTRA } from './realPhysicsQuestionsExtra';
import { REAL_PHYSICS_QUESTIONS_BATCH3 } from './realPhysicsQuestionsBatch3';
import { REAL_PHYSICS_QUESTIONS_BATCH4 } from './realPhysicsQuestionsBatch4';
import { REAL_PHYSICS_QUESTIONS_BATCH5 } from './realPhysicsQuestionsBatch5';
import { REAL_PHYSICS_QUESTIONS_BATCH6 } from './realPhysicsQuestionsBatch6';
import { REAL_PHYSICS_QUESTIONS_BATCH7 } from './realPhysicsQuestionsBatch7';
import { REAL_PHYSICS_QUESTIONS_BATCH8 } from './realPhysicsQuestionsBatch8';
import { REAL_PHYSICS_QUESTIONS_BATCH9 } from './realPhysicsQuestionsBatch9';
import { REAL_PHYSICS_QUESTIONS_BATCH10 } from './realPhysicsQuestionsBatch10';
import { REAL_PHYSICS_QUESTIONS_BATCH11 } from './realPhysicsQuestionsBatch11';
import { REAL_PHYSICS_QUESTIONS_BATCH12 } from './realPhysicsQuestionsBatch12';
import { REAL_PHYSICS_QUESTIONS_BATCH13 } from './realPhysicsQuestionsBatch13';
import { REAL_PHYSICS_QUESTIONS_BATCH14 } from './realPhysicsQuestionsBatch14';
import { REAL_PHYSICS_QUESTIONS_BATCH15 } from './realPhysicsQuestionsBatch15';
import { REAL_PHYSICS_QUESTIONS_BATCH16 } from './realPhysicsQuestionsBatch16';
import { REAL_PHYSICS_QUESTIONS_BATCH17 } from './realPhysicsQuestionsBatch17';
import { REAL_PHYSICS_QUESTIONS_BATCH18 } from './realPhysicsQuestionsBatch18';

/**
 * Active verified question bank sourced strictly from the two user-provided PDFs:
 * - Math ("بیرکاری م حکیم 1500 هەلبژاردن.pdf"): Chapters 1–5 active (excludes 4.5, Ch 6, Ch 7)
 * - Physics ("پرسیاری وزاری 2015-2025.pdf"): Chapters 1–7 active (excludes Ch 8, Ch 9)
 *
 * All previous synthetic/generated questions have been permanently removed.
 */
export const QUESTIONS: Question[] = [
  ...REAL_MATH_QUESTIONS,
  ...REAL_MATH_QUESTIONS_EXTRA,
  ...REAL_MATH_QUESTIONS_BATCH3,
  ...REAL_MATH_QUESTIONS_BATCH4,
  ...REAL_MATH_QUESTIONS_BATCH5,
  ...REAL_MATH_QUESTIONS_BATCH6,
  ...REAL_MATH_QUESTIONS_BATCH7,
  ...REAL_MATH_QUESTIONS_BATCH8,
  ...REAL_MATH_QUESTIONS_BATCH9,
  ...REAL_MATH_QUESTIONS_BATCH10,
  ...REAL_MATH_QUESTIONS_BATCH11,
  ...REAL_MATH_QUESTIONS_BATCH12,
  ...REAL_MATH_QUESTIONS_BATCH13,
  ...REAL_MATH_QUESTIONS_BATCH14,
  ...REAL_MATH_QUESTIONS_BATCH15,
  ...REAL_MATH_QUESTIONS_BATCH16,
  ...REAL_MATH_QUESTIONS_BATCH17,
  ...REAL_MATH_QUESTIONS_BATCH18,
  ...REAL_MATH_QUESTIONS_BATCH19,
  ...REAL_MATH_QUESTIONS_BATCH20,
  ...REAL_MATH_QUESTIONS_BATCH21,
  ...REAL_PHYSICS_QUESTIONS,
  ...REAL_PHYSICS_QUESTIONS_EXTRA,
  ...REAL_PHYSICS_QUESTIONS_BATCH3,
  ...REAL_PHYSICS_QUESTIONS_BATCH4,
  ...REAL_PHYSICS_QUESTIONS_BATCH5,
  ...REAL_PHYSICS_QUESTIONS_BATCH6,
  ...REAL_PHYSICS_QUESTIONS_BATCH7,
  ...REAL_PHYSICS_QUESTIONS_BATCH8,
  ...REAL_PHYSICS_QUESTIONS_BATCH9,
  ...REAL_PHYSICS_QUESTIONS_BATCH10,
  ...REAL_PHYSICS_QUESTIONS_BATCH11,
  ...REAL_PHYSICS_QUESTIONS_BATCH12,
  ...REAL_PHYSICS_QUESTIONS_BATCH13,
  ...REAL_PHYSICS_QUESTIONS_BATCH14,
  ...REAL_PHYSICS_QUESTIONS_BATCH15,
  ...REAL_PHYSICS_QUESTIONS_BATCH16,
  ...REAL_PHYSICS_QUESTIONS_BATCH17,
  ...REAL_PHYSICS_QUESTIONS_BATCH18,
];
