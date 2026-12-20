import { SUBJECTS, SUBJECT_MAP } from '../data/curriculum';
import type { DifficultyLevel, ExamRound, Question, SubjectId } from '../types/app';

export interface BulkImportDefaults {
  subjectId?: SubjectId;
  chapterId?: string;
  sectionId?: string;
  year?: number;
  round?: ExamRound;
  difficulty?: DifficultyLevel;
}

export interface BulkDistributionBucket {
  subjectId: SubjectId;
  subjectName: string;
  chapterId: string;
  chapterTitle: string;
  sectionId: string;
  sectionCode: string;
  sectionTitle: string;
  count: number;
}

export interface BulkImportResult {
  questions: Question[];
  errors: string[];
  warnings: string[];
  excludedSkipped: number;
  yearsFound: number[];
  distribution: BulkDistributionBucket[];
  formatDetected: 'json' | 'text' | 'empty';
}

const KURDISH_DIGIT_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[٠-٩۰-۹]/g, (ch) => KURDISH_DIGIT_MAP[ch] ?? ch);
}

/**
 * Parses a correct-answer token like "A", "b", "أ", "ب", "ج", "د", "0", "1", "2", "3", "4" (1-based if 4).
 */
export function parseCorrectToken(raw: unknown): 0 | 1 | 2 | 3 | null {
  if (raw === undefined || raw === null) return null;
  if (typeof raw === 'number' && Number.isInteger(raw)) {
    if (raw >= 0 && raw <= 3) return raw as 0 | 1 | 2 | 3;
    if (raw === 4) return 3;
    return null;
  }
  const s = normalizeDigits(String(raw).trim()).toUpperCase();
  if (s === 'A' || s === 'أ' || s === 'ا' || s === '0') return 0;
  if (s === 'B' || s === 'ب' || s === '1') return 1;
  if (s === 'C' || s === 'ج' || s === '2') return 2;
  if (s === 'D' || s === 'د' || s === '3') return 3;
  if (s === '4') return 3;
  return null;
}

export function extractYearAndRound(
  text: string,
  fallbackYear: number,
  fallbackRound: ExamRound
): { year: number; round: ExamRound } {
  const normalized = normalizeDigits(text);
  let year = fallbackYear;
  let round: ExamRound = fallbackRound;

  const yearMatch = normalized.match(/\b(201[3-9]|202[0-6])\b/);
  if (yearMatch) {
    year = Number(yearMatch[1]);
  }

  if (/خولی\s*(?:2|دووەم|دوو|٢)/i.test(normalized) || /\b(?:t2|round\s*2)\b/i.test(normalized)) {
    round = 'خولی ٢';
  } else if (/بەرایی|تەمەیدی|prelim/i.test(normalized)) {
    round = 'بەرایی';
  } else if (/خولی\s*(?:1|یەکەم|یەک|١)/i.test(normalized) || /\b(?:t1|round\s*1)\b/i.test(normalized)) {
    round = 'خولی ١';
  }

  return { year, round };
}

const SUBJECT_ALIASES: Array<{ id: SubjectId; patterns: RegExp[] }> = [
  { id: 'math', patterns: [/\bmath\b/i, /\bmathematics\b/i, /بیرکاری/] },
  { id: 'physics', patterns: [/\bphysics\b/i, /\bphy\b/i, /فیزیا/] },
  { id: 'chemistry', patterns: [/\bchemistry\b/i, /\bchem\b/i, /کیمیا/] },
  { id: 'biology', patterns: [/\bbiology\b/i, /\bbio\b/i, /زیندەوەرزانی/, /زیندەوەر/] },
  { id: 'kurdish', patterns: [/\bkurdish\b/i, /\bkurd\b/i, /کوردی/] },
  { id: 'english', patterns: [/\benglish\b/i, /\beng\b/i, /ئینگلیزی/] },
  { id: 'arabic', patterns: [/\barabic\b/i, /\bar\b/i, /عەرەبی/, /عربی/] },
  { id: 'islamic', patterns: [/\bislamic\b/i, /\bisl\b/i, /ئیسلامی/, /ئاین/] },
];

export function resolveSubjectId(raw: unknown): SubjectId | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return null;
  if (SUBJECTS.some((sub) => sub.id === s.toLowerCase())) {
    return s.toLowerCase() as SubjectId;
  }
  for (const entry of SUBJECT_ALIASES) {
    if (entry.patterns.some((re) => re.test(s))) {
      return entry.id;
    }
  }
  return null;
}

/**
 * Checks whether a raw chapter/section label explicitly points to an excluded
 * 2025–2026 official topic (e.g., Math 4.5/6/7, Physics 8/9, Bio 9/10, Chem 7/8, Eng Unit 7/8, Arabic Unit 5).
 */
