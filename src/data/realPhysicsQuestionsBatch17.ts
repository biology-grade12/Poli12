import type { Question } from '../types/app';

/**
 * Missing verbatim ministerial Physics Chapter 7 questions extracted from
 * "پرسیاری وزاری 2015-2025.pdf" (Active 2025-2026 curriculum: Ch 1–7).
 *
 * Pages covered:
 * - p.121: 2022-2023 خولی ٢ Q3, 2021-2022 خولی ١ Q3
 * - p.126: 2014-2015 خولی ٢ Q4
 */
export const REAL_PHYSICS_QUESTIONS_BATCH17: Question[] = [
  {
    id: 'p-pdf-c7-2023-t2-q3',
    subjectId: 'physics',
    chapterId: 'phy-c7',
    sectionId: 'phy-7-1',
    year: 2023,
    round: 'خولی ٢',
    source: 'pdf',
    difficulty: 'مامناوەند',
    prompt: 'تاقیکردنەوەیەکی جووت درزی کرا بە بەکارهێنانی ڕەنگی شین لە گڵۆپی هایدرۆجیندا کە ($\\lambda = 486\\text{ nm}$)، برژۆڵەی ڕووناکی پێنجەم دەکەوێتە گۆشەی ($0.578^\\circ$) لە برژۆڵەی ناوەندەوە، ئایا دووری نێوان دوو درزەکە چەندە؟',
    choices: [
      '$7.5 \\times 10^{-4}\\text{ m}$',
      '$2.41 \\times 10^{-4}\\text{ m}$',
      '$6.3 \\times 10^{-6}\\text{ m}$',
      '$5.66 \\times 10^{-4}\\text{ m}$',
    ],
    correctIndex: 1,
    explanation: 'لە هاوکێشەی $d\\sin\\theta = m\\lambda$ دا، $d = \\frac{5 \\times 486 \\times 10^{-9}}{\\sin 0.578^\\circ} \\approx 2.41 \\times 10^{-4}\\text{ m}$.',
  },
  {
    id: 'p-pdf-c7-2022-t1-q3',
    subjectId: 'physics',
    chapterId: 'phy-c7',
    sectionId: 'phy-7-1',
    year: 2022,
    round: 'خولی ١',
    source: 'pdf',
    difficulty: 'مامناوەند',
    prompt: 'ماوەی نێوان دوو درز $0.03\\text{ mm}$ بوو، دووەم برژۆڵەی ڕووناک لەسەر شاشەکە دەرکەوت بە گۆشە لادانی $\\theta = 2.15^\\circ$ لەگەڵ برژۆڵەی ناوەندا، درێژیی شەپۆلی ڕووناکییەکە هەژمار بکە؟',
    choices: [
      '$5.63 \\times 10^{-5}\\text{ nm}$',
      '$5.63 \\times 10^{2}\\text{ nm}$',
      '$5.63 \\times 10^{5}\\text{ nm}$',
      '$5.63 \\times 10^{-2}\\text{ nm}$',
    ],
    correctIndex: 1,
    explanation: '$\\lambda = \\frac{d\\sin\\theta}{m} = \\frac{0.03 \\times 10^{-3} \\times \\sin 2.15^\\circ}{2} \\approx 5.63 \\times 10^{-7}\\text{ m} = 5.63 \\times 10^{2}\\text{ nm}$.',
  },
  {
    id: 'p-pdf-c7-2015-t2-q4',
    subjectId: 'physics',
    chapterId: 'phy-c7',
    sectionId: 'phy-7-1',
    year: 2015,
    round: 'خولی ٢',
    source: 'pdf',
    difficulty: 'مامناوەند',
    prompt: 'لە تاقیکردنەوەی بەیەکداچوونی جووت درزەکە بۆ ڕەنگەکانی (شین، سور، پرتەقاڵی، زەرد)، گۆشە لادانی $\\theta$ کامیان زیاترە لەهەموویان؟',
    choices: ['زەرد', 'پرتەقاڵی', 'سور', 'شین'],
    correctIndex: 2,
    explanation: 'لە هاوکێشەی $d\\sin\\theta = m\\lambda$ دا، ڕەنگی سور درێژی شەپۆلی هەرە زیاترە بۆیە گۆشە لادانی $\\theta$ زیاترە.',
  },
];
