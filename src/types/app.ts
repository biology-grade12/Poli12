export type SubjectId =
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'kurdish'
  | 'english'
  | 'arabic'
  | 'islamic';

export type ExamRound = 'خولی ١' | 'خولی ٢' | 'تەواوکەری خولی ٢' | 'بەرایی' | 'بانکی بیرکاری';

export type DifficultyLevel = 'ئاسان' | 'مامناوەند' | 'قورس';

export type ThemeMode = 'dark' | 'light';

export type FontSizeOption = 'sm' | 'md' | 'lg' | 'xl';

export type FontFamilyOption = 'vazirmatn' | 'ibm' | 'naskh';

export type AccountProvider = 'google' | 'apple' | 'guest';

export type AppTab = 'home' | 'subjects' | 'exams' | 'bookmarks' | 'account';

export interface Section {
  id: string;
  code: string;
  title: string;
  excluded?: boolean;
  excludedNote?: string;
}

export interface Chapter {
  id: string;
  number: string;
  unitLabel?: string;
  title: string;
  description?: string;
  iconSymbol: string;
  sections: Section[];
  excluded?: boolean;
  excludedNote?: string;
}

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  subtitle: string;
  accentHex: string;
  gradientClass: string;
  softBgClass: string;
  iconBgClass: string;
  textAccentClass: string;
  borderAccentClass: string;
  chapters: Chapter[];
  rtlQuestions: boolean;
}

export interface ExcludedTopic {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  sectionLabel: string;
  topicTitle: string;
  pages: string;
}

export interface Question {
  id: string;
  subjectId: SubjectId;
  chapterId: string;
  sectionId: string;
  year: number;
  round: ExamRound;
  prompt: string;
  choices: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  difficulty: DifficultyLevel;
  dir?: 'rtl' | 'ltr';
  imageUrl?: string;
  source?: 'pdf' | 'admin';
}

export interface FormulaItem {
  id: string;
  subjectId: SubjectId;
  chapterId: string;
  title: string;
  expression: string;
  description: string;
}

export interface UserProfile {
  uid?: string;
  name: string;
  email?: string;
  photoURL?: string;
  provider: AccountProvider;
  createdAt: string;
}

export interface QuizConfig {
  id: string;
  title: string;
  subtitle: string;
  subjectId?: SubjectId;
  chapterId?: string;
  sectionId?: string;
  year?: number;
  round?: ExamRound;
  mode: 'practice' | 'exam';
  questionIds: string[];
  timeLimitSeconds?: number;
}

export interface QuizResult {
  id: string;
  title: string;
  subjectId?: SubjectId;
  chapterId?: string;
  sectionId?: string;
  mode: 'practice' | 'exam';
  totalQuestions: number;
  correctCount: number;
  scorePercent: number;
  durationSeconds: number;
  completedAt: string;
  answers: Record<string, number>;
  questionIds: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  read: boolean;
  category: 'syllabus' | 'reminder' | 'exam';
}

export interface AppSettings {
  theme: ThemeMode;
  fontSize: FontSizeOption;
  fontFamily: FontFamilyOption;
  notificationsEnabled: boolean;
  dailyReminderTime: string;
  instantFeedbackInPractice: boolean;
  soundEffects: boolean;
  acceptedPolicy: boolean;
  onboardingCompleted: boolean;
}

export interface HawlBdaState {
  version: string;
  databaseName: string;
  user: UserProfile | null;
  settings: AppSettings;
  bookmarks: string[];
  answeredQuestions: Record<string, { selectedIndex: number; correct: boolean; answeredAt: string }>;
  quizHistory: QuizResult[];
  streakDays: number;
  lastStudyDate: string;
  notifications: NotificationItem[];
  lockedSubjects: SubjectId[];
  adminQuestions: Question[];
  editedQuestions: Record<string, Question>;
  deletedQuestionIds: string[];
  announcement: string;
}
