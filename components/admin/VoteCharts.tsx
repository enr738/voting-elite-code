"use client";

import { useState } from "react";
import { WorkshopWithVotes } from "@/lib/types";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { BarChart3, PieChart as PieIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface VoteChartsProps {
  workshops: WorkshopWithVotes[];
  totalVotes: number;
}

const PALETTE = [
  "#6a01fc", // Electric Violet
  "#10b981", // Emerald
  "#ec4899", // Pink
  "#ef4444", // Red
  "#f59e0b", // Amber
  "#06b6d4", // Cyan
  "#3b82f6", // Blue
  "#8b5cf6", // Purple
];

export default function VoteCharts({ workshops, totalVotes }: VoteChartsProps) {
  const [activeTab, setActiveTab] = useState<"bar" | "pie">("bar");

  const chartData = workshops.map((w, index) => ({
    name: w.title,
    shortName: w.title.replace("ورشة ", ""),
    votes: w.vote_count,
    percentage: w.percentage,
    color: PALETTE[index % PALETTE.length],
  }));

  if (totalVotes === 0) {
    return (
      <div className="p-8 rounded-3xl glass-card text-center border border-slate-200 dark:border-dark-border">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-dark-surface mx-auto flex items-center justify-center text-slate-400 mb-3">
          <BarChart3 className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
          لا توجد بيانات أصوات كافية للرسم البياني
        </h3>
        <p className="text-xs text-slate-400 mt-1">
          ستظهر الرسوم البيانية التفاعلية فور قيام الزوار ببدء التصويت.
        </p>
      </div>
    );
  }

  return (
    <div className="p-5 sm:p-6 rounded-3xl glass-card border border-slate-200 dark:border-dark-border shadow-sm">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
            تحليل وتوزيع الأصوات
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            مقارنة فورية لعدد ونسب الأصوات بين الورش المشاركة
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-dark-surface rounded-2xl border border-slate-200 dark:border-dark-border self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("bar")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition",
              activeTab === "bar"
                ? "bg-white dark:bg-dark-card text-brand-600 dark:text-brand-400 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            <BarChart3 className="w-4 h-4" />
            <span>الأعمدة</span>
          </button>
          <button
            onClick={() => setActiveTab("pie")}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition",
              activeTab === "pie"
                ? "bg-white dark:bg-dark-card text-brand-600 dark:text-brand-400 shadow-sm"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            <PieIcon className="w-4 h-4" />
            <span>الدائري</span>
          </button>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-72 sm:h-80 w-full">
        {activeTab === "bar" ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
              <XAxis
                dataKey="shortName"
                stroke="#888888"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval={0}
                angle={-20}
                textAnchor="end"
              />
              <YAxis
                stroke="#888888"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="p-3 rounded-2xl bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border shadow-xl text-xs text-start">
                        <div className="font-bold text-slate-900 dark:text-white mb-1">
                          {data.name}
                        </div>
                        <div className="text-brand-600 dark:text-brand-400 font-extrabold text-sm">
                          {data.votes} صوت ({data.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="votes" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="votes"
                nameKey="shortName"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={4}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`pie-cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="p-3 rounded-2xl bg-white dark:bg-dark-card border border-slate-200 dark:border-dark-border shadow-xl text-xs text-start">
                        <div className="font-bold text-slate-900 dark:text-white mb-1">
                          {data.name}
                        </div>
                        <div className="text-brand-600 dark:text-brand-400 font-extrabold text-sm">
                          {data.votes} صوت ({data.percentage}%)
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend
                formatter={(value) => (
                  <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold px-1">
                    {value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
