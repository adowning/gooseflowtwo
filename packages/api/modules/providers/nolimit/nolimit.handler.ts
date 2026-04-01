/**
 * Nolimit WebSocket Proxy Service
 *
 * Handles WebSocket connections for Nolimit City games.
 * Acts as a proxy between the client and Nolimit's demo server.
 *
 * Flow:
 * 1. Client connects to /ws/proxy?data=KEY
 * 2. We establish connection to Nolimit backend with KEY
 * 3. Client sends RC4 encrypted messages
 * 4. We decrypt, validate/debit, forward to backend
 * 5. Backend sends LZW compressed responses
 * 6. We decompress, process bet, modify balance, re-compress, send to client
 */

import { env } from "@cashflow/core/config/server.env";
import type { ServerWebSocket } from "bun";
import { destr } from "destr";
import { db, eventBus } from "@cashflow/core";
import type { WebSocketData } from "../../../types/websocket";
import { loggingService } from "../../../utils/logging";
import { logger } from "../../../utils/logger";
import { betProcessingService } from "../../gameplay";
import { gameSessionService } from "../../gameSession/gameSession.service";
import type { GameUrlParams, GameUrlResult } from "../shared/provider-shared";
// Message types imported but used via raw JSON.stringify for now
// import { ErrorMessage, GameReload } from "@/shared";
import { BASE_URL } from "../shared/provider-shared";
import { lzwDecode, lzwEncode, rc4Decrypt } from "./nolimit.protocol";
import type {
  NolimitClientMessage,
  NolimitInitResponse,
  NolimitRefreshResponse,
  NolimitServerMessage,
} from "./nolimit.types";

const TARGET_WS_URL = "wss://demo.nolimitcity.com/EjsGameWeb/ws/game?data=";

/**
 * Validates and narrows Nolimit backend messages to their proper types
 */
function validateNolimitMessage(msg: Record<string, unknown>): {
  init?: NolimitInitResponse;
  spin?: NolimitServerMessage;
  refresh?: NolimitRefreshResponse;
  error?: { message: string; code: number };
} {
  if (typeof msg.replayBaseUrl === "string") {
    return { init: msg as unknown as NolimitInitResponse };
  }
  if (msg.refresh === true) {
    return { refresh: msg as unknown as NolimitRefreshResponse };
  }
  if (typeof msg.game === "object" && msg.game !== null && "mode" in msg.game) {
    return { spin: msg as unknown as NolimitServerMessage };
  }
  if (typeof msg.error === "object" && msg.error !== null) {
    return { error: msg.error as { message: string; code: number } };
  }
  return {};
}

/**
 * Build URL for Nolimit provider
 * Note: This function may query the database if version is not provided
 */
export async function buildNolimitUrl(params: GameUrlParams): Promise<GameUrlResult> {
  const { gameName, token, sessionId, version, session } = params;

  // Ensure we have a version
  let resolvedVersion = version;
  if (!resolvedVersion) {
    const game = await db.query.games.findFirst({
      where: { name: gameName },
    });
    resolvedVersion = game?.version || "1.0.0";
  }

  const gameUrl = `${BASE_URL}/nolimit/index.html?game=${gameName}&version=${resolvedVersion}&token=${token}&gameSessionId=${sessionId}`;

  // Attach version to session for client component
  const enhancedSession = session ? { ...session, gameVersion: resolvedVersion } : undefined;

  return { gameUrl, session: enhancedSession, token };
}

class NolimitService {
  private backendConnections = new Map<string, WebSocket>();
  private disconnectTimeouts = new Map<string, Timer>();
  private connectionLocks = new Set<string>();

  // --- Utility Methods ---

  /**
   * Convert amount to cents (2 decimal precision)
   */
  toCents(amount: string | number): number {
    const num = typeof amount === "string" ? Number.parseFloat(amount) : amount;
    return Math.round(num * 100) / 100;
  }

