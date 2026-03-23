/**
 * Centralized error code definitions for the Cashflow monorepo.
 * Error codes are organized by domain with unique numeric identifiers.
 *
 * Code Ranges:
 * - E001-E019: Wallet (includes withdrawals)
 * - E100-E119: Game
 * - E200-E219: User/Auth
 * - E300-E319: Provider
 * - E400-E419: Payment (Deposit)
 * - E500-E519: Operator
 * - E600-E619: VIP
 * - E900-E999: General/Internal
 */

export const ErrorCodes = {
  // Wallet: E001-E019
  WALLET_INSUFFICIENT_FUNDS: "E001",
  WALLET_NOT_FOUND: "E002",
  WALLET_ZERO_BALANCE: "E003",
  WALLET_WITHDRAWAL_BLOCKED: "E004",
  WALLET_WITHDRAWAL_LOG_FAILED: "E005",
  WALLET_WITHDRAWAL_PLAYED_BALANCE: "E006",

  // Game: E100-E119
  GAME_NOT_FOUND: "E100",
  GAME_SESSION_NOT_FOUND: "E101",
  GAME_SESSION_EXPIRED: "E102",
  GAME_INVALID_ID: "E103",
  GAME_FAILED_TO_CREATE_SESSION: "E104",
  GAME_ROUND_INCOMPLETE: "E105",

  // User/Auth: E200-E219
  USER_NOT_FOUND: "E200",
  USER_WALLET_MISSING: "E201",
  USER_SESSION_EXPIRED: "E202",
  USER_NO_ACTIVE_OPERATOR: "E203",
  USER_NOT_IN_WEBSOCKET_DATA: "E204",

  // Provider: E300-E319
  PROVIDER_TIMEOUT: "E300",
  PROVIDER_API_ERROR: "E301",
  PROVIDER_CONNECTION_FAILED: "E302",
  PROVIDER_SESSION_EXPIRED: "E303",
  PROVIDER_INVALID_RESPONSE: "E304",
  PROVIDER_NO_SESSION_KEY: "E305",
  PROVIDER_BACKEND_NOT_CONNECTED: "E306",

  // Payment (Deposit): E400-E419
  DEPOSIT_PRODUCT_NOT_FOUND: "E400",
  DEPOSIT_PRODUCT_NOT_AVAILABLE: "E401",
  DEPOSIT_INSUFFICIENT_PAYMENT: "E402",
  DEPOSIT_FAILED: "E403",
  DEPOSIT_LOG_NOT_CREATED: "E404",
  DEPOSIT_LOG_NOT_FOUND: "E405",
  DEPOSIT_ALREADY_PROCESSED: "E406",

  // Operator: E500-E519
  OPERATOR_NOT_FOUND: "E500",
  OPERATOR_INSUFFICIENT_BALANCE: "E501",

  // VIP: E600-E619
  VIP_RANKS_NOT_FOUND: "E600",
  VIP_REWARD_CREATION_FAILED: "E601",
  VIP_SPIN_COOLDOWN: "E602",
  VIP_SPIN_LOW_LEVEL: "E603",

  // General/Internal: E900-E999
  INTERNAL_SERVER_ERROR: "E900",
  INVALID_INPUT: "E901",
  DATABASE_ERROR: "E902",
  CACHE_ERROR: "E903",
  AUTH_ERROR: "E904",
  TRANSACTION_FAILED: "E905",

  // Gameplay: E700-E719
  GAMEPLAY_NOT_FOUND: "E700",
  GAMEPLAY_SESSION_NOT_FOUND: "E701",
  GAMEPLAY_SESSION_EXPIRED: "E702",
  GAMEPLAY_INVALID_ID: "E703",
  GAMEPLAY_FAILED_TO_CREATE_SESSION: "E704",
  GAMEPLAY_ROUND_INCOMPLETE: "E705",
  GAMEPLAY_INPUT_INCOMPLETE: "E706",

  // ===== LEGACY ALIASES (for backward compatibility) =====
  // These map to the new WALLET_* codes - prefer using the new names
  /** @deprecated Use WALLET_WITHDRAWAL_BLOCKED */
  WITHDRAWAL_BLOCKED: "E004",
  /** @deprecated Use WALLET_INSUFFICIENT_FUNDS */
  WITHDRAWAL_INSUFFICIENT_FUNDS: "E001",
  /** @deprecated Use WALLET_WITHDRAWAL_LOG_FAILED */
  WITHDRAWAL_LOG_NOT_CREATED: "E005",
  /** @deprecated Use WALLET_WITHDRAWAL_PLAYED_BALANCE */
  WITHDRAWAL_USER_PLAYED_BALANCE: "E006",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

/**
 * Error categories for grouping related errors.
 */
export const ErrorCategory = {
  WALLET: "WALLET",
  GAME: "GAME",
  USER: "USER",
  PROVIDER: "PROVIDER",
  PAYMENT: "PAYMENT",
  OPERATOR: "OPERATOR",
  VIP: "VIP",
  GENERAL: "GENERAL",
  GAMEPLAY: "GAMEPLAY",
} as const;

export type ErrorCategoryType = (typeof ErrorCategory)[keyof typeof ErrorCategory];

/**
 * Maps error codes to their categories.
 */
export const ErrorCategoryMap: Record<ErrorCode, ErrorCategoryType> = {
  // Wallet
  [ErrorCodes.WALLET_INSUFFICIENT_FUNDS]: ErrorCategory.WALLET,
  [ErrorCodes.WALLET_NOT_FOUND]: ErrorCategory.WALLET,
  [ErrorCodes.WALLET_ZERO_BALANCE]: ErrorCategory.WALLET,
  [ErrorCodes.WALLET_WITHDRAWAL_BLOCKED]: ErrorCategory.WALLET,
  [ErrorCodes.WALLET_WITHDRAWAL_LOG_FAILED]: ErrorCategory.WALLET,
  [ErrorCodes.WALLET_WITHDRAWAL_PLAYED_BALANCE]: ErrorCategory.WALLET,

  // Game
  [ErrorCodes.GAME_NOT_FOUND]: ErrorCategory.GAME,
  [ErrorCodes.GAME_SESSION_NOT_FOUND]: ErrorCategory.GAME,
  [ErrorCodes.GAME_SESSION_EXPIRED]: ErrorCategory.GAME,
  [ErrorCodes.GAME_INVALID_ID]: ErrorCategory.GAME,
  [ErrorCodes.GAME_FAILED_TO_CREATE_SESSION]: ErrorCategory.GAME,
  [ErrorCodes.GAME_ROUND_INCOMPLETE]: ErrorCategory.GAME,

  // User
  [ErrorCodes.USER_NOT_FOUND]: ErrorCategory.USER,
  [ErrorCodes.USER_WALLET_MISSING]: ErrorCategory.USER,
  [ErrorCodes.USER_SESSION_EXPIRED]: ErrorCategory.USER,
  [ErrorCodes.USER_NO_ACTIVE_OPERATOR]: ErrorCategory.USER,
  [ErrorCodes.USER_NOT_IN_WEBSOCKET_DATA]: ErrorCategory.USER,

  // Provider
  [ErrorCodes.PROVIDER_TIMEOUT]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_API_ERROR]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_CONNECTION_FAILED]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_SESSION_EXPIRED]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_INVALID_RESPONSE]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_NO_SESSION_KEY]: ErrorCategory.PROVIDER,
  [ErrorCodes.PROVIDER_BACKEND_NOT_CONNECTED]: ErrorCategory.PROVIDER,

  // Payment
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_FOUND]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_AVAILABLE]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_INSUFFICIENT_PAYMENT]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_FAILED]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_LOG_NOT_CREATED]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_LOG_NOT_FOUND]: ErrorCategory.PAYMENT,
  [ErrorCodes.DEPOSIT_ALREADY_PROCESSED]: ErrorCategory.PAYMENT,

  // Operator
  [ErrorCodes.OPERATOR_NOT_FOUND]: ErrorCategory.OPERATOR,
  [ErrorCodes.OPERATOR_INSUFFICIENT_BALANCE]: ErrorCategory.OPERATOR,

  // VIP
  [ErrorCodes.VIP_RANKS_NOT_FOUND]: ErrorCategory.VIP,
  [ErrorCodes.VIP_REWARD_CREATION_FAILED]: ErrorCategory.VIP,
  [ErrorCodes.VIP_SPIN_COOLDOWN]: ErrorCategory.VIP,
  [ErrorCodes.VIP_SPIN_LOW_LEVEL]: ErrorCategory.VIP,

  // General
  [ErrorCodes.INTERNAL_SERVER_ERROR]: ErrorCategory.GENERAL,
  [ErrorCodes.INVALID_INPUT]: ErrorCategory.GENERAL,
  [ErrorCodes.DATABASE_ERROR]: ErrorCategory.GENERAL,
  [ErrorCodes.CACHE_ERROR]: ErrorCategory.GENERAL,
  [ErrorCodes.AUTH_ERROR]: ErrorCategory.GENERAL,
  [ErrorCodes.TRANSACTION_FAILED]: ErrorCategory.GENERAL,
  [ErrorCodes.GAMEPLAY_NOT_FOUND]: ErrorCategory.GAMEPLAY,
  [ErrorCodes.GAMEPLAY_SESSION_NOT_FOUND]: ErrorCategory.GAMEPLAY,
  [ErrorCodes.GAMEPLAY_SESSION_EXPIRED]: ErrorCategory.GAMEPLAY,
  [ErrorCodes.GAMEPLAY_INVALID_ID]: ErrorCategory.GAMEPLAY,
  [ErrorCodes.GAMEPLAY_FAILED_TO_CREATE_SESSION]: ErrorCategory.GAMEPLAY,
  [ErrorCodes.GAMEPLAY_ROUND_INCOMPLETE]: ErrorCategory.GAMEPLAY,
  E706: "WALLET",
};

