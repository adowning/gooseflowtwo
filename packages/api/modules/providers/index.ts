// Providers Domain
// Re-exports from original locations for backward compatibility

// KickAss Gaming (Hono-based webhook handler)
export { kickassRouter } from "./kickass/kickass.router";
// NetEnt Gaming (Hono-based webhook handler)
export { netentApp } from "./netent/netent.routes";
// NetGame Gaming (Hono-based webhook handler)
export { netgameRouter } from "./netgame/netgame.router";
// Nolimit Gaming (Hono-based webhook handler)
export { nolimitRouter } from "./nolimit/nolimit.router";
// Unified oRPC Provider Router
export { providerRouter } from "./providers.router";

// Pragmatic Play (Hono-based game service handler)
import { PragmaticServer } from "../pragmatic";

export { kickassWsController } from "./kickass/ka.fish-handler";
export { netgameLocalHandler } from "./netgame/netgame.fish-handler";
export { netgameHandler } from "./netgame/netgame.handler";

// WebSocket-based game providers
export { nolimitService } from "./nolimit/nolimit.handler";
export type {
  ProviderEnv,
  ProviderErrorResponse,
  ProviderSession,
  ProviderVariables,
} from "./shared/provider-shared";
// Shared provider utilities
export {
  createProviderErrorHandler,
  formatProviderError,
  providerAuthMiddleware,
} from "./shared/provider-shared";
export { PragmaticServer };

// URL Builders for game entry
