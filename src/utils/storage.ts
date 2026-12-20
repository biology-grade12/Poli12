import { APP_INFO } from '../data/curriculum';
import type { HawlBdaState, NotificationItem, Question, SubjectId } from '../types/app';

const STORAGE_KEY = 'hawl_bda_db_v18_0_pdf';

export const DEFAULT_LOCKED_SUBJECTS: SubjectId[] = [
  'chemistry',
  'biology',
  'kurdish',
  'english',
  'arabic',
  'islamic',
];

export const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-pdf-bank',
    title: 'پرسیارە فەرمییەکانی بیرکاری و فیزیا دانران',
    body: 'پرسیارەکانی پێشوو سڕانەوە و تەنها پرسیارە ڕاستەقینەکانی بانکی بیرکاری و ئەسیلە وزارییەکانی فیزیا بە وێنە و دەقی خۆیانەوە دانران. بابەتەکانی تر بەم زوانە دەکرێنەوە.',
    timeLabel: 'نوێ',
    read: false,
    category: 'exam',
  },
  {
    id: 'n-syllabus',
    title: 'تەرککراوەکانی ٢٠٢٥ - ٢٠٢٦ بە تەواوی لادراون',
    body: 'لە بیرکاری (٤.٥، بەشی ٦ و ٧) و لە فیزیا (بەشی ٨ و ٩) بە تەواوی لادراون.',
    timeLabel: 'ئەمڕۆ',
    read: false,
    category: 'syllabus',
  },
  {
    id: 'n-reminder',
    title: 'بیرخەرەوەی ڕۆژانەی خوێندن',
    body: 'هەموو ڕۆژێک لانیکەم ١٠ پرسیاری وزاری شیکار بکە بۆ پاراستنی ڕیزبەندی خوێندنت.',
    timeLabel: 'دوێنێ',
    read: true,
    category: 'reminder',
  },
];

export function createInitialState(): HawlBdaState {
  return {
    version: APP_INFO.version,
    databaseName: APP_INFO.databaseName,
    user: null,
    settings: {
      theme: 'dark',
      fontSize: 'md',
      fontFamily: 'vazirmatn',
      notificationsEnabled: true,
      dailyReminderTime: '20:00',
      instantFeedbackInPractice: true,
      soundEffects: false,
      acceptedPolicy: false,
      onboardingCompleted: false,
    },
    bookmarks: [],
    answeredQuestions: {},
    quizHistory: [],
    streakDays: 1,
    lastStudyDate: '',
    notifications: DEFAULT_NOTIFICATIONS,
    lockedSubjects: [...DEFAULT_LOCKED_SUBJECTS],
    adminQuestions: [],
    editedQuestions: {},
    deletedQuestionIds: [],
    announcement: '',
  };
}

export function loadHawlBdaState(): HawlBdaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<HawlBdaState>;
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings ?? {}),
      },
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : defaults.bookmarks,
      answeredQuestions: parsed.answeredQuestions ?? defaults.answeredQuestions,
      quizHistory: Array.isArray(parsed.quizHistory) ? parsed.quizHistory : [],
      notifications:
        Array.isArray(parsed.notifications) && parsed.notifications.length > 0
          ? parsed.notifications
          : defaults.notifications,
      lockedSubjects: Array.isArray(parsed.lockedSubjects)
        ? parsed.lockedSubjects
        : [...DEFAULT_LOCKED_SUBJECTS],
      adminQuestions: Array.isArray(parsed.adminQuestions) ? parsed.adminQuestions : [],
      editedQuestions:
        parsed.editedQuestions && typeof parsed.editedQuestions === 'object'
          ? parsed.editedQuestions
          : {},
      deletedQuestionIds: Array.isArray(parsed.deletedQuestionIds)
        ? parsed.deletedQuestionIds
        : [],
      announcement: typeof parsed.announcement === 'string' ? parsed.announcement : '',
    };
  } catch {
    return createInitialState();
  }
}

export function saveHawlBdaState(state: HawlBdaState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or privacy mode fallback
  }
}

export function clearHawlBdaState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Merges base PDF questions with admin overrides (edits, deletions, and newly added questions).
 */
export function mergeAdminQuestionBank(
  baseQuestions: Question[],
  state: Pick<HawlBdaState, 'adminQuestions' | 'editedQuestions' | 'deletedQuestionIds'>
): Question[] {
  const deletedSet = new Set(state.deletedQuestionIds);
  const mergedBase = baseQuestions
    .filter((q) => !deletedSet.has(q.id))
    .map((q) => state.editedQuestions[q.id] ?? q);

  const mergedAdmin = state.adminQuestions
    .filter((q) => !deletedSet.has(q.id))
    .map((q) => state.editedQuestions[q.id] ?? q);

  return [...mergedAdmin, ...mergedBase];
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toKurdishDigits(input: string | number): string {
  const map: Record<string, string> = {
    '0': '٠',
    '1': '١',
    '2': '٢',
    '3': '٣',
    '4': '٤',
    '5': '٥',
    '6': '٦',
    '7': '٧',
    '8': '٨',
    '9': '٩',
  };
  return String(input).replace(/[0-9]/g, (d) => map[d] ?? d);
}

export function formatQuestionMeta(year: number, round: string): string {
  return year > 0 ? `${toKurdishDigits(year)} · ${round}` : round;
}
