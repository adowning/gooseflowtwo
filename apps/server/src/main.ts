import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type AppData,
  appRouter,
  consoleCapture,
  createRequestContext,
  createStopper,
  gameSessionService,
  initializeApiServices,
  logger,
  PragmaticServer,
  providerRouter,
  updaterRouter,
  type WebSocketData,
  wsRouter,
} from "@cashflow/api";
import {
  auth,
  initRedis,
  initRepositories,
  shutdownManager,
} from "@cashflow/core";
import type { Wallet } from "@cashflow/core/db/tables";
import { env, validateProductionEnv } from "@cashflow/core/config/server.env";
import { createConnection } from "@cashflow/core/db";
import { OpenAPIHandler } from "@orpc/openapi/fetch";
import { RPCHandler } from "@orpc/server/fetch";

// ─── oRPC Handlers ─────────────────────────────────────────────────────────
// OpenAPI handler for game provider paths (direct paths like /hacksaw/play/bet)
const providerOpenApi = new OpenAPIHandler(providerRouter);
// OpenAPI handler for updater paths (/v1/apps/updater/*)
const updaterOpenApi = new OpenAPIHandler(updaterRouter);
// RPC handler for frontend client (/rpc/*)
const rpcHandler = new RPCHandler(appRouter);

// ─── Path matching ─────────────────────────────────────────────────────────
const GAME_PREFIXES = [
  "/hacksaw",
  "/api/rtg",
  "/redtiger",
  "/skywind",
  "/cq9",
  "/relax",
  "/kickass",
  "/netgame",
  "/nolimit",
];

const STATIC_FILE_RE =
  /\.(js|html|css|png|jpg|jpeg|atlas|wasm|ktx2|do|webm|fnt|gif|svg|ico|woff|woff2|ttf|map|info|json|mp3|wav|ogg|xml|txt|bin)$/;

function isGamePath(pathname: string): boolean {
  return GAME_PREFIXES.some((p) => pathname.startsWith(p));
}

function headersToObject(h: Headers): Record<string, string> {
  const obj: Record<string, string> = {};
  h.forEach((v, k) => {
    obj[k] = v;
  });
  return obj;
}

// ─── Request logging ───────────────────────────────────────────────────────
function logRequest(
  req: Request,
  status: number,
  duration: number,
  id: string,
  userId?: string,
) {
  const method = req.method;
  const path = new URL(req.url).pathname;
  const userInfo = userId ? ` [user:${userId.slice(0, 8)}]` : "";
  console.log(`[${id.slice(0, 8)}]${userInfo} ${method} ${path} ${status} (${duration.toFixed(1)}ms)`);
}

// ─── CORS ──────────────────────────────────────────────────────────────────
const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, User-Agent, Accept, Origin, X-Requested-With",
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Max-Age": "7200",
};

function corsResponse(
  status: number,
  body?: BodyInit | null,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(body ?? null, {
    status,
    headers: { ...CORS_HEADERS, ...extraHeaders },
  });
}

// ─── Context builder ───────────────────────────────────────────────────────
function buildContext(
  session: NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>,
): AppData {
  return {
    connectedAt: Date.now(),
    userContext: {
      user: session.user,
      vipInfo: session.vipInfo,
      operator: session.operator,
      activeWallet: session.user.activeWallet,
    } as AppData["userContext"],
    sessionId: session.session.id || "",
    userId: session.user.id || "",
    token: session.session.token || "",
    topics: [],
    messageQueue: [],
    lastSeen: Date.now(),
  };
}

function unauthedContext(): AppData {
  return {
    connectedAt: Date.now(),
    userContext: {} as AppData["userContext"],
    sessionId: "",
    userId: "",
    token: "",
    topics: [],
    messageQueue: [],
    lastSeen: Date.now(),
  };
}

