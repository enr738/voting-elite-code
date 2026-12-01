"use client";

import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning";
  isLoading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmText = "تأكيد",
  cancelText = "إلغاء",
  variant = "danger",
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={!isLoading ? onClose : undefined}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Modal Box */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative w-full max-w-md p-6 rounded-3xl glass-card border border-slate-200 dark:border-dark-border shadow-2xl z-10 text-center"
        >
          <div
            className={cn(
              "w-14 h-14 rounded-2xl mx-auto flex items-center justify-center mb-4 border",
              variant === "danger"
                ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                : "bg-amber-500/10 text-amber-500 border-amber-500/20"
            )}
          >
            <AlertTriangle className="w-7 h-7" />
          </div>

          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            {title}
          </h3>

          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
            {description}
          </p>

          <div className="flex items-center gap-3">
            <button
              disabled={isLoading}
              onClick={onConfirm}
              className={cn(
                "flex-1 py-3 px-4 rounded-xl text-sm font-bold text-white transition flex items-center justify-center gap-2",
                variant === "danger"
                  ? "bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/30"
                  : "bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/30",
                isLoading && "opacity-75 cursor-not-allowed"
              )}
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{confirmText}</span>
            </button>

            <button
              disabled={isLoading}
              onClick={onClose}
              className="py-3 px-5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-dark-surface transition border border-slate-200 dark:border-dark-border"
            >
              {cancelText}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