export function isExplicitlyExcludedTarget(
  subjectId: SubjectId,
  rawChapter?: string,
  rawSection?: string
): boolean {
  const chNorm = rawChapter ? normalizeDigits(rawChapter).toLowerCase() : '';
  const secNorm = rawSection ? normalizeDigits(rawSection).toLowerCase() : '';
  const combined = `${chNorm} ${secNorm}`;

  if (subjectId === 'math') {
    if (/\b(?:ch|chapter|math-c)?\s*[67]\b|بەش[یێ]?\s*[67]|بەند[یێ]?\s*[67]|قوچەکی|ئاوێتە/.test(chNorm)) {
      return true;
    }
    if (/\b4[.\-]5\b|\b5[.\-]4\b|جێبەجێکردنەکانی\s*تەواوکاری/.test(combined)) {
      return true;
    }
  } else if (subjectId === 'physics') {
    if (/\b(?:ch|chapter|phy-c)?\s*[89]\b|بەش[یێ]?\s*[89]|بەند[یێ]?\s*[89]|گەردیلەیی|ئەلیکترۆنیک/.test(chNorm)) {
      return true;
    }
  } else if (subjectId === 'biology') {
    if (/\b(?:ch|chapter|bio-c)?\s*(?:9|10)\b|بەش[یێ]?\s*(?:9|10)|بەند[یێ]?\s*(?:9|10)/.test(chNorm)) {
      return true;
    }
  } else if (subjectId === 'chemistry') {
    if (/\b(?:ch|chapter|chem-c)?\s*[78]\b|بەش[یێ]?\s*[78]|بەند[یێ]?\s*[78]/.test(chNorm)) {
      return true;
    }
  } else if (subjectId === 'english') {
    if (/unit\s*[78]\b|episode\s*8\b/.test(combined)) {
      return true;
    }
  } else if (subjectId === 'arabic') {
    if (/unit\s*5\b|الوحدة\s*الخامسة|عباسي|العباسی/.test(combined)) {
      return true;
    }
  }
  return false;
}

export function resolveChapterId(subjectId: SubjectId, raw: unknown): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = normalizeDigits(raw.trim());
  if (!s) return null;
  const subject = SUBJECT_MAP[subjectId];
  if (!subject) return null;

  // Direct ID match
  const byId = subject.chapters.find((c) => c.id.toLowerCase() === s.toLowerCase());
  if (byId) return byId.id;

  // Infer chapter from section code like "2.1" or "phy-2-1"
  const secCodeMatch = s.match(/(?:^|[^0-9])(\d+)[.\-](\d+)(?:[^0-9]|$)/);
  if (secCodeMatch) {
    const chNum = secCodeMatch[1];
    const byCode = subject.chapters.find(
      (c) => normalizeDigits(c.number) === chNum || c.id.endsWith(`-c${chNum}`)
    );
    if (byCode) return byCode.id;
  }

  // Exact number match ("2", "بەشی 2", "chapter 2", "Unit 3")
  const numMatch = s.match(/(?:بەش[یێ]?|بەند[یێ]?|chapter|ch|unit|وانەی|وحدە)?\s*[:\-]?\s*(\d+)\b/i);
  if (numMatch) {
    const targetNum = numMatch[1];
    const byNum = subject.chapters.find(
      (c) => normalizeDigits(c.number) === targetNum || c.id.endsWith(`-c${targetNum}`)
    );
    if (byNum) return byNum.id;
  }

  // Partial title match
  const lower = s.toLowerCase();
  const byTitle = subject.chapters.find(
    (c) => c.title.toLowerCase().includes(lower) || lower.includes(normalizeDigits(c.title).toLowerCase())
  );
  return byTitle?.id ?? null;
}

export function resolveSectionId(
  subjectId: SubjectId,
  chapterId: string | undefined,
  raw: unknown
): { chapterId: string; sectionId: string } | null {
  if (!raw || typeof raw !== 'string') return null;
  const s = normalizeDigits(raw.trim());
  if (!s) return null;
  const subject = SUBJECT_MAP[subjectId];
  if (!subject) return null;

  // 1) Direct section ID match across entire subject
  for (const ch of subject.chapters) {
    const sec = ch.sections.find((item) => item.id.toLowerCase() === s.toLowerCase());
    if (sec) return { chapterId: ch.id, sectionId: sec.id };
  }

  // 2) Code match like "2.1" or "2-1" (search preferred chapter first, then all chapters)
  const codeMatch = s.match(/(\d+)\s*[.\-]\s*(\d+)/);
  if (codeMatch) {
    const normalizedDot = `${codeMatch[1]}.${codeMatch[2]}`;
    const normalizedDash = `${codeMatch[1]}-${codeMatch[2]}`;
    const orderedChapters = chapterId
      ? [
          ...subject.chapters.filter((c) => c.id === chapterId),
          ...subject.chapters.filter((c) => c.id !== chapterId),
        ]
      : subject.chapters;

    for (const ch of orderedChapters) {
      const sec = ch.sections.find((item) => {
        const cNorm = normalizeDigits(item.code);
        return cNorm === normalizedDot || cNorm === normalizedDash;
      });
      if (sec) return { chapterId: ch.id, sectionId: sec.id };
    }
  }

  // 3) Single section index inside given chapter (e.g. "کەرتی 2" inside ch 1)
  if (chapterId) {
    const ch = subject.chapters.find((c) => c.id === chapterId);
    if (ch) {
      const idxMatch = s.match(/^(?:کەرت[یێ]?|بەش[یێ]?|section|sec)?\s*[:\-]?\s*(\d+)$/i);
      if (idxMatch) {
        const secNum = Number(idxMatch[1]);
        const byCodeSuffix = ch.sections.find((item) =>
          normalizeDigits(item.code).endsWith(`.${secNum}`) ||
          normalizeDigits(item.code).endsWith(`-${secNum}`)
        );
        if (byCodeSuffix) return { chapterId: ch.id, sectionId: byCodeSuffix.id };
        if (secNum >= 1 && secNum <= ch.sections.length) {
          return { chapterId: ch.id, sectionId: ch.sections[secNum - 1].id };
        }
      }
      // Partial title match inside chapter
      const lower = s.toLowerCase();
      const byTitle = ch.sections.find((item) => item.title.toLowerCase().includes(lower));
      if (byTitle) return { chapterId: ch.id, sectionId: byTitle.id };
    }
  }

  // 4) Title match across entire subject
  const lower = s.toLowerCase();
  for (const ch of subject.chapters) {
    const byTitle = ch.sections.find((item) => item.title.toLowerCase().includes(lower));
    if (byTitle) return { chapterId: ch.id, sectionId: byTitle.id };
  }

  return null;
}

