import type { Indexer } from "../indexer.js";
import type { ChunkKind, SearchResult } from "../types.js";

const API_PORT = parseInt(Bun.env.INDEXER_API_PORT ?? "3089", 10);
const _CORS_ORIGINS = (
  Bun.env.INDEXER_CORS_ORIGINS ??
  "http://localhost:3000,http://localhost:5173,http://localhost:5174,http://127.0.0.1:3000,http://127.0.0.1:5173"
)
  .split(",")
  .map((o) => o.trim());

function corsHeaders(_origin: string | null): Record<string, string> {
  // If no origin (e.g. curl), or origin is allowed, return headers
  // if (!origin || ALLOWED_ORIGINS.includes(origin) || origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, Origin",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
  };
  // }
  // return {};
}

interface ApiRequest {
  method: string;
  params?: Record<string, unknown>;
}

interface ApiResponse {
  ok: boolean;
  data?: unknown;
  error?: string;
}

function parseRequest(req: Request): ApiRequest {
  const url = new URL(req.url);
  const tool = url.pathname.slice(1);

  if (req.method === "GET") {
    const params: Record<string, unknown> = {};
    for (const [key, value] of url.searchParams) {
      if (key === "limit" || key === "alpha") {
        params[key] = parseFloat(value);
      } else {
        params[key] = value;
      }
    }
    return { method: tool, params };
  }

  return { method: tool, params: {} };
}

function formatResult(result: SearchResult) {
  return {
    id: result.chunk.id,
    symbol: result.chunk.symbol,
    kind: result.chunk.kind,
    file: result.chunk.file,
    workspace: result.chunk.workspace,
    lines: result.chunk.lines,
    signature: result.chunk.signature,
    docstring: result.chunk.docstring,
    imports: result.chunk.imports,
    exports: result.chunk.exports,
    content: result.chunk.content,
    score: result.score,
    vectorScore: result.vectorScore,
    bm25Score: result.bm25Score,
  };
}

async function handleTool(
  indexer: Indexer,
  method: string,
  params: Record<string, unknown>,
): Promise<ApiResponse> {
  try {
    switch (method) {
      case "search": {
        if (!params.query || typeof params.query !== "string") {
          return { ok: false, error: "Missing required param: query" };
        }
        const results = await indexer.search({
          query: params.query,
          limit: (params.limit as number) ?? 10,
          kind: params.kind as ChunkKind | undefined,
          workspace: params.workspace as string | undefined,
          file: params.file as string | undefined,
          alpha: params.alpha as number | undefined,
        });
        return { ok: true, data: results.map(formatResult) };
      }

      case "symbol": {
        if (!params.symbol || typeof params.symbol !== "string") {
          return { ok: false, error: "Missing required param: symbol" };
        }
        const results = await indexer.search({
          query: params.symbol,
          limit: 5,
          kind: params.kind as ChunkKind | undefined,
          alpha: 0.3,
        });
        const exact = results.filter(
          (r) =>
            r.chunk.symbol === params.symbol ||
            r.chunk.symbol.endsWith(`.${params.symbol}`) ||
            r.chunk.symbol.includes(params.symbol as string),
        );
        return {
          ok: true,
          data: (exact.length > 0 ? exact : results).map(formatResult),
        };
      }

      case "symbols": {
        if (!params.pattern || typeof params.pattern !== "string") {
          return { ok: false, error: "Missing required param: pattern" };
        }
        const results = await indexer.search({
          query: params.pattern,
          limit: (params.limit as number) ?? 20,
          kind: params.kind as ChunkKind | undefined,
          workspace: params.workspace as string | undefined,
          alpha: 0.3,
        });
        return {
          ok: true,
          data: results.map((r) => ({
            symbol: r.chunk.symbol,
            kind: r.chunk.kind,
            file: r.chunk.file,
            workspace: r.chunk.workspace,
            lines: r.chunk.lines,
            signature: r.chunk.signature,
          })),
        };
      }

      case "chunk": {
        if (!params.id || typeof params.id !== "string") {
          return { ok: false, error: "Missing required param: id" };
        }
        const meta = await indexer["metadataStore"].getChunk(params.id);
        if (!meta) return { ok: false, error: `Chunk not found: ${params.id}` };
        return {
          ok: true,
          data: {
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
        };
      }

      case "stats": {
        const stats = await indexer.getStats();
        return { ok: true, data: stats };
      }

      case "health": {
        return {
          ok: true,
          data: { status: "healthy", uptime: process.uptime() },
        };
      }

      default:
        return {
          ok: false,
          error: `Unknown tool: ${method}. Available: search, symbol, symbols, chunk, stats, health`,
        };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function startApiServer(indexer: Indexer): void {
  const server = Bun.serve({
    port: API_PORT,
    hostname: "::",
    async fetch(req) {
      const origin = req.headers.get("Origin");
      const headers = corsHeaders(origin);

      // Handle preflight
      if (req.method === "OPTIONS") {
        return new Response(null, { status: 204, headers });
      }

      const { method, params } = parseRequest(req);

      if (method === "" || method === "/") {
        return Response.json(
          {
            ok: true,
            data: {
              endpoints: {
                "GET /search?query=...&limit=10&kind=function&alpha=0.6":
                  "Hybrid semantic + keyword search",
                "GET /symbol?symbol=WalletRepository&kind=class": "Find exact symbol definition",
                "GET /symbols?pattern=useStore&kind=store": "Pattern-based symbol search",
                "GET /chunk?id=chunk-id-here": "Get full chunk source by ID",
                "GET /stats": "Index statistics",
                "GET /health": "Health check",
              },
            },
          },
          { headers },
        );
      }

      const result = await handleTool(indexer, method, params ?? {});
      return Response.json(result, { status: result.ok ? 200 : 400, headers });
    },
  });

  console.log(`[indexer] API server running at http://localhost:${server.port}`);
}
