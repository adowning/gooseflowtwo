import { Chunker } from "./chunker/index.js";
import { Embedder } from "./embedder/index.js";
import { HybridScorer } from "./scorer/index.js";
import { MetadataStore } from "./store/metadata-store.js";
import { VectorStore } from "./store/vector-store.js";
import type { IndexOptions, IndexStats, SearchOptions, SearchResult } from "./types.js";

export interface IndexerConfig {
  rootDir: string;
  nvidiaApiKey: string;
  qdrantUrl?: string;
  dbPath?: string;
  batchSize?: number;
}

const DEFAULT_INCLUDE = [
  "packages/**/*.ts",
  "packages/**/*.tsx",
  "apps/client/src/**/*.ts",
  "apps/client/src/**/*.vue",
  "apps/server/src/**/*.ts",
  "apps/dashboard/src/**/*.ts",
  "apps/dashboard/src/**/*.vue",
];

const DEFAULT_EXCLUDE = [
  "**/node_modules/**",
  "**/dist/**",
  "**/.turbo/**",
  "**/*.test.ts",
  "**/*.spec.ts",
  "**/*.d.ts",
  "**/migrations/**",
  "**/seed-data/**",
];

export class Indexer {
  private chunker: Chunker;
  private embedder: Embedder;
  private vectorStore: VectorStore;
  private metadataStore: MetadataStore;
  private scorer: HybridScorer;
  private config: IndexerConfig;

  constructor(config: IndexerConfig) {
    this.config = config;

    const options: IndexOptions = {
      rootDir: config.rootDir,
      includePatterns: DEFAULT_INCLUDE,
      excludePatterns: DEFAULT_EXCLUDE,
      maxChunkSize: 200,
      batchSize: config.batchSize ?? 16,
    };

    this.chunker = new Chunker(options);
    this.embedder = new Embedder({ apiKey: config.nvidiaApiKey });
    this.vectorStore = new VectorStore({ url: config.qdrantUrl });
    this.metadataStore = new MetadataStore({ dbPath: config.dbPath });
    this.scorer = new HybridScorer();
  }

  async initialize(): Promise<void> {
    await this.vectorStore.initialize();
    await this.metadataStore.initialize();
    console.log("[indexer] Initialized stores");
  }

  async indexAll(progress?: (current: number, total: number) => void): Promise<number> {
    console.log("[indexer] Chunking codebase...");
    const chunks = await this.chunker.chunkAll();
    console.log(`[indexer] Found ${chunks.length} chunks`);

    if (chunks.length === 0) return 0;

    const batchSize = this.config.batchSize ?? 16;
    let indexed = 0;

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const texts = batch.map((c) => `${c.symbol}\n${c.signature}\n${c.content}`);

      console.log(
        `[indexer] Embedding batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunks.length / batchSize)}...`,
      );
      const embeddings = await this.embedder.embedPassages(texts);

      await this.vectorStore.upsert(
        batch.map((chunk, j) => ({
          id: chunk.id,
          embedding: embeddings[j]!,
          payload: {
            symbol: chunk.symbol,
            kind: chunk.kind,
            file: chunk.file,
            workspace: chunk.workspace,
            lines: chunk.lines,
            signature: chunk.signature,
            docstring: chunk.docstring,
            imports: chunk.imports,
            exports: chunk.exports,
            content: chunk.content,
          },
        })),
      );

      await this.metadataStore.upsertChunks(
        batch.map((chunk) => ({
          id: chunk.id,
          symbol: chunk.symbol,
          kind: chunk.kind,
          file: chunk.file,
          workspace: chunk.workspace,
          startLine: chunk.lines[0],
          endLine: chunk.lines[1],
          signature: chunk.signature,
          docstring: chunk.docstring,
          imports: JSON.stringify(chunk.imports),
          exports: JSON.stringify(chunk.exports),
          contentHash: Bun.hash(chunk.content).toString(),
        })),
      );

      indexed += batch.length;
      progress?.(indexed, chunks.length);
    }

