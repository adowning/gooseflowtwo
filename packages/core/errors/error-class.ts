import {
  ErrorCategory,
  type ErrorCategoryType,
  type ErrorCode,
  ErrorCodes,
  getErrorCategory,
  getErrorMessage,
  getHttpStatus,
} from "./codes";

/**
 * Custom application error class that includes error code, category, HTTP status, and structured data.
 */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly category: ErrorCategoryType;
  readonly httpStatus: number;
  readonly timestamp: string;
  readonly context?: Record<string, unknown>;

  constructor(code: ErrorCode, message?: string, context?: Record<string, unknown>) {
    const errorMessage = message ?? getErrorMessage(code);
    super(errorMessage);

    this.name = "AppError";
    this.code = code;
    this.category = getErrorCategory(code);
    this.httpStatus = getHttpStatus(code);
    this.timestamp = new Date().toISOString();
    this.context = context;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, AppError);
    }
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      category: this.category,
      message: this.message,
      httpStatus: this.httpStatus,
      timestamp: this.timestamp,
      context: this.context,
    };
  }
}

/**
 * Type guard to check if an error is an AppError.
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Helper function to create and throw an AppError.
 */
export function throwError(
  code: ErrorCode,
  message?: string,
  context?: Record<string, unknown>,
): never {
  throw new AppError(code, message, context);
}

/**
 * Convert any error to a standardized error response format.
 */
export function toErrorResponse(error: unknown): {
  code: string;
  category: string;
  message: string;
  httpStatus: number;
  timestamp: string;
  context?: Record<string, unknown>;
} {
  if (isAppError(error)) {
    return error.toJSON();
  }

  if (error instanceof Error) {
    return {
      code: ErrorCodes.INTERNAL_SERVER_ERROR,
      category: ErrorCategory.GENERAL,
      message: error.message,
      httpStatus: 500,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    code: ErrorCodes.INTERNAL_SERVER_ERROR,
    category: ErrorCategory.GENERAL,
    message: String(error),
    httpStatus: 500,
    timestamp: new Date().toISOString(),
  };
}

// Legacy aliases for backward compatibility
export { AppError as CustomAppError, isAppError as isCustomAppError };
