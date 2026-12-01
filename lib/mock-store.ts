import { Workshop, AdminStats, SuspiciousVoteGroup } from "./types";

export const SEED_WORKSHOPS: Workshop[] = [
  {
    id: "w-1",
    title: "ورشة الاستقبال",
    title_en: "Reception Workshop",
    description: "إدارة استقبال الضيوف وتنظيم الدخول والتسجيل وتقديم الإرشادات العامة لمعرض الورش.",
    presenter: "",
    image_url: null,
    icon: "Users",
    color: "from-emerald-500 to-teal-700",
    position: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-2",
    title: "ورشة التصميم والمونتاج",
    title_en: "Design & Video Editing Workshop",
    description: "صناعة الهوية البصرية، التصميم الجرافيكي، والمونتاج الإبداعي للوسائط الرقمية.",
    presenter: "",
    image_url: null,
    icon: "Palette",
    color: "from-pink-500 to-rose-700",
    position: 2,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-3",
    title: "ورشة الأمن السيبراني",
    title_en: "Cybersecurity Workshop",
    description: "مبادئ حماية الأنظمة واكتشاف الثغرات الرقمية وممارسات التشفير والدفاع السيبراني.",
    presenter: "",
    image_url: null,
    icon: "ShieldCheck",
    color: "from-red-500 to-amber-700",
    position: 3,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-4",
    title: "ورشة الألعاب - Game Zone",
    title_en: "Games Workshop - Game Zone",
    description: "تطوير وتصميم الألعاب التفاعلية وتجارب التحدي والترفيه الرقمي.",
    presenter: "",
    image_url: null,
    icon: "Gamepad2",
    color: "from-amber-500 to-orange-700",
    position: 4,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-5",
    title: "ورشة تطوير الويب",
    title_en: "Web Development Workshop",
    description: "بناء مواقع وتطبيقات ويب سحابية عصرية وسريعة باستخدام أحدث تقنيات الويب.",
    presenter: "",
    image_url: null,
    icon: "Globe",
    color: "from-cyan-500 to-blue-700",
    position: 5,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-6",
    title: "ورشة الذكاء الاصطناعي",
    title_en: "Artificial Intelligence Workshop",
    description: "تطبيقات الذكاء الاصطناعي التوليدي، معالجة اللغات الطبيعية ونماذج التعلم الآلي الحديثة.",
    presenter: "",
    image_url: null,
    icon: "Sparkles",
    color: "from-purple-600 to-indigo-800",
    position: 6,
    created_at: new Date().toISOString(),
  },
  {
    id: "w-7",
    title: "ورشة تطوير تطبيقات الهاتف",
    title_en: "Mobile App Development Workshop",
    description: "برمجة وتصميم تطبيقات الهواتف الذكية متعددة المنصات وتجربة المستخدم الحديثة.",
    presenter: "",
    image_url: null,
    icon: "Smartphone",
    color: "from-blue-600 to-violet-800",
    position: 7,
    created_at: new Date().toISOString(),
  },
];

interface MockVote {
  id: string;
  workshop_id: string;
  voter_id: string;
  device_hash: string | null;
  created_at: string;
}

// In-memory persistent state during server process lifetime
let workshopsStore: Workshop[] = [...SEED_WORKSHOPS];
let votesStore: MockVote[] = [];
let votingOpenStore: boolean = true;