/**
 * Maps error codes to user-facing messages.
 */
export const ErrorMessages: Record<ErrorCode, string> = {
  // Wallet
  [ErrorCodes.WALLET_INSUFFICIENT_FUNDS]: "Insufficient funds",
  [ErrorCodes.WALLET_NOT_FOUND]: "Wallet not found",
  [ErrorCodes.WALLET_ZERO_BALANCE]: "Your balance is zero",
  [ErrorCodes.WALLET_WITHDRAWAL_BLOCKED]: "Withdrawal blocked",
  [ErrorCodes.WALLET_WITHDRAWAL_LOG_FAILED]: "Withdrawal log not created",
  [ErrorCodes.WALLET_WITHDRAWAL_PLAYED_BALANCE]: "Insufficient funds (played balance)",

  // Game
  [ErrorCodes.GAME_NOT_FOUND]: "Game not found",
  [ErrorCodes.GAME_SESSION_NOT_FOUND]: "Game session not found",
  [ErrorCodes.GAME_SESSION_EXPIRED]: "Game session expired",
  [ErrorCodes.GAME_INVALID_ID]: "Invalid game ID",
  [ErrorCodes.GAME_FAILED_TO_CREATE_SESSION]: "Failed to create game session",
  [ErrorCodes.GAME_ROUND_INCOMPLETE]: "Game round is incomplete",

  // User
  [ErrorCodes.USER_NOT_FOUND]: "User not found",
  [ErrorCodes.USER_WALLET_MISSING]: "User wallet not found",
  [ErrorCodes.USER_SESSION_EXPIRED]: "Session expired",
  [ErrorCodes.USER_NO_ACTIVE_OPERATOR]: "User has no operator configured",
  [ErrorCodes.USER_NOT_IN_WEBSOCKET_DATA]: "No user in WebSocket data",

  // Provider
  [ErrorCodes.PROVIDER_TIMEOUT]: "Provider timeout",
  [ErrorCodes.PROVIDER_API_ERROR]: "Provider API error",
  [ErrorCodes.PROVIDER_CONNECTION_FAILED]: "Provider connection failed",
  [ErrorCodes.PROVIDER_SESSION_EXPIRED]: "Provider session expired",
  [ErrorCodes.PROVIDER_INVALID_RESPONSE]: "Invalid provider response",
  [ErrorCodes.PROVIDER_NO_SESSION_KEY]: "No provider session key",
  [ErrorCodes.PROVIDER_BACKEND_NOT_CONNECTED]: "Provider backend not connected",

  // Payment
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_FOUND]: "Product not found",
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_AVAILABLE]: "Product is not available",
  [ErrorCodes.DEPOSIT_INSUFFICIENT_PAYMENT]: "Insufficient payment",
  [ErrorCodes.DEPOSIT_FAILED]: "Deposit failed",
  [ErrorCodes.DEPOSIT_LOG_NOT_CREATED]: "Deposit log not created",
  [ErrorCodes.DEPOSIT_LOG_NOT_FOUND]: "Deposit log not found or already processed",
  [ErrorCodes.DEPOSIT_ALREADY_PROCESSED]: "Deposit already processed",

  // Operator
  [ErrorCodes.OPERATOR_NOT_FOUND]: "Operator not found",
  [ErrorCodes.OPERATOR_INSUFFICIENT_BALANCE]: "Operator has insufficient balance",

  // VIP
  [ErrorCodes.VIP_RANKS_NOT_FOUND]: "No VIP ranks found for operator",
  [ErrorCodes.VIP_REWARD_CREATION_FAILED]: "Failed to create reward",
  [ErrorCodes.VIP_SPIN_COOLDOWN]: "Spin cooldown active",
  [ErrorCodes.VIP_SPIN_LOW_LEVEL]: "VIP level too low for spin",

  // General
  [ErrorCodes.INTERNAL_SERVER_ERROR]: "Internal server error",
  [ErrorCodes.INVALID_INPUT]: "Invalid input",
  [ErrorCodes.DATABASE_ERROR]: "Database error",
  [ErrorCodes.CACHE_ERROR]: "Cache error",
  [ErrorCodes.AUTH_ERROR]: "Authentication error",
  [ErrorCodes.TRANSACTION_FAILED]: "Transaction failed",
  [ErrorCodes.GAMEPLAY_NOT_FOUND]: "Gameplay not found",
  [ErrorCodes.GAMEPLAY_SESSION_NOT_FOUND]: "Gameplay session not found",
  [ErrorCodes.GAMEPLAY_SESSION_EXPIRED]: "Gameplay session expired",
  [ErrorCodes.GAMEPLAY_INVALID_ID]: "Invalid gameplay ID",
  [ErrorCodes.GAMEPLAY_FAILED_TO_CREATE_SESSION]: "Failed to create gameplay session",
  [ErrorCodes.GAMEPLAY_ROUND_INCOMPLETE]: "Gameplay round incomplete",
  E706: "",
};

