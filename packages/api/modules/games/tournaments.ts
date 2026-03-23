import { z } from "zod";
import { authed } from "../../libs/context";

const TournamentIdSchema = z.object({
  tournamentId: z.string().cuid(),
});

export const tournamentsRouter = {
  list: authed.input(z.object({})).handler(async () => {
    return [];
  }),
  getDetails: authed.input(TournamentIdSchema).handler(async () => {
    return {
      id: "stub",
      name: "Stub Tournament",
      status: "ACTIVE",
      participants: [],
      endTime: new Date().toISOString(),
    };
  }),
  getLeaderboard: authed.input(z.object({})).handler(async () => {
    return [];
  }),
  join: authed.input(TournamentIdSchema).handler(async () => {
    return {
      userId: "stub",
      username: "stub",
      points: 0,
      rank: 0,
    };
  }),
};