/**
 * Resolves final active subject/chapter/section given optional per-question overrides,
 * running header context, and optional fallback defaults.
 */
function resolveRouting(
  ctx: {
    subjectRaw?: string;
    chapterRaw?: string;
    sectionRaw?: string;
  },
  fallback: BulkImportDefaults
): {
  subjectId: SubjectId;
  chapterId: string;
  sectionId: string;
  excluded: boolean;
} {
  const subjectId =
    resolveSubjectId(ctx.subjectRaw) ??
    // If section ID carries subject prefix like "phy-2-1" or "math-1-3"
    (ctx.sectionRaw?.startsWith('phy-') ? 'physics' :
     ctx.sectionRaw?.startsWith('math-') ? 'math' :
     ctx.chapterRaw?.startsWith('phy-') ? 'physics' :
     ctx.chapterRaw?.startsWith('math-') ? 'math' :
     fallback.subjectId ?? 'physics');

  if (isExplicitlyExcludedTarget(subjectId, ctx.chapterRaw, ctx.sectionRaw)) {
    return {
      subjectId,
      chapterId: '',
      sectionId: '',
      excluded: true,
    };
  }

  const subject = SUBJECT_MAP[subjectId];
  let chapterId =
    resolveChapterId(subjectId, ctx.chapterRaw) ??
    (fallback.subjectId === subjectId && fallback.chapterId ? fallback.chapterId : undefined) ??
    subject.chapters[0].id;

  let sectionId =
    (fallback.subjectId === subjectId && fallback.chapterId === chapterId && fallback.sectionId
      ? fallback.sectionId
      : undefined) ?? '';

  if (ctx.sectionRaw) {
    const resolvedSec = resolveSectionId(subjectId, chapterId, ctx.sectionRaw);
    if (resolvedSec) {
      chapterId = resolvedSec.chapterId;
      sectionId = resolvedSec.sectionId;
    }
  } else if (ctx.chapterRaw) {
    // Allow chapterRaw itself to carry a section code like "2.1"
    const resolvedSec = resolveSectionId(subjectId, chapterId, ctx.chapterRaw);
    if (resolvedSec) {
      chapterId = resolvedSec.chapterId;
      sectionId = resolvedSec.sectionId;
    }
  }

  const chObj = subject.chapters.find((c) => c.id === chapterId) ?? subject.chapters[0];
  const validSec = chObj.sections.find((sec) => sec.id === sectionId) ?? chObj.sections[0];

  return {
    subjectId,
    chapterId: chObj.id,
    sectionId: validSec.id,
    excluded: false,
  };
}