// ─── Pragmatic Play proxy ──────────────────────────────────────────────────
async function handlePragmatic(req: Request, pathname: string): Promise<Response | null> {
  // GET /pragmatic/:game/gs2c/openGame.do
  const openMatch = pathname.match(/^\/pragmatic\/([^/]+)\/gs2c\/openGame\.do$/);
  if (openMatch && req.method === "GET") {
    const game = openMatch[1];
    const url = new URL(req.url);
    const symbol = url.searchParams.get("gameSymbol") || "vs20olympgate";
    const mgckey = url.searchParams.get("mgckey") || "";

    const pragmaticUrl = `https://demogamesfree.pragmaticplay.net/gs2c/openGame.do?gameSymbol=${symbol}&platform=WEB&language=en&casinoId=default&mgckey=${encodeURIComponent(mgckey)}`;

    try {
      const resp = await fetch(pragmaticUrl);
      let html = await resp.text();
      const protocol = req.headers.get("x-forwarded-proto") || "http";
      const host = req.headers.get("host") || "localhost:3000";
      const ourGameService = `${protocol}://${host}/pragmatic/${game}/gs2c/ge/v3/gameService`;
      html = html.replace(/"gameService":"[^"]*"/g, `"gameService":"${ourGameService}"`);
      return new Response(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          ...CORS_HEADERS,
        },
      });
    } catch (e) {
      return new Response("Error loading game: " + e, {
        status: 500,
        headers: CORS_HEADERS,
      });
    }
  }

  // POST /pragmatic/:game/gs2c/ge/v3/gameService
  const gsMatch = pathname.match(/^\/pragmatic\/([^/]+)\/gs2c\/ge\/v3\/gameService$/);
  if (gsMatch && req.method === "POST") {
    const game = gsMatch[1];
    const formData = await req.formData();
    const mgckey = (formData.get("mgckey") as string) || "";

    const tokenMatch = mgckey.match(/SESSION@(.+)$/);
    const token = tokenMatch ? tokenMatch[1] : "";

    let session = await auth.api.getSession({ headers: req.headers });
    if (!session && token) {
      session = await auth.api.getSession({
        headers: new Headers({ cookie: `auth_token=${token}` }),
      });
    }

    const userId = session?.user?.id ? Number(session.user.id) : 1;
    const userBalance =
      session?.user?.activeWallet
        ? (Number((session.user.activeWallet as Wallet).creditBalance) || 100000) / 100
        : 1000;

    const gameIdMap: Record<string, number> = {
      GatesOfOlympus: 1,
      SweetBonanza: 2,
    };
    const gameId = (game && gameIdMap[game]) || 1;

    const protocol = req.headers.get("x-forwarded-proto") || "http";
    const host = req.headers.get("host") || "localhost:3000";
    const callbackUrl = `${protocol}://${host}/pragmatic/${game}/gs2c/ge/v3/gameService`;

    const pragmaticServer = new PragmaticServer();
    const response = pragmaticServer.get({
      userId,
      balance: userBalance,
      shop_id: 1,
      game_id: gameId,
      callbackUrl,
      action: (formData.get("action") as string) || "",
      c: Number(formData.get("c")) || 20,
      l: Number(formData.get("l")) || 1,
      index: Number(formData.get("index")) || 0,
      counter: Number(formData.get("counter")) || 0,
      pur: (formData.get("pur") as string) || "",
      bl: Number(formData.get("bl")) || 0,
      settings: (formData.get("settings") as string) || "",
    });

    return new Response(response || "", {
      headers: { "Content-Type": "text/plain", ...CORS_HEADERS },
    });
  }

  return null;
}

// ─── Static file serving ───────────────────────────────────────────────────
const publicDir = join(import.meta.dir, "..", "public");

async function serveStatic(pathname: string): Promise<Response | null> {
  if (pathname.match(STATIC_FILE_RE)) {
    const filePath = join(publicDir, pathname);
    if (existsSync(filePath)) {
      const file = Bun.file(filePath);
      if (await file.exists()) {
        return new Response(file);
      }
    }
  }
  return null;
}

// ─── Server ────────────────────────────────────────────────────────────────
let started = false;

