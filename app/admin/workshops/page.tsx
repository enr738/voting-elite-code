"use client";

import { useState, useEffect } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import WorkshopModal from "@/components/admin/WorkshopModal";
import ConfirmModal from "@/components/admin/ConfirmModal";
import { Workshop } from "@/lib/types";
import { toast } from "sonner";
import {
  Plus,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  Layers,
  Sparkles,
  Users,
  Palette,
  ShieldCheck,
  Gamepad2,
  Globe,
  Smartphone,
  Bot,
  Code2,
  Laptop,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

export default function AdminWorkshopsPage() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeWorkshop, setActiveWorkshop] = useState<Workshop | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [workshopToDelete, setWorkshopToDelete] = useState<Workshop | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchWorkshops = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/workshops", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setWorkshops(data.workshops);
      }
    } catch {
      toast.error("فشل تحميل قائمة الورش");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkshops();
  }, []);

  // Move workshop up / down
  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= workshops.length) return;

    const newOrder = [...workshops];
    const [moved] = newOrder.splice(index, 1);
    newOrder.splice(targetIndex, 0, moved);

    // Optimistic update
    setWorkshops(newOrder);

    try {
      const res = await fetch("/api/admin/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: newOrder.map((w) => w.id) }),
      });

      if (!res.ok) {
        toast.error("فشل حفظ الترتيب الجديد");
        fetchWorkshops();
      } else {
        toast.success("تم تحديث ترتيب الورش");
      }
    } catch {
      toast.error("حدث خطأ أثناء حفظ الترتيب");
      fetchWorkshops();
    }
  };

  // Save add/edit
  const handleSaveWorkshop = async (data: Partial<Workshop>) => {
    setIsSaving(true);
    try {
      if (activeWorkshop) {
        // Edit existing
        const res = await fetch(`/api/admin/workshops/${activeWorkshop.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!res.ok) throw new Error();
        toast.success("تم تحديث بيانات الورشة بنجاح");
      } else {
        // Add new
        const res = await fetch("/api/admin/workshops", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!res.ok) throw new Error();
        toast.success("تمت إضافة الورشة الجديدة بنجاح");
      }

      setIsModalOpen(false);
      setActiveWorkshop(null);
      fetchWorkshops();
    } catch {
      toast.error("حدث خطأ أثناء حفظ بيانات الورشة");
    } finally {
      setIsSaving(false);
    }
  };

  // Delete workshop
  const handleConfirmDelete = async () => {
    if (!workshopToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/workshops/${workshopToDelete.id}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error();
      toast.success("تم حذف الورشة بنجاح");
      setIsDeleteModalOpen(false);
      setWorkshopToDelete(null);
      fetchWorkshops();
    } catch {
      toast.error("حدث خطأ أثناء حذف الورشة");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-bg pb-16">
      <AdminHeader />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Title and Add button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl glass-card border border-slate-200 dark:border-dark-border">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              إدارة وتنظيم الورش
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              إضافة ورش جديدة، تعديل العناوين والأوصاف، وإعادة ترتيب ظهورها للزوار
            </p>
          </div>

          <button
            onClick={() => {
              setActiveWorkshop(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-indigo-600 hover:brightness-110 shadow-glow transition"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة ورشة جديدة</span>
          </button>
        </div>

        {/* Workshops list */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 rounded-2xl bg-slate-200 dark:bg-dark-surface animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {workshops.map((workshop, index) => {
              const Icon = iconMap[workshop.icon] || Sparkles;

              return (
                <div
                  key={workshop.id}
                  className="p-4 sm:p-5 rounded-2xl glass-card border border-slate-200 dark:border-dark-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    {/* Position badge */}
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-dark-surface border border-slate-200 dark:border-dark-border flex items-center justify-center font-black text-xs text-slate-500 dark:text-slate-400 flex-shrink-0">
                      #{index + 1}
                    </span>

                    {/* Gradient icon */}
                    <div
                      className={cn(
                        "w-11 h-11 rounded-xl flex items-center justify-center text-white flex-shrink-0 shadow-sm",
                        `bg-gradient-to-br ${workshop.color || "from-brand-600 to-indigo-700"}`
                      )}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {workshop.title}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                        {workshop.title_en && <span>{workshop.title_en}</span>}
                        {workshop.presenter && (
                          <span>• المقدم: {workshop.presenter}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions & Ordering */}
                  <div className="flex items-center gap-1.5 self-end sm:self-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100 dark:border-dark-border/50">
                    <button
                      disabled={index === 0}
                      onClick={() => handleMove(index, "up")}
                      className="p-2 rounded-xl text-slate-500 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-dark-surface disabled:opacity-30 disabled:pointer-events-none transition"
                      title="تقديم لأعلى"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>

                    <button
                      disabled={index === workshops.length - 1}
                      onClick={() => handleMove(index, "down")}
                      className="p-2 rounded-xl text-slate-500 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-dark-surface disabled:opacity-30 disabled:pointer-events-none transition"
                      title="تأخير لأسفل"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setActiveWorkshop(workshop);
                        setIsModalOpen(true);
                      }}
                      className="p-2 rounded-xl text-slate-600 hover:text-brand-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-dark-surface transition"
                      title="تعديل الورشة"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setWorkshopToDelete(workshop);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition"
                      title="حذف الورشة"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Add / Edit Modal */}
      <WorkshopModal
        isOpen={isModalOpen}
        workshop={activeWorkshop}
        isLoading={isSaving}
        onSave={handleSaveWorkshop}
        onClose={() => {
          setIsModalOpen(false);
          setActiveWorkshop(null);
        }}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        title="حذف ورشة العمل"
        description={`هل أنت متأكد من حذف (${workshopToDelete?.title})؟ سيتم أيضاً حذف جميع الأصوات المرتبطة بهذه الورشة.`}
        confirmText="نعم، حذف الورشة"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setWorkshopToDelete(null);
        }}
      />
    </div>
  );
}
