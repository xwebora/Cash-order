import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleRecover = () => {
    try {
      window.localStorage.removeItem('medland_cms_state_v1');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen flex items-center justify-center bg-[#FAF9F7] p-6 text-center text-[#14171A]"
        >
          <div className="max-w-sm w-full bg-white border border-neutral-200 rounded-2xl p-6 space-y-4 shadow-sm">
            <h1 className="text-base font-bold">تعذر عرض الصفحة مؤقتاً</h1>
            <p className="text-xs text-neutral-600 leading-relaxed">
              حدث خلل غير متوقع في بيانات العرض المخزنة على هذا المتصفح. اضغط أدناه لإعادة تحميل المنصة بالبيانات الأساسية.
            </p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="w-full h-10 rounded-xl bg-neutral-950 text-white text-xs font-semibold cursor-pointer"
            >
              إعادة تحميل المنصة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
