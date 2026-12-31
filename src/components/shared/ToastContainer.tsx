import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from "lucide-react";
import { useStore } from '../../context/StoreContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-20 md:bottom-6 right-4 z-[90] flex flex-col gap-2 max-w-[calc(100vw-2rem)] w-80 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-3 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toast.tone === 'error'
              ? 'bg-red-50 dark:bg-red-950/90 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'
              : toast.tone === 'info'
                ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-jeemko-navy dark:text-slate-100'
                : 'bg-jeemko-navy dark:bg-emerald-950 border-slate-800 dark:border-emerald-700 text-white'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-jeemko-red shrink-0 mt-0.5" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{toast.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
            aria-label="Fermer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
