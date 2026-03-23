/**
 * @file cache/utils.ts
 * @description Type utilities for repository layer
 */

/**
 * Asserts that a value is defined (not null or undefined)
 * Throws an error if the value is null or undefined
 */
export function assertDefined<T>(
  value: T | null | undefined,
  message = "Value not found",
): asserts value is T {
  if (value === null || value === undefined) {
    throw new Error(message);
  }
}

/**
 * Ensures a value is positive, throwing an error if not
 */
export function ensurePositive(value: number, fieldName: string): number {
  if (value < 0) {
    throw new Error(`${fieldName} must be positive`);
  }
  return value;
}

/**
 * Safely extracts the first element from a query result
 * Returns null if the array is empty
 */
export function firstOrNull<T>(results: T[]): T | null {
  return results[0] ?? null;
}

/**
 * Type guard for checking if a value is not null or undefined
 */
export function isDefined<T>(value: T | null | undefined): value is T {
  return value !== null && value !== undefined;
}

/**
 * Type guard for checking if a value is a string
 */
export function isString(value: unknown): value is string {
  return typeof value === "string";
}

/**
 * Type guard for checking if a value is a number
 */
export function isNumber(value: unknown): value is number {
  return typeof value === "number" && !Number.isNaN(value);
}

/**
 * Converts a potentially undefined value to null
 */
export function undefinedToNull<T>(value: T | undefined): T | null {
  return value ?? null;
}

/**
 * Type-safe array access that returns undefined instead of throwing
 */
export function safeGet<T>(array: T[], index: number): T | undefined {
  return array[index];
}
