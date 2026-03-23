// =============================================================================
// LEADERBOARD SERVICE
// =============================================================================

import type { LeaderboardEntry } from "./vip.schema";

const MOCK_LEADERBOARD_DATA: LeaderboardEntry[] = [
  {
    rank: 1,
    name: "Aleisha L",
    location: "Bakersville",
    points: 861,
    prize: "10.00",
  },
  {
    rank: 2,
    name: "Ka V",
    location: "Brooklyn Park",
    points: 756,
    prize: "9.00",
  },
  {
    rank: 3,
    name: "Christo...",
    location: "Shady Shores",
    points: 646,
    prize: "8.00",
  },
];

class LeaderboardService {
  private static instance: LeaderboardService;

  private constructor() {}

  static getInstance(): LeaderboardService {
    if (!LeaderboardService.instance) {
      LeaderboardService.instance = new LeaderboardService();
    }
    return LeaderboardService.instance;
  }

  getLeaderboard(_operatorId: string, limit?: number): LeaderboardEntry[] {
    if (limit && limit > 0) {
      return MOCK_LEADERBOARD_DATA.slice(0, limit);
    }
    return MOCK_LEADERBOARD_DATA;
  }
}

export const leaderboardService = LeaderboardService.getInstance();
