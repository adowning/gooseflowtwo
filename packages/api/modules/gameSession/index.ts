/**
 * Game Session Module
 *
 * Provides unified session management including:
 * - Session CRUD (create, close, restart)
 * - WebSocket attachment/detachment
 * - Background sweep of stale sessions
 * - Presence broadcasting
 * - Provider initialization
 */

// Service
export * from "./gameSession.service";
// Core types
export type {
  ActiveSession,
  CreateSessionOptions,
  PresenceEntry,
  SessionIdentity,
  SessionMetadata,
  SessionReferences,
  SessionState,
  TimeoutConfig,
} from "./session-types";
export { DEFAULT_TIMEOUT_CONFIG, PRESENCE_TOPIC } from "./session-types";
