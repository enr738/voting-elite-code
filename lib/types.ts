export interface Workshop {
  id: string;
  title: string;
  title_en: string | null;
  description: string | null;
  presenter: string | null;
  image_url: string | null;
  icon: string;
  color: string;
  position: number;
  created_at: string;
}

export interface WorkshopWithVotes extends Workshop {
  vote_count: number;
  percentage: number;
}

export interface Vote {
  id: string;
  workshop_id: string;
  voter_id: string;
  device_hash: string | null;
  created_at: string;
}

export interface SuspiciousVoteGroup {
  device_hash: string;
  vote_count: number;
  first_seen: string;
  last_seen: string;
  workshop_ids: string[];
  workshop_titles: string[];
}

export interface AdminStats {
  totalVotes: number;
  votingOpen: boolean;
  clubName: string;
  eventName: string;
  workshops: WorkshopWithVotes[];
  winner: WorkshopWithVotes | null;
  suspiciousGroups: SuspiciousVoteGroup[];
}

export type Language = "ar" | "en";
