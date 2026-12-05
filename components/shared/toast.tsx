"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Info, ShieldCheck, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type Tone = "default" | "success" | "private";

type Toast = { id: number; title: string; description?: string; tone: Tone };

type ToastContextValue = { toast: (input: Omit<Toast, "id" | "tone"> & { tone?: Tone }) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

const ICONS = { default: Info, success: Check, private: ShieldCheck };

let counter = 0;

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((all) => all.filter((t) => t.id !== id)), []);

  const toast = useCallback<ToastContextValue["toast"]>(
    ({ tone = "default", ...input }) => {
      counter += 1;
      const id = counter;
      setToasts((all) => [...all.slice(-2), { id, tone, ...input }]);
      window.setTimeout(() => dismiss(id), 4800);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const Icon = ICONS[t.tone];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.2 } }}
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-ink-2/95 p-4 shadow-2xl shadow-black/60 backdrop-blur"
                role="status"
              >
                <span
                  className={
                    t.tone === "private"
                      ? "mt-0.5 rounded-full bg-sealed/15 p-1.5 text-sealed"
                      : "mt-0.5 rounded-full bg-gold/15 p-1.5 text-gold"
                  }
                >
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-cream">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.description}</p>}
                </div>
                <button
                  onClick={() => dismiss(t.id)}
                  className="rounded p-1 text-muted transition hover:text-cream"
                  aria-label="Dismiss notification"
                >
                  <X className="size-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context.toast;
};
