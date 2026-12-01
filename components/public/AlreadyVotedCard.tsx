"use client";

import Logo from "@/components/brand/Logo";
import { Workshop, Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { formatDateTime, cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { CheckCircle, ShieldCheck } from "lucide-react";

interface AlreadyVotedCardProps {
  workshop: Workshop | null;
  votedAt?: string;
  lang: Language;
}

export default function AlreadyVotedCard({
  workshop,
  votedAt,
  lang,
}: AlreadyVotedCardProps) {
  const dict = getDictionary(lang);
  const displayTitle =
    workshop && lang === "en" && workshop.title_en
      ? workshop.title_en
      : workshop?.title;

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-card text-center border border-brand-500/30 shadow-2xl relative overflow-hidden"
      >
        {/* Subtle background glow */}
        <div className="absolute -top-20 -right-20 w-40 h-40 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />

        {/* Prominent Logo */}
        <div className="mb-6 flex justify-center">
          <Logo size="lg" glow={true} />
        </div>

        {/* Checkmark badge */}
        <div className="w-14 h-14 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 mx-auto flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight mb-2">
          {dict.alreadyVotedTitle}
        </h2>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-6">
          {dict.alreadyVotedMessage}
        </p>

        {/* Chosen workshop box */}
        {workshop && (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-start mb-6">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
              {dict.votedWorkshop}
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
            {votedAt && (
              <div className="text-[11px] text-slate-400 mt-2 pt-2 border-t border-slate-200/50 dark:border-dark-border/50">
                {dict.votedAt} {formatDateTime(votedAt, lang)}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>{dict.securedBy}</span>
        </div>
      </motion.div>
    </div>
  );
}
