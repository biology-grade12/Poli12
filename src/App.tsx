import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Bookmark,
  BookOpen,
  FileEdit,
  Home,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { APP_INFO, EXCLUDED_TOPICS, SUBJECT_MAP, SUBJECTS } from './data/curriculum';
import { QUESTIONS } from './data/questions';
import { auth, fetchUserProfile, signOutUser, updateUserDisplayName } from './lib/firebase';
import type {
  AppSettings,
  AppTab,
  ExamRound,
  HawlBdaState,
  Question,
  QuizConfig,
  QuizResult,
  SubjectId,
  UserProfile,
} from './types/app';
import {
  computeUpdatedStreak,
  filterQuestions,
  getActiveQuestions,
  pickQuizSessionQuestions,
  shuffleQuestions,
} from './utils/quizLogic';
import {
  createInitialState,
  DEFAULT_LOCKED_SUBJECTS,
  getTodayIsoDate,
  loadHawlBdaState,
  mergeAdminQuestionBank,
  saveHawlBdaState,
  toKurdishDigits,
} from './utils/storage';
import { AccountSettingsView } from './components/AccountSettingsView';
import { AdminPanelView } from './components/AdminPanelView';
import { BookmarksView } from './components/BookmarksView';
import { ExamsHubView } from './components/ExamsHubView';
import { HomeView } from './components/HomeView';
import { NotificationsModal } from './components/NotificationsModal';
import { QuizPlayer } from './components/QuizPlayer';
import { SubjectDetailView } from './components/SubjectDetailView';
import { BrandEmblem } from './components/SubjectIcons';
import { WelcomeScreen } from './components/WelcomeScreen';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'سەرەکی', icon: Home },
  { id: 'subjects', label: 'بەشەکان', icon: BookOpen },
  { id: 'exams', label: 'تاقیکردنەوە', icon: FileEdit },
  { id: 'bookmarks', label: 'پاشەکەوت', icon: Bookmark },
  { id: 'account', label: 'هەژمار', icon: UserRound },
];

