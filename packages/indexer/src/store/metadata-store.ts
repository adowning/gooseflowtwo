import { Database } from "bun:sqlite";

export interface MetadataStoreOptions {
  dbPath?: string;
}

export interface ChunkMetadata {
  id: string;
  symbol: string;
  kind: string;
  file: string;
  workspace: string;
  startLine: number;
  endLine: number;
  signature: string;
  docstring?: string;
  imports: string;
  exports: string;
  contentHash: string;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS chunks (
  id TEXT PRIMARY KEY,
  symbol TEXT NOT NULL,
  kind TEXT NOT NULL,
  file TEXT NOT NULL,
  workspace TEXT NOT NULL,
  start_line INTEGER NOT NULL,
  end_line INTEGER NOT NULL,
  signature TEXT NOT NULL,
  docstring TEXT,
  imports TEXT NOT NULL DEFAULT '[]',
  exports TEXT NOT NULL DEFAULT '[]',
  content_hash TEXT NOT NULL,
  indexed_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chunks_file ON chunks(file);
CREATE INDEX IF NOT EXISTS idx_chunks_kind ON chunks(kind);
CREATE INDEX IF NOT EXISTS idx_chunks_symbol ON chunks(symbol);
CREATE INDEX IF NOT EXISTS idx_chunks_workspace ON chunks(workspace);

CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
  symbol,
  signature,
  docstring,
  content,
  content='chunks',
  content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS chunks_ai AFTER INSERT ON chunks BEGIN
  INSERT INTO chunks_fts(rowid, symbol, signature, docstring, content)
  VALUES (new.rowid, new.symbol, new.signature, new.docstring, '');
END;

CREATE TRIGGER IF NOT EXISTS chunks_ad AFTER DELETE ON chunks BEGIN
  INSERT INTO chunks_fts(chunks_fts, rowid, symbol, signature, docstring, content)
  VALUES ('delete', old.rowid, old.symbol, old.signature, old.docstring, '');
END;

CREATE TRIGGER IF NOT EXISTS chunks_au AFTER UPDATE ON chunks BEGIN
  INSERT INTO chunks_fts(chunks_fts, rowid, symbol, signature, docstring, content)
  VALUES ('delete', old.rowid, old.symbol, old.signature, old.docstring, '');
  INSERT INTO chunks_fts(rowid, symbol, signature, docstring, content)
  VALUES (new.rowid, new.symbol, new.signature, new.docstring, '');
END;
`;

export class MetadataStore {
  private db: Database;

  constructor(options: MetadataStoreOptions = {}) {
    this.db = new Database(options.dbPath ?? "./indexer.db", { create: true });
    this.db.exec("PRAGMA journal_mode = WAL");
  }

  async initialize(): Promise<void> {
    this.db.exec(SCHEMA_SQL);
  }

  async upsertChunk(meta: ChunkMetadata): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO chunks (id, symbol, kind, file, workspace, start_line, end_line, signature, docstring, imports, exports, content_hash, indexed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        symbol = excluded.symbol,
        kind = excluded.kind,
        file = excluded.file,
        workspace = excluded.workspace,
        start_line = excluded.start_line,
        end_line = excluded.end_line,
        signature = excluded.signature,
        docstring = excluded.docstring,
        imports = excluded.imports,
        exports = excluded.exports,
        content_hash = excluded.content_hash,
        indexed_at = excluded.indexed_at
    `);