    console.log(`[indexer] Indexed ${indexed} chunks`);
    return indexed;
  }

  async reindexFile(file: string): Promise<number> {
    const chunks = await this.chunker.chunkFile(file);
    if (chunks.length === 0) return 0;

    await this.vectorStore.deleteByFile(file);
    await this.metadataStore.deleteByFile(file);

    const texts = chunks.map((c) => `${c.symbol}\n${c.signature}\n${c.content}`);
    const embeddings = await this.embedder.embedPassages(texts);

    await this.vectorStore.upsert(
      chunks.map((chunk, i) => ({
        id: chunk.id,
        embedding: embeddings[i]!,
        payload: {
          symbol: chunk.symbol,
          kind: chunk.kind,
          file: chunk.file,
          workspace: chunk.workspace,
          lines: chunk.lines,
          signature: chunk.signature,
          docstring: chunk.docstring,
          imports: chunk.imports,
          exports: chunk.exports,
          content: chunk.content,
        },
      })),
    );

    await this.metadataStore.upsertChunks(
      chunks.map((chunk) => ({
        id: chunk.id,
        symbol: chunk.symbol,
        kind: chunk.kind,
        file: chunk.file,
        workspace: chunk.workspace,
        startLine: chunk.lines[0],
        endLine: chunk.lines[1],
        signature: chunk.signature,
        docstring: chunk.docstring,
        imports: JSON.stringify(chunk.imports),
        exports: JSON.stringify(chunk.exports),
        contentHash: Bun.hash(chunk.content).toString(),
      })),
    );

    return chunks.length;
  }

  async removeFile(file: string): Promise<void> {
    await this.vectorStore.deleteByFile(file);
    await this.metadataStore.deleteByFile(file);
  }

  async search(options: SearchOptions): Promise<SearchResult[]> {
    const limit = options.limit ?? 10;

    const queryEmbedding = await this.embedder.embedQuery(options.query);

    const filter: Record<string, unknown> = {};
    if (options.kind) filter.kind = options.kind;
    if (options.workspace) filter.workspace = options.workspace;
    if (options.file) filter.file = options.file;

    const [vectorResults, bm25Results] = await Promise.all([
      this.vectorStore.search(
        queryEmbedding,
        limit * 2,
        Object.keys(filter).length > 0 ? filter : undefined,
      ),
      this.metadataStore.searchFts(options.query, limit * 2),
    ]);

    const scored = this.scorer.score(vectorResults, bm25Results, options.query, options.alpha);

    return scored.slice(0, limit).map((r) => ({
      chunk: {
        id: r.id,
        symbol: r.metadata.symbol,
        kind: r.metadata.kind as SearchOptions["kind"] & string,
        file: r.metadata.file,
        workspace: r.metadata.workspace,
        lines: [r.metadata.startLine, r.metadata.endLine] as [number, number],
        signature: r.metadata.signature,
        docstring: r.metadata.docstring,
        imports: JSON.parse(r.metadata.imports),
        exports: JSON.parse(r.metadata.exports),
        content: vectorResults.find((v) => v.id === r.id)?.payload.content ?? "",
      },
      score: r.combinedScore,
      vectorScore: r.vectorScore,
      bm25Score: r.bm25Score,
    }));
  }

  async getStats(): Promise<IndexStats> {
    const [vectorInfo, metaStats] = await Promise.all([
      this.vectorStore.info(),
      this.metadataStore.getStats(),
    ]);
    return {
      totalChunks: vectorInfo.pointsCount,
      totalFiles: metaStats.fileCount,
      workspaces: metaStats.workspaces,
      lastIndexed: metaStats.lastIndexed,
    };
  }

  async clear(): Promise<void> {
    await this.vectorStore.deleteCollection();
    await this.vectorStore.initialize();
    await this.metadataStore.clear();
    console.log("[indexer] Index cleared");
  }

  close(): void {
    this.metadataStore.close();
  }
}
