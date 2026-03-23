import type { TeamRaceConfig } from "./vip.schema";

class TeamRaceService {
  private static instance: TeamRaceService;

  private constructor() {}

  static getInstance(): TeamRaceService {
    if (!TeamRaceService.instance) {
      TeamRaceService.instance = new TeamRaceService();
    }
    return TeamRaceService.instance;
  }

  getTeamRaceConfig(): TeamRaceConfig {
    // TODO: Replace with real data from database
    return {
      raceName: "Neon Trail",
      prizePool: "130.00",
    };
  }
}

export const teamRaceService = TeamRaceService.getInstance();