function buildDistribution(questions: Question[]): BulkDistributionBucket[] {
  const map = new Map<string, BulkDistributionBucket>();
  for (const q of questions) {
    const key = `${q.subjectId}::${q.chapterId}::${q.sectionId}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    const sub = SUBJECT_MAP[q.subjectId];
    const ch = sub?.chapters.find((c) => c.id === q.chapterId);
    const sec = ch?.sections.find((s) => s.id === q.sectionId);
    map.set(key, {
      subjectId: q.subjectId,
      subjectName: sub?.name ?? q.subjectId,
      chapterId: q.chapterId,
      chapterTitle: ch?.title ?? q.chapterId,
      sectionId: q.sectionId,
      sectionCode: sec?.code ?? '',
      sectionTitle: sec?.title ?? q.sectionId,
      count: 1,
    });
  }
  return Array.from(map.values());
}

function makeId(prefix: string, idx: number): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${stamp}-${idx + 1}-${rand}`;
}

interface FlattenedJsonItem {
  obj: Record<string, unknown>;
  context: {
    subjectRaw?: string;
    chapterRaw?: string;
    sectionRaw?: string;
    year?: number;
    round?: ExamRound;
  };
}

function isQuestionObject(obj: Record<string, unknown>): boolean {
  return Boolean(
    obj.prompt ?? obj.question ?? obj.text ?? obj.q
  ) && Boolean(
    Array.isArray(obj.choices) ||
    Array.isArray(obj.options) ||
    obj.a !== undefined ||
    obj.A !== undefined ||
    obj['أ'] !== undefined
  );
}

/**
 * Recursively flattens ANY nested JSON structure:
 * - flat array of question objects
 * - { subjects: [ { subject, chapters: [ { chapter, sections: [ { section, questions: [...] } ] } ] } ] }
 * - { "math": { "chapters": { "1": { "1.1": [...] } } } }
 * - { "فیزیا": { "بەشی ٢": [...] } }
 * - grouped array [ { subject, chapter, section, questions: [...] }, ... ]
 */
function flattenJsonNode(
  node: unknown,
  ctx: FlattenedJsonItem['context'],
  out: FlattenedJsonItem[]
): void {
  if (!node) return;

  if (Array.isArray(node)) {
    for (const item of node) {
      if (item && typeof item === 'object') {
        flattenJsonNode(item, ctx, out);
      }
    }
    return;
  }

  if (typeof node !== 'object') return;
  const obj = node as Record<string, unknown>;

  if (isQuestionObject(obj)) {
    out.push({ obj, context: ctx });
    return;
  }

  const nextCtx: FlattenedJsonItem['context'] = { ...ctx };
  const subField = obj.subjectId ?? obj.subject ?? obj['بابەت'];
  const chField = obj.chapterId ?? obj.chapter ?? obj['بەند'] ?? obj['بەش'];
  const secField = obj.sectionId ?? obj.section ?? obj['کەرت'];
  if (typeof subField === 'string') nextCtx.subjectRaw = subField;
  if (typeof chField === 'string' || typeof chField === 'number') nextCtx.chapterRaw = String(chField);
  if (typeof secField === 'string' || typeof secField === 'number') nextCtx.sectionRaw = String(secField);

  if (obj.year !== undefined || obj['ساڵ'] !== undefined) {
    const yr = Number(normalizeDigits(String(obj.year ?? obj['ساڵ'])));
    if (Number.isInteger(yr) && yr >= 2013 && yr <= 2026) nextCtx.year = yr;
  }
  if (typeof obj.round === 'string' || typeof obj['خول'] === 'string') {
    nextCtx.round = extractYearAndRound(
      String(obj.round ?? obj['خول']),
      nextCtx.year ?? 2025,
      nextCtx.round ?? 'خولی ١'
    ).round;
  }

  // Known container arrays
  if (Array.isArray(obj.questions)) {
    flattenJsonNode(obj.questions, nextCtx, out);
    return;
  }
  if (Array.isArray(obj.items)) {
    flattenJsonNode(obj.items, nextCtx, out);
    return;
  }
  if (Array.isArray(obj.sections)) {
    flattenJsonNode(obj.sections, nextCtx, out);
    return;
  }
  if (Array.isArray(obj.chapters)) {
    flattenJsonNode(obj.chapters, nextCtx, out);
    return;
  }
  if (Array.isArray(obj.subjects)) {
    flattenJsonNode(obj.subjects, nextCtx, out);
    return;
  }

  // Generic dictionary traversal (e.g. { "فیزیا": { "بەشی ١": { "1.1": [...] } } })
  for (const [key, value] of Object.entries(obj)) {
    if (!value || typeof value !== 'object') continue;
    if (['subject', 'subjectId', 'بابەت', 'chapter', 'chapterId', 'بەند', 'بەش', 'section', 'sectionId', 'کەرت'].includes(key)) {
      continue;
    }

    const childCtx: FlattenedJsonItem['context'] = { ...nextCtx };
    const lowerKey = key.toLowerCase();

    if (lowerKey === 'chapters' || lowerKey === 'sections' || lowerKey === 'subjects' || lowerKey === 'data' || lowerKey === 'bank') {
      flattenJsonNode(value, childCtx, out);
      continue;
    }

    const maybeSubject = resolveSubjectId(key);
    if (maybeSubject) {
      childCtx.subjectRaw = key;
    } else if (/^\d+\s*[.\-]\s*\d+$/.test(normalizeDigits(key)) || /کەرت|section|sec/i.test(key) || /^(?:math|phy)-\d+-\d+$/i.test(key)) {
      childCtx.sectionRaw = key;
    } else if (/بەش|بەند|chapter|ch|unit/i.test(key) || /^(?:math|phy)-c\d+$/i.test(key) || /^\d+$/.test(normalizeDigits(key))) {
      childCtx.chapterRaw = key;
    }

    flattenJsonNode(value, childCtx, out);
  }
}

function finalizeResult(
  questions: Question[],
  errors: string[],
  warnings: string[],
  excludedSkipped: number,
  formatDetected: BulkImportResult['formatDetected']
): BulkImportResult {
  const yearsFound = Array.from(new Set(questions.map((q) => q.year))).sort((a, b) => b - a);
  return {
    questions,
    errors,
    warnings,
    excludedSkipped,
    yearsFound,
    distribution: buildDistribution(questions),
    formatDetected,
  };
}

/**
 * Parses flat OR nested JSON structures with automatic Subject/Chapter/Section routing.
 */
function parseJsonBulk(raw: string, defaults: BulkImportDefaults): BulkImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const questions: Question[] = [];
  let excludedSkipped = 0;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    return finalizeResult(
      [],
      [`هەڵە لە کۆدی JSON: ${err instanceof Error ? err.message : 'فۆرماتەکە هەڵەیە'}`],
      [],
      0,
      'json'
    );
  }

  const flattened: FlattenedJsonItem[] = [];
  flattenJsonNode(parsed, {}, flattened);

  // If flattenJsonNode found nothing nested, treat plain array items as direct errors so user sees why
  if (flattened.length === 0) {
    const rawList = Array.isArray(parsed) ? parsed : [parsed];
    rawList.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        errors.push(`پرسیاری ژمارە ${idx + 1}: داتاکە نادروستە.`);
        return;
      }
      const obj = item as Record<string, unknown>;
      const prompt = String(obj.prompt ?? obj.question ?? obj.text ?? obj.q ?? '').trim();
      if (!prompt) {
        errors.push(`پرسیاری ژمارە ${idx + 1}: دەقی پرسیارەکە بەتاڵە.`);
        return;
      }
      errors.push(`پرسیاری ژمارە ${idx + 1}: پێویستە ٤ هەڵبژاردنی تەواو (A, B, C, D) هەبێت.`);
    });
    return finalizeResult([], errors, warnings, 0, 'json');
  }

  flattened.forEach(({ obj, context }, idx) => {
    const prompt = String(obj.prompt ?? obj.question ?? obj.text ?? obj.q ?? '').trim();
    if (!prompt) {
      errors.push(`پرسیاری ژمارە ${idx + 1}: دەقی پرسیارەکە بەتاڵە.`);
      return;
    }

    let choicesArr: string[] = [];
    if (Array.isArray(obj.choices)) {
      choicesArr = obj.choices.map((c) => String(c ?? '').trim());
    } else if (Array.isArray(obj.options)) {
      choicesArr = obj.options.map((c) => String(c ?? '').trim());
    } else {
      choicesArr = [
        String(obj.a ?? obj.A ?? obj['أ'] ?? '').trim(),
        String(obj.b ?? obj.B ?? obj['ب'] ?? '').trim(),
        String(obj.c ?? obj.C ?? obj['ج'] ?? '').trim(),
        String(obj.d ?? obj.D ?? obj['د'] ?? '').trim(),
      ];
    }

    if (choicesArr.length !== 4 || choicesArr.some((c) => !c)) {
      errors.push(`پرسیاری ژمارە ${idx + 1}: پێویستە ٤ هەڵبژاردنی تەواو (A, B, C, D) هەبێت.`);
      return;
    }

    let correctIdx = parseCorrectToken(obj.correctIndex ?? obj.correct ?? obj.answer ?? obj.ans ?? obj['وەڵام']);
    if (correctIdx === null) {
      const starIdx = choicesArr.findIndex((c) => /^\*/.test(c) || /\*$/.test(c));
      if (starIdx >= 0 && starIdx <= 3) {
        correctIdx = starIdx as 0 | 1 | 2 | 3;
        choicesArr = choicesArr.map((c) => c.replace(/^\*+|\*+$/g, '').trim());
      }
    }
    if (correctIdx === null) {
      warnings.push(
        `پرسیاری ژمارە ${idx + 1}: وەڵامی دروست دیاری نەکرابوو، بە شێوەی سەرەتایی A دانرا.`
      );
      correctIdx = 0;
    }

    const routing = resolveRouting(
      {
        subjectRaw: String(obj.subjectId ?? obj.subject ?? obj['بابەت'] ?? context.subjectRaw ?? '').trim() || undefined,
        chapterRaw: String(obj.chapterId ?? obj.chapter ?? obj['بەند'] ?? obj['بەش'] ?? context.chapterRaw ?? '').trim() || undefined,
        sectionRaw: String(obj.sectionId ?? obj.section ?? obj['کەرت'] ?? context.sectionRaw ?? '').trim() || undefined,
      },
      defaults
    );

    if (routing.excluded) {
      excludedSkipped += 1;
      return;
    }

    const fallbackYear = context.year ?? defaults.year ?? 2025;
    const fallbackRound = context.round ?? defaults.round ?? 'خولی ١';
    const rawYear = obj.year ?? obj['ساڵ'];
    const parsedYear = rawYear !== undefined ? Number(normalizeDigits(String(rawYear))) : NaN;
    const meta = extractYearAndRound(prompt, fallbackYear, fallbackRound);
    const year = Number.isInteger(parsedYear) && parsedYear >= 2013 && parsedYear <= 2026 ? parsedYear : meta.year;
    const roundRaw = String(obj.round ?? obj['خول'] ?? '').trim();
    const round: ExamRound = roundRaw
      ? extractYearAndRound(roundRaw, year, fallbackRound).round
      : meta.round;

    const difficultyRaw = String(obj.difficulty ?? defaults.difficulty ?? 'مامناوەند');
    const difficulty: DifficultyLevel =
      difficultyRaw === 'ئاسان' || difficultyRaw === 'قورس' ? difficultyRaw : 'مامناوەند';

    const imageUrlRaw = String(obj.imageUrl ?? obj.image ?? obj['وێنە'] ?? '').trim();

    questions.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : makeId('adm', idx),
      subjectId: routing.subjectId,
      chapterId: routing.chapterId,
      sectionId: routing.sectionId,
      year,
      round,
      prompt,
      choices: [choicesArr[0], choicesArr[1], choicesArr[2], choicesArr[3]],
      correctIndex: correctIdx,
      explanation: String(
        obj.explanation ?? obj.solution ?? obj['شیکار'] ?? 'ئەم پرسیارە لە ڕێگەی دابەشکردنی ئۆتۆماتیکی ئەدمینەوە زیاد کراوە.'
      ).trim(),
      difficulty,
      dir: obj.dir === 'ltr' ? 'ltr' : 'rtl',
      imageUrl: imageUrlRaw || undefined,
      source: 'admin',
    });
  });

  if (excludedSkipped > 0) {
    warnings.unshift(
      `${excludedSkipped} پرسیار کە سەر بە بەشە تەرککراوەکانی ٢٠٢٥–٢٠٢٦ بوون، بە شێوەی ئۆتۆماتیکی لابران.`
    );
  }

  return finalizeResult(questions, errors, warnings, excludedSkipped, 'json');
}

