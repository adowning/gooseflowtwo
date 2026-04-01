// Auto-generated shims to help TypeScript resolve workspace and third-party packages

// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./auto/auto-imports.d.ts" />
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./auto/components.d.ts" />

export {};

declare global {
  const useModalsStore: () => any;
  interface Window {
    __gameCleanup?: () => void;
  }
}

// Re-export common env/shared types when available
declare module "'@cashflow/api'/shared" {
  // If actual types are available in node_modules they will be used via path mapping.
  // Provide loose fallbacks for common types referenced in the client until upstream types are present.
  export type ChatMessage = any;
  export type WinToShow = any;
  export type XpIncrease = any;
  export type IncrementCredits = any;
  export type DeductCredits = any;
  export type DeductCreditsType = any;
  export type IncrementCreditsType = any;
  export type WinToHoldType = any;
  export type ChatMessageType = any;
  export type XpIncreaseType = any;
  export type Ping = any;
  export type Pong = any;
  export type Echo = any;
  export type GetUser = any;
  export type Nolimit = any;

  // Some symbols are used as runtime identifiers (Zod schemas or message schema tokens).
  export const DeductCredits: any;
  export const IncrementCredits: any;
  export const WinToShow: any;
  export const ChatMessage: any;
  export const XpIncrease: any;
  export const Ping: any;
  export const Pong: any;
  export const Echo: any;
  export const GetUser: any;
  export const Nolimit: any;

  export * from "../../../../node_modules/'@cashflow/api'/src/shared";
}

// Local shorthand modules used across the client
declare module "@/composables/useEventManager" {
  export function useEventManager(): any;
}

declare module "@/libs/orpc" {
  export function setAccessToken(token: string): void;
  export function clearAccessToken(): void;
}

// Vue single-file component shim
declare module "*.vue" {
  import { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}
