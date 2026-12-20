import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Database,
  Download,
  ImagePlus,
  Layers,
  Lock,
  LockOpen,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_INFO, AVAILABLE_YEARS, SUBJECT_MAP, SUBJECTS } from '../data/curriculum';
import type {
  DifficultyLevel,
  ExamRound,
  HawlBdaState,
  Question,
  SubjectId,
} from '../types/app';
import {
  parseBulkQuestions,
  SAMPLE_JSON_TEMPLATE,
  SAMPLE_TEXT_TEMPLATE,
} from '../utils/bulkImportParser';
import { formatQuestionMeta, toKurdishDigits } from '../utils/storage';
import { MathText } from './MathText';

interface AdminPanelViewProps {
  state: HawlBdaState;
  allQuestions: Question[];
  onClose: () => void;
  onToggleSubjectLock: (subjectId: SubjectId) => void;
  onUpdateAnnouncement: (text: string) => void;
  onAddQuestion: (q: Question) => void;
  onAddBulkQuestions: (qs: Question[]) => void;
  onUpdateQuestion: (q: Question) => void;
  onDeleteQuestion: (id: string) => void;
  onResetAdminOverrides: () => void;
  onImportStateBackup: (incoming: Partial<HawlBdaState>) => void;
}

type AdminTab = 'subjects' | 'questions' | 'bulk' | 'database';

const ROUNDS: ExamRound[] = ['خولی ١', 'خولی ٢', 'بەرایی'];
const DIFFICULTIES: DifficultyLevel[] = ['ئاسان', 'مامناوەند', 'قورس'];
const LETTERS = ['A', 'B', 'C', 'D'];

