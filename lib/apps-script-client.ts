import { Workshop, AdminStats } from "./types";
import { mockStore } from "./mock-store";

// Cache for workshops list (60 seconds TTL)
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

let workshopsCache: CacheEntry<{ workshops: Workshop[]; votingOpen: boolean }> | null = null;
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function invalidateWorkshopsCache(): void {
  workshopsCache = null;
}

/**
 * Checks if a real Google Apps Script URL is configured
 */
export function isAppsScriptConfigured(): boolean {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;
  return Boolean(
    url &&
    url.startsWith("https://script.google.com") &&
    !url.includes("your_deployment_id") &&
    secret &&
    !secret.includes("your_super_secret")
  );
}

/**
 * Core HTTP caller with redirect following, timeout, and exponential backoff
 */
async function callAppsScript<T = any>(
  action: string,
  payload: Record<string, any> = {},
  options: { timeoutMs?: number; maxRetries?: number } = {}
): Promise<T> {
  const url = process.env.APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;

  if (!isAppsScriptConfigured()) {
    throw new Error("APPS_SCRIPT_NOT_CONFIGURED");
  }

  const timeoutMs = options.timeoutMs || 15000;
  const maxRetries = options.maxRetries !== undefined ? options.maxRetries : 2;

  const requestBody = JSON.stringify({
    secret,
    action,
    ...payload,
  });

  let lastError: any = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (attempt > 0) {
      // Exponential backoff delay (e.g. 500ms, 1200ms)
      const delay = Math.min(500 * Math.pow(2, attempt - 1), 2500);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      // Google Apps Script redirects with 302 -> follow redirects
      // Content-Type: text/plain prevents CORS preflight issues with Google Apps Script
      const res = await fetch(url!, {
        method: "POST",
        headers: {
          "Content-Type": "text/plain;charset=utf-8",
          Accept: "application/json",
        },
        body: requestBody,
        redirect: "follow",
        signal: controller.signal,
        cache: "no-store",
      });

      clearTimeout(timer);

      if (!res.ok && res.status >= 500 && attempt < maxRetries) {
        lastError = new Error(`Apps Script server returned HTTP ${res.status}`);
        continue;
      }

      const text = await res.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch (parseErr) {
        throw new Error(
          `Invalid JSON response from Apps Script: ${text.substring(0, 150)}`
        );
      }

      if (data.status === "error") {
        throw new Error(data.message || data.error || "Apps Script returned an error");
      }

      return data as T;
    } catch (err: any) {
      clearTimeout(timer);
      lastError = err;

      if (err.name === "AbortError") {
        lastError = new Error(`Apps Script request timed out after ${timeoutMs}ms`);
      }

      // Retry on network errors or timeouts if attempts remain
      if (attempt >= maxRetries) {
        break;
      }
    }
  }

  throw lastError || new Error("Failed to communicate with Google Sheets gateway");
}

/**
 * Public Gateway Client Methods
 */
