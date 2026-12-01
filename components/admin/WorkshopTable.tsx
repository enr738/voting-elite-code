"use client";

import { WorkshopWithVotes } from "@/lib/types";
import { cn } from "@/lib/utils";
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
  Trophy,
} from "lucide-react";

interface WorkshopTableProps {
  workshops: WorkshopWithVotes[];
  totalVotes: number;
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

export default function WorkshopTable({
  workshops,
  totalVotes,
}: WorkshopTableProps) {
  // Sort by vote count descending for rankings table
  const sorted = [...workshops].sort((a, b) => b.vote_count - a.vote_count);

  return (
    <div className="rounded-3xl glass-card border border-slate-200 dark:border-dark-border overflow-hidden shadow-sm">
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-dark-border flex items-center justify-between">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            ترتيب ونتائج الورش
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            ترتيب الورش حسب أعلى نسبة تصويت من الزوار
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-dark-surface border border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-300">
          {workshops.length} ورش مسجلة
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-start text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50 dark:bg-dark-surface/50 border-b border-slate-200 dark:border-dark-border text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4 font-bold text-start w-16">الترتيب</th>
              <th className="py-3 px-4 font-bold text-start">الورشة</th>
              <th className="py-3 px-4 font-bold text-start">عدد الأصوات</th>
              <th className="py-3 px-4 font-bold text-start min-w-[140px]">النسبة والتوزيع</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-dark-border">
            {sorted.map((workshop, index) => {
              const Icon = iconMap[workshop.icon] || Sparkles;
              const isFirst = index === 0 && workshop.vote_count > 0;

              return (
                <tr
                  key={workshop.id}
                  className={cn(
                    "hover:bg-slate-50/80 dark:hover:bg-dark-surface/30 transition",
                    isFirst && "bg-amber-500/5 dark:bg-amber-500/5"
                  )}
                >
                  {/* Rank */}
                  <td className="py-4 px-4 font-black">
                    {isFirst ? (
                      <span className="w-7 h-7 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/30 flex items-center justify-center">
                        <Trophy className="w-4 h-4" />
                      </span>
                    ) : (
                      <span className="text-slate-400">#{index + 1}</span>
                    )}
                  </td>

                  {/* Workshop Info */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-sm flex-shrink-0",
                          `bg-gradient-to-br ${workshop.color || "from-brand-600 to-indigo-700"}`
                        )}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-extrabold text-slate-900 dark:text-white leading-tight">
                          {workshop.title}
                        </div>
                        {workshop.title_en && (
                          <div className="text-[11px] text-slate-400">
                            {workshop.title_en}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Votes Count */}
                  <td className="py-4 px-4 font-black text-slate-900 dark:text-white">
                    <span className="text-base text-brand-600 dark:text-brand-400">
                      {workshop.vote_count}
                    </span>{" "}
                    <span className="text-xs text-slate-400 font-medium">صوت</span>
                  </td>

                  {/* Percentage Bar */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-dark-surface overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-brand-600 to-indigo-500 transition-all duration-500"
                          style={{ width: `${workshop.percentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 w-12 text-end">
                        {workshop.percentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
