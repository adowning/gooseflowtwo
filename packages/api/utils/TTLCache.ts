/**
 * TTLCache - A generic time-to-live cache with automatic stale entry cleanup
 *
 * This class provides an in-memory cache where entries expire after a specified TTL.
 * It automatically cleans up stale entries on get/set operations to prevent memory leaks.
 *
 * @template T The type of values stored in the cache
 */
export class TTLCache<T> {
  private entries: Map<string, { value: T; timestamp: number }> = new Map();
  private readonly ttlMs: number;

  /**
   * Creates a new TTLCache instance
   * @param ttlMs Time-to-live in milliseconds (default: 5 minutes)
   */
  constructor(ttlMs: number = 5 * 60 * 1000) {
    this.ttlMs = ttlMs;
  }

  /**
   * Stores a value in the cache with the current timestamp
   * Also cleans up any stale entries
   * @param key The cache key
   * @param value The value to store
   */
  set(key: string, value: T): void {
    this.cleanupStaleEntries();
    this.entries.set(key, { value, timestamp: Date.now() });
  }

  /**
   * Retrieves a value from the cache and deletes it (consume-on-read)
   * Also cleans up any stale entries before retrieval
   * @param key The cache key
   * @returns The cached value or undefined if not found or expired
   */
  get(key: string): T | undefined {
    this.cleanupStaleEntries();
    const entry = this.entries.get(key);
    if (entry) {
      this.entries.delete(key); // Consume after retrieval
      return entry.value;
    }
    return undefined;
  }

  /**
   * Peeks at a value in the cache without removing it
   * Also cleans up any stale entries before retrieval
   * @param key The cache key
   * @returns The cached value or undefined if not found or expired
   */
  peek(key: string): T | undefined {
    this.cleanupStaleEntries();
    const entry = this.entries.get(key);
    return entry?.value;
  }

  /**
   * Deletes a specific entry from the cache
   * @param key The cache key
   * @returns true if the entry existed and was deleted, false otherwise
   */
  delete(key: string): boolean {
    return this.entries.delete(key);
  }

  /**
   * Clears all entries from the cache
   */
  clear(): void {
    this.entries.clear();
  }

  /**
   * Returns the number of entries in the cache
   * Also cleans up stale entries before counting
   * @returns The current entry count
   */
  size(): number {
    this.cleanupStaleEntries();
    return this.entries.size;
  }

  /**
   * Private method to clean up stale entries (older than TTL)
   * Called automatically on get/set/size operations
   */
  private cleanupStaleEntries(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (now - entry.timestamp > this.ttlMs) {
        this.entries.delete(key);
      }
    }
  }
}

export default TTLCache;