interface TextHeaderUpdate {
  matched: boolean;
  subjectRaw?: string;
  chapterRaw?: string;
  sectionRaw?: string;
  year?: number;
  round?: ExamRound;
}

/**
 * Recognizes standalone header lines inside a combined plain-text paste, e.g.:
 *   === فیزیا ===
 *   ## بەشی ٢
 *   ### کەرتی 2.1
 *   [بیرکاری | بەشی ١ | کەرتی 1.2 | 2023 خولی ٢]
 *   بابەت: فیزیا
 *   بەند: 3
 *   کەرت: 3.1
 *   ساڵ: 2020 خولی ١
 */
function parseHeaderLine(line: string, currentYear: number, currentRound: ExamRound): TextHeaderUpdate {
  const trimmed = line.trim();
  if (!trimmed) return { matched: false };

  // Never treat a question choice or numbered question as a header
  if (/^(\*)?\s*[A-Da-dأابجد]\s*[.)\-:]\s+/.test(trimmed)) return { matched: false };
  if (/^(?:correct|answer|ans|وەڵام|وڵام|راست|ڕاست|explanation|solution|شیکار|تێبینی|image|imageurl|وێنە)\s*[:=]/i.test(trimmed)) {
    return { matched: false };
  }

  // Bracketed or decorated pipe line: [فیزیا | بەشی ٢ | کەرتی 2.1 | 2023 خولی ١]
  const stripped = trimmed
    .replace(/^[\s#=\-*]+|[\s#=\-*]+$/g, '')
    .replace(/^\[(.+)\]$/, '$1')
    .trim();

  if (stripped.includes('|') || stripped.includes('—') || /^===|^###|^##|^#\s+/.test(trimmed) || /^\[.+\]$/.test(trimmed)) {
    const parts = stripped.split(/[|—/]/).map((p) => p.trim()).filter(Boolean);
    const upd: TextHeaderUpdate = { matched: false };
    for (const part of parts) {
      const norm = normalizeDigits(part);
      const sub = resolveSubjectId(part);
      if (sub && !/پرسیار/.test(part) && part.length <= 28) {
        upd.subjectRaw = part;
        upd.matched = true;
      } else if (/\d+\s*[.\-]\s*\d+/.test(norm) || /^(?:کەرت[یێ]?|section|sec)(?:\s|$|[:\-])/i.test(part)) {
        upd.sectionRaw = part;
        upd.matched = true;
      } else if (/^(?:بەش[یێ]?|بەند[یێ]?|chapter|ch|unit)(?:\s|$|[:\-])/i.test(part)) {
        upd.chapterRaw = part;
        upd.matched = true;
      } else if (/(201[3-9]|202[0-6])/.test(norm)) {
        const meta = extractYearAndRound(part, currentYear, currentRound);
        upd.year = meta.year;
        upd.round = meta.round;
        upd.matched = true;
      }
    }
    if (upd.matched) return upd;
  }

  // Key-value header lines: "بابەت: فیزیا", "بەشی: 2", "کەرتی: 2.1", "ساڵ: 2021 خولی ٢"
  const kvMatch = trimmed.match(/^(بابەت|subject|بەش[یێ]?|بەند[یێ]?|chapter|کەرت[یێ]?|section|ساڵ|سالی|year)\s*[:=]\s*(.+)$/i);
  if (kvMatch) {
    const key = kvMatch[1].toLowerCase();
    const val = kvMatch[2].trim();
    if (/بابەت|subject/.test(key)) return { matched: true, subjectRaw: val };
    if (/کەرت|section/.test(key)) return { matched: true, sectionRaw: val };
    if (/بەش|بەند|chapter/.test(key)) return { matched: true, chapterRaw: val };
    if (/ساڵ|سالی|year/.test(key)) {
      const meta = extractYearAndRound(val, currentYear, currentRound);
      return { matched: true, year: meta.year, round: meta.round };
    }
  }

  // Standalone short year header (e.g. "2022 خولی ١")
  const normLine = normalizeDigits(trimmed);
  if (trimmed.length <= 42 && /^(?:پرسیاری\s*)?(?:201[3-9]|202[0-6])\b/.test(normLine)) {
    const meta = extractYearAndRound(trimmed, currentYear, currentRound);
    return { matched: true, year: meta.year, round: meta.round };
  }

  return { matched: false };
}

/**
 * Parses a SINGLE combined plain-text paste where subjects, chapters, sections,
 * and years are separated inline with headers like `=== فیزیا ===`, `## بەشی ٢`, `### کەرتی 2.1`,
 * or `[بیرکاری | بەشی ١ | 1.2 | 2024 خولی ١]`.
 */
function parseTextBulk(raw: string, defaults: BulkImportDefaults): BulkImportResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const questions: Question[] = [];
  let excludedSkipped = 0;

  let runningSubject: string | undefined = defaults.subjectId;
  let runningChapter: string | undefined = defaults.chapterId;
  let runningSection: string | undefined = defaults.sectionId;
  let runningYear: number = defaults.year ?? 2025;
  let runningRound: ExamRound = defaults.round ?? 'خولی ١';

  // Stream-scan line-by-line so header lines cleanly split sections without forcing blank lines
  const lines = raw.replace(/\r\n/g, '\n').split('\n');

  interface PendingBlock {
    lines: string[];
    subjectRaw?: string;
    chapterRaw?: string;
    sectionRaw?: string;
    year: number;
    round: ExamRound;
  }

  const blocks: PendingBlock[] = [];
  let current: string[] = [];

  const flushCurrent = () => {
    const cleaned = current.map((l) => l.trim()).filter(Boolean);
    if (cleaned.length > 0) {
      blocks.push({
        lines: cleaned,
        subjectRaw: runningSubject,
        chapterRaw: runningChapter,
        sectionRaw: runningSection,
        year: runningYear,
        round: runningRound,
      });
    }
    current = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line || /^---+$/.test(line)) {
      // Only flush if current already has choices (avoids breaking prompt + options)
      if (current.some((l) => /^(\*)?\s*[A-Da-dأابجد]\s*[.)\-:]/.test(l))) {
        flushCurrent();
      }
      continue;
    }

    // Check inline section/chapter/subject/year header BEFORE collecting question lines
    const hdr = parseHeaderLine(line, runningYear, runningRound);
    if (hdr.matched) {
      flushCurrent();
      if (hdr.subjectRaw) {
        runningSubject = hdr.subjectRaw;
        // Reset chapter/section when switching subject unless same header specified them
        if (!hdr.chapterRaw) runningChapter = undefined;
        if (!hdr.sectionRaw) runningSection = undefined;
      }
      if (hdr.chapterRaw) {
        runningChapter = hdr.chapterRaw;
        if (!hdr.sectionRaw) runningSection = undefined;
      }
      if (hdr.sectionRaw) {
        runningSection = hdr.sectionRaw;
      }
      if (hdr.year !== undefined) runningYear = hdr.year;
      if (hdr.round !== undefined) runningRound = hdr.round;
      continue;
    }

    // Start new question block if a numbered question appears after choices were already collected
    const startsNewQ =
      /^(?:پرسیاری\s*)?(?:\d+|[٠-٩]+)\s*[.)\-]\s+/.test(line) &&
      current.some((l) => /^(\*)?\s*[A-Da-dأابجد]\s*[.)\-:]/.test(l));
    if (startsNewQ) {
      flushCurrent();
    }

    current.push(line);
  }
  flushCurrent();

  blocks.forEach((blk, idx) => {
    const promptLines: string[] = [];
    const choices: (string | null)[] = [null, null, null, null];
    let correctIdx: 0 | 1 | 2 | 3 | null = null;
    let explanation = '';
    let imageUrl = '';
    let localYear = blk.year;
    let localRound: ExamRound = blk.round;
    let localSubject = blk.subjectRaw;
    let localChapter = blk.chapterRaw;
    let localSection = blk.sectionRaw;

    for (const line of blk.lines) {
      const ansMatch = line.match(/^(?:correct|answer|ans|وەڵام|وڵام|راست|ڕاست)\s*[:=]\s*(.+)$/i);
      if (ansMatch) {
        const token = parseCorrectToken(ansMatch[1]);
        if (token !== null) correctIdx = token;
        continue;
      }

      const expMatch = line.match(/^(?:explanation|solution|شیکار|تێبینی)\s*[:=]\s*(.+)$/i);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }

      const imgMatch = line.match(/^(?:imageurl|image|وێنە)\s*[:=]\s*(.+)$/i);
      if (imgMatch) {
        imageUrl = imgMatch[1].trim();
        continue;
      }

      const yrMatch = line.match(/^(?:year|ساڵ|سالی)\s*[:=]\s*(.+)$/i);
      if (yrMatch) {
        const meta = extractYearAndRound(yrMatch[1], localYear, localRound);
        localYear = meta.year;
        localRound = meta.round;
        continue;
      }

      const routeMatch = line.match(/^(بابەت|subject|بەش[یێ]?|بەند[یێ]?|chapter|کەرت[یێ]?|section)\s*[:=]\s*(.+)$/i);
      if (routeMatch) {
        const k = routeMatch[1].toLowerCase();
        const v = routeMatch[2].trim();
        if (/بابەت|subject/.test(k)) localSubject = v;
        else if (/کەرت|section/.test(k)) localSection = v;
        else localChapter = v;
        continue;
      }

      // Choice line: "A) text", "B) *text", "*C) text", "أ) text"
      const chMatch = line.match(/^(\*)?\s*([A-Da-dأابجد])\s*[.)\-:]\s*(.+)$/);
      if (chMatch) {
        const starPrefix = Boolean(chMatch[1]);
        const letterIdx = parseCorrectToken(chMatch[2]);
        let choiceText = chMatch[3].trim();
        const starChoicePrefix = /^\*/.test(choiceText);
        const starSuffix = /\*$/.test(choiceText);
        if (starPrefix || starChoicePrefix || starSuffix) {
          choiceText = choiceText.replace(/^\*+|\*+$/g, '').trim();
          if (letterIdx !== null) correctIdx = letterIdx;
        }
        if (letterIdx !== null) {
          choices[letterIdx] = choiceText;
        }
        continue;
      }

      const cleanedLine =
        promptLines.length === 0
          ? line.replace(/^(?:پرسیاری\s*)?(?:\d+|[٠-٩]+|[Qq]\d*)\s*[.)\-:]\s*/, '').trim()
          : line;
      promptLines.push(cleanedLine);
    }

    const prompt = promptLines.join(' ').trim();
    if (!prompt) {
      errors.push(`بلۆکی ${idx + 1}: دەقی پرسیارەکە نەدۆزرایەوە.`);
      return;
    }
    if (choices.some((c) => !c)) {
      errors.push(
        `بلۆکی ${idx + 1} («${prompt.slice(0, 32)}...»): ٤ هەڵبژاردنی A, B, C, D تەواو نین.`
      );
      return;
    }

    const routing = resolveRouting(
      {
        subjectRaw: localSubject,
        chapterRaw: localChapter,
        sectionRaw: localSection,
      },
      defaults
    );

    if (routing.excluded) {
      excludedSkipped += 1;
      return;
    }

    const meta = extractYearAndRound(prompt, localYear, localRound);
    if (correctIdx === null) {
      warnings.push(
        `بلۆکی ${idx + 1}: وەڵامی دروست دیاری نەکرابوو، بە شێوەی سەرەتایی A دانرا.`
      );
      correctIdx = 0;
    }

    questions.push({
      id: makeId('adm', idx),
      subjectId: routing.subjectId,
      chapterId: routing.chapterId,
      sectionId: routing.sectionId,
      year: meta.year,
      round: meta.round,
      prompt,
      choices: [choices[0]!, choices[1]!, choices[2]!, choices[3]!],
      correctIndex: correctIdx,
      explanation: explanation || 'ئەم پرسیارە لە ڕێگەی دابەشکردنی ئۆتۆماتیکی ئەدمینەوە دانراوە.',
      difficulty: defaults.difficulty ?? 'مامناوەند',
      dir: 'rtl',
      imageUrl: imageUrl || undefined,
      source: 'admin',
    });
  });

  if (excludedSkipped > 0) {
    warnings.unshift(
      `${excludedSkipped} پرسیار کە سەر بە بەشە تەرککراوەکانی ٢٠٢٥–٢٠٢٦ بوون، بە شێوەی ئۆتۆماتیکی لابران.`
    );
  }

  return finalizeResult(questions, errors, warnings, excludedSkipped, 'text');
}