export default function App() {
  const [state, setState] = useState<HawlBdaState>(() => {
    const loaded = loadHawlBdaState();
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !loaded.settings.onboardingCompleted) {
      return {
        ...loaded,
        user: loaded.user ?? {
          name: 'هێمن',
          provider: 'guest',
          createdAt: new Date().toISOString(),
        },
        settings: {
          ...loaded.settings,
          acceptedPolicy: true,
          onboardingCompleted: true,
        },
      };
    }
    return loaded;
  });

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId>('math');
  const [focusChapterId, setFocusChapterId] = useState<string | undefined>(undefined);
  const [examsInitialTab, setExamsInitialTab] = useState<'builder' | 'history' | 'excluded'>('builder');
  const [examsRenderKey, setExamsRenderKey] = useState(0);
  const [activeQuiz, setActiveQuiz] = useState<QuizConfig | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [lockedToast, setLockedToast] = useState('');

  // Merged real PDF bank + admin edits/additions minus deletions (for Admin management)
  const mergedQuestions = useMemo(
    () =>
      getActiveQuestions(
        mergeAdminQuestionBank(QUESTIONS, state),
        SUBJECTS,
        EXCLUDED_TOPICS
      ),
    [state.adminQuestions, state.editedQuestions, state.deletedQuestionIds]
  );

  // Student-facing active questions: strictly unlocked subjects + non-excluded 2025-2026 syllabus
  const activeQuestions = useMemo(() => {
    const lockedSet = new Set(state.lockedSubjects);
    return mergedQuestions.filter((q) => !lockedSet.has(q.subjectId));
  }, [mergedQuestions, state.lockedSubjects]);

  const quizQuestions = useMemo(() => {
    if (!activeQuiz) return [];
    const byId = new Map(activeQuestions.map((q) => [q.id, q]));
    return activeQuiz.questionIds
      .map((id) => byId.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeQuiz, activeQuestions]);

  // Sync theme & font classes onto <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark');
  }, [state.settings.theme]);

  useEffect(() => {
    saveHawlBdaState(state);
  }, [state]);

  // Hydrate authenticated Google user profile from Firestore once on auth state change.
  useEffect(() => {
    if (!auth) return;
    let active = true;
    let unsubscribe = () => {};
    try {
      unsubscribe = onAuthStateChanged(
        auth,
        async (firebaseUser) => {
          if (!active) return;
          if (firebaseUser && firebaseUser.emailVerified) {
            try {
              const remoteProfile = await fetchUserProfile(firebaseUser.uid);
              if (!active || !remoteProfile) return;
              setState((prev) => ({
                ...prev,
                user: remoteProfile,
              }));
            } catch (err) {
              console.error('Failed to hydrate Firestore user profile:', err);
            }
          } else if (!firebaseUser) {
            setState((prev) => {
              if (prev.user?.provider === 'google' && prev.user.uid) {
                return {
                  ...prev,
                  user: null,
                  settings: { ...prev.settings, onboardingCompleted: false },
                };
              }
              return prev;
            });
          }
        },
        (err) => {
          console.error('Firebase auth state error:', err);
        }
      );
    } catch (err) {
      console.error('Failed to subscribe to Firebase auth:', err);
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const fontFamilyClass =
    state.settings.fontFamily === 'ibm'
      ? 'font-ibm'
      : state.settings.fontFamily === 'naskh'
      ? 'font-naskh'
      : 'font-vazirmatn';

  const fontSizeClass =
    state.settings.fontSize === 'sm'
      ? 'text-scale-sm'
      : state.settings.fontSize === 'lg'
      ? 'text-scale-lg'
      : state.settings.fontSize === 'xl'
      ? 'text-scale-xl'
      : 'text-scale-md';

  // Handlers
  const updateSettings = (partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleCompleteOnboarding = (payload: {
    user: UserProfile;
    theme: AppSettings['theme'];
    fontSize: AppSettings['fontSize'];
    acceptedPolicy: boolean;
  }) => {
    setState((prev) => ({
      ...prev,
      user: payload.user,
      settings: {
        ...prev.settings,
        theme: payload.theme,
        fontSize: payload.fontSize,
        acceptedPolicy: payload.acceptedPolicy,
        onboardingCompleted: true,
      },
    }));
  };

  const handleLockedSubjectClick = (subjectName: string) => {
    setLockedToast(`بابەتی «${subjectName}» بەم زوانە دەکرێتەوە.`);
    window.setTimeout(() => setLockedToast(''), 2800);
  };

  const handleOpenSubject = (subjectId: SubjectId, chapterId?: string) => {
    if (state.lockedSubjects.includes(subjectId)) {
      handleLockedSubjectClick(SUBJECT_MAP[subjectId].name);
      return;
    }
    setSelectedSubjectId(subjectId);
    setFocusChapterId(chapterId);
    setActiveQuiz(null);
    setActiveTab('subjects');
  };

  const handleStartQuiz = (config: QuizConfig) => {
    if (config.questionIds.length === 0) return;
    setActiveQuiz(config);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartChapterQuiz = (chapterId: string) => {
    const sub = SUBJECT_MAP[selectedSubjectId];
    const ch = sub.chapters.find((c) => c.id === chapterId);
    const pool = filterQuestions(
      activeQuestions,
      SUBJECTS,
      { subjectId: selectedSubjectId, chapterId },
      EXCLUDED_TOPICS
    );
    const qs = pickQuizSessionQuestions(pool, 20, state.answeredQuestions);
    handleStartQuiz({
      id: `quiz-ch-${chapterId}-${Date.now()}`,
      title: ch?.title ?? sub.name,
      subtitle: `${sub.name} · ${toKurdishDigits(qs.length)} لە ${toKurdishDigits(pool.length)} پرسیار`,
      subjectId: selectedSubjectId,
      chapterId,
      mode: 'practice',
      questionIds: qs.map((q) => q.id),
    });
  };

  const handleStartSectionQuiz = (chapterId: string, sectionId: string) => {
    const sub = SUBJECT_MAP[selectedSubjectId];
    const ch = sub.chapters.find((c) => c.id === chapterId);
    const sec = ch?.sections.find((s) => s.id === sectionId);
    const pool = filterQuestions(
      activeQuestions,
      SUBJECTS,
      { subjectId: selectedSubjectId, chapterId, sectionId },
      EXCLUDED_TOPICS
    );
    const qs = pickQuizSessionQuestions(pool, 15, state.answeredQuestions);
    handleStartQuiz({
      id: `quiz-sec-${sectionId}-${Date.now()}`,
      title: sec ? `${sec.code} ${sec.title}` : ch?.title ?? sub.name,
      subtitle: `${sub.name} · ${ch?.title ?? ''}`,
      subjectId: selectedSubjectId,
      chapterId,
      sectionId,
      mode: 'practice',
      questionIds: qs.map((q) => q.id),
    });
  };

  const handleStartSubjectExam = (subjectId: SubjectId = selectedSubjectId) => {
    const sub = SUBJECT_MAP[subjectId];
    const pool = filterQuestions(activeQuestions, SUBJECTS, { subjectId }, EXCLUDED_TOPICS);
    const qs = pickQuizSessionQuestions(pool, 40, state.answeredQuestions);
    handleStartQuiz({
      id: `exam-sub-${subjectId}-${Date.now()}`,
      title: `تاقیکردنەوەی وزاری گشتی (${sub.name})`,
      subtitle: `${toKurdishDigits(qs.length)} پرسیار لە کۆی ${toKurdishDigits(pool.length)} · بەبێ تەرککراوەکان`,
      subjectId,
      mode: 'exam',
      questionIds: qs.map((q) => q.id),
      timeLimitSeconds: Math.max(300, qs.length * 90),
    });
  };

  const handleStartYearExam = (year: number) => {
    const sub = SUBJECT_MAP[selectedSubjectId];
    const pool = filterQuestions(
      activeQuestions,
      SUBJECTS,
      { subjectId: selectedSubjectId, year },
      EXCLUDED_TOPICS
    );
    const qs = pickQuizSessionQuestions(pool, 30, state.answeredQuestions);
    handleStartQuiz({
      id: `exam-yr-${selectedSubjectId}-${year}-${Date.now()}`,
      title: `${sub.name} — ئەسیلەی ساڵی ${toKurdishDigits(year)}`,
      subtitle: `${toKurdishDigits(qs.length)} پرسیاری وزاری`,
      subjectId: selectedSubjectId,
      year,
      mode: 'practice',
      questionIds: qs.map((q) => q.id),
    });
  };

  const handleStartQuickQuiz = () => {
    const qs = pickQuizSessionQuestions(activeQuestions, 10, state.answeredQuestions);
    handleStartQuiz({
      id: `quiz-quick-${Date.now()}`,
      title: 'تاقیکردنەوەی خێرا (١٠ پرسیار)',
      subtitle: 'هەموو بابەتەکان (بەبێ تەرککراوەکان)',
      mode: 'practice',
      questionIds: qs.map((q) => q.id),
    });
  };

  const handleToggleBookmark = (questionId: string) => {
    setState((prev) => {
      const exists = prev.bookmarks.includes(questionId);
      return {
        ...prev,
        bookmarks: exists
          ? prev.bookmarks.filter((id) => id !== questionId)
          : [questionId, ...prev.bookmarks],
      };
    });
  };

  const handleRecordAnswer = (questionId: string, selectedIndex: number, correct: boolean) => {
    setState((prev) => {
      const streak = computeUpdatedStreak(prev.streakDays, prev.lastStudyDate, getTodayIsoDate());
      return {
        ...prev,
        answeredQuestions: {
          ...prev.answeredQuestions,
          [questionId]: {
            selectedIndex,
            correct,
            answeredAt: new Date().toISOString(),
          },
        },
        streakDays: streak.streakDays,
        lastStudyDate: streak.lastStudyDate,
      };
    });
  };

  const handleCompleteQuiz = (result: QuizResult) => {
    setState((prev) => {
      const streak = computeUpdatedStreak(prev.streakDays, prev.lastStudyDate, getTodayIsoDate());
      return {
        ...prev,
        quizHistory: [result, ...prev.quizHistory].slice(0, 40),
        streakDays: streak.streakDays,
        lastStudyDate: streak.lastStudyDate,
      };
    });
  };

  const handleOpenExcludedList = () => {
    setExamsInitialTab('excluded');
    setExamsRenderKey((k) => k + 1);
    setActiveQuiz(null);
    setActiveTab('exams');
  };

  const handleResetProgress = () => {
    const fresh = createInitialState();
    setState((prev) => ({
      ...fresh,
      user: prev.user,
      settings: prev.settings,
      answeredQuestions: {},
      bookmarks: [],
      quizHistory: [],
      streakDays: 0,
      lastStudyDate: '',
    }));
  };

  const handleUpdateUser = async (nextUser: UserProfile) => {
    if (
      auth &&
      nextUser.provider === 'google' &&
      nextUser.uid &&
      auth.currentUser?.uid === nextUser.uid
    ) {
      const savedName = await updateUserDisplayName(nextUser.uid, nextUser.name);
      setState((prev) => ({ ...prev, user: { ...nextUser, name: savedName } }));
      return;
    }
    setState((prev) => ({ ...prev, user: nextUser }));
  };

  const handleSwitchAccount = async () => {
    if (auth?.currentUser) {
      try {
        await signOutUser();
      } catch (err) {
        console.error('Firebase signOut error:', err);
      }
    }
    setState((prev) => ({
      ...prev,
      user: prev.user?.provider === 'google' ? null : prev.user,
      settings: { ...prev.settings, onboardingCompleted: false },
    }));
  };

  // Admin handlers
  const handleToggleSubjectLock = (subjectId: SubjectId) => {
    setState((prev) => {
      const exists = prev.lockedSubjects.includes(subjectId);
      const next = exists
        ? prev.lockedSubjects.filter((id) => id !== subjectId)
        : [...prev.lockedSubjects, subjectId];
      // If current selected subject just got locked, fall back to first unlocked
      if (!exists && selectedSubjectId === subjectId) {
        const firstUnlocked = SUBJECTS.find((s) => !next.includes(s.id));
        if (firstUnlocked) setSelectedSubjectId(firstUnlocked.id);
      }
      return { ...prev, lockedSubjects: next };
    });
  };

  const handleAddQuestion = (q: Question) => {
    setState((prev) => ({
      ...prev,
      adminQuestions: [q, ...prev.adminQuestions],
    }));
  };

  const handleAddBulkQuestions = (qs: Question[]) => {
    setState((prev) => ({
      ...prev,
      adminQuestions: [...qs, ...prev.adminQuestions],
    }));
  };

  const handleUpdateQuestion = (q: Question) => {
    setState((prev) => {
      const isAdminQ = prev.adminQuestions.some((item) => item.id === q.id);
      if (isAdminQ) {
        return {
          ...prev,
          adminQuestions: prev.adminQuestions.map((item) => (item.id === q.id ? q : item)),
        };
      }
      return {
        ...prev,
        editedQuestions: { ...prev.editedQuestions, [q.id]: q },
      };
    });
  };

  const handleDeleteQuestion = (id: string) => {
    setState((prev) => ({
      ...prev,
      adminQuestions: prev.adminQuestions.filter((item) => item.id !== id),
      deletedQuestionIds: prev.deletedQuestionIds.includes(id)
        ? prev.deletedQuestionIds
        : [...prev.deletedQuestionIds, id],
      bookmarks: prev.bookmarks.filter((b) => b !== id),
    }));
  };

  const handleResetAdminOverrides = () => {
    setState((prev) => ({
      ...prev,
      lockedSubjects: [...DEFAULT_LOCKED_SUBJECTS],
      adminQuestions: [],
      editedQuestions: {},
      deletedQuestionIds: [],
      announcement: '',
    }));
  };

  const handleImportStateBackup = (incoming: Partial<HawlBdaState>) => {
    setState((prev) => ({
      ...prev,
      lockedSubjects: Array.isArray(incoming.lockedSubjects)
        ? incoming.lockedSubjects
        : prev.lockedSubjects,
      adminQuestions: Array.isArray(incoming.adminQuestions)
        ? incoming.adminQuestions
        : prev.adminQuestions,
      editedQuestions:
        incoming.editedQuestions && typeof incoming.editedQuestions === 'object'
          ? incoming.editedQuestions
          : prev.editedQuestions,
      deletedQuestionIds: Array.isArray(incoming.deletedQuestionIds)
        ? incoming.deletedQuestionIds
        : prev.deletedQuestionIds,
      announcement:
        typeof incoming.announcement === 'string' ? incoming.announcement : prev.announcement,
    }));
  };

  // Show Welcome / Onboarding screen if not completed
  if (!state.settings.onboardingCompleted || !state.user) {
    return (
      <div className={`${fontFamilyClass} ${fontSizeClass}`}>
        <WelcomeScreen
          initialTheme={state.settings.theme}
          initialFontSize={state.settings.fontSize}
          onComplete={handleCompleteOnboarding}
        />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen bg-[#F4F6FA] dark:bg-[#0D1520] text-slate-900 dark:text-slate-100 transition-colors duration-200 ${fontFamilyClass} ${fontSizeClass}`}
    >
      {/* Desktop RTL Sidebar (right edge) */}
      <aside className="hidden lg:flex fixed top-0 bottom-0 right-0 w-[260px] bg-white dark:bg-[#131D2B] border-l border-slate-200/80 dark:border-slate-800 flex-col p-5 z-30">
        <div className="flex items-center gap-3 pb-6 border-b border-slate-100 dark:border-slate-800">
          <BrandEmblem className="w-11 h-11" />
          <div className="min-w-0">
            <div className="font-extrabold text-lg text-slate-900 dark:text-white leading-tight">
              {APP_INFO.englishName}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {APP_INFO.name} · ڤێرژن {APP_INFO.version}
            </div>
          </div>
        </div>

        <nav className="flex-1 py-5 space-y-1.5" aria-label="سەرەکی">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id && !activeQuiz;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveQuiz(null);
                  setActiveTab(item.id);
                }}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/18 dark:text-indigo-200'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <button
            type="button"
            onClick={() =>
              updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="w-full h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-[#1C2A3E] text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-between hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <span>{state.settings.theme === 'dark' ? 'دۆخی رووناک' : 'دۆخی تاریک'}</span>
            {state.settings.theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>

          <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center">
            دروستکەر: {APP_INFO.creator} · {APP_INFO.databaseName}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <main className="lg:pr-[260px] min-h-screen">
        <div className="max-w-4xl xl:max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-24 lg:pb-10">
          {adminOpen ? (
            <AdminPanelView
              state={state}
              allQuestions={mergedQuestions}
              onClose={() => setAdminOpen(false)}
              onToggleSubjectLock={handleToggleSubjectLock}
              onUpdateAnnouncement={(text) => setState((prev) => ({ ...prev, announcement: text }))}
              onAddQuestion={handleAddQuestion}
              onAddBulkQuestions={handleAddBulkQuestions}
              onUpdateQuestion={handleUpdateQuestion}
              onDeleteQuestion={handleDeleteQuestion}
              onResetAdminOverrides={handleResetAdminOverrides}
              onImportStateBackup={handleImportStateBackup}
            />
          ) : activeQuiz ? (
            <QuizPlayer
              config={activeQuiz}
              questions={quizQuestions}
              bookmarks={state.bookmarks}
              instantFeedback={state.settings.instantFeedbackInPractice}
              onToggleBookmark={handleToggleBookmark}
              onRecordAnswer={handleRecordAnswer}
              onCompleteQuiz={handleCompleteQuiz}
              onExit={() => setActiveQuiz(null)}
            />
          ) : activeTab === 'home' ? (
            <HomeView
              user={state.user}
              questions={activeQuestions}
              answeredQuestions={state.answeredQuestions}
              lockedSubjects={state.lockedSubjects}
              announcement={state.announcement}
              streakDays={state.streakDays}
              unreadNotifications={unreadCount}
              onOpenNotifications={() => setNotificationsOpen(true)}
              onSelectSubject={handleOpenSubject}
              onLockedSubjectClick={handleLockedSubjectClick}
              onStartQuickQuiz={handleStartQuickQuiz}
              onOpenAllSubjects={() => {
                const firstOpen = SUBJECTS.find((s) => !state.lockedSubjects.includes(s.id));
                if (firstOpen) {
                  setSelectedSubjectId(firstOpen.id);
                  setActiveTab('subjects');
                } else {
                  handleLockedSubjectClick('هەموو بابەتەکان');
                }
              }}
              onOpenExcludedList={handleOpenExcludedList}
              onOpenAccount={() => setActiveTab('account')}
            />
          ) : activeTab === 'subjects' ? (
            <SubjectDetailView
              subject={
                state.lockedSubjects.includes(selectedSubjectId)
                  ? SUBJECTS.find((s) => !state.lockedSubjects.includes(s.id)) ?? SUBJECT_MAP.math
                  : SUBJECT_MAP[selectedSubjectId]
              }
              allQuestions={activeQuestions}
              answeredQuestions={state.answeredQuestions}
              lockedSubjects={state.lockedSubjects}
              initialExpandedChapterId={focusChapterId}
              onBack={() => setActiveTab('home')}
              onStartChapterQuiz={handleStartChapterQuiz}
              onStartSectionQuiz={handleStartSectionQuiz}
              onStartSubjectExam={() => handleStartSubjectExam(selectedSubjectId)}
              onStartYearExam={handleStartYearExam}
              onOpenBookmarks={() => setActiveTab('bookmarks')}
              onSwitchSubject={(nextId) => {
                setSelectedSubjectId(nextId);
                setFocusChapterId(undefined);
              }}
              onLockedSubjectClick={handleLockedSubjectClick}
            />
          ) : activeTab === 'exams' ? (
            <ExamsHubView
              key={examsRenderKey}
              questions={activeQuestions}
              quizHistory={state.quizHistory}
              lockedSubjects={state.lockedSubjects}
              initialTab={examsInitialTab}
              onStartCustomQuiz={(params: {
                title: string;
                subtitle: string;
                subjectId?: SubjectId;
                year?: number;
                round?: ExamRound;
                mode: 'practice' | 'exam';
                questions: Question[];
              }) =>
                handleStartQuiz({
                  id: `custom-${Date.now()}`,
                  title: params.title,
                  subtitle: params.subtitle,
                  subjectId: params.subjectId,
                  year: params.year,
                  round: params.round,
                  mode: params.mode,
                  questionIds: params.questions.map((q) => q.id),
                  timeLimitSeconds:
                    params.mode === 'exam' ? Math.max(300, params.questions.length * 90) : undefined,
                })
              }
            />
          ) : activeTab === 'bookmarks' ? (
            <BookmarksView
              questions={activeQuestions}
              bookmarks={state.bookmarks}
              onRemoveBookmark={handleToggleBookmark}
              onStartBookmarksQuiz={(subset) =>
                handleStartQuiz({
                  id: `bookmarks-${Date.now()}`,
                  title: 'تاقیکردنەوە لە پرسیارە پاشەکەوتکراوەکان',
                  subtitle: `${toKurdishDigits(subset.length)} پرسیار`,
                  mode: 'practice',
                  questionIds: shuffleQuestions(subset).map((q) => q.id),
                })
              }
            />
          ) : (
            <AccountSettingsView
              state={state}
              onUpdateUser={handleUpdateUser}
              onUpdateSettings={updateSettings}
              onOpenExcluded={handleOpenExcludedList}
              onResetProgress={handleResetProgress}
              onSwitchAccount={() => void handleSwitchAccount()}
              onUnlockAdmin={() => {
                setAdminOpen(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
      </main>

      {/* Non-blocking inline toast for locked subjects */}
      {lockedToast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-bold shadow-2xl whitespace-nowrap"
        >
          {lockedToast}
        </div>
      )}

      {/* Mobile Fixed Bottom Navigation Bar (5 tabs, <=15% viewport height, RTL order matching screenshots) */}
      <nav
        aria-label="گەڕانی سەرەکی مۆبایل"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111A27]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-5 h-16 pb-safe"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id && !activeQuiz;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveQuiz(null);
                setActiveTab(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition min-h-[48px] ${
                active
                  ? 'text-[#3B82F6] dark:text-[#60A5FA] font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Notifications Drawer */}
      <NotificationsModal
        open={notificationsOpen}
        notifications={state.notifications}
        notificationsEnabled={state.settings.notificationsEnabled}
        dailyReminderTime={state.settings.dailyReminderTime}
        onClose={() => setNotificationsOpen(false)}
        onMarkAllRead={() =>
          setState((prev) => ({
            ...prev,
            notifications: prev.notifications.map((n) => ({ ...n, read: true })),
          }))
        }
        onToggleEnabled={() =>
          updateSettings({ notificationsEnabled: !state.settings.notificationsEnabled })
        }
        onChangeReminderTime={(time) => updateSettings({ dailyReminderTime: time })}
      />
    </div>
  );
}