  /**
   * Modify init response with correct balance
   */
  modifyInitResponse(response: NolimitInitResponse, balance: number): NolimitInitResponse {
    response.balance = balance.toString();
    response.balances.TOTAL_BALANCE = balance.toString();

    // Clean up currency symbol (remove null bytes if present)
    if (response.currency?.symbol) {
      // eslint-disable-next-line no-control-regex
      response.currency.symbol = response.currency.symbol.replace(/\x00/g, "");
    }

    return response;
  }

  /**
   * Modify refresh response with correct balance
   */
  modifyRefreshResponse(response: NolimitRefreshResponse, balance: number): NolimitRefreshResponse {
    response.balance = balance.toString();
    response.balances.TOTAL_BALANCE = balance.toString();

    this.debugLog("modifyRefreshResponse", response.balance);

    return response;
  }

  /**
   * Modify spin response with correct balance
   */
  modifySpinResponse(response: NolimitServerMessage, balance: number): NolimitServerMessage {
    response.balance = balance.toString();
    response.balances.TOTAL_BALANCE = balance.toString();

    return response;
  }

  /**
   * Check if response indicates a completed round (for balance processing)
   * Some game modes (avalanche, free spins) don't complete the round immediately.
   */
  isRoundComplete(response: NolimitServerMessage): boolean {
    const nextMode = response.game?.nextMode;

    // These modes indicate the round is still in progress
    if (nextMode === "NORMAL_AVALANCHE" || nextMode === "FREE_SPIN") {
      this.debugLog(`Round not complete, next mode: ${nextMode}`);
      return false;
    }

    return true;
  }

  // --- Logging ---

  private debugLog(_message: string, ..._args: unknown[]): void {
    if (env.NODE_ENV === "development") {
      // console.log(`[NOLIMIT_WS] ${message}`, ...args);
    }
  }

  private debugError(_message: string, ..._args: unknown[]): void {
    if (env.NODE_ENV === "development") {
      // console.error(`[NOLIMIT_WS_ERROR] ${message}`, ...args);
    }
  }

  // --- Stub Services ---

  /**
   * TODO: Implement pool service for saving spin responses
   * This is a stub that logs the call for now.
   */
  private saveSpinResponseNoLimit(
    gameName: string,
    _response: NolimitServerMessage,
    betValue: number,
  ): void {
    this.debugLog(
      `[STUB] poolService.saveSpinResponseNoLimit called for ${gameName}, bet: ${betValue}`,
    );
    // TODO: Implement actual pool service integration
  }

  /**
   * Send error notification to client via WebSocket
   */
  private sendError(
    ws: ServerWebSocket<WebSocketData>,
    code: "INSUFFICIENT_FUNDS" | "ZERO_BALANCE" | "SERVER_ERROR",
    errorMessage: string,
  ): void {
    this.debugLog(`Sending error: ${code} - ${errorMessage}`);
    // Send error message as JSON
    ws.send(JSON.stringify({ type: "ERROR", code, message: errorMessage }));
  }

  // /**
  //  * Send reload notification to client via WebSocket
  //  */
  // private sendReload(ws: ServerWebSocket<AppData>, reason?: string): void {
  //   this.debugLog(`Sending reload notification: ${reason || "unknown"}`);
  //   // Send reload message
  //   ws.send(JSON.stringify({ type: "GAME_RELOAD", reason }));
  // }

  // --- Response Handlers ---

