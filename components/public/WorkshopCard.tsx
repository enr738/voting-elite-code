"use client";

import { Workshop, Language } from "@/lib/types";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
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
  CheckCircle2,
  Laptop,
  Check,
} from "lucide-react";

interface WorkshopCardProps {
  workshop: Workshop;
  isSelected: boolean;
  onSelect: (workshop: Workshop) => void;
  lang: Language;
}

// Icon resolver for dynamic icon names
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

export default function WorkshopCard({
  workshop,
  isSelected,
  onSelect,
  lang,
}: WorkshopCardProps) {
  const IconComponent = iconMap[workshop.icon] || Sparkles;
  const displayTitle =
    lang === "en" && workshop.title_en ? workshop.title_en : workshop.title;

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.2 }}
      onClick={() => onSelect(workshop)}
      role="radio"
      aria-checked={isSelected}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(workshop);
        }
      }}
      className={cn(
        "group relative p-4 sm:p-5 rounded-3xl transition-all duration-300 cursor-pointer tap-highlight-none select-none text-start",
        "border min-h-[100px] flex items-center justify-between gap-4",
        isSelected
          ? "border-brand-600 dark:border-brand-500 bg-brand-50/90 dark:bg-brand-950/40 shadow-glow ring-2 ring-brand-500/50"
          : "border-slate-200/90 dark:border-dark-border/80 bg-white/90 dark:bg-dark-card/90 hover:border-brand-400/50 dark:hover:border-brand-600/50 hover:shadow-md"
      )}
    >
      {/* Position Number Pill */}
      <div className="absolute top-3 end-3 text-[11px] font-black tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-dark-surface text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-dark-border">
        #{workshop.position}
      </div>

      <div className="flex items-center gap-3.5 sm:gap-4 flex-1 min-w-0">
        {/* Workshop Gradient Icon Badge */}
        <div
          className={cn(
            "w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex-shrink-0 flex items-center justify-center text-white shadow-md transition-transform duration-300 group-hover:scale-105",
            `bg-gradient-to-br ${workshop.color || "from-brand-600 to-indigo-700"}`
          )}
        >
          <IconComponent className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>

        {/* Workshop Info */}
        <div className="flex-1 min-w-0 pr-1">
          <h3
            className={cn(
              "text-base sm:text-lg font-bold leading-snug line-clamp-2 transition-colors",
              isSelected
                ? "text-brand-700 dark:text-brand-300 font-extrabold"
                : "text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400"
            )}
          >
            {displayTitle}
          </h3>

          {workshop.presenter && (
            <p className="text-xs text-brand-600 dark:text-brand-400 font-medium mt-0.5">
              {workshop.presenter}
            </p>
          )}

          {workshop.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
              {workshop.description}
            </p>
          )}
        </div>
      </div>

      {/* Selection Radio / Checkmark Indicator */}
      <div className="flex-shrink-0">
        <div
          className={cn(
            "w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all duration-300",
            isSelected
              ? "bg-brand-600 text-white shadow-md scale-110"
              : "border-2 border-slate-300 dark:border-slate-600 text-transparent group-hover:border-brand-500"
          )}
        >
          <Check className={cn("w-4 h-4 stroke-[3]", isSelected ? "opacity-100" : "opacity-0")} />
        </div>
      </div>
    </motion.div>
  );
}
