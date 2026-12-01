import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  color?: string;
  badge?: {
    text: string;
    variant: "success" | "warning" | "danger" | "neutral";
  };
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color = "from-brand-600 to-indigo-600",
  badge,
}: StatCardProps) {
  return (
    <div className="p-5 sm:p-6 rounded-3xl glass-card relative overflow-hidden flex flex-col justify-between border border-slate-200 dark:border-dark-border shadow-sm">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md",
            `bg-gradient-to-br ${color}`
          )}
        >
          <Icon className="w-6 h-6" />
        </div>

        {badge && (
          <span
            className={cn(
              "text-xs font-bold px-2.5 py-1 rounded-full border",
              badge.variant === "success" &&
                "bg-emerald-500/10 text-emerald-500 border-emerald-500/30",
              badge.variant === "warning" &&
                "bg-amber-500/10 text-amber-500 border-amber-500/30",
              badge.variant === "danger" &&
                "bg-rose-500/10 text-rose-500 border-rose-500/30",
              badge.variant === "neutral" &&
                "bg-slate-100 text-slate-600 dark:bg-dark-surface dark:text-slate-300 border-slate-200 dark:border-dark-border"
            )}
          >
            {badge.text}
          </span>
        )}
      </div>

      <div>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
          {title}
        </span>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          {value}
        </div>
        {subtitle && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