export const mockStore = {
  getWorkshops: async (): Promise<Workshop[]> => {
    return [...workshopsStore].sort((a, b) => a.position - b.position);
  },

  getWorkshopById: async (id: string): Promise<Workshop | null> => {
    return workshopsStore.find((w) => w.id === id) || null;
  },

  getVotingOpen: async (): Promise<boolean> => {
    return votingOpenStore;
  },

  setVotingOpen: async (isOpen: boolean): Promise<boolean> => {
    votingOpenStore = isOpen;
    return votingOpenStore;
  },

  getVoteByVoterId: async (voterId: string): Promise<{ vote: MockVote; workshop: Workshop } | null> => {
    const vote = votesStore.find((v) => v.voter_id === voterId);
    if (!vote) return null;
    const workshop = workshopsStore.find((w) => w.id === vote.workshop_id);
    if (!workshop) return null;
    return { vote, workshop };
  },

  submitVote: async (workshopId: string, voterId: string, deviceHash: string) => {
    // Check duplicate
    const existing = votesStore.find((v) => v.voter_id === voterId);
    if (existing) {
      throw new Error("ALREADY_VOTED");
    }

    const workshop = workshopsStore.find((w) => w.id === workshopId);
    if (!workshop) {
      throw new Error("WORKSHOP_NOT_FOUND");
    }

    const newVote: MockVote = {
      id: `vote-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      workshop_id: workshopId,
      voter_id: voterId,
      device_hash: deviceHash,
      created_at: new Date().toISOString(),
    };

    votesStore.push(newVote);
    return { vote: newVote, workshop };
  },

  getAdminStats: async (): Promise<AdminStats> => {
    const totalVotes = votesStore.length;
    const sortedWorkshops = [...workshopsStore].sort((a, b) => a.position - b.position);

    const workshopVoteCounts = new Map<string, number>();
    for (const v of votesStore) {
      workshopVoteCounts.set(v.workshop_id, (workshopVoteCounts.get(v.workshop_id) || 0) + 1);
    }

    const workshopsWithVotes = sortedWorkshops.map((w) => {
      const count = workshopVoteCounts.get(w.id) || 0;
      const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 1000) / 10 : 0;
      return {
        ...w,
        vote_count: count,
        percentage,
      };
    });

    // Determine winner
    let winner: (typeof workshopsWithVotes)[0] | null = null;
    if (totalVotes > 0) {
      const sortedByVotes = [...workshopsWithVotes].sort((a, b) => b.vote_count - a.vote_count);
      if (sortedByVotes[0] && sortedByVotes[0].vote_count > 0) {
        winner = sortedByVotes[0];
      }
    }

    // Suspicious vote groups (device_hash duplicates)
    const deviceHashGroups = new Map<string, MockVote[]>();
    for (const v of votesStore) {
      if (v.device_hash) {
        const list = deviceHashGroups.get(v.device_hash) || [];
        list.push(v);
        deviceHashGroups.set(v.device_hash, list);
      }
    }

    const suspiciousGroups: SuspiciousVoteGroup[] = [];
    Array.from(deviceHashGroups.entries()).forEach(([hash, group]) => {
      if (group.length > 1) {
        const sortedGroup = [...group].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        const workshopIds = Array.from(new Set(group.map((g) => g.workshop_id)));
        const workshopTitles = workshopIds
          .map((id) => workshopsStore.find((w) => w.id === id)?.title || id)
          .filter(Boolean);

        suspiciousGroups.push({
          device_hash: hash,
          vote_count: group.length,
          first_seen: sortedGroup[0].created_at,
          last_seen: sortedGroup[sortedGroup.length - 1].created_at,
          workshop_ids: workshopIds,
          workshop_titles: workshopTitles,
        });
      }
    });

    suspiciousGroups.sort((a, b) => b.vote_count - a.vote_count);

    return {
      totalVotes,
      votingOpen: votingOpenStore,
      clubName: process.env.NEXT_PUBLIC_CLUB_NAME || "Elite Code",
      eventName: process.env.NEXT_PUBLIC_EVENT_NAME || "معرض الورش التقنية - تصويت أفضل ورشة",
      workshops: workshopsWithVotes,
      winner,
      suspiciousGroups,
    };
  },

  deleteVotesByDeviceHash: async (deviceHash: string) => {
    const beforeCount = votesStore.length;
    votesStore = votesStore.filter((v) => v.device_hash !== deviceHash);
    return beforeCount - votesStore.length;
  },

  resetAllVotes: async () => {
    votesStore = [];
    return true;
  },

  addWorkshop: async (workshop: Omit<Workshop, "id" | "created_at">) => {
    const newWorkshop: Workshop = {
      ...workshop,
      id: `w-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    workshopsStore.push(newWorkshop);
    return newWorkshop;
  },

  updateWorkshop: async (id: string, updates: Partial<Workshop>) => {
    const index = workshopsStore.findIndex((w) => w.id === id);
    if (index === -1) throw new Error("Workshop not found");
    workshopsStore[index] = { ...workshopsStore[index], ...updates };
    return workshopsStore[index];
  },

  deleteWorkshop: async (id: string) => {
    workshopsStore = workshopsStore.filter((w) => w.id !== id);
    votesStore = votesStore.filter((v) => v.workshop_id !== id);
    return true;
  },

  reorderWorkshops: async (orderedIds: string[]) => {
    orderedIds.forEach((id, index) => {
      const w = workshopsStore.find((item) => item.id === id);
      if (w) {
        w.position = index + 1;
      }
    });
    return workshopsStore.sort((a, b) => a.position - b.position);
  },
};
