/**
 * Client-safe type exports for @cashflow/api.
 *
 * This file intentionally contains ZERO runtime imports. It only
 * re-exports types, making it safe to include in browser builds.
 *
 * The client's tsconfig.app.json references this file via the
 * `@cashflow/api/types` path alias — not the full package barrel
 * (index.ts), which pulls in Bun/Node/Hono server code.
 */

// Re-export event types from @cashflow/core/events for client-safe usage
export type {
  ChatMessagePayload,
  DepositCompletedPayload,
  EventHandler,
  EventPayloads,
  PayloadFor,
  PrefixHandler,
  SessionEventType,
  SessionExpiredPayload,
  SessionInvalidatedPayload,
  SessionUpdatePayload,
  UserOfflinePayload,
  UserOnlinePayload,
  WalletBalanceUpdatedPayload,
  WalletInsufficientFundsPayload,
  WithdrawalCompletedPayload,
  XpIncreasePayload,
} from "@cashflow/core/events";
export type { AppRouter, AppRouterClient } from "./orpc.router";
