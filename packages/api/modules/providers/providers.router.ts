import { o } from "../../libs/context";
import { cq9Router } from "./cq9/cq9.router";
import { hacksawRouter } from "./hacksaw/hacksaw.router";
import { kickassRouter } from "./kickass/kickass.router";
import { netgameRouter } from "./netgame/netgame.router";
import { nolimitRouter } from "./nolimit/nolimit.router";
import { pragmaticRouter } from "./pragmatic/pragmatic.router";
import { redtigerRouter } from "./redtiger/redtiger.router";
import { relaxRouter } from "./relax/relax.router";
import { skywindRouter } from "./skywind/skywind.router";

export const providerRouter = o.router({
  hacksaw: hacksawRouter,
  relax: relaxRouter,
  redtiger: redtigerRouter,
  kickass: kickassRouter,
  netgame: netgameRouter,
  nolimit: nolimitRouter,
  pragmatic: pragmaticRouter,
  skywind: skywindRouter,
  cq9: cq9Router,
});
