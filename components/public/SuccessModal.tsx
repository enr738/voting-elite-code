"use client";

import { useEffect } from "react";
import Logo from "@/components/brand/Logo";
import { Workshop, Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import { CheckCircle2, Heart } from "lucide-react";
import { cn } from "@/lib/utils";

interface SuccessModalProps {
  workshop: Workshop | null;
  lang: Language;
}

export default function SuccessModal({ workshop, lang }: SuccessModalProps) {
  const dict = getDictionary(lang);

  useEffect(() => {
    // Fire celebratory confetti animation
    try {
      const end = Date.now() + 2.5 * 1000;
      const colors = ["#6a01fc", "#8b5cf6", "#10b981", "#3b82f6", "#f59e0b"];

      (function frame() {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0, y: 0.7 },
          colors: colors,
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1, y: 0.7 },
          colors: colors,
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();
    } catch (e) {
      // Confetti fallback
    }
  }, []);

  const displayTitle =
    workshop && lang === "en" && workshop.title_en
      ? workshop.title_en
      : workshop?.title;

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-card text-center border border-emerald-500/30 shadow-2xl relative overflow-hidden"
      >
        {/* Soft background glow */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Prominent Logo */}
        <div className="mb-6 flex justify-center">
          <Logo size="lg" glow={true} />
        </div>

        {/* Success Icon */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 mx-auto flex items-center justify-center mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight mb-2">
          {dict.thankYouTitle}
        </h2>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
          {dict.thankYouMessage}
        </p>

        {/* Selected Workshop Receipt */}
        {workshop && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-start mb-6">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              {dict.yourChoice}
            </span>
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold",
                  `bg-gradient-to-br ${workshop.color || "from-brand-600 to-indigo-700"}`
                )}
              >
                #{workshop.position}
              </div>
              <div className="font-extrabold text-slate-900 dark:text-white text-base">
                {displayTitle}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
          <span>{dict.footerText} {process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code"}</span>
        </div>
      </motion.div>
    </div>
  );
}