export function AdminPanelView({
  state,
  allQuestions,
  onClose,
  onToggleSubjectLock,
  onUpdateAnnouncement,
  onAddQuestion,
  onAddBulkQuestions,
  onUpdateQuestion,
  onDeleteQuestion,
  onResetAdminOverrides,
  onImportStateBackup,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>('subjects');
  const [toast, setToast] = useState('');

  // Subjects tab
  const [announceDraft, setAnnounceDraft] = useState(state.announcement);

  // Questions CRUD tab
  const [filterSubject, setFilterSubject] = useState<SubjectId | 'all'>('all');
  const [searchQ, setSearchQ] = useState('');
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Single question editor state
  const [formSubject, setFormSubject] = useState<SubjectId>('physics');
  const [formChapter, setFormChapter] = useState('phy-c1');
  const [formSection, setFormSection] = useState('phy-1-1');
  const [formYear, setFormYear] = useState(2025);
  const [formRound, setFormRound] = useState<ExamRound>('خولی ١');
  const [formDifficulty, setFormDifficulty] = useState<DifficultyLevel>('مامناوەند');
  const [formPrompt, setFormPrompt] = useState('');
  const [formChoices, setFormChoices] = useState<[string, string, string, string]>(['', '', '', '']);
  const [formCorrect, setFormCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [formExplanation, setFormExplanation] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Bulk importer tab
  const [bulkSubject, setBulkSubject] = useState<SubjectId>('physics');
  const [bulkChapter, setBulkChapter] = useState('phy-c1');
  const [bulkSection, setBulkSection] = useState('phy-1-1');
  const [bulkYear, setBulkYear] = useState(2025);
  const [bulkRound, setBulkRound] = useState<ExamRound>('خولی ١');
  const [bulkCode, setBulkCode] = useState('');
  const [showBulkPreview, setShowBulkPreview] = useState(false);
  const [showBulkFallback, setShowBulkFallback] = useState(false);

  // Backup tab
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2800);
  };

  const countBySubject = useMemo(() => {
    const map = new Map<SubjectId, number>();
    for (const q of allQuestions) {
      map.set(q.subjectId, (map.get(q.subjectId) ?? 0) + 1);
    }
    return map;
  }, [allQuestions]);

  const filteredQuestions = useMemo(() => {
    const query = searchQ.trim().toLowerCase();
    return allQuestions
      .filter((q) => (filterSubject === 'all' ? true : q.subjectId === filterSubject))
      .filter((q) => {
        if (!query) return true;
        return (
          q.prompt.toLowerCase().includes(query) ||
          String(q.year).includes(query) ||
          q.round.includes(query) ||
          q.id.toLowerCase().includes(query)
        );
      })
      .slice(0, 80);
  }, [allQuestions, filterSubject, searchQ]);

  const parsedBulk = useMemo(
    () =>
      parseBulkQuestions(
        bulkCode,
        showBulkFallback
          ? {
              subjectId: bulkSubject,
              chapterId: bulkChapter,
              sectionId: bulkSection,
              year: bulkYear,
              round: bulkRound,
            }
          : {}
      ),
    [bulkCode, showBulkFallback, bulkSubject, bulkChapter, bulkSection, bulkYear, bulkRound]
  );

  const openEditorForNew = () => {
    const sub = SUBJECT_MAP[formSubject];
    const ch = sub.chapters[0];
    setEditingQuestion(null);
    setIsCreatingNew(true);
    setFormChapter(ch?.id ?? '');
    setFormSection(ch?.sections[0]?.id ?? '');
    setFormYear(2025);
    setFormRound('خولی ١');
    setFormDifficulty('مامناوەند');
    setFormPrompt('');
    setFormChoices(['', '', '', '']);
    setFormCorrect(0);
    setFormExplanation('');
    setFormImageUrl('');
  };

  const openEditorForQuestion = (q: Question) => {
    setEditingQuestion(q);
    setIsCreatingNew(false);
    setFormSubject(q.subjectId);
    setFormChapter(q.chapterId);
    setFormSection(q.sectionId);
    setFormYear(q.year);
    setFormRound(q.round);
    setFormDifficulty(q.difficulty);
    setFormPrompt(q.prompt);
    setFormChoices([...q.choices] as [string, string, string, string]);
    setFormCorrect(q.correctIndex);
    setFormExplanation(q.explanation);
    setFormImageUrl(q.imageUrl ?? '');
  };

  const handleImageFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormImageUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSingleQuestion = () => {
    if (!formPrompt.trim() || formChoices.some((c) => !c.trim())) {
      showToast('تکایە دەقی پرسیار و هەموو ٤ هەڵبژاردنەکە پڕ بکەرەوە.');
      return;
    }

    const payload: Question = {
      id: editingQuestion ? editingQuestion.id : `adm-${Date.now().toString(36)}`,
      subjectId: formSubject,
      chapterId: formChapter,
      sectionId: formSection,
      year: formYear,
      round: formRound,
      difficulty: formDifficulty,
      prompt: formPrompt.trim(),
      choices: [
        formChoices[0].trim(),
        formChoices[1].trim(),
        formChoices[2].trim(),
        formChoices[3].trim(),
      ],
      correctIndex: formCorrect,
      explanation: formExplanation.trim() || 'شیکار لە لایەن ئەدمینەوە دانراوە.',
      dir: formSubject === 'english' ? 'ltr' : 'rtl',
      imageUrl: formImageUrl.trim() || undefined,
      source: 'admin',
    };

    if (editingQuestion) {
      onUpdateQuestion(payload);
      showToast('پرسیارەکە بە سەرکەوتوویی نوێکرایەوە.');
    } else {
      onAddQuestion(payload);
      showToast('پرسیاری نوێ زیاد کرا.');
    }
    setEditingQuestion(null);
    setIsCreatingNew(false);
  };

  const handleBulkImportConfirm = () => {
    if (parsedBulk.questions.length === 0) {
      showToast('هیچ پرسیارێکی دروست نەدۆزرایەوە بۆ زیادکردن.');
      return;
    }
    const count = parsedBulk.questions.length;
    const bucketCount = parsedBulk.distribution.length;
    onAddBulkQuestions(parsedBulk.questions);
    setBulkCode('');
    setShowBulkPreview(false);
    showToast(
      `${toKurdishDigits(count)} پرسیار بە شێوەی ئۆتۆماتیکی دابەشکران بەسەر ${toKurdishDigits(bucketCount)} کەرت و زیاد کران!`
    );
  };

  const handleExportDb = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hawl-bda-admin-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('پاشەکەوتی تەواوی داتابەیس دابەزێنرا.');
  };

  const handleImportDbFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<HawlBdaState>;
        onImportStateBackup(parsed);
        showToast('داتابەیسەکە بە سەرکەوتوویی هاوردەکرا.');
      } catch {
        showToast('هەڵە: فایلی JSON نادروستە.');
      }
    };
    reader.readAsText(file);
  };

  const formChapters = SUBJECT_MAP[formSubject]?.chapters ?? [];
  const formSections = formChapters.find((c) => c.id === formChapter)?.sections ?? [];
  const bulkChapters = SUBJECT_MAP[bulkSubject]?.chapters ?? [];
  const bulkSections = bulkChapters.find((c) => c.id === bulkChapter)?.sections ?? [];

  return (
    <div className="space-y-5 pb-14">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="گەڕانەوە بۆ ئەپ"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              پانێڵی بەڕێوەبردنی ئەدمین
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              کۆنترۆڵی تەواوی {APP_INFO.name} · {toKurdishDigits(allQuestions.length)} پرسیاری چالاک
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="h-9 px-4 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold hover:opacity-90 transition"
        >
          داخستنی پانێڵ
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-emerald-600 text-white px-4 py-3 text-sm font-semibold flex items-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-200/80 dark:bg-[#162131] border border-slate-200/60 dark:border-slate-700/60">
        {(
          [
            { id: 'subjects', label: 'بەشەکان', icon: Layers },
            { id: 'questions', label: 'پرسیارەکان', icon: Pencil },
            { id: 'bulk', label: 'زیادکردن بە کۆد', icon: Code2 },
            { id: 'database', label: 'داتابەیس', icon: Database },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`h-10 px-3 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap ${
                active
                  ? 'bg-white dark:bg-[#233247] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Subjects Lock/Unlock + Announcement */}
      {tab === 'subjects' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 sm:p-5 space-y-3">
            <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
              کردنەوە و داخستنی بەشەکان (بەم زوانە)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              هەر بابەتێک دابخرێت لەلایەن خوێندکارەوە نیشانی «بەم زوانە» دەدرێت و ڕێگە نادات بچێتە ژوورەوە.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {SUBJECTS.map((sub) => {
                const locked = state.lockedSubjects.includes(sub.id);
                const count = countBySubject.get(sub.id) ?? 0;
                return (
                  <div
                    key={sub.id}
                    className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
                      locked
                        ? 'bg-slate-50 dark:bg-[#101A28] border-slate-200 dark:border-slate-800'
                        : 'bg-emerald-50/50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {sub.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {toKurdishDigits(count)} پرسیار · {locked ? 'داخراوە (بەم زوانە)' : 'کراوەیە'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onToggleSubjectLock(sub.id);
                        showToast(
                          locked
                            ? `بابەتی ${sub.name} کرایەوە.`
                            : `بابەتی ${sub.name} داخرا (بەم زوانە).`
                        );
                      }}
                      className={`h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                        locked
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-amber-500 hover:bg-amber-600 text-white'
                      }`}
                    >
                      {locked ? <LockOpen className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{locked ? 'کردنەوە' : 'داخستن'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-slate-900 dark:text-white">
              <Megaphone className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>ئاگاداری سەرەکی (لە شاشەی سەرەکی پیشان دەدرێت)</span>
            </div>
            <input
              type="text"
              value={announceDraft}
              onChange={(e) => setAnnounceDraft(e.target.value)}
              placeholder="بۆ نموونە: پرسیارەکانی کیمیا بەم زوانە زیاد دەکرێن..."
              className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateAnnouncement(announceDraft.trim());
                  showToast('ئاگادارییەکە نوێکرایەوە.');
                }}
                className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                پاشەکەوتکردن
              </button>
              {announceDraft && (
                <button
                  type="button"
                  onClick={() => {
                    setAnnounceDraft('');
                    onUpdateAnnouncement('');
                    showToast('ئاگادارییەکە سڕایەوە.');
                  }}
                  className="h-9 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  لابردن
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Single Questions Manager (Add/Edit/Delete) */}
      {tab === 'questions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="گەڕان بەدوای پرسیار، ساڵ یان ID..."
                className="w-full h-10 pr-9 pl-3 rounded-xl bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>

            <select
              aria-label="فلتەر بەپێی بابەت"
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value as SubjectId | 'all')}
              className="h-10 px-3 rounded-xl bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="all">هەموو بابەتەکان</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({toKurdishDigits(countBySubject.get(s.id) ?? 0)})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openEditorForNew}
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>پرسیاری نوێ</span>
            </button>
          </div>

          {/* Add / Edit Form Card */}
          {(isCreatingNew || editingQuestion) && (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border-2 border-indigo-500/60 p-4 sm:p-5 space-y-3.5 shadow-md">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  {editingQuestion ? 'دەستکاریکردنی پرسیار' : 'زیادکردنی پرسیارێکی نوێ'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsCreatingNew(false);
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={formSubject}
                  onChange={(e) => {
                    const nextSub = e.target.value as SubjectId;
                    setFormSubject(nextSub);
                    const ch = SUBJECT_MAP[nextSub].chapters[0];
                    setFormChapter(ch?.id ?? '');
                    setFormSection(ch?.sections[0]?.id ?? '');
                  }}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {SUBJECTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  value={formChapter}
                  onChange={(e) => {
                    const chId = e.target.value;
                    setFormChapter(chId);
                    const ch = formChapters.find((c) => c.id === chId);
                    setFormSection(ch?.sections[0]?.id ?? '');
                  }}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {formChapters.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.title}
                    </option>
                  ))}
                </select>

                <select
                  value={formSection}
                  onChange={(e) => setFormSection(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {formSections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.code} {sec.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={formYear}
                  onChange={(e) => setFormYear(Number(e.target.value))}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {AVAILABLE_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {toKurdishDigits(y)}
                    </option>
                  ))}
                </select>
                <select
                  value={formRound}
                  onChange={(e) => setFormRound(e.target.value as ExamRound)}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {ROUNDS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  value={formDifficulty}
                  onChange={(e) => setFormDifficulty(e.target.value as DifficultyLevel)}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                rows={3}
                value={formPrompt}
                onChange={(e) => setFormPrompt(e.target.value)}
                placeholder="دەقی پرسیارەکە لێرە بنووسە (دەتوانیت $...$ بۆ فۆرمولای بیرکاری بەکار بهێنیت)..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {formChoices.map((ch, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="correctChoice"
                      checked={formCorrect === idx}
                      onChange={() => setFormCorrect(idx as 0 | 1 | 2 | 3)}
                      aria-label={`وەڵامی ڕاست ${LETTERS[idx]}`}
                      className="w-4 h-4 accent-emerald-600 shrink-0"
                    />
                    <span className="text-xs font-bold w-4 shrink-0">{LETTERS[idx]}</span>
                    <input
                      type="text"
                      value={ch}
                      onChange={(e) => {
                        const next = [...formChoices] as [string, string, string, string];
                        next[idx] = e.target.value;
                        setFormChoices(next);
                      }}
                      placeholder={`هەڵبژاردنی ${LETTERS[idx]}`}
                      className={`flex-1 h-10 px-3 rounded-xl border text-sm bg-slate-50 dark:bg-[#101A28] ${
                        formCorrect === idx
                          ? 'border-emerald-500 ring-1 ring-emerald-500/30'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <textarea
                rows={2}
                value={formExplanation}
                onChange={(e) => setFormExplanation(e.target.value)}
                placeholder="شیکار یان ڕێنمایی..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-sm"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  placeholder="لینکی وێنە (ئارەزوومەندانە) یان بارکردنی وێنە..."
                  className="flex-1 min-w-[200px] h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFileUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>وێنە لە ئامێر</span>
                </button>
              </div>

              {formImageUrl && (
                <div className="rounded-xl bg-white p-2 border border-slate-200 inline-flex items-center gap-3">
                  <img
                    src={formImageUrl}
                    alt="پێشبینی وێنە"
                    className="max-h-24 rounded-lg object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setFormImageUrl('')}
                    className="text-xs text-rose-600 font-semibold"
                  >
                    لابردن
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingQuestion(null);
                    setIsCreatingNew(false);
                  }}
                  className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold"
                >
                  پاشگەزبوونەوە
                </button>
                <button
                  type="button"
                  onClick={handleSaveSingleQuestion}
                  className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold"
                >
                  پاشەکەوتکردن
                </button>
              </div>
            </div>
          )}

          {/* Question List */}
          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {filteredQuestions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                هیچ پرسیارێک نەدۆزرایەوە.
              </div>
            ) : (
              filteredQuestions.map((q) => (
                <div key={q.id} className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {SUBJECT_MAP[q.subjectId]?.name} · {formatQuestionMeta(q.year, q.round)}
                      {q.imageUrl ? ' · 🖼 وێنەدار' : ''}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-900 dark:text-white line-clamp-2 leading-relaxed">
                      <MathText text={q.prompt} />
                    </div>
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      وەڵامی ڕاست ({LETTERS[q.correctIndex]}): <MathText text={q.choices[q.correctIndex]} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditorForQuestion(q)}
                      aria-label="دەستکاری"
                      className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteQuestion(q.id);
                        showToast('پرسیارەکە سڕایەوە.');
                      }}
                      aria-label="سڕینەوە"
                      className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-500/15 flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Auto-Distributing Single-Paste Bulk Code Importer */}
      {tab === 'bulk' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  دابەشکردنی ئۆتۆماتیکی بە یەک کۆد (بەبێ مەرجی بەش و ساڵ)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  هەموو پرسیارەکان بە یەکجار لێرە دابنێ (تەنانەت ١٥٠٠+ پرسیار). سیستەمەکە خۆی بابەت، بەند، کەرت، ساڵ و خول لە ناو کۆدەکەدا جیا دەکاتەوە و هەریەکە دەنێرێت بۆ شوێنی دروستی خۆی.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBulkCode(SAMPLE_TEXT_TEMPLATE);
                    setShowBulkPreview(true);
                  }}
                  className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold transition"
                >
                  نموونەی دەقی فرەبەش
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBulkCode(SAMPLE_JSON_TEMPLATE);
                    setShowBulkPreview(true);
                  }}
                  className="h-8 px-3 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold transition"
                >
                  نموونەی JSONی فرەبەش
                </button>
              </div>
            </div>

            <textarea
              dir={parsedBulk.formatDetected === 'json' ? 'ltr' : 'rtl'}
              rows={10}
              value={bulkCode}
              onChange={(e) => {
                setBulkCode(e.target.value);
                setShowBulkPreview(true);
              }}
              placeholder="هەموو پرسیارەکانت بە یەکجار لێرە دابنێ؛ خۆی بابەت و بەند و کەرت و ساڵەکان دابەش دەکات..."
              className={`w-full p-3.5 rounded-xl bg-slate-50 dark:bg-[#101A28] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                parsedBulk.formatDetected === 'json' ? 'font-mono text-left' : 'font-sans'
              }`}
            />

            {/* Optional collapsible fallback defaults (NEVER required!) */}
            <div className="rounded-xl bg-slate-50/70 dark:bg-[#101A28]/70 border border-slate-200/70 dark:border-slate-700/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowBulkFallback((prev) => !prev)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 transition"
              >
                <span>بژاردەی یەدەگ (ئارەزوومەندانە — تەنها ئەگەر پرسیارێک بابەت یان ساڵی تێدا نەبوو)</span>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400">
                  {showBulkFallback ? 'داخستن' : 'کردنەوە'}
                </span>
              </button>

              {showBulkFallback && (
                <div className="p-3 pt-1 grid grid-cols-2 sm:grid-cols-5 gap-2.5 border-t border-slate-200/60 dark:border-slate-700/50">
                  <select
                    value={bulkSubject}
                    onChange={(e) => {
                      const next = e.target.value as SubjectId;
                      setBulkSubject(next);
                      const ch = SUBJECT_MAP[next].chapters[0];
                      setBulkChapter(ch?.id ?? '');
                      setBulkSection(ch?.sections[0]?.id ?? '');
                    }}
                    className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={bulkChapter}
                    onChange={(e) => {
                      const chId = e.target.value;
                      setBulkChapter(chId);
                      const ch = bulkChapters.find((c) => c.id === chId);
                      setBulkSection(ch?.sections[0]?.id ?? '');
                    }}
                    className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {bulkChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={bulkSection}
                    onChange={(e) => setBulkSection(e.target.value)}
                    className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {bulkSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.code} {sec.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={bulkYear}
                    onChange={(e) => setBulkYear(Number(e.target.value))}
                    className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {AVAILABLE_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {toKurdishDigits(y)}
                      </option>
                    ))}
                  </select>

                  <select
                    value={bulkRound}
                    onChange={(e) => setBulkRound(e.target.value as ExamRound)}
                    className="h-9 px-2.5 rounded-lg bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 text-xs"
                  >
                    {ROUNDS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-0.5">
                <div>
                  دۆزراوەتەوە:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {toKurdishDigits(parsedBulk.questions.length)} پرسیار
                  </strong>
                  {parsedBulk.distribution.length > 0 && (
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold mr-2 tabular-nums">
                      · دابەشدەبێت بەسەر {toKurdishDigits(parsedBulk.distribution.length)} کەرت
                    </span>
                  )}
                  {parsedBulk.formatDetected !== 'empty' && (
                    <span className="text-slate-400 mr-2">
                      ({parsedBulk.formatDetected === 'json' ? 'JSON' : 'دەقی فرەبەش'})
                    </span>
                  )}
                </div>
                {parsedBulk.yearsFound.length > 0 && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    ساڵەکان: {parsedBulk.yearsFound.map((y) => toKurdishDigits(y)).join('، ')}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={parsedBulk.questions.length === 0}
                onClick={handleBulkImportConfirm}
                className="h-11 px-6 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-40 hover:brightness-110 transition"
              >
                <Upload className="w-4 h-4" />
                <span>دابەشکردن و زیادکردنی هەموو ({toKurdishDigits(parsedBulk.questions.length)})</span>
              </button>
            </div>

            {showBulkPreview && parsedBulk.errors.length > 0 && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-300 space-y-1">
                {parsedBulk.errors.slice(0, 6).map((err, i) => (
                  <div key={i}>• {err}</div>
                ))}
              </div>
            )}

            {showBulkPreview && parsedBulk.warnings.length > 0 && (
              <div className="rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 p-3 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                {parsedBulk.warnings.slice(0, 5).map((w, i) => (
                  <div key={i}>• {w}</div>
                ))}
              </div>
            )}
          </div>

          {/* Live Auto-Distribution Summary */}
          {showBulkPreview && parsedBulk.distribution.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border border-emerald-200/80 dark:border-emerald-500/30 p-4 space-y-2.5">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                نەخشەی دابەشبوونی ئۆتۆماتیکی (پێش زیادکردن)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {parsedBulk.distribution.map((bucket) => (
                  <div
                    key={`${bucket.subjectId}-${bucket.chapterId}-${bucket.sectionId}`}
                    className="rounded-xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/20 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {bucket.subjectName} — {bucket.chapterTitle}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        کەرتی {bucket.sectionCode} {bucket.sectionTitle}
                      </div>
                    </div>
                    <span className="shrink-0 font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {toKurdishDigits(bucket.count)} پرسیار
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Question Preview */}
          {showBulkPreview && parsedBulk.questions.length > 0 && (
            <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
              <div className="px-4 py-3 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#101A28]">
                پێشبینینی پرسیارە خوێندراوەکان ({toKurdishDigits(Math.min(10, parsedBulk.questions.length))} لە {toKurdishDigits(parsedBulk.questions.length)})
              </div>
              {parsedBulk.questions.slice(0, 10).map((q, idx) => {
                const sub = SUBJECT_MAP[q.subjectId];
                const ch = sub?.chapters.find((c) => c.id === q.chapterId);
                const sec = ch?.sections.find((s) => s.id === q.sectionId);
                return (
                  <div key={idx} className="p-3.5 space-y-1.5">
                    <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">
                      #{toKurdishDigits(idx + 1)} · {sub?.name ?? q.subjectId} · {ch?.title ?? q.chapterId} ({sec?.code ?? ''}) · {formatQuestionMeta(q.year, q.round)}
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      <MathText text={q.prompt} />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-xs">
                      {q.choices.map((c, cIdx) => (
                        <div
                          key={cIdx}
                          className={`px-2.5 py-1.5 rounded-lg border ${
                            cIdx === q.correctIndex
                              ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 text-emerald-800 dark:text-emerald-200 font-bold'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {LETTERS[cIdx]}) <MathText text={c} />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: Database Backup / Restore / Reset */}
      {tab === 'database' && (
        <div className="rounded-2xl bg-white dark:bg-[#162131] border border-slate-200/80 dark:border-slate-700/60 p-5 space-y-4">
          <h2 className="font-bold text-base text-slate-900 dark:text-white">
            بەڕێوەبردنی داتابەیس و پاشەکەوت
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] p-3">
              <div className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {toKurdishDigits(allQuestions.length)}
              </div>
              <div className="text-[11px] text-slate-500">کۆی پرسیارەکان</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] p-3">
              <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {toKurdishDigits(state.adminQuestions.length)}
              </div>
              <div className="text-[11px] text-slate-500">زیادکراوی ئەدمین</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] p-3">
              <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
                {toKurdishDigits(Object.keys(state.editedQuestions).length)}
              </div>
              <div className="text-[11px] text-slate-500">دەستکاریکراو</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#101A28] p-3">
              <div className="text-lg font-extrabold text-rose-600 dark:text-rose-400 tabular-nums">
                {toKurdishDigits(state.deletedQuestionIds.length)}
              </div>
              <div className="text-[11px] text-slate-500">سڕاوە</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleExportDb}
              className="h-10 px-4 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>دابەزاندنی Backup (JSON)</span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportDbFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
            >
              <Upload className="w-4 h-4" />
              <span>هاوردەکردنی Backup</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="h-10 px-4 rounded-xl text-rose-600 border border-rose-200 dark:border-rose-500/30 text-xs sm:text-sm font-semibold flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                <span>گەڕاندنەوە بۆ بنەڕەتی</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAdminOverrides();
                    setConfirmReset(false);
                    showToast('گۆڕانکارییەکانی ئەدمین سڕانەوە.');
                  }}
                  className="h-10 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold"
                >
                  دڵنیام
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs"
                >
                  نەخێر
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
