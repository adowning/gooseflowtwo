/**
 * Hacksaw Game Loader Module
 *
 * Provides components and utilities for loading Hacksaw games directly from R2
 */

// Composables
export { useHacksawBridge } from "./composables/useHacksawBridge";
// Configuration
export { default as gameNumbers } from "./config/game-numbers.json";
// Component
export { default as HacksawGameLoader } from "./HacksawGameLoader.vue";

// Types
export type {
  HacksawBalanceData,
  HacksawBetAmountData,
  HacksawBridgeState,
  HacksawCommandMessage,
  HacksawCommandPayload,
  HacksawCommandType,
  HacksawDialogData,
  HacksawEventMessage,
  HacksawEventPayload,
  HacksawEventType,
  HacksawFeatureData,
  HacksawGameConfig,
  HacksawGameLoaderEmits,
  HacksawGameLoaderProps,
  HacksawGameNumbers,
  HacksawInitData,
  HacksawNavigationData,
  HacksawPreloaderData,
  HacksawRoundData,
  HacksawSoundData,
  HacksawUrlBuilderOptions,
} from "./types/hacksaw";
// Utilities
export { buildHacksawGameUrl, getGameDisplayName, normalizeGameName } from "./utils/url-builder";