/**
 * Unified bulk code parser:
 * Automatically detects flat/nested JSON vs plain-text ministerial blocks with inline
 * subject/chapter/section/year headers, and distributes every question to its exact destination.
 */
export function parseBulkQuestions(
  raw: string,
  defaults: BulkImportDefaults = {}
): BulkImportResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return finalizeResult([], [], [], 0, 'empty');
  }

  const looksLikeJson =
    trimmed.startsWith('{') ||
    /^\[\s*(?:\{|\[|"|'|\]|-?\d|true\b|false\b|null\b)/i.test(trimmed);

  if (looksLikeJson) {
    return parseJsonBulk(trimmed, defaults);
  }
  return parseTextBulk(trimmed, defaults);
}

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  {
    subjects: [
      {
        subject: 'بیرکاری',
        chapters: [
          {
            chapter: 'بەشی ١',
            sections: [
              {
                section: '1.1',
                questions: [
                  {
                    prompt: 'نرخی $\\lim_{x\\to 2}(3x+1)$ یەکسانە بە:',
                    choices: ['$5$', '$6$', '$7$', '$8$'],
                    correct: 'C',
                    year: 2024,
                    round: 'خولی ١',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        subject: 'فیزیا',
        chapters: [
          {
            chapter: 'بەشی ٢',
            sections: [
              {
                section: '2.1',
                questions: [
                  {
                    prompt: 'یەکەی پێوانی زەبر بریتییە لە:',
                    choices: ['$\\text{N}\\cdot\\text{m}$', '$\\text{N/m}$', '$\\text{kg}\\cdot\\text{m/s}$', '$\\text{J/s}$'],
                    correct: 'A',
                    year: 2022,
                    round: 'خولی ٢',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

export const SAMPLE_TEXT_TEMPLATE = `=== فیزیا ===
## بەشی ٧
### کەرتی 7.3
1. لەیزەر ڕووناکییەکی چۆن دەردەکات؟ (2025 خولی ١)
A) ناهەوبار
B) *هاوبار و تاک ڕەنگ
C) فرە ڕەنگ
D) بڵاوبووەوە
شیکار: لەیزەر ڕووناکییەکی هاوبار و تاک ڕەنگ و ئاراستەکراو دەردەکات.

## بەشی ٥
### کەرتی 5.1
2. یەکەی پێوانی شاڵاوی موگناتیسی بریتییە لە: (2021 خولی ٢)
A) تێسلا
B) ئەمپێر
C) وێبەر
D) ڤۆڵت
وەڵام: C

=== بیرکاری ===
## بەشی ٣
### کەرتی 3.1
3. داتاشراوەی $x^3$ یەکسانە بە: (2019 خولی ١)
A) $3x^2$
B) $x^2$
C) $3x$
D) $2x^3$
وەڵام: A`;
