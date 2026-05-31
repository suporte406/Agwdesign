"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X, Loader2, AlertTriangle } from "lucide-react";
import { createContext, useContext, useState, useCallback } from "react";

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-black/5 bg-white shadow-2xl`}
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-black/5 bg-white/95 px-6 py-4 backdrop-blur">
              <h3 className="text-base font-semibold text-ink">{title}</h3>
              <button
                onClick={onClose}
                className="rounded-lg p-1.5 text-ink/40 transition hover:bg-paper-dim hover:text-blood"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Button ---------------- */
export function Button({
  children,
  variant = "primary",
  loading = false,
  className = "",
  ...props
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "bg-blood text-white hover:bg-blood-600 shadow-sm shadow-blood/20",
    ghost: "bg-paper-dim text-ink hover:bg-black/10",
    outline: "border border-black/10 text-ink hover:border-blood hover:text-blood",
    danger: "bg-ink text-white hover:bg-blood",
  };
  return (
    <button
      className={`${base} ${variants[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/* ---------------- Inputs ---------------- */
export function Field({ label, children, hint }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink/50">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-ink/40">{hint}</p>}
    </div>
  );
}

export function Input(props) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-black/10 bg-paper-dim px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-blood focus:bg-white ${
        props.className || ""
      }`}
    />
  );
}

export function Textarea(props) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-xl border border-black/10 bg-paper-dim px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-blood focus:bg-white ${
        props.className || ""
      }`}
    />
  );
}

export function Select(props) {
  return (
    <select
      {...props}
      className={`w-full appearance-none rounded-xl border border-black/10 bg-paper-dim px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-blood focus:bg-white ${
        props.className || ""
      }`}
    />
  );
}

/* ---------------- Confirm dialog ---------------- */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-blood/10">
          <AlertTriangle className="h-5 w-5 text-blood" />
        </div>
        <p className="pt-1.5 text-sm text-ink/70">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="primary" loading={loading} onClick={onConfirm}>
          Excluir
        </Button>
      </div>
    </Modal>
  );
}

/* ---------------- Toast ---------------- */
const ToastCtx = createContext(null);
export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              className={`rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${
                t.type === "error" ? "bg-ink" : "bg-blood"
              }`}
            >
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}
