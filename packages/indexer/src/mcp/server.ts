import type { Indexer } from "../indexer.js";
import type { ChunkKind } from "../types.js";

interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

const TOOLS: McpTool[] = [
  {
    name: "hybrid_code_search",
    description:
      "Search the codebase using hybrid semantic + keyword search. Combines vector embeddings with BM25 for optimal results. Use for conceptual queries like 'how does auth work' or 'find wallet logic'.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query (natural language or code concepts)",
        },
        limit: {
          type: "number",
          description: "Max results to return (default: 10)",
          default: 10,
        },
        kind: {
          type: "string",
          enum: [
            "function",
            "class",
            "interface",
            "type",
            "const",
            "enum",
            "route",
            "schema",
            "store",
            "component",
            "other",
          ],
          description: "Filter by chunk kind",
        },
        workspace: {
          type: "string",
          description: "Filter by workspace (e.g., 'packages/core')",
        },
        file: { type: "string", description: "Filter by file path pattern" },
        alpha: {
          type: "number",
          description: "Score weighting: 0=pure keyword, 1=pure semantic (default: auto)",
          minimum: 0,
          maximum: 1,
        },
      },
      required: ["query"],
    },
  },
  {
    name: "resolve_ast_symbol",
    description:
      "Find the definition of a specific symbol (function, class, interface, type, etc.). Use for exact symbol lookups like 'WalletRepository' or 'updateBalance'.",
    inputSchema: {
      type: "object",
      properties: {
        symbol: {
          type: "string",
          description: "Symbol name to find (e.g., 'WalletRepository', 'updateBalance')",
        },
        kind: {
          type: "string",
          enum: [
            "function",
            "class",
            "interface",
            "type",
            "const",
            "enum",
            "route",
            "schema",
            "store",
            "component",
            "other",
          ],
          description: "Filter by symbol kind",
        },
      },
      required: ["symbol"],
    },
  },
  {
    name: "search_symbols",
    description:
      "Find symbols matching a name pattern. Supports partial matches. Returns symbol name, kind, file location, and signature.",
    inputSchema: {
      type: "object",
      properties: {
        pattern: {
          type: "string",
          description: "Symbol name pattern (supports partial match)",
        },
        kind: {
          type: "string",
          enum: [
            "function",
            "class",
            "interface",
            "type",
            "const",
            "enum",
            "route",
            "schema",
            "store",
            "component",
            "other",
          ],
          description: "Filter by symbol kind",
        },
        workspace: { type: "string", description: "Filter by workspace" },
        limit: {
          type: "number",
          description: "Max results (default: 20)",
          default: 20,
        },
      },
      required: ["pattern"],
    },
  },
  {
    name: "get_chunk_detail",
    description:
      "Get the full source code and metadata for a specific chunk by ID. Use after hybrid_code_search to drill into specific results.",
    inputSchema: {
      type: "object",
      properties: {
        chunkId: {
          type: "string",
          description: "Chunk ID from search results",
        },
      },
      required: ["chunkId"],
    },
  },
  {
    name: "index_stats",
    description:
      "Get statistics about the current code index: total chunks, files indexed, workspaces, and last index time.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

export function createMcpServer(indexer: Indexer) {
  const server = {
    async handleRequest(request: {
      method: string;
      params?: Record<string, unknown>;
    }): Promise<unknown> {
      switch (request.method) {
        case "initialize":
          return {
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: { name: "cashflow-indexer", version: "1.0.0" },
          };

        case "notifications/initialized":
          return null;

        case "ping":
          return {};

        case "tools/list":
          return { tools: TOOLS };

        case "tools/call": {
          const { name, arguments: args } = request.params as {
            name: string;
            arguments: Record<string, unknown>;
          };
          return await callTool(indexer, name, args ?? {});
        }

        default:
          throw new Error(`Unknown method: ${request.method}`);
      }
    },
  };

  return server;
}

async function callTool(
  indexer: Indexer,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  switch (name) {
    case "hybrid_code_search": {
      const results = await indexer.search({
        query: args.query as string,
        limit: (args.limit as number) ?? 10,
        kind: args.kind as ChunkKind | undefined,
        workspace: args.workspace as string | undefined,
        file: args.file as string | undefined,
        alpha: args.alpha as number | undefined,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              results.map((r) => ({
                id: r.chunk.id,
                symbol: r.chunk.symbol,
                kind: r.chunk.kind,
                file: r.chunk.file,
                workspace: r.chunk.workspace,
                lines: r.chunk.lines,
                signature: r.chunk.signature,
                docstring: r.chunk.docstring,
                score: r.score,
                vectorScore: r.vectorScore,
                bm25Score: r.bm25Score,
                contentPreview: r.chunk.content.slice(0, 200),
              })),
              null,
              2,
            ),
          },
        ],
      };
    }

    case "resolve_ast_symbol": {
      const symbol = args.symbol as string;
      const results = await indexer.search({
        query: symbol,
        limit: 5,
        kind: args.kind as ChunkKind | undefined,
        alpha: 0.3, // Favor BM25 for exact symbol lookup
      });

      const exact = results.filter(
        (r) =>
          r.chunk.symbol === symbol ||
          r.chunk.symbol.endsWith(`.${symbol}`) ||
          r.chunk.symbol.includes(symbol),
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              (exact.length > 0 ? exact : results).map((r) => ({
                id: r.chunk.id,
                symbol: r.chunk.symbol,
                kind: r.chunk.kind,
                file: r.chunk.file,
                lines: r.chunk.lines,
                signature: r.chunk.signature,
                docstring: r.chunk.docstring,
                imports: r.chunk.imports,
                exports: r.chunk.exports,
                content: r.chunk.content,
              })),
              null,
              2,
            ),
          },
        ],
      };
    }

    case "search_symbols": {
      const pattern = args.pattern as string;
      const results = await indexer.search({
        query: pattern,
        limit: (args.limit as number) ?? 20,
        kind: args.kind as ChunkKind | undefined,
        workspace: args.workspace as string | undefined,
        alpha: 0.3, // Favor keyword matching for symbol search
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              results.map((r) => ({
                symbol: r.chunk.symbol,
                kind: r.chunk.kind,
                file: r.chunk.file,
                workspace: r.chunk.workspace,
                lines: r.chunk.lines,
                signature: r.chunk.signature,
              })),
              null,
              2,
            ),
          },
        ],
      };
    }

    case "get_chunk_detail": {
      const chunkId = args.chunkId as string;
      const meta = await indexer["metadataStore"].getChunk(chunkId);
      if (!meta) {
        return {
          content: [{ type: "text", text: `Chunk not found: ${chunkId}` }],
          isError: true,
        };
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                id: meta.id,
                symbol: meta.symbol,
                kind: meta.kind,
                file: meta.file,
                workspace: meta.workspace,
                lines: [meta.startLine, meta.endLine],
                signature: meta.signature,
                docstring: meta.docstring,
                imports: JSON.parse(meta.imports),
                exports: JSON.parse(meta.exports),
              },
              null,
              2,
            ),
          },
        ],
      };
    }

    case "index_stats": {
      const stats = await indexer.getStats();
      return {
        content: [{ type: "text", text: JSON.stringify(stats, null, 2) }],
      };
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
