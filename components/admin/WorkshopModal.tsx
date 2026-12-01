"use client";

import { useState, useEffect } from "react";
import { Workshop } from "@/lib/types";
import { motion, AnimatePresence } from "framer-motion";
import { X, Loader2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface WorkshopModalProps {
  isOpen: boolean;
  workshop: Workshop | null; // null for adding new
  isLoading: boolean;
  onSave: (data: Partial<Workshop>) => Promise<void>;
  onClose: () => void;
}

const AVAILABLE_ICONS = [
  "Users",
  "Palette",
  "ShieldCheck",
  "Gamepad2",
  "Globe",
  "Sparkles",
  "Smartphone",
  "Bot",
  "Code2",
  "Laptop",
];

const COLOR_PRESETS = [
  { label: "بنفسجي كهربائي", value: "from-brand-600 to-indigo-800" },
  { label: "زمردي وتيل", value: "from-emerald-500 to-teal-700" },
  { label: "وردي وإبداعي", value: "from-pink-500 to-rose-700" },
  { label: "أحمر وبرتقالي", value: "from-red-500 to-amber-700" },
  { label: "كهرماني وأصفر", value: "from-amber-500 to-orange-700" },
  { label: "سماوي وأزرق", value: "from-cyan-500 to-blue-700" },
  { label: "أزرق وبنفسجي", value: "from-blue-600 to-violet-800" },
];

export default function WorkshopModal({
  isOpen,
  workshop,
  isLoading,
  onSave,
  onClose,
}: WorkshopModalProps) {
  const [title, setTitle] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [presenter, setPresenter] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("Sparkles");
  const [color, setColor] = useState("from-brand-600 to-indigo-800");
  const [imageUrl, setImageUrl] = useState("");

  useEffect(() => {
    if (workshop) {
      setTitle(workshop.title || "");
      setTitleEn(workshop.title_en || "");
      setPresenter(workshop.presenter || "");
      setDescription(workshop.description || "");
      setIcon(workshop.icon || "Sparkles");
      setColor(workshop.color || "from-brand-600 to-indigo-800");
      setImageUrl(workshop.image_url || "");
    } else {
      setTitle("");
      setTitleEn("");
      setPresenter("");
      setDescription("");
      setIcon("Sparkles");
      setColor("from-brand-600 to-indigo-800");
      setImageUrl("");
    }
  }, [workshop, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onSave({
      title: title.trim(),
      title_en: titleEn.trim() || null,
      presenter: presenter.trim() || null,
      description: description.trim() || null,
      icon,
      color,
      image_url: imageUrl.trim() || null,
    });
  };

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

        {/* Modal Window */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-3xl glass-card border border-slate-200 dark:border-dark-border shadow-2xl z-10 text-start"
        >
          <div className="flex items-center justify-between mb-6 border-b border-slate-200 dark:border-dark-border pb-4">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {workshop ? "تعديل بيانات الورشة" : "إضافة ورشة جديدة"}
            </h3>
            <button
              onClick={onClose}
              disabled={isLoading}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-dark-surface transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Arabic Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                عنوان الورشة (بالعربية) *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ورشة الذكاء الاصطناعي"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-surface text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* English Title */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                عنوان الورشة (بالإنجليزية - اختياري)
              </label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g. Artificial Intelligence Workshop"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-surface text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
                dir="ltr"
              />
            </div>

            {/* Presenter */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                مقدم الورشة / الفريق (اختياري)
              </label>
              <input
                type="text"
                value={presenter}
                onChange={(e) => setPresenter(e.target.value)}
                placeholder="مثال: م. أحمد وفريق الأمن التقني"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-surface text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الوصف المختصر (اختياري)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="نبذة عن موضوع وتجربة الورشة..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-dark-border bg-slate-50 dark:bg-dark-surface text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Icon selection */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                أيقونة الورشة
              </label>
              <div className="grid grid-cols-5 gap-2">
                {AVAILABLE_ICONS.map((iName) => (
                  <button
                    type="button"
                    key={iName}
                    onClick={() => setIcon(iName)}
                    className={cn(
                      "py-2 px-1 rounded-xl text-xs font-bold border transition text-center truncate",
                      icon === iName
                        ? "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500 shadow-sm"
                        : "border-slate-200 dark:border-dark-border text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-dark-surface"
                    )}
                  >
                    {iName}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Gradient Preset */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                التدرج اللوني لبطاقة الورشة
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset.value}
                    onClick={() => setColor(preset.value)}
                    className={cn(
                      "flex items-center gap-2 p-2 rounded-xl text-xs font-bold border transition",
                      color === preset.value
                        ? "border-brand-500 ring-2 ring-brand-500/30"
                        : "border-slate-200 dark:border-dark-border"
                    )}
                  >
                    <span
                      className={cn(
                        "w-5 h-5 rounded-lg shadow-sm flex-shrink-0",
                        `bg-gradient-to-r ${preset.value}`
                      )}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Form actions */}
            <div className="flex items-center gap-3 pt-4 border-t border-slate-200 dark:border-dark-border mt-6">
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-3 px-4 rounded-xl text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 shadow-glow transition flex items-center justify-center gap-2"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{workshop ? "حفظ التعديلات" : "إضافة الورشة"}</span>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={onClose}
                className="py-3 px-5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-dark-surface border border-slate-200 dark:border-dark-border transition"
              >
                إلغاء
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
