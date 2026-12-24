import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function parseErrorMessage(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as { operationType?: string; path?: string; error?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('quota')) {
        return 'سنووری بەکارهێنانی داتابەیس بۆ ئەمڕۆ تەواو بووە. تکایە سبەینێ دووبارە هەوڵ بدەرەوە.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'دەسەڵاتی پێویستت نییە بۆ ئەم کردارە. تکایە دووبارە بە هەژماری گۆگڵ بچۆ ژوورەوە.';
      }
      return 'کێشەیەک لە پەیوەندیکردن بە داتابەیس ڕوویدا.';
    }
  } catch {
    // Non-JSON runtime error falls through to default message.
  }
  return 'کێشەیەکی چاوەڕواننەکراو ڕوویدا. تکایە پەڕەکە نوێ بکەرەوە.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: parseErrorMessage(error),
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F4F6FA] dark:bg-[#0D1520] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#162131] border border-slate-200 dark:border-slate-700 p-7 text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-extrabold">کێشەیەک ڕوویدا</h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>نوێکردنەوەی ئەپەکە</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
