import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info', title = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-4), { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const iconMap = {
    success: <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 text-[#F97316] shrink-0" />,
    error: <XCircle className="h-5 w-5 text-[#DC2626] shrink-0" />,
    info: <Info className="h-5 w-5 text-[#F97316] shrink-0" />,
  };

  const borderMap = {
    success: 'border-[#16A34A]/30',
    warning: 'border-[#F97316]/40',
    error: 'border-[#DC2626]/30',
    info: 'border-[#E2E8F0]',
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-md animate-fade-in ${
              borderMap[toast.type] || borderMap.info
            }`}
          >
            {iconMap[toast.type] || iconMap.info}
            <div className="flex-1 min-w-0">
              {toast.title && (
                <p className="text-sm font-semibold text-[#1F2937]">{toast.title}</p>
              )}
              <p className="text-sm text-[#64748B] break-words">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#94A3B8] hover:text-[#1F2937] p-0.5 rounded transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