export const appsScriptClient = {
  /**
   * Fetch workshops list with 60s server-side cache
   */
  async getWorkshops(): Promise<{ workshops: Workshop[]; votingOpen: boolean }> {
    const now = Date.now();
    if (workshopsCache && workshopsCache.expiresAt > now) {
      return workshopsCache.data;
    }

    if (!isAppsScriptConfigured()) {
      const [workshops, votingOpen] = await Promise.all([
        mockStore.getWorkshops(),
        mockStore.getVotingOpen(),
      ]);
      const result = { workshops, votingOpen };
      workshopsCache = { data: result, expiresAt: now + CACHE_TTL_MS };
      return result;
    }

    try {
      const res = await callAppsScript<{
        status: string;
        voting_open: boolean;
        workshops: Workshop[];
      }>("getWorkshops");

      const workshops =
        res.workshops && res.workshops.length > 0
          ? res.workshops
          : await mockStore.getWorkshops();

      const result = {
        workshops,
        votingOpen: res.voting_open !== false,
      };

      workshopsCache = { data: result, expiresAt: now + CACHE_TTL_MS };
      return result;
    } catch (err) {
      console.warn(
        "[AppsScriptClient] Failed to fetch live workshops, using fallback:",
        err
      );
      if (workshopsCache) return workshopsCache.data;
      const [workshops, votingOpen] = await Promise.all([
        mockStore.getWorkshops(),
        mockStore.getVotingOpen(),
      ]);
      return { workshops, votingOpen };
    }
  },

  /**
   * Check if voting is open
   */
  async isVotingOpen(): Promise<boolean> {
    const data = await this.getWorkshops();
    return data.votingOpen;
  },

  /**
   * Atomically submit a vote
   */
  async vote(voterId: string, workshopId: string, deviceHash: string) {
    if (!isAppsScriptConfigured()) {
      return mockStore.submitVote(workshopId, voterId, deviceHash);
    }

    const res = await callAppsScript<{
      status: string;
      vote: { timestamp: string; voter_id: string; workshop_id: string };
      workshop: Workshop;
      message?: string;
    }>("vote", {
      voter_id: voterId,
      workshop_id: workshopId,
      device_hash: deviceHash,
    });

    if (res.status === "already_voted") {
      throw new Error("ALREADY_VOTED");
    }

    if (res.status === "closed") {
      throw new Error("VOTING_CLOSED");
    }

    if (res.status === "workshop_not_found") {
      throw new Error("WORKSHOP_NOT_FOUND");
    }

    return {
      vote: res.vote,
      workshop: res.workshop,
    };
  },

  /**
   * Check if a specific voter_id has voted
   */
  async checkVoted(voterId: string): Promise<{
    hasVoted: boolean;
    workshop: Workshop | null;
    vote: { timestamp: string } | null;
  }> {
    if (!isAppsScriptConfigured()) {
      const res = await mockStore.getVoteByVoterId(voterId);
      if (!res) return { hasVoted: false, workshop: null, vote: null };
      return {
        hasVoted: true,
        workshop: res.workshop,
        vote: { timestamp: res.vote.created_at },
      };
    }

    try {
      const res = await callAppsScript<{
        status: string;
        has_voted: boolean;
        workshop?: Workshop;
        vote?: { timestamp: string };
      }>("checkVoted", { voter_id: voterId });

      return {
        hasVoted: Boolean(res.has_voted),
        workshop: res.workshop || null,
        vote: res.vote || null,
      };
    } catch (err) {
      console.warn("[AppsScriptClient] Error checking vote status:", err);
      return { hasVoted: false, workshop: null, vote: null };
    }
  },

  /**
   * Fetch complete admin statistics & results
   */
  async getResults(): Promise<AdminStats> {
    if (!isAppsScriptConfigured()) {
      return mockStore.getAdminStats();
    }

    const res = await callAppsScript<{
      status: string;
      stats: AdminStats;
    }>("getResults");

    return res.stats;
  },

  /**
   * Save (add/update) workshop
   */
  async saveWorkshop(workshop: Partial<Workshop>): Promise<Workshop> {
    invalidateWorkshopsCache();

    if (!isAppsScriptConfigured()) {
      if (workshop.id) {
        return mockStore.updateWorkshop(workshop.id, workshop);
      }
      return mockStore.addWorkshop(workshop as any);
    }

    const res = await callAppsScript<{
      status: string;
      workshop: Workshop;
    }>("saveWorkshop", { workshop });

    return res.workshop;
  },

  /**
   * Delete workshop
   */
  async deleteWorkshop(id: string): Promise<boolean> {
    invalidateWorkshopsCache();

    if (!isAppsScriptConfigured()) {
      return mockStore.deleteWorkshop(id);
    }

    await callAppsScript("deleteWorkshop", { id });
    return true;
  },

  /**
   * Reorder workshops
   */
  async reorderWorkshops(orderedIds: string[]): Promise<Workshop[]> {
    invalidateWorkshopsCache();

    if (!isAppsScriptConfigured()) {
      return mockStore.reorderWorkshops(orderedIds);
    }

    await callAppsScript("reorderWorkshops", { orderedIds });
    const { workshops } = await this.getWorkshops();
    return workshops;
  },

  /**
   * Toggle voting open/closed
   */
  async setVotingOpen(open: boolean): Promise<boolean> {
    invalidateWorkshopsCache();

    if (!isAppsScriptConfigured()) {
      return mockStore.setVotingOpen(open);
    }

    const res = await callAppsScript<{
      status: string;
      voting_open: boolean;
    }>("setVotingOpen", { voting_open: open });

    return res.voting_open;
  },

  /**
   * Reset all votes
   */
  async resetVotes(): Promise<boolean> {
    if (!isAppsScriptConfigured()) {
      return mockStore.resetAllVotes();
    }

    await callAppsScript("resetVotes");
    return true;
  },

  /**
   * Delete votes by device_hash
   */
  async deleteVotesByDeviceHash(deviceHash: string): Promise<number> {
    if (!isAppsScriptConfigured()) {
      return mockStore.deleteVotesByDeviceHash(deviceHash);
    }

    const res = await callAppsScript<{
      status: string;
      deletedCount: number;
    }>("deleteVotes", { device_hash: deviceHash });

    return res.deletedCount || 0;
  },

  /**
   * Export all votes with joined workshop details
   */
  async exportVotes(): Promise<Array<{
    timestamp: string;
    voter_id: string;
    workshop_id: string;
    workshop_title: string;
    workshop_title_en: string;
    device_hash: string;
  }>> {
    if (!isAppsScriptConfigured()) {
      return [];
    }

    const res = await callAppsScript<{
      status: string;
      votes: any[];
    }>("exportVotes");

    return res.votes || [];
  },
};