/**
 * Maps error codes to HTTP status codes for API responses.
 */
export const HttpStatusMap: Record<ErrorCode, number> = {
  // Wallet - mostly 400 (bad request) or 404 (not found)
  [ErrorCodes.WALLET_INSUFFICIENT_FUNDS]: 400,
  [ErrorCodes.WALLET_NOT_FOUND]: 404,
  [ErrorCodes.WALLET_ZERO_BALANCE]: 400,
  [ErrorCodes.WALLET_WITHDRAWAL_BLOCKED]: 403,
  [ErrorCodes.WALLET_WITHDRAWAL_LOG_FAILED]: 500,
  [ErrorCodes.WALLET_WITHDRAWAL_PLAYED_BALANCE]: 400,

  // Game
  [ErrorCodes.GAME_NOT_FOUND]: 404,
  [ErrorCodes.GAME_SESSION_NOT_FOUND]: 404,
  [ErrorCodes.GAME_SESSION_EXPIRED]: 410,
  [ErrorCodes.GAME_INVALID_ID]: 400,
  [ErrorCodes.GAME_FAILED_TO_CREATE_SESSION]: 500,
  [ErrorCodes.GAME_ROUND_INCOMPLETE]: 400,

  // User
  [ErrorCodes.USER_NOT_FOUND]: 404,
  [ErrorCodes.USER_WALLET_MISSING]: 404,
  [ErrorCodes.USER_SESSION_EXPIRED]: 401,
  [ErrorCodes.USER_NO_ACTIVE_OPERATOR]: 400,
  [ErrorCodes.USER_NOT_IN_WEBSOCKET_DATA]: 400,

  // Provider - mostly 502 (bad gateway) or 504 (gateway timeout)
  [ErrorCodes.PROVIDER_TIMEOUT]: 504,
  [ErrorCodes.PROVIDER_API_ERROR]: 502,
  [ErrorCodes.PROVIDER_CONNECTION_FAILED]: 502,
  [ErrorCodes.PROVIDER_SESSION_EXPIRED]: 401,
  [ErrorCodes.PROVIDER_INVALID_RESPONSE]: 502,
  [ErrorCodes.PROVIDER_NO_SESSION_KEY]: 400,
  [ErrorCodes.PROVIDER_BACKEND_NOT_CONNECTED]: 503,

  // Payment
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_FOUND]: 404,
  [ErrorCodes.DEPOSIT_PRODUCT_NOT_AVAILABLE]: 400,
  [ErrorCodes.DEPOSIT_INSUFFICIENT_PAYMENT]: 402,
  [ErrorCodes.DEPOSIT_FAILED]: 500,
  [ErrorCodes.DEPOSIT_LOG_NOT_CREATED]: 500,
  [ErrorCodes.DEPOSIT_LOG_NOT_FOUND]: 404,
  [ErrorCodes.DEPOSIT_ALREADY_PROCESSED]: 409,

  // Operator
  [ErrorCodes.OPERATOR_NOT_FOUND]: 404,
  [ErrorCodes.OPERATOR_INSUFFICIENT_BALANCE]: 400,

  // VIP
  [ErrorCodes.VIP_RANKS_NOT_FOUND]: 404,
  [ErrorCodes.VIP_REWARD_CREATION_FAILED]: 500,
  [ErrorCodes.VIP_SPIN_COOLDOWN]: 429,
  [ErrorCodes.VIP_SPIN_LOW_LEVEL]: 403,

  // General
  [ErrorCodes.INTERNAL_SERVER_ERROR]: 500,
  [ErrorCodes.INVALID_INPUT]: 400,
  [ErrorCodes.DATABASE_ERROR]: 500,
  [ErrorCodes.CACHE_ERROR]: 500,
  [ErrorCodes.AUTH_ERROR]: 401,
  [ErrorCodes.TRANSACTION_FAILED]: 500,
  [ErrorCodes.GAMEPLAY_NOT_FOUND]: 0,
  [ErrorCodes.GAMEPLAY_SESSION_NOT_FOUND]: 0,
  [ErrorCodes.GAMEPLAY_SESSION_EXPIRED]: 0,
  [ErrorCodes.GAMEPLAY_INVALID_ID]: 0,
  [ErrorCodes.GAMEPLAY_FAILED_TO_CREATE_SESSION]: 0,
  [ErrorCodes.GAMEPLAY_ROUND_INCOMPLETE]: 0,
  E706: 0,
};

/**
 * Get the category for an error code.
 */
export function getErrorCategory(code: ErrorCode): ErrorCategoryType {
  return ErrorCategoryMap[code] ?? ErrorCategory.GENERAL;
}

/**
 * Get the user-facing message for an error code.
 */
export function getErrorMessage(code: ErrorCode): string {
  return ErrorMessages[code] ?? "Unknown error";
}

/**
 * Get the HTTP status code for an error code.
 */
export function getHttpStatus(code: ErrorCode): number {
  return HttpStatusMap[code] ?? 500;
}
