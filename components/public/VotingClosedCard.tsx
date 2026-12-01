"use client";

import Logo from "@/components/brand/Logo";
import { Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { motion } from "framer-motion";
import { Lock } from "lucide-react";

interface VotingClosedCardProps {
  lang: Language;
}

export default function VotingClosedCard({ lang }: VotingClosedCardProps) {
  const dict = getDictionary(lang);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md p-6 sm:p-8 rounded-3xl glass-card text-center border border-amber-500/30 shadow-2xl relative overflow-hidden"
      >
        <div className="mb-6 flex justify-center">
          <Logo size="lg" glow={true} />
        </div>

        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 mx-auto flex items-center justify-center mb-4">
          <Lock className="w-7 h-7" />
        </div>

        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight mb-2">
          {dict.votingClosedTitle}
        </h2>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {dict.votingClosedMessage}
        </p>
      </motion.div>
    </div>
  );
}
