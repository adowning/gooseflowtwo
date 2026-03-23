export type ChunkKind =
  | "function"
  | "class"
  | "interface"
  | "type"
  | "const"
  | "enum"
  | "export"
  | "route" // Hono/oRPC routes
  | "schema" // Drizzle schemas
  | "store" // Pinia stores
  | "component" // Vue components
  | "config" // Configuration objects
  | "other";

export interface CodeChunk {
  id: string; // content hash: `${file}:${startLine}:${endLine}:${hash}`
  symbol: string; // e.g., "WalletRepository.updateBalance"
  kind: ChunkKind;
  file: string; // relative path from monorepo root
  workspace: string; // e.g., "packages/core", "apps/server"
  lines: [number, number]; // [startLine, endLine] (1-indexed)
  signature: string; // function/type signature only
  docstring?: string; // JSDoc if present
  imports: string[]; // import sources referenced in this chunk
  exports: string[]; // what this chunk exports
  content: string; // full source text of the chunk
}

export interface IndexOptions {
  rootDir: string; // monorepo root
  includePatterns: string[]; // glob patterns to index
  excludePatterns: string[]; // glob patterns to skip
  maxChunkSize: number; // max lines per chunk (default: 200)
  batchSize: number; // chunks per embedding batch (default: 16)
}

export interface SearchOptions {
  query: string;
  limit?: number;
  kind?: ChunkKind;
  workspace?: string;
  file?: string;
  alpha?: number; // 0 = pure BM25, 1 = pure vector. Default: auto
}

export interface SearchResult {
  chunk: CodeChunk;
  score: number;
  vectorScore: number;
  bm25Score: number;
}

export interface IndexStats {
  totalChunks: number;
  totalFiles: number;
  workspaces: string[];
  lastIndexed: number | null;
}
