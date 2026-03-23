/**
 * Hacksaw Game Loader Type Definitions
 *
 * Based on the integration scripts in apps/server/public/hacksaw/integrations/
 */

// ============================================================================
// Game Configuration Types
// ============================================================================

export interface HacksawGameConfig {
  id: string;
  version: string;
  params: string;
}

export interface HacksawGameNumbers {
  hacksaw: { [key: string]: HacksawGameConfig };
}

// ============================================================================
// Event Types (Game → Parent)
// ============================================================================

export type HacksawEventType =
  | "onIntegrateReady"
  | "onIntegrateInitData"
  | "onGameStarted"
  | "onRoundStarted"
  | "onRoundEnded"
  | "onBalanceUpdated"
  | "onUpdateBetAmount"
  | "onGameLoaded"
  | "onSoundToggle"
  | "onLobbyNavigation"
  | "onCashierNavigation"
  | "onHistoryNavigation"
  | "onBetAccepted"
  | "onBetDeclined"
  | "onDialogShown"
  | "onDialogClosed"
  | "onFeatureRoundStarted"
  | "onFeatureRoundCompleted"
  | "onBonusFeatureWon"
  | "onBonusFeatureComplete"
  | "onUserInteracted"
  | "onPreloaderProgress"
  | "onNextEvent"
  | "onGameEnabled"
  | "onGameDisabled";

// ============================================================================
// Command Types (Parent → Game)
// ============================================================================

export type HacksawCommandType =
  | "disableGame"
  | "enableGame"
  | "disableTurbo"
  | "enableTurbo"
  | "disableSuperTurbo"
  | "enableSuperTurbo"
  | "stopAutoplay"
  | "resetAutoplay"
  | "setBetAmount"
  | "toggleSound"
  | "placeBet"
  | "updateInGameBalance"
  | "showDialog"
  | "showDialogAdv"
  | "showNotification"
  | "navigateTo"
  | "customNavigateTo"
  | "replayManagerEventRelay";

// ============================================================================
// Event Payloads
// ============================================================================

export interface HacksawInitData {
  betLevels: unknown[];
  channel: string;
  currency: string;
  gameId: string;
  jurisdiction: string;
  language: string;
  playerId: string;
  sessionUuid: string;
  dependencyVersions: unknown;
}

export interface HacksawRoundData {
  betAmount?: string;
  winAmount?: string;
  rawResponse?: {
    statusCode: number;
    statusMessage: string;
  };
}

export interface HacksawBalanceData {
  amount: string;
  currency: string;
}

export interface HacksawBetAmountData {
  amount: string;
}

export interface HacksawSoundData {
  soundOn: boolean;
}

export interface HacksawNavigationData {
  url?: string;
  reason?: string;
  target?: string;
}

export interface HacksawDialogData {
  identifier: string;
}

export interface HacksawFeatureData {
  winAmount?: string;
  bonusName?: string;
  featureName?: string;
}

export interface HacksawPreloaderData {
  progress: number;
}

export interface HacksawEventPayload {
  onIntegrateReady: void;
  onIntegrateInitData: HacksawInitData;
  onGameStarted: void;
  onRoundStarted: HacksawRoundData;
  onRoundEnded: HacksawRoundData;
  onBalanceUpdated: HacksawBalanceData;
  onUpdateBetAmount: HacksawBetAmountData;
  onGameLoaded: void;
  onSoundToggle: HacksawSoundData;
  onLobbyNavigation: HacksawNavigationData;
  onCashierNavigation: HacksawNavigationData;
  onHistoryNavigation: HacksawNavigationData;
  onBetAccepted: void;
  onBetDeclined: { statusCode: number; statusMessage: string };
  onDialogShown: HacksawDialogData;
  onDialogClosed: HacksawDialogData;
  onFeatureRoundStarted: void;
  onFeatureRoundCompleted: { winAmount: string | null };
  onBonusFeatureWon: { bonusName: string | null; featureName: string };
  onBonusFeatureComplete: void;
  onUserInteracted: void;
  onPreloaderProgress: HacksawPreloaderData;
  onNextEvent: unknown;
  onGameEnabled: void;
  onGameDisabled: void;
}

// ============================================================================
// Command Payloads
// ============================================================================

export interface HacksawSetBetAmountData {
  action: "increase" | "decrease" | "fromValue" | "index";
  amount?: string;
  index?: number;
}

export interface HacksawToggleSoundData {
  soundOn: boolean;
}

export interface HacksawNavigateData {
  url: string;
  top?: boolean;
  parent?: boolean;
}

export interface HacksawCustomNavigateData {
  navValue: string;
  top?: boolean;
  parent?: boolean;
}

export interface HacksawShowDialogData {
  identifier: string;
  message?: string;
}

export interface HacksawNotificationData {
  message: string;
  type?: "info" | "warning" | "error" | "success";
}

export interface HacksawReplayData {
  pubsubChannel: string;
  eventName: string;
  data?: unknown;
}

export interface HacksawCommandPayload {
  disableGame: void;
  enableGame: void;
  disableTurbo: void;
  enableTurbo: void;
  disableSuperTurbo: void;
  enableSuperTurbo: void;
  stopAutoplay: void;
  resetAutoplay: void;
  setBetAmount: HacksawSetBetAmountData;
  toggleSound: HacksawToggleSoundData;
  placeBet: void;
  updateInGameBalance: void;
  showDialog: HacksawShowDialogData;
  showDialogAdv: HacksawShowDialogData;
  showNotification: HacksawNotificationData;
  navigateTo: HacksawNavigateData;
  customNavigateTo: HacksawCustomNavigateData;
  replayManagerEventRelay: HacksawReplayData;
}

// ============================================================================
// Message Format
// ============================================================================

export interface HacksawEventMessage<T extends HacksawEventType = HacksawEventType> {
  eventType: T;
  eventData?: HacksawEventPayload[T];
}

export interface HacksawCommandMessage<T extends HacksawCommandType = HacksawCommandType> {
  actionType: T;
  actionData?: HacksawCommandPayload[T];
}

// ============================================================================
// Component Props & Emits
// ============================================================================

export interface HacksawGameLoaderProps {
  gameName: string;
  token: string;
  lobbyUrl?: string;
  currency?: string;
  language?: string;
  channel?: "desktop" | "mobile";
  mode?: "real" | "demo";
  rgsApiBase?: string;
  gameUrl?: string;
}

export interface HacksawGameLoaderEmits {
  load: [];
  error: [error: Error];
  ready: [];
  "balance-update": [balance: number];
  "bet-placed": [amount: number];
  win: [amount: number];
  "round-started": [];
  "round-ended": [data: { winAmount: number }];
  "cashier-navigation": [reason: string];
  "lobby-navigation": [];
  "history-navigation": [reason: string];
  "game-enabled": [];
  "game-disabled": [];
  "sound-toggle": [soundOn: boolean];
  "user-interacted": [];
  "preloader-progress": [progress: number];
}

// ============================================================================
// Bridge State
// ============================================================================

export interface HacksawBridgeState {
  isReady: boolean;
  isGameLoaded: boolean;
  isUserInteracted: boolean;
  isOngoingRound: boolean;
  currentBetAmount: number;
  currentBalance: number;
  configuredFeatureBuyItems: unknown[] | null;
}

// ============================================================================
// URL Builder Options
// ============================================================================

export interface HacksawUrlBuilderOptions {
  token: string;
  lobbyUrl: string;
  currency: string;
  language: string;
  channel: "desktop" | "mobile";
  mode: "real" | "demo";
  rgsApiBase: string;
}