    stmt.run(
      meta.id,
      meta.symbol,
      meta.kind,
      meta.file,
      meta.workspace,
      meta.startLine,
      meta.endLine,
      meta.signature,
      meta.docstring ?? null,
      meta.imports,
      meta.exports,
      meta.contentHash,
      Date.now(),
    );
  }

  async upsertChunks(metas: ChunkMetadata[]): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO chunks (id, symbol, kind, file, workspace, start_line, end_line, signature, docstring, imports, exports, content_hash, indexed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        symbol = excluded.symbol,
        kind = excluded.kind,
        file = excluded.file,
        workspace = excluded.workspace,
        start_line = excluded.start_line,
        end_line = excluded.end_line,
        signature = excluded.signature,
        docstring = excluded.docstring,
        imports = excluded.imports,
        exports = excluded.exports,
        content_hash = excluded.content_hash,
        indexed_at = excluded.indexed_at
    `);

    const upsert = this.db.transaction((items: ChunkMetadata[]) => {
      for (const meta of items) {
        stmt.run(
          meta.id,
          meta.symbol,
          meta.kind,
          meta.file,
          meta.workspace,
          meta.startLine,
          meta.endLine,
          meta.signature,
          meta.docstring ?? null,
          meta.imports,
          meta.exports,
          meta.contentHash,
          Date.now(),
        );
      }
    });

    upsert(metas);
  }

  async searchFts(query: string, limit = 20): Promise<ChunkMetadata[]> {
    const sanitized = query.replace(/[^\w\s.-]/g, " ").trim();
    if (!sanitized) return [];

    const ftsQuery = sanitized
      .split(/\s+/)
      .filter((w) => w.length > 0)
      .map((w) => `"${w}"*`)
      .join(" OR ");
    if (!ftsQuery) return [];

    const stmt = this.db.prepare(`
      SELECT c.id, c.symbol, c.kind, c.file, c.workspace, c.start_line, c.end_line,
             c.signature, c.docstring, c.imports, c.exports, c.content_hash
      FROM chunks c
      JOIN chunks_fts fts ON c.rowid = fts.rowid
      WHERE chunks_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `);

    const rows = stmt.all(ftsQuery, limit) as Array<{
      id: string;
      symbol: string;
      kind: string;
      file: string;
      workspace: string;
      start_line: number;
      end_line: number;
      signature: string;
      docstring: string | null;
      imports: string;
      exports: string;
      content_hash: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      symbol: row.symbol,
      kind: row.kind,
      file: row.file,
      workspace: row.workspace,
      startLine: row.start_line,
      endLine: row.end_line,
      signature: row.signature,
      docstring: row.docstring ?? undefined,
      imports: row.imports,
      exports: row.exports,
      contentHash: row.content_hash,
    }));
  }

  async getChunk(id: string): Promise<ChunkMetadata | null> {
    const stmt = this.db.prepare(`
      SELECT id, symbol, kind, file, workspace, start_line, end_line,
             signature, docstring, imports, exports, content_hash
      FROM chunks WHERE id = ?
    `);

    const row = stmt.get(id) as
      | {
          id: string;
          symbol: string;
          kind: string;
          file: string;
          workspace: string;
          start_line: number;
          end_line: number;
          signature: string;
          docstring: string | null;
          imports: string;
          exports: string;
          content_hash: string;
        }
      | undefined;

    if (!row) return null;

    return {
      id: row.id,
      symbol: row.symbol,
      kind: row.kind,
      file: row.file,
      workspace: row.workspace,
      startLine: row.start_line,
      endLine: row.end_line,
      signature: row.signature,
      docstring: row.docstring ?? undefined,
      imports: row.imports,
      exports: row.exports,
      contentHash: row.content_hash,
    };
  }

  async getChunksByFile(file: string): Promise<ChunkMetadata[]> {
    const stmt = this.db.prepare(`
      SELECT id, symbol, kind, file, workspace, start_line, end_line,
             signature, docstring, imports, exports, content_hash
      FROM chunks WHERE file = ?
    `);

    const rows = stmt.all(file) as Array<{
      id: string;
      symbol: string;
      kind: string;
      file: string;
      workspace: string;
      start_line: number;
      end_line: number;
      signature: string;
      docstring: string | null;
      imports: string;
      exports: string;
      content_hash: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      symbol: row.symbol,
      kind: row.kind,
      file: row.file,
      workspace: row.workspace,
      startLine: row.start_line,
      endLine: row.end_line,
      signature: row.signature,
      docstring: row.docstring ?? undefined,
      imports: row.imports,
      exports: row.exports,
      contentHash: row.content_hash,
    }));
  }

  async deleteByFile(file: string): Promise<void> {
    this.db.prepare("DELETE FROM chunks WHERE file = ?").run(file);
  }

  async getStats(): Promise<{
    fileCount: number;
    workspaces: string[];
    lastIndexed: number | null;
  }> {
    const fileCount = (
      this.db.prepare("SELECT COUNT(DISTINCT file) as count FROM chunks").get() as { count: number }
    ).count;
    const workspaces = (
      this.db.prepare("SELECT DISTINCT workspace FROM chunks ORDER BY workspace").all() as Array<{
        workspace: string;
      }>
    ).map((r) => r.workspace);
    const lastIndexed = (
      this.db.prepare("SELECT MAX(indexed_at) as ts FROM chunks").get() as {
        ts: number | null;
      }
    ).ts;
    return { fileCount, workspaces, lastIndexed };
  }

  async clear(): Promise<void> {
    this.db.exec("DELETE FROM chunks");
  }

  close(): void {
    this.db.close();
  }
}
