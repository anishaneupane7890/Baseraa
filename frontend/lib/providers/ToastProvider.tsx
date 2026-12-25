"use client";

import {
  createContext,
  useCallback,
  useContext,
  useId,
  useState,
} from "react";
import { IconCheckCircle, IconAlertCircle, IconX } from "@/components/ui/Icons";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  tone: ToastTone;
  message: string;
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const baseId = useId();

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = `${baseId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), 4500);
    },
    [baseId, dismiss],
  );

  const success = useCallback((msg: string) => notify(msg, "success"), [notify]);
  const error = useCallback((msg: string) => notify(msg, "error"), [notify]);
  const info = useCallback((msg: string) => notify(msg, "info"), [notify]);

  return (
    <ToastContext.Provider value={{ notify, success, error, info }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-[12px] border border-outline bg-surface-card px-4 py-3 text-sm text-ink shadow-lg"
          >
            {toast.tone === "success" && (
              <IconCheckCircle className="w-4 h-4 mt-0.5 shrink-0 text-status-approved" />
            )}
            {toast.tone === "error" && (
              <IconAlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-status-rejected" />
            )}
            {toast.tone === "info" && (
              <IconAlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
            )}
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-ink-secondary hover:text-ink transition-colors"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
