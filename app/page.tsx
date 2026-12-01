import { dataService } from "@/lib/data-service";
import VotingClient from "@/components/public/VotingClient";
import { cookies } from "next/headers";
import { Workshop } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const cookieStore = cookies();
  const votedCookie = cookieStore.get("voted_workshop")?.value;

  let initialVotedWorkshop: Workshop | null = null;
  let initialVotedAt: string | undefined = undefined;

  if (votedCookie) {
    try {
      const parsed = JSON.parse(decodeURIComponent(votedCookie));
      initialVotedWorkshop = {
        id: parsed.id,
        title: parsed.title,
        title_en: parsed.title_en || null,
        description: null,
        presenter: null,
        image_url: null,
        icon: "CheckCircle2",
        color: parsed.color || "from-brand-600 to-indigo-700",
        position: parsed.position || 1,
        created_at: parsed.timestamp || new Date().toISOString(),
      };
      initialVotedAt = parsed.timestamp;
    } catch {}
  }

  const [workshops, votingOpen] = await Promise.all([
    dataService.getWorkshops(),
    dataService.isVotingOpen(),
  ]);

  return (
    <VotingClient
      initialWorkshops={workshops}
      initialVotingOpen={votingOpen}
      initialVotedWorkshop={initialVotedWorkshop}
      initialVotedAt={initialVotedAt}
    />
  );
}