  /**
   * Handle refresh response from Nolimit backend
   */
  private async handleRefreshResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: NolimitRefreshResponse,
  ): Promise<void> {
    console.log("handleRefreshResponse");
    const { activeWallet } = ws.data;
    const balance = activeWallet.creditBalance;
    const modified = this.modifyRefreshResponse(response, balance);
    const compressed = lzwEncode(JSON.stringify(modified));
    ws.send(compressed);
  }

  /**
   * Handle init response from Nolimit backend
   */
  private async handleInitResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: NolimitInitResponse,
  ): Promise<void> {
    console.log("handleInitResponse");
    const { activeWallet } = ws.data;

    // Restart session via gameSessionService
    // await gameSessionService.restartGameSession(userContext.user.id, gameName)
    // Get balance from session (guaranteed to exist via GameSessionWithRelations)
    const balance = activeWallet.creditBalance;

    // Modify response with correct balance
    const modified = this.modifyInitResponse(response, balance);

    // Check for zero balance
    if (balance === 0) {
      this.debugLog("Zero balance detected");
      this.sendError(ws, "ZERO_BALANCE", "Your balance is zero");
    }
    console.log("modifyInitResponse: ", modified.balance);

    // Compress and send
    const compressed = lzwEncode(JSON.stringify(modified));
    ws.send(compressed);
  }

  /**
   * Handle spin response from Nolimit backend
   */
  private async handleSpinResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: NolimitServerMessage,
  ): Promise<void> {
    console.log("handleSpinResponse");
    const { pendingBet } = ws.data;

    this.debugLog("Processing spin response");

    // Check if round is complete (not in avalanche/free spin mode)
    if (!this.isRoundComplete(response)) {
      // Round not complete, just update displayed balance and send
      let userContext;
      try {
        userContext = gameSessionService.getActiveSessionByUserId(ws.data.userId);
      } catch {
        this.sendError(ws, "SERVER_ERROR", "No active session");
        return;
      }
      if (!userContext) {
        this.sendError(ws, "SERVER_ERROR", "No active session");
        return;
      }
      const currentBalance = userContext.activeWallet.creditBalance;
      const winAmount = this.toCents(response.game?.accumulatedRoundWin || 0);
      const displayBalance = currentBalance + winAmount;

      this.debugLog(
        `[Incomplete Round] currentBalance=${currentBalance}, winAmount=${winAmount}, displayBalance=${displayBalance}`,
      );

      const modified = this.modifySpinResponse(response, displayBalance);
      const compressed = lzwEncode(JSON.stringify(modified));
      ws.send(compressed);
      const gameName = ws.data.gameName;
      if (gameName) {
        this.saveSpinResponseNoLimit(gameName, response, response.game.playedBetValue);
      }
      return;
    }

    // Round complete - process bet outcome
    const winAmount = this.toCents(response.game?.accumulatedRoundWin || 0);
    const betAmount = pendingBet || response.game.playedBetValue;
    // console.log(response.game.playedBetValue);
    this.debugLog(`[Complete Round] betAmount=${betAmount}, winAmount=${winAmount}`);

    if (betAmount > 0) {
      let activeSession;
      try {
        activeSession = gameSessionService.getActiveSessionByUserId(ws.data.userId);
      } catch {
        this.sendError(ws, "SERVER_ERROR", "No active session");
        return;
      }

      const userContext = activeSession;
      if (!userContext) {
        this.sendError(ws, "SERVER_ERROR", "No active session");
        return;
      }

      // this.saveSpinResponseNoLimit(ws.data.gameName!, response, response.game.playedBetValue);
      loggingService.saveNolimitSpin(
        ws.data.userId,
        userContext.gameId,
        userContext.gameName,
        response,
      );

      const result = await betProcessingService.processBetOutcome(
        userContext.user.id,
        betAmount * 100,
        winAmount * 100,
        userContext,
      );

      this.debugLog(
        `[Phase 2 Result] success=${result.success}, newBalance=${result.balance}, error=${result.error}`,
      );

      if (result.success) {
        // Clear pending bet
        ws.data.pendingBet = 0;

        // Modify response with final balance
        const modified = this.modifySpinResponse(response, result.balance);
        const compressed = lzwEncode(JSON.stringify(modified));
        ws.send(compressed);
      } else {
        this.debugError(`Bet processing failed: ${result.error}`);

        // Still send response but with error indication
        const modified = this.modifySpinResponse(response, result.balance);
        const compressed = lzwEncode(JSON.stringify(modified));
        ws.send(compressed);
      }
    } else {
      // No pending bet (shouldn't happen in normal flow)
      const { activeWallet } = ws.data;
      const balance = activeWallet.creditBalance;
      const modified = this.modifySpinResponse(response, balance);
      const compressed = lzwEncode(JSON.stringify(modified));
      ws.send(compressed);
    }

    console.timeEnd("spin");
  }

  // --- WebSocket Handlers ---

  /**
   * Called when client WebSocket connection opens
   */
  open(ws: ServerWebSocket<WebSocketData>): void {
    console.log("open");

    // const connection = gameSessionService.getActiveSessionByUserId(
    //   ws.data.userId,
    // );
    // if (!connection) return;
    const { nolimitSessionKey } = ws.data;

    if (nolimitSessionKey) {
      // If we already have the key (e.g. from URL params in future), connect immediately
      this.initBackendConnection(ws, nolimitSessionKey);
    } else {
      // Wait for handshake message
      this.debugLog("Waiting for handshake to initialize backend connection...");
    }
  }

  /**
   * Initialize connection to Nolimit backend
   */
  private async initBackendConnection(
    ws: ServerWebSocket<WebSocketData>,
    sessionKey: string,
  ): Promise<void> {
    console.log("initBackendConnection");
    const { userId } = ws.data;

    if (this.connectionLocks.has(userId)) {
      this.debugLog(`[RECONNECT] Initialization already in progress for user ${userId}`);
      return;
    }
    this.connectionLocks.add(userId);

    try {
      // Check for existing connection regarding disconnect timeout
      const existingTimeout = this.disconnectTimeouts.get(userId);
      if (existingTimeout) {
        this.debugLog(`[RECONNECT] Canceling disconnect timeout for user ${userId}`);
        clearTimeout(existingTimeout);
        this.disconnectTimeouts.delete(userId);
      }

      // Check for existing active connection
      const existing = this.backendConnections.get(userId);

      // Always close existing connection because client sent new handshake/init
      // This implies a new encryption state (RC4 reset), so we cannot reuse the old socket.
      if (existing) {
        this.debugLog(
          `[RECONNECT] Closing existing backend connection for user ${userId} (New Client State)`,
        );
        try {
          existing.close();
        } catch {
          /* ignore */
        }
        this.backendConnections.delete(userId);

        // CRITICAL: Wait for provider to process the close
        // This prevents "multiple connections" error on provider side
        this.debugLog(`[RECONNECT] Waiting 500ms for backend cleanup...`);
        await new Promise((resolve) => setTimeout(resolve, 500));
      }

      // Create new connection
      const backendSocket = new WebSocket(TARGET_WS_URL + sessionKey);
      ws.data.backendSocket = backendSocket;
      this.backendConnections.set(userId, backendSocket);

      this.setupBackendListeners(backendSocket, ws);
    } finally {
      this.connectionLocks.delete(userId);
    }
  }

  private async flushMessageQueue(backendSocket: WebSocket, ws: ServerWebSocket<WebSocketData>) {
    const { messageQueue, nolimitSessionKey } = ws.data;
    const sessionKey = nolimitSessionKey || "";

    this.debugLog(`Flushing ${messageQueue.length} queued messages...`);

    for (const msg of messageQueue) {
      if (typeof msg !== "string") {
        this.debugError("Invalid queued message type");
        continue;
      }
      const mparsed = destr(msg) as string;

      const decrypted = rc4Decrypt(mparsed, sessionKey);
      let parsed = destr(decrypted) as NolimitClientMessage;

      if (parsed.type === "init") {
        this.debugLog("Sending init to backend");
        backendSocket.send(mparsed);
      } else {
        parsed = destr(msg) as NolimitClientMessage;
        backendSocket.send(mparsed);
      }
    }
    ws.data.messageQueue = [];
  }

  private setupBackendListeners(backendSocket: WebSocket, ws: ServerWebSocket<WebSocketData>) {
    const { userId } = ws.data;

    backendSocket.onopen = async () => {
      this.debugLog(`Backend connection established.`);
      await this.flushMessageQueue(backendSocket, ws);
    };

    backendSocket.onmessage = async (event: MessageEvent) => {
      try {
        let parsed: Record<string, unknown>;
        if (typeof event.data === "string" && event.data.startsWith("lzw")) {
          const decompressed = lzwDecode(event.data);
          parsed = destr(decompressed) as Record<string, unknown>;
        } else {
          parsed = destr(event.data) as Record<string, unknown>;
        }

        const validated = validateNolimitMessage(parsed);

        if (validated.init) {
          console.log("[BackendSocket OnMessage] Init response received parsed:", parsed);
          await this.handleInitResponse(ws, validated.init);
        } else if (validated.spin) {
          console.log(
            "[BackendSocket OnMessage] Spin response received parsed balance:",
            parsed.balance,
          );
          await this.handleSpinResponse(ws, validated.spin);
        } else if (validated.refresh) {
          console.log(
            "[BackendSocket OnMessage] Refresh response received parsed:",
            parsed.balance,
          );
          await this.handleRefreshResponse(ws, validated.refresh);
        } else if (validated.error) {
          console.log("[BackendSocket OnMessage] Error: ", validated.error.message, " code: ", validated.error.code);
          if (validated.error.code === 1007) {
            eventBus.emit("error.session_expired", {});
            return ws.send(
              JSON.stringify({
                error: "Session expired on backend",
                code: 1007,
              }),
            );
          }
          if (validated.error.code === 403) {
            console.log(" kill client");
            ws.close(undefined, "double client");
            return;
          }
          ws.send(event.data);
        } else {
          console.log("[BackendSocket OnMessage] Unknown message type received:");
          ws.send(event.data);
        }
      } catch (error: unknown) {
        const err = error as Error;
        this.debugError("Error processing backend message:", err.message);
      }
    };

    backendSocket.onclose = (event: CloseEvent) => {
      this.debugLog(`Backend connection closed: ${event.code} - ${event.reason}`);
      // Only remove if it's still mapped to this user (might have been replaced)
      if (this.backendConnections.get(userId) === backendSocket) {
        this.backendConnections.delete(userId);
      }
    };

    backendSocket.onerror = (_error: Event) => {
      this.debugError("Backend connection error");
      if (this.backendConnections.get(userId) === backendSocket) {
        this.backendConnections.delete(userId);
      }
    };
  }

  /**
   * Called when client sends a message
   */
  async message(ws: ServerWebSocket<WebSocketData>, message: string | Buffer): Promise<void> {
    const { messageQueue } = ws.data;
    const backendSocket = ws.data.backendSocket as WebSocket | undefined;

    const msgStr = typeof message === "string" ? message : message.toString();
    const parsed = destr(msgStr) as Record<string, unknown>;
    // let parsed = destr(msgStr);

    const payload = parsed?.payload !== undefined ? (parsed.payload as string) : msgStr;

    // message = JSON.stringify(parsed)

    // console.log(
    //   "[NOLIMIT parsed from client payload: ",
    //   payload,
    //   "session key",
    //   ws.data.nolimitSessionKey,
    // );
    // Check for handshake message if no session key yet
    if (!ws.data.nolimitSessionKey) {
      try {
        console.log("[NOLIMIT_SERVICE] parsed key/url: ");
        const payloadObj = (typeof payload === "string" ? destr(payload) : payload) as Record<
          string,
          unknown
        >;
        if (payloadObj && payloadObj.key && payloadObj.url) {
          this.debugLog("Received handshake with key:", payloadObj.key);
          ws.data.nolimitSessionKey = payloadObj.key as string;
          this.initBackendConnection(ws, payloadObj.key as string);
          return;
        }
      } catch (e) {
        console.error(e);
        // Not a JSON handshake, proceed to normal flow (which will fail/error if key missing)
      }
    }

    const nolimitSessionKey = ws.data.nolimitSessionKey;

    if (!nolimitSessionKey) {
      this.debugError("No session key");
      return;
    }

    // If backend is still connecting, queue the message
    if (!backendSocket || backendSocket.readyState === WebSocket.CONNECTING) {
      this.debugLog("Backend connecting, queuing message");
      if (typeof message !== "string") message = message.toString(); // eslint-disable-line no-param-reassign
      messageQueue.push(message);
      return;
    }

    // If backend is not open, can't forward
    if (backendSocket.readyState !== WebSocket.OPEN) {
      this.debugError("Backend not connected");
      return;
    }

    // Decrypt the message
    const decrypted = rc4Decrypt(payload as string, nolimitSessionKey);
    const clientParsed = destr(decrypted) as NolimitClientMessage;
    // console.log("[NOLIMIT] parsed from client: ", parsed);
    // console.log("[NOLIMIT] message: ", message);
    // Validate user exists
    if (!ws.data.user) {
      this.debugError("No user in WebSocket data");
      ws.send(JSON.stringify({ error: "No user session" }));
      return;
    }

    // Handle init and balance requests (pass through to backend)
    if (clientParsed.type === "init") {
      this.debugLog("[FrontendSocket OnMessage] Processing init request");
      return backendSocket.send(payload);
    }
    if (clientParsed.type === "balance") {
      return backendSocket.send(payload);
    }

    this.debugLog("[FrontendSocket OnMessage] Processing spin request");
    console.time("spin");

    // Fetch active session from memory
    let activeSession;
    try {
      activeSession = gameSessionService.getActiveSessionByUserId(ws.data.user.id);
    } catch {
      this.sendError(ws, "SERVER_ERROR", "No active session");
      return;
    }

    if (!activeSession) {
      this.sendError(ws, "SERVER_ERROR", "No active session");
      return;
    }

    const betAmount = this.toCents(clientParsed.content?.bet || "0");

    // Validate and debit bet (Phase 1)
    // const validation = await betProcessingService.processBetOutcome(
    //   activeSession.userId,
    //   betAmount * 100,
    //   0,
    //   activeSession,
    // );

    // if (validation.success) {
    // Store pending bet for Phase 2 (when spin response arrives)
    ws.data.pendingBet = betAmount;

    // Forward original message to backend
    backendSocket.send(payload);
    // }
  }

  /**
   * Called when client WebSocket connection closes
   */
  close(ws: ServerWebSocket<WebSocketData>, _code: number, reason: string): void {
    const { user, userId } = ws.data;
    const backendSocket = ws.data.backendSocket as WebSocket | undefined;

    console.log(`Client disconnected: ${user?.username} (ID: ${userId}) - ${reason}`);

    // Schedule cleanup with debounce
    if (userId && backendSocket) {
      // Clear any existing timeout (refresh debounce)
      const existingTimeout = this.disconnectTimeouts.get(userId);
      if (existingTimeout) clearTimeout(existingTimeout);

      this.debugLog(`Scheduling backend cleanup for user ${userId} in 2s...`);
      const timeout = setTimeout(() => {
        this.debugLog(`Executing backend cleanup for user ${userId}`);
        if (this.backendConnections.get(userId) === backendSocket) {
          try {
            backendSocket.close();
          } catch {
            /* ignore */
          }
          this.backendConnections.delete(userId);
        }
        this.disconnectTimeouts.delete(userId);
      }, 2000) as unknown as Timer; // reduced to 2s to clear faster

      this.disconnectTimeouts.set(userId, timeout);
    }
  }
}

export const nolimitService = new NolimitService();
