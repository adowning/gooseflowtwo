/**
 * Token-bucket concurrency limiter to prevent DDoS of local server.
 */
export class ConcurrencyLimiter {
  private semaphore: number;
  private maxConcurrent: number;
  private queue: Array<() => void> = [];

  constructor(maxConcurrent: number) {
    this.maxConcurrent = maxConcurrent;
    this.semaphore = maxConcurrent;
  }

  async acquire(): Promise<void> {
    if (this.semaphore > 0) {
      this.semaphore--;
      return;
    }

    // Wait for a slot to free up
    return new Promise<void>((resolve) => {
      this.queue.push(() => {
        this.semaphore--;
        resolve();
      });
    });
  }

  release(): void {
    this.semaphore++;
    if (this.queue.length > 0) {
      const next = this.queue.shift()!;
      next();
    }
  }

  get active(): number {
    return this.maxConcurrent - this.semaphore;
  }

  get pending(): number {
    return this.queue.length;
  }

  /**
   * Execute a function with concurrency limiting.
   */
  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }

  /**
   * Random jitter delay.
   */
  static async jitter(minMs: number, maxMs: number): Promise<void> {
    const delay = minMs + Math.random() * (maxMs - minMs);
    return new Promise((resolve) => setTimeout(resolve, delay));
  }

  /**
   * Exponential backoff.
   */
  static async backoff(attempt: number, baseMs = 1000, maxMs = 30000): Promise<void> {
    const delay = Math.min(baseMs * 2 ** attempt, maxMs);
    const jittered = delay * (0.5 + Math.random() * 0.5);
    return new Promise((resolve) => setTimeout(resolve, jittered));
  }
}
