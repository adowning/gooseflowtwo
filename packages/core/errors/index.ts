/**
 * Centralized error handling for the Cashflow monorepo.
 *
 * @module @cashflow/core/errors
 *
 * @example
 * ```typescript
 * import { AppError, ErrorCodes, throwError } from "@cashflow/core/errors"
 *
 * // Throw a typed error
 * throwError(ErrorCodes.WALLET_INSUFFICIENT_FUNDS, "Custom message", { userId: "123" })
 *
 * // Create an error manually
 * const error = new AppError(ErrorCodes.USER_NOT_FOUND)
 * console.log(error.httpStatus) // 404
 * ```
 */

// Re-export all error codes, categories, and mappings
export {
  ErrorCategory,
  ErrorCategoryMap,
  type ErrorCategoryType,
  type ErrorCode,
  ErrorCodes,
  ErrorMessages,
  getErrorCategory,
  getErrorMessage,
  getHttpStatus,
  HttpStatusMap,
} from "./codes";

// Re-export error class and utilities
export {
  AppError,
  // Legacy aliases
  CustomAppError,
  isAppError,
  isCustomAppError,
  throwError,
  toErrorResponse,
} from "./error-class";
