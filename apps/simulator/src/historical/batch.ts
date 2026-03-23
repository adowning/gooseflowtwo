/**
 * Batch insert utilities for high-throughput data generation.
 */
import { db } from "@cashflow/core";

type AnyTable = any; // Drizzle table type — avoids drizzle-orm/pg-core import

const BATCH_SIZE = 500;

/**
 * Insert rows in batches to avoid memory exhaustion.
 */
export async function batchInsert<T extends Record<string, unknown>>(
  table: AnyTable,
  rows: T[],
  label?: string,
): Promise<number> {
  if (rows.length === 0) return 0;

  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const chunk = rows.slice(i, i + BATCH_SIZE);
    await db.insert(table).values(chunk);
    inserted += chunk.length;
    if (label) {
      process.stdout.write(`\r  ${label}: ${inserted}/${rows.length} rows`);
    }
  }
  if (label) console.log("");
  return inserted;
}

/**
 * Buffered batch writer that flushes when buffer reaches BATCH_SIZE.
 */
export class BatchBuffer<T extends Record<string, unknown>> {
  private buffer: T[] = [];
  private table: AnyTable;
  private totalFlushed = 0;
  private label: string;

  constructor(table: AnyTable, label: string) {
    this.table = table;
    this.label = label;
  }

  add(row: T): void {
    this.buffer.push(row);
  }

  async flush(): Promise<void> {
    if (this.buffer.length === 0) return;
    const rows = this.buffer;
    this.buffer = [];
    await db.insert(this.table).values(rows);
    this.totalFlushed += rows.length;
    process.stdout.write(`\r  ${this.label}: ${this.totalFlushed} rows`);
  }

  async flushAll(): Promise<number> {
    await this.flush();
    console.log(`\r  ${this.label}: ${this.totalFlushed} rows (done)`);
    return this.totalFlushed;
  }

  get size(): number {
    return this.buffer.length;
  }

  get total(): number {
    return this.totalFlushed + this.buffer.length;
  }

  /**
   * Auto-flush when buffer exceeds threshold.
   */
  async addAndFlush(row: T): Promise<void> {
    this.add(row);
    if (this.buffer.length >= BATCH_SIZE) {
      await this.flush();
    }
  }
}
