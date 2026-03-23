#!/usr/bin/env bun
import { Indexer } from "./indexer.js";
import { FileWatcher } from "./watcher/index.js";

const NVIDIA_API_KEY =
  Bun.env.NVIDIA_API_KEY ??
  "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";

const ROOT_DIR = Bun.env.INDEXER_ROOT_DIR ?? process.cwd();
const QDRANT_URL = Bun.env.QDRANT_URL ?? "http://localhost:6333";
const DB_PATH = Bun.env.INDEXER_DB_PATH ?? "./indexer.db";
const MCP_MODE = process.argv.includes("--mcp");
const WATCH_MODE = process.argv.includes("--watch") || process.argv.includes("--api");
const API_MODE = process.argv.includes("--api");
const FORCE_REINDEX = process.argv.includes("--force");

async function main() {
  const indexer = new Indexer({
    rootDir: ROOT_DIR,
    nvidiaApiKey: NVIDIA_API_KEY,
    qdrantUrl: QDRANT_URL,
    dbPath: DB_PATH,
  });

  console.log("[bootstrap] Initializing indexer...");
  await indexer.initialize();

  const stats = await indexer.getStats();
  const needsIndex = FORCE_REINDEX || stats.totalChunks === 0;

  if (needsIndex) {
    console.log("[bootstrap] Running full index...");
    const count = await indexer.indexAll((current, total) => {
      if (current % 50 === 0 || current === total) {
        console.log(`[bootstrap] Progress: ${current}/${total} chunks`);
      }
    });
    console.log(`[bootstrap] Indexed ${count} chunks`);
  } else {
    console.log(
      `[bootstrap] Index exists (${stats.totalChunks} chunks), skipping full re-index. Use --force to override.`,
    );
  }

  if (WATCH_MODE) {
    console.log("[bootstrap] Starting file watcher...");
    const watcher = new FileWatcher({
      rootDir: ROOT_DIR,
      onChange: async (file) => {
        console.log(`[watcher] Re-indexing: ${file}`);
        const count = await indexer.reindexFile(file);
        console.log(`[watcher] Re-indexed ${count} chunks from ${file}`);
      },
      onDelete: async (file) => {
        console.log(`[watcher] Removing: ${file}`);
        await indexer.removeFile(file);
      },
    });
    watcher.start();

    if (API_MODE) {
      const { startApiServer } = await import("./api/server.js");
      startApiServer(indexer);
    }

    // Keep process alive
    process.on("SIGINT", () => {
      watcher.stop();
      indexer.close();
      process.exit(0);
    });
    process.on("SIGTERM", () => {
      watcher.stop();
      indexer.close();
      process.exit(0);
    });
  } else if (MCP_MODE) {
    const { createMcpServer } = await import("./mcp/server.js");
    const server = createMcpServer(indexer);

    // Read MCP requests from stdin, write responses to stdout
    const reader = Bun.stdin.stream().getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const request = JSON.parse(line);
          const response = await server.handleRequest(request);
          const output = JSON.stringify({
            jsonrpc: "2.0",
            id: request.id,
            result: response,
          });
          await Bun.write(Bun.stdout, output + "\n");
        } catch (err) {
          const error = err instanceof Error ? err.message : String(err);
          const output = JSON.stringify({
            jsonrpc: "2.0",
            id: null,
            error: { message: error },
          });
          await Bun.write(Bun.stdout, output + "\n");
        }
      }
    }
  } else {
    console.log(
      "[bootstrap] Done. Use --watch for incremental updates or --mcp for MCP server mode.",
    );
    indexer.close();
  }
}

main().catch((err) => {
  console.error("[bootstrap] Fatal error:", err);
  process.exit(1);
});
