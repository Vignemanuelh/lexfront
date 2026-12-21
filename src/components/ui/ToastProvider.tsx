"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, Info, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/cn";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  id: string;
  variant: ToastVariant;
  message: string;
  durationMs: number;
}

export interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant, durationMs?: number) => void;
  dismiss: (id: string) => void;
}

const NOOP_TOAST: ToastContextValue = {
  notify: () => {},
  dismiss: () => {},
};

const ToastContext = createContext<ToastContextValue>(NOOP_TOAST);

const VARIANT_STYLES: Record<ToastVariant, { box: string; icon: React.ReactNode }> = {
  success: {
    box: "border-emerald-300 dark:border-emerald-700/60 bg-card text-ink",
    icon: <CheckCircle2 className="w-4 h-4 text-status-success shrink-0" aria-hidden="true" />,
  },
  error: {
    box: "border-red-300 dark:border-red-700/60 bg-card text-ink",
    icon: <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />,
  },
  warning: {
    box: "border-amber-300 dark:border-amber-700/60 bg-card text-ink",
    icon: <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" aria-hidden="true" />,
  },
  info: {
    box: "border-indigo-300 dark:border-indigo-700/60 bg-card text-ink",
    icon: <Info className="w-4 h-4 text-accent-link shrink-0" aria-hidden="true" />,
  },
};

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(toast.durationMs);
  const startedAtRef = useRef<number>(Date.now());

  useEffect(() => {
    if (paused || toast.durationMs <= 0) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      remainingRef.current = Math.max(0, remainingRef.current - (Date.now() - startedAtRef.current));
    };
  }, [paused, toast.id, toast.durationMs, onDismiss]);

  const style = VARIANT_STYLES[toast.variant];

  return (
    <div
      role="status"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onClick={() => onDismiss(toast.id)}
      className={cn(
        "pointer-events-auto w-full max-w-sm rounded-2xl border shadow-lg px-4 py-3 flex items-start gap-2.5 cursor-pointer lex-slide-up transition-transform",
        style.box
      )}
    >
      <div className="mt-0.5">{style.icon}</div>
      <p className="text-xs sm:text-sm font-sans text-ink leading-snug flex-1">
        {toast.message}
      </p>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(toast.id);
        }}
        aria-label="Fermer la notification"
        className="min-w-8 min-h-8 -my-1 -mr-1.5 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/**
 * ToastProvider : notifications flottantes non-destructives coin supérieur droit (z-[110], MC-20).
 * Conserve intactes toutes les bannières d'alerte inline persistantes.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, variant: ToastVariant = "info", durationMs = 4500) => {
      counterRef.current += 1;
      const id = `toast-${Date.now()}-${counterRef.current}`;
      setAnnouncement(message);
      setToasts((prev) => [...prev.slice(-3), { id, variant, message, durationMs }]);
    },
    []
  );

  const value = useMemo(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      <div
        role="region"
        aria-label="Notifications"
        className="fixed top-4 right-4 z-[110] flex flex-col items-end gap-2.5 pointer-events-none w-[calc(100vw-2rem)] max-w-sm"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
