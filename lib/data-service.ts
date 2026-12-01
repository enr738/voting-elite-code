import { appsScriptClient } from "./apps-script-client";
import { Workshop, AdminStats } from "./types";

export const dataService = {
  /**
   * Fetch all active workshops sorted by position
   */
  async getWorkshops(): Promise<Workshop[]> {
    const { workshops } = await appsScriptClient.getWorkshops();
    return workshops;
  },

  /**
   * Fetch single workshop by ID
   */
  async getWorkshopById(id: string): Promise<Workshop | null> {
    const { workshops } = await appsScriptClient.getWorkshops();
    return workshops.find((w) => w.id === id) || null;
  },

  /**
   * Check if voting is currently open
   */
  async isVotingOpen(): Promise<boolean> {
    return appsScriptClient.isVotingOpen();
  },

  /**
   * Toggle or set voting open state
   */
  async setVotingOpen(open: boolean): Promise<boolean> {
    return appsScriptClient.setVotingOpen(open);
  },

  /**
   * Check if a specific voter_id has already voted
   */
  async getVoteByVoterId(voterId: string): Promise<{ vote: { id: string; created_at: string }; workshop: Workshop } | null> {
    const result = await appsScriptClient.checkVoted(voterId);
    if (!result.hasVoted || !result.workshop) {
      return null;
    }

    return {
      vote: {
        id: `v-${result.vote?.timestamp || Date.now()}`,
        created_at: result.vote?.timestamp || new Date().toISOString(),
      },
      workshop: result.workshop,
    };
  },

  /**
   * Submit a new vote atomically to Google Sheets via Apps Script
   */
  async submitVote(workshopId: string, voterId: string, deviceHash: string) {
    return appsScriptClient.vote(voterId, workshopId, deviceHash);
  },

  /**
   * Get complete admin stats (total, breakdown, winner, suspicious fingerprints)
   */
  async getAdminStats(): Promise<AdminStats> {
    return appsScriptClient.getResults();
  },

  /**
   * Delete votes matching a specific suspicious device_hash
   */
  async deleteVotesByDeviceHash(deviceHash: string): Promise<number> {
    return appsScriptClient.deleteVotesByDeviceHash(deviceHash);
  },

  /**
   * Reset all votes
   */
  async resetAllVotes(): Promise<boolean> {
    return appsScriptClient.resetVotes();
  },

  /**
   * Workshop management operations
   */
  async addWorkshop(workshop: Omit<Workshop, "id" | "created_at">): Promise<Workshop> {
    return appsScriptClient.saveWorkshop(workshop);
  },

  async updateWorkshop(id: string, updates: Partial<Workshop>): Promise<Workshop> {
    return appsScriptClient.saveWorkshop({ id, ...updates });
  },

  async deleteWorkshop(id: string): Promise<boolean> {
    return appsScriptClient.deleteWorkshop(id);
  },

  async reorderWorkshops(orderedIds: string[]): Promise<Workshop[]> {
    return appsScriptClient.reorderWorkshops(orderedIds);
  },

  async exportVotes(): Promise<any[]> {
    return appsScriptClient.exportVotes();
  },
};
