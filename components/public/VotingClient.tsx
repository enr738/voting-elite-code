"use client";

import { useState, useEffect } from "react";
import Header from "@/components/brand/Header";
import Hero from "@/components/public/Hero";
import WorkshopCard from "@/components/public/WorkshopCard";
import VoteBottomSheet from "@/components/public/VoteBottomSheet";
import SuccessModal from "@/components/public/SuccessModal";
import AlreadyVotedCard from "@/components/public/AlreadyVotedCard";
import VotingClosedCard from "@/components/public/VotingClosedCard";
import { Workshop, Language } from "@/lib/types";
import { getDictionary } from "@/lib/translations";
import { syncClientVoterId, getClientVoterId } from "@/lib/client-voter";
import { toast } from "sonner";
import { ShieldCheck, RefreshCw } from "lucide-react";

interface VotingClientProps {
  initialWorkshops: Workshop[];
  initialVotingOpen: boolean;
  initialVotedWorkshop?: Workshop | null;
  initialVotedAt?: string;
}

export default function VotingClient({
  initialWorkshops,
  initialVotingOpen,
  initialVotedWorkshop,
  initialVotedAt,
}: VotingClientProps) {
  const [lang, setLang] = useState<Language>("ar");
  const [workshops, setWorkshops] = useState<Workshop[]>(initialWorkshops);
  const [votingOpen, setVotingOpen] = useState<boolean>(initialVotingOpen);
  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Voting state (instant hydration if already voted in cookie)
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(!initialVotedWorkshop);
  const [hasVoted, setHasVoted] = useState<boolean>(Boolean(initialVotedWorkshop));
  const [justVoted, setJustVoted] = useState<boolean>(false);
  const [votedWorkshop, setVotedWorkshop] = useState<Workshop | null>(initialVotedWorkshop || null);
  const [votedAt, setVotedAt] = useState<string | undefined>(initialVotedAt);
  const [statusError, setStatusError] = useState<boolean>(false);

  const dict = getDictionary(lang);

  // On mount: check localStorage for instant voted state & sync voter_id redundancy
  useEffect(() => {
    // 1. Check local storage cache for instant rendering
    try {
      const localCachedVoted = localStorage.getItem("voted_workshop");
      if (localCachedVoted) {
        const parsed = JSON.parse(localCachedVoted);
        setHasVoted(true);
        setVotedWorkshop(parsed);
        setVotedAt(parsed.timestamp);
        setIsLoadingStatus(false);
      }
    } catch {}

    // 2. Authoritative background check against server
    async function checkStatus() {
      try {
        const clientStoredId = await getClientVoterId();
        const headers: Record<string, string> = {};
        if (clientStoredId) {
          headers["x-voter-id"] = clientStoredId;
        }

        const res = await fetch("/api/vote/status", {
          headers,
          cache: "no-store",
        });

        if (res.ok) {
          const data = await res.json();
          setVotingOpen(data.votingOpen);
          setStatusError(false);

          // Synchronize voter_id across localStorage and IndexedDB
          if (data.voterId) {
            await syncClientVoterId(data.voterId);
          }

          if (data.hasVoted && data.workshop) {
            setHasVoted(true);
            setVotedWorkshop(data.workshop);
            setVotedAt(data.vote?.created_at);

            try {
              localStorage.setItem("voted_workshop", JSON.stringify({
                ...data.workshop,
                timestamp: data.vote?.created_at,
              }));
            } catch {}
          }
        } else {
          setStatusError(true);
        }
      } catch (err) {
        console.error("Failed to check vote status:", err);
        setStatusError(true);
      } finally {
        setIsLoadingStatus(false);
      }
    }

    checkStatus();
  }, []);

  // Update HTML document direction when language switches
  useEffect(() => {
    document.documentElement.dir = dict.dir;
    document.documentElement.lang = lang;
  }, [lang, dict.dir]);

  // Handle card selection
  const handleSelectWorkshop = (workshop: Workshop) => {
    if (!votingOpen) {
      toast.error(dict.votingClosedError);
      return;
    }
    setSelectedWorkshop(workshop);
    setIsBottomSheetOpen(true);
  };

  // Handle vote confirmation
  const handleConfirmVote = async () => {
    if (!selectedWorkshop) return;
    setIsSubmitting(true);

    try {
      const clientVoterId = await getClientVoterId();

      const res = await fetch("/api/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workshop_id: selectedWorkshop.id,
          client_voter_id: clientVoterId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === "ALREADY_VOTED") {
          toast.error(dict.alreadyVotedError);
          setHasVoted(true);
          setVotedWorkshop(selectedWorkshop);
          setIsBottomSheetOpen(false);
          try {
            localStorage.setItem("voted_workshop", JSON.stringify(selectedWorkshop));
          } catch {}
          return;
        }

        if (data.error === "RATE_LIMITED") {
          toast.error(dict.rateLimitError);
          return;
        }

        if (data.error === "VOTING_CLOSED") {
          toast.error(dict.votingClosedError);
          setVotingOpen(false);
          setIsBottomSheetOpen(false);
          return;
        }

        toast.error(data.message || dict.errorGeneric);
        return;
      }

      // Success
      if (data.voterId) {
        await syncClientVoterId(data.voterId);
      }

      const confirmedWorkshop = data.workshop || selectedWorkshop;
      const timestamp = data.vote?.created_at || new Date().toISOString();

      try {
        localStorage.setItem("voted_workshop", JSON.stringify({
          ...confirmedWorkshop,
          timestamp,
        }));
      } catch {}

      setVotedWorkshop(confirmedWorkshop);
      setVotedAt(timestamp);
      setIsBottomSheetOpen(false);
      setJustVoted(true);
    } catch (err) {
      console.error("Submission error:", err);
      toast.error(dict.errorGeneric + " يرجى المحاولة مرة أخرى.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between">
      <div>
        <Header lang={lang} onLanguageChange={setLang} />

        <main className="max-w-4xl mx-auto px-4 sm:px-6 pb-20">
          {isLoadingStatus ? (
            /* Skeleton Loading State */
            <div className="py-12 flex flex-col items-center">
              <div className="w-24 h-24 rounded-2xl bg-slate-200 dark:bg-dark-surface animate-pulse mb-6" />
              <div className="w-48 h-6 rounded-full bg-slate-200 dark:bg-dark-surface animate-pulse mb-4" />
              <div className="w-80 h-10 rounded-xl bg-slate-200 dark:bg-dark-surface animate-pulse mb-10" />
              <div className="w-full space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-3xl bg-slate-200 dark:bg-dark-surface animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : statusError && workshops.length === 0 ? (
            /* Error & Try Again State */
            <div className="py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center mb-4">
                <RefreshCw className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                تعذر الاتصال ببوابة البيانات
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
                يرجى التأكد من اتصال الإنترنت ثم المحاولة مرة أخرى.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-3 rounded-2xl font-bold text-sm bg-brand-600 text-white shadow-glow hover:bg-brand-700 transition"
              >
                إعادة المحاولة الآن
              </button>
            </div>
          ) : justVoted ? (
            /* "Thank You" Screen with Confetti */
            <SuccessModal workshop={votedWorkshop} lang={lang} />
          ) : hasVoted ? (
            /* "You Already Voted" Screen */
            <AlreadyVotedCard
              workshop={votedWorkshop}
              votedAt={votedAt}
              lang={lang}
            />
          ) : !votingOpen ? (
            /* "Voting is Closed" Screen */
            <VotingClosedCard lang={lang} />
          ) : (
            /* Active Voting Screen */
            <>
              <Hero lang={lang} votingOpen={votingOpen} />

              <div className="mt-4 sm:mt-6 mb-8">
                <div className="flex items-center justify-between mb-4 px-1">
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{dict.workshopsTable}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {workshops.length} {dict.workshopsCount}
                    </span>
                  </h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {dict.selectWorkshop}
                  </span>
                </div>

                {/* Workshop Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                  {workshops.map((workshop) => (
                    <WorkshopCard
                      key={workshop.id}
                      workshop={workshop}
                      isSelected={selectedWorkshop?.id === workshop.id}
                      onSelect={handleSelectWorkshop}
                      lang={lang}
                    />
                  ))}
                </div>
              </div>

              {/* Voting Confirmation Bottom Sheet */}
              <VoteBottomSheet
                workshop={selectedWorkshop}
                isOpen={isBottomSheetOpen}
                onClose={() => setIsBottomSheetOpen(false)}
                onConfirm={handleConfirmVote}
                isSubmitting={isSubmitting}
                lang={lang}
              />
            </>
          )}
        </main>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-dark-border py-6 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>{dict.securedBy}</span>
          </div>
          <div className="flex items-center gap-1">
            <span>{dict.footerText}</span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code"}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
