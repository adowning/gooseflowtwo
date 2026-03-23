/**
 * @file repositories/base.ts
 * @description Base class for cached repositories with per-entity locking.
 */

export abstract class CachedRepository<T extends { id: string }> {
  private locks = new Map<string, Promise<void>>();

  abstract findById(id: string): Promise<T | null>;
  abstract save(entity: T): Promise<T>;

  /**
   * Generic findById → mutate → save pattern.
   * Returns undefined if entity not found.
   */
  async update(id: string, mutator: (entity: T) => T | Promise<T>): Promise<T | undefined> {
    const current = await this.findById(id);
    if (!current) return undefined;
    const updated = await mutator(current);
    return this.save(updated);
  }

  /**
   * Serializes concurrent operations on the same entity id.
   * Different ids run in parallel; same id runs sequentially.
   */
  protected async withLock<R>(id: string, fn: () => Promise<R>): Promise<R> {
    const currentLock = this.locks.get(id) ?? Promise.resolve();
    const task = (async () => {
      await currentLock;
      return fn();
    })();

    const notifier = task.then(() => {}).catch(() => {});
    this.locks.set(id, notifier);
    notifier.finally(() => {
      if (this.locks.get(id) === notifier) {
        this.locks.delete(id);
      }
    });

    return task;
  }
}