async function startServer() {
  // Fail fast in production if required environment variables are missing
  validateProductionEnv();

  consoleCapture.start();

  createConnection(env.DATABASE_URL);
  await initializeApiServices();
  initRedis(env.REDIS_URL);
  initRepositories({ redisUrl: env.REDIS_URL, debug: true });
  await shutdownManager.flushRepositories(10);

  const stopper = createStopper({ logger });

  let server: ReturnType<typeof Bun.serve<WebSocketData>>;
  if (!started) {
    server = Bun.serve<WebSocketData>({
      hostname: "0.0.0.0",
      port: env.server.port,
      websocket: wsRouter.handlers(),

      async fetch(req, server) {
        const url = new URL(req.url);
        const pathname = url.pathname;
        const requestCtx = createRequestContext(req);
        const start = performance.now();

        // CORS preflight
        if (req.method === "OPTIONS") {
          const res = corsResponse(204);
          logRequest(req, 204, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // Health check
        if (pathname === "/health") {
          const res = new Response("OK", {
            status: 200,
            headers: CORS_HEADERS,
          });
          logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // Auth routes (Better Auth handler)
        if (pathname.startsWith("/auth/")) {
          const res = await auth.handler(req);
          for (const [k, v] of Object.entries(CORS_HEADERS)) res.headers.set(k, v);
          logRequest(req, res.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // Public static files
        if (pathname.startsWith("/public/")) {
          const publicPath = pathname.replace("/public", "");
          const filePath = join(publicDir, publicPath);
          if (existsSync(filePath)) {
            const file = Bun.file(filePath);
            if (await file.exists()) {
              const res = new Response(file, { headers: CORS_HEADERS });
              logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
              return requestCtx.addHeadersToResponse(res);
            }
          }
          const res = new Response("Not Found", {
            status: 404,
            headers: CORS_HEADERS,
          });
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // WebSocket upgrade
        if (pathname.startsWith("/ws/")) {
          const token = url.searchParams.get("token");
          let headers = req.headers;
          if (token) {
            headers = new Headers(req.headers);
            headers.set("authorization", `Bearer ${token}`);
          }
          const session = await auth.api.getSession({ headers });
          if (!session) {
            const res = new Response("unauthorized", {
              status: 401,
              headers: CORS_HEADERS,
            });
            logRequest(req, 401, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          requestCtx.setUserId(session.user.id);
          const result = await wsRouter.upgrade(req, server, session);
          if (result === true) {
            logRequest(req, 101, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return;
          } else if (result instanceof Response) {
            for (const [k, v] of Object.entries(CORS_HEADERS)) result.headers.set(k, v);
            logRequest(req, result.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(result);
          }
          const res = new Response("WebSocket upgrade failed", {
            status: 500,
            headers: CORS_HEADERS,
          });
          logRequest(req, 500, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // ─── oRPC: Updater paths (public) ────────────────────────────────
        if (pathname.startsWith("/v1/apps/updater/")) {
          const { matched, response } = await updaterOpenApi.handle(req, {
            prefix: "/",
            context: unauthedContext(),
          });
          if (matched && response) {
            const res = new Response(response.body, {
              status: response.status,
              headers: {
                ...headersToObject(response.headers),
                ...CORS_HEADERS,
              },
            });
            logRequest(req, res.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          const res = corsResponse(404, JSON.stringify({ error: "Not Found" }), {
            "Content-Type": "application/json",
          });
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // ─── oRPC: Game provider paths (direct, with auth) ───────────────
        if (isGamePath(pathname)) {
          // Pragmatic proxy routes (HTML/form-data, not oRPC)
          const pragmaticRes = await handlePragmatic(req, pathname);
          if (pragmaticRes) {
            logRequest(req, pragmaticRes.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(pragmaticRes);
          }

          // RedTiger body wrapping — wrap bare JSON in { data: ... }
          let orpcReq = req;
          if (req.method === "POST" && pathname.includes("/redtiger/platform/game/")) {
            try {
              const text = await req.clone().text();
              if (text) {
                const parsed = JSON.parse(text);
                if (parsed && typeof parsed === "object" && !("data" in parsed)) {
                  orpcReq = new Request(req.url, {
                    method: req.method,
                    headers: req.headers,
                    body: JSON.stringify({ data: parsed }),
                  });
                }
              }
            } catch (e) {
              console.error("[RedTiger] Failed to wrap body:", e);
            }
          }

          // Auth check for game provider paths
          const session = await auth.api.getSession({ headers: req.headers });
          if (!session) {
            const res = corsResponse(404, JSON.stringify({ error: "Unauthorized" }), {
              "Content-Type": "application/json",
            });
            logRequest(req, 401, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          requestCtx.setUserId(session.user.id);

          const { matched, response } = await providerOpenApi.handle(orpcReq, {
            prefix: "/",
            context: buildContext(session),
          });

          if (matched && response) {
            const res = new Response(response.body, {
              status: response.status,
              headers: {
                ...headersToObject(response.headers),
                ...CORS_HEADERS,
              },
            });
            logRequest(req, res.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }

          const res = corsResponse(404, JSON.stringify({ error: "Not Found" }), {
            "Content-Type": "application/json",
          });
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // ─── oRPC: Frontend RPC handler (/rpc/*) ────────────────────────
        if (pathname.startsWith("/rpc/")) {
          const session = await auth.api.getSession({ headers: req.headers });
          if (!session) {
            const res = new Response("unauthorized", {
              status: 401,
              headers: CORS_HEADERS,
            });
            logRequest(req, 401, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          requestCtx.setUserId(session.user.id);

          const { matched, response } = await rpcHandler.handle(req, {
            prefix: "/rpc",
            context: buildContext(session),
          });

          if (matched) {
            const res = new Response(response.body, {
              status: response.status,
              headers: {
                ...headersToObject(response.headers),
                ...CORS_HEADERS,
              },
            });
            logRequest(req, res.status, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }

          // Unmatched /rpc/* → JSON 404, not HTML
          const res = corsResponse(404, JSON.stringify({ error: "Not Found", path: pathname }), {
            "Content-Type": "application/json",
          });
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // ─── API docs (Scalar) ───────────────────────────────────────────
        if (pathname === "/api-reference") {
          const html = `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>API Reference</title>
    <style>
      body { margin: 0; }
    </style>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>`;
          const res = new Response(html, {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              ...CORS_HEADERS,
            },
          });
          logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        if (pathname === "/openapi.json") {
          const specFile = Bun.file(join(import.meta.dir, "../scripts/openapi-spec.json"));
          if (await specFile.exists()) {
            const res = new Response(specFile, {
              headers: { "Content-Type": "application/json", ...CORS_HEADERS },
            });
            logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
        }

        // ─── Webhook ─────────────────────────────────────────────────────
        if (pathname === "/webhooks/cashapp" && req.method === "POST") {
          const { walletService } = await import("@cashflow/api");
          // const authHeader = req.headers.get("X-Auth-Token");
          // if (authHeader !== env.CASHAPP_WEBHOOK_SECRET) {
          //   const res = corsResponse(401, JSON.stringify({ error: "Unauthorized" }), {
          //     "Content-Type": "application/json",
          //   });
          //   logRequest(req, 401, performance.now() - start, requestId);
          //   return res;
          // }
          const body = await req.json();
          if (body.raw) {
            const textLines = body.raw.raw.text.split("\n");
            console.log(textLines, "========");
            let nextLineFrom = false;
            let nextLineAmount = false;
            textLines.forEach((line: string) => {
              if (nextLineFrom) {
                console.log("from: ", line);
                body.cashtagName = line;
                nextLineFrom = false;
              }
              if (line.includes("From")) {
                nextLineFrom = true;
              }
              if (nextLineAmount) {
                console.log("amount:", line);
                const amount = line.replace(/[^0-9.]/g, "");
                body.amountCents = Number.parseFloat(amount) * 100;
                nextLineAmount = false;
              }
              if (line.includes("You received")) {
                nextLineAmount = true;
              }
            });
          }
          if (!body.cashtagName || !body.amountCents) {
            const res = corsResponse(
              400,
              JSON.stringify({ error: "Missing cashtag or amountCents" }),
              {
                "Content-Type": "application/json",
              },
            );
            logRequest(req, 400, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          const success = await walletService.confirmCashAppDeposit(
            body.cashtagName,
            body.amountCents,
          );
          if (success) {
            const res = corsResponse(200, JSON.stringify({ success: true }), {
              "Content-Type": "application/json",
            });
            logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
            return requestCtx.addHeadersToResponse(res);
          }
          const res = corsResponse(
            404,
            JSON.stringify({ error: "Deposit not found or already processed" }),
            {
              "Content-Type": "application/json",
            },
          );
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // ─── Static files ────────────────────────────────────────────────
        const staticRes = await serveStatic(pathname);
        if (staticRes) {
          logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(staticRes);
        }

        // ─── SPA fallback ────────────────────────────────────────────────
        // API-like paths that didn't match anything → JSON 404
        if (pathname.startsWith("/api/") || pathname.startsWith("/v1/")) {
          const res = corsResponse(404, JSON.stringify({ error: "Not Found", path: pathname }), {
            "Content-Type": "application/json",
          });
          logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        // Serve index.html for SPA routes
        const indexFile = Bun.file(join(publicDir, "index.html"));
        if (await indexFile.exists()) {
          const res = new Response(indexFile, {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              ...CORS_HEADERS,
            },
          });
          logRequest(req, 200, performance.now() - start, requestCtx.requestId, requestCtx.userId);
          return requestCtx.addHeadersToResponse(res);
        }

        const res = new Response("Not Found", {
          status: 404,
          headers: CORS_HEADERS,
        });
        logRequest(req, 404, performance.now() - start, requestCtx.requestId, requestCtx.userId);
        return requestCtx.addHeadersToResponse(res);
      },
      error(error) {
        logger.error(error);
        return new Response("Internal Server Error", { status: 500 });
      },
    });

    gameSessionService.start(server);
    stopper.bind(server);
    logger.info(`Listening on ${server.url}`);
    started = true;
  }
}

startServer().catch((err) => {
  console.error("RAW ERROR:", err);
  logger.error("Failed to start server:", err);
  process.exit(1);
});
