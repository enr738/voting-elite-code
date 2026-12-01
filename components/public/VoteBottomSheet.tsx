"use client";

import { Workshop, Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Palette,
  ShieldCheck,
  Gamepad2,
  Globe,
  Sparkles,
  Smartphone,
  Bot,
  Code2,
  Laptop,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface VoteBottomSheetProps {
  workshop: Workshop | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isSubmitting: boolean;
  lang: Language;
}

const iconMap: Record<string, React.ElementType> = {
  Users,
  Palette,
  ShieldCheck,
  Gamepad2,
  Globe,
  Sparkles,
  Smartphone,
  Bot,
  Code2,
  Laptop,
};

export default function VoteBottomSheet({
  workshop,
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  lang,
}: VoteBottomSheetProps) {
  const dict = getDictionary(lang);

  if (!isOpen || !workshop) return null;

  const IconComponent = iconMap[workshop.icon] || Sparkles;
  const displayTitle =
    lang === "en" && workshop.title_en ? workshop.title_en : workshop.title;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={!isSubmitting ? onClose : undefined}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        />

        {/* Sheet / Modal Container */}
        <motion.div
          initial={{ y: "100%", opacity: 0.5 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className={cn(
            "relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl p-6 sm:p-8 z-10",
            "bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border shadow-2xl"
          )}
        >
          {/* Mobile Handle Pill */}
          <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-5 sm:hidden" />

          {/* Close button */}
          {!isSubmitting && (
            <button
              onClick={onClose}
              className="absolute top-4 end-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-dark-surface transition"
              aria-label={dict.close}
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Content */}
          <div className="text-center">
            {/* Workshop Icon Badge */}
            <div
              className={cn(
                "w-16 h-16 sm:w-20 sm:h-20 rounded-3xl mx-auto flex items-center justify-center text-white shadow-xl mb-4",
                `bg-gradient-to-br ${workshop.color || "from-brand-600 to-indigo-700"}`
              )}
            >
              <IconComponent className="w-8 h-8 sm:w-10 sm:h-10" />
            </div>

            <p className="text-xs uppercase tracking-wider font-bold text-brand-600 dark:text-brand-400 mb-1">
              {dict.confirmVote}
            </p>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-snug mb-2">
              {displayTitle}
            </h2>

            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-6">
              {dict.selectWorkshop}
            </p>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <button
                disabled={isSubmitting}
                onClick={onConfirm}
                className={cn(
                  "w-full h-14 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-2 transition-all duration-300 shadow-glow",
                  "bg-gradient-to-r from-brand-600 via-brand-700 to-indigo-600 text-white hover:brightness-110 active:scale-[0.98]",
                  isSubmitting && "opacity-80 cursor-not-allowed"
                )}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>{dict.confirming}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    <span>{dict.confirmVote}</span>
                  </>
                )}
              </button>

              {!isSubmitting && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 text-sm font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition"
                >
                  {dict.changeSelection}
                </button>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
