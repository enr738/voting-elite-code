"use client";

import Logo from "@/components/brand/Logo";
import { Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface HeroProps {
  lang: Language;
  votingOpen: boolean;
}

export default function Hero({ lang, votingOpen }: HeroProps) {
  const dict = getDictionary(lang);
  const eventName =
    process.env.NEXT_PUBLIC_EVENT_NAME || dict.defaultEventName;

  return (
    <section className="relative pt-6 pb-8 sm:pt-10 sm:pb-12 text-center overflow-hidden">
      {/* Background radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-72 bg-brand-mesh dark:bg-brand-mesh-dark pointer-events-none -z-10" />

      <div className="max-w-3xl mx-auto px-4 flex flex-col items-center">
        {/* Prominent Hero Logo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="mb-4"
        >
          <Logo size="hero" glow={true} priority={true} />
        </motion.div>

        {/* Status Badge */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold mb-4 border transition-colors shadow-sm"
          style={{
            borderColor: votingOpen ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.4)",
            backgroundColor: votingOpen
              ? "rgba(16, 185, 129, 0.1)"
              : "rgba(239, 68, 68, 0.1)",
            color: votingOpen ? "#10b981" : "#ef4444",
          }}
        >
          <span
            className="w-2 h-2 rounded-full animate-ping"
            style={{
              backgroundColor: votingOpen ? "#10b981" : "#ef4444",
            }}
          />
          <span>{votingOpen ? dict.heroBadge : dict.heroClosedBadge}</span>
        </motion.div>

        {/* Event Title */}
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight mb-3"
        >
          {eventName}
        </motion.h1>

        {/* Subtitle / Call to Action */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35, duration: 0.5 }}
          className="flex items-center justify-center gap-1.5 text-base sm:text-xl font-bold bg-gradient-to-r from-brand-600 to-indigo-500 bg-clip-text text-transparent mb-2"
        >
          <Sparkles className="w-5 h-5 text-brand-600 dark:text-brand-400 inline" />
          <span>{dict.voteForBest}</span>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45, duration: 0.5 }}
          className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-xl mx-auto leading-relaxed"
        >
          {dict.subtitle}
        </motion.p>
      </div>
    </section>
  );
}
