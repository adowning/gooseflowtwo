/**
 * Batch insert utilities for high-throughput data generation.
 */
import { db } from "@cashflow/core";
import { logger } from "@cashflow/api";

const BATCH_SIZE = 500;

export async function batchInsert(
  table: any,
  rows: any[],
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
  if (label) logger.info("");
  return inserted;
}

export class BatchBuffer {
  private buffer: any[] = [];
  private table: any;
  private totalFlushed = 0;
  private label: string;

  constructor(table: any, label: string) {
    this.table = table;
    this.label = label;
  }

  add(row: any): void {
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
    logger.info(`\r  ${this.label}: ${this.totalFlushed} rows (done)`);
    return this.totalFlushed;
  }

  get size(): number {
    return this.buffer.length;
  }

  get total(): number {
    return this.totalFlushed + this.buffer.length;
  }

  async addAndFlush(row: any): Promise<void> {
    this.add(row);
    if (this.buffer.length >= BATCH_SIZE) {
      await this.flush();
    }
  }
}
