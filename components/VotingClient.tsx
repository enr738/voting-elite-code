"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Lock, Loader2, Sparkles, User } from "lucide-react";
import confetti from "canvas-confetti";
import { toast } from "sonner";

type Workshop = { id: string; title_ar: string; title_en: string; description: string; presenter: string; icon: string };
type Status = { workshops: Workshop[]; votingOpen: boolean; votedWorkshop: string | null; error?: string };

const LS_KEY = "voter_id_backup";

export default function VotingClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [selected, setSelected] = useState<Workshop | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const backup = typeof window !== "undefined" ? localStorage.getItem(LS_KEY) : null;
    fetch(`/api/vote/status${backup ? `?backup=${encodeURIComponent(backup)}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.voterId) localStorage.setItem(LS_KEY, d.voterId);
        setStatus(d);
      })
      .catch(() => setStatus({ workshops: [], votingOpen: false, votedWorkshop: null, error: "NETWORK" }));
  }, []);

  async function submitVote() {
    if (!selected) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workshopId: selected.id }),
      });
      const d = await res.json();
      if (!res.ok) {
        const msgs: Record<string, string> = {
          ALREADY_VOTED: "لقد قمت بالتصويت مسبقاً",
          VOTING_CLOSED: "التصويت مغلق حالياً",
          RATE_LIMITED: "طلبات كثيرة، حاول بعد قليل",
        };
        toast.error(msgs[d.error] || "تعذر تسجيل الصوت، حاول مجدداً");
        if (d.error === "ALREADY_VOTED") setStatus((s) => s && { ...s, votedWorkshop: d.workshopId || selected.id });
        return;
      }
      confetti({ particleCount: 160, spread: 80, colors: ["#6a01fc", "#a78bfa", "#ffffff"] });
      setStatus((s) => s && { ...s, votedWorkshop: selected.id });
      setSelected(null);
      toast.success("تم تسجيل صوتك بنجاح! شكراً لمشاركتك");
    } finally {
      setSubmitting(false);
    }
  }

  if (!status) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-10 w-10 animate-spin text-brand-400" />
      </div>
    );
  }

  if (status.error) {
    return <Card icon={<Lock className="h-10 w-10 text-amber-400" />} title="المنصة غير متاحة حالياً" body="لم يتم ربط مصدر البيانات بعد، أو حدث خطأ في الاتصال. يرجى المحاولة لاحقاً." />;
  }

  if (status.votedWorkshop) {
    const w = status.workshops.find((x) => x.id === status.votedWorkshop);
    return <Card icon={<CheckCircle2 className="h-12 w-12 text-emerald-400" />} title="لقد قمت بالتصويت مسبقاً" body={w ? `صوتك ذهب إلى: ${w.title_ar}` : "شكراً لمشاركتك!"} />;
  }

  if (!status.votingOpen) {
    return <Card icon={<Lock className="h-10 w-10 text-amber-400" />} title="التصويت مغلق حالياً" body="سيتم فتح التصويت قريباً، ترقّب!" />;
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {status.workshops.map((w, i) => (
          <motion.button
            key={w.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setSelected(w)}
            className="glass p-5 text-right transition hover:border-brand-500 hover:shadow-glow focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <div className="mb-3 text-4xl">{w.icon || "✨"}</div>
            <h3 className="text-lg font-bold">{w.title_ar}</h3>
            {w.title_en && <p className="text-sm text-brand-300" dir="ltr">{w.title_en}</p>}
            {w.description && <p className="mt-2 text-sm text-zinc-400 line-clamp-3">{w.description}</p>}
            {w.presenter && (
              <p className="mt-3 flex items-center gap-1 text-xs text-dark-muted">
                <User className="h-3.5 w-3.5" /> {w.presenter}
              </p>
            )}
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !submitting && setSelected(null)}
          >
            <motion.div
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              onClick={(e) => e.stopPropagation()}
              className="glass w-full max-w-md rounded-b-none p-6 sm:rounded-2xl"
            >
              <div className="text-5xl">{selected.icon || "✨"}</div>
              <h3 className="mt-3 text-xl font-bold">تأكيد التصويت لـ {selected.title_ar}</h3>
              <p className="mt-2 text-sm text-zinc-400">لا يمكن تغيير صوتك بعد التأكيد.</p>
              <div className="mt-6 flex gap-3">
                <button className="btn-primary flex-1" onClick={submitVote} disabled={submitting}>
                  {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Sparkles className="h-5 w-5" />}
                  تأكيد صوتي
                </button>
                <button className="rounded-xl border border-dark-border px-5 py-3" onClick={() => setSelected(null)} disabled={submitting}>
                  إلغاء
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Card({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="glass mx-auto max-w-md p-8 text-center">
      <div className="mb-4 flex justify-center">{icon}</div>
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mt-2 text-zinc-400">{body}</p>
    </div>
  );
}
