/**
 * NetGame WebSocket Proxy Service
 *
 * Handles WebSocket connections for NetGame fish games.
 * Acts as a proxy between the client and NetGame's demo server.
 *
 * Flow:
 * 1. Client connects to /ws/netgame
 * 2. We establish connection to NetGame backend
 * 3. Client sends JSON messages
 * 4. We validate/debit, forward to backend
 * 5. Backend sends JSON responses
 * 6. We process bet, modify balance, send to client
 */

import { env } from "@cashflow/core/config/server.env";
import type { ServerWebSocket } from "bun";
import { loggingService } from "../../../utils/logging";
import type { WebSocketData } from "../../../types/websocket";
import type {
  APIVersionResponse,
  AuthResponse,
  BalanceResponse,
  CheckBrokenGameResponse,
  FishGameRequestTableListResponse,
  FishGameResponse,
  NetGameAction,
  NetGameRequest,
  NetGameResponse,
  SyncTimeResponse,
} from "./netgame.types";

// --- Type Guard for NetGame Request Validation ---

const VALID_NETGAME_ACTIONS: NetGameAction[] = [
  "APIVersionRequest",
  "CheckBrokenGameRequest",
  "AuthRequest",
  "BalanceRequest",
  "SyncTime",
  "FishGameRequestTableList",
  "FishGameJoinTable",
  "FishGameFire",
  "FishGameHit",
  "FishGamePing",
  "FishGameDropFromTable",
  "FishGameStartBonus",
  "FishGameActiveBullet",
  "FishGameBonusQuantities",
  "FishGamePlayerInfo",
  "FishGameSpawnFish",
  "FishGameRemoveFish",
  "FishGameCollectWin",
  "FishGameStartTimeLine",
];

/**
 * Validates that a parsed message is a valid NetGameRequest
 */
function isValidNetGameRequest(msg: unknown): msg is NetGameRequest {
  if (typeof msg !== "object" || msg === null) return false;
  const m = msg as Record<string, unknown>;
  return (
    typeof m.action === "string" &&
    VALID_NETGAME_ACTIONS.includes(m.action as NetGameAction)
  );
}

// --- Local Types ---

// const TARGET_WS_URL = "wss://demo.netgame.com/ws/game";
const TARGET_WS_URL = "wss://play.netgamenv.com/";

interface ServerBalanceState {
  initialServerBalance: number;
  lastServerBalance: number;
}

class NetGameHandler {
  private pendingBets = new Map<string, number>();
  private serverBalanceStates = new Map<string, ServerBalanceState>();

  private getOrCreateServerBalanceState(
    userId: string,
    initialBalance: number,
  ): ServerBalanceState {
    const existing = this.serverBalanceStates.get(userId);
    if (existing) {
      return existing;
    }
    const newState: ServerBalanceState = {
      initialServerBalance: initialBalance,
      lastServerBalance: initialBalance,
    };
    this.serverBalanceStates.set(userId, newState);
    return newState;
  }

  // --- Utility Methods ---

  /**
   * Convert amount to cents (2 decimal precision)
   */
  toCents(amount: string | number): number {
    const num = typeof amount === "string" ? Number.parseFloat(amount) : amount;
    return Math.round(num * 100) / 100;
  }

  /**
   * Calculate client balance using delta tracking
   */
  private calculateClientBalance(
    ws: ServerWebSocket<WebSocketData>,
    serverBalance: number,
  ): number {
    const state = this.serverBalanceStates.get(ws.data.userId);
    if (!state) {
      this.debugLog(
        `[BALANCE] No state for user ${ws.data.userId}, returning raw credit balance: ${ws.data.activeWallet.creditBalance.toFixed(4)}`,
      );
      return ws.data.activeWallet.creditBalance;
    }
    const delta = serverBalance - state.initialServerBalance;
    const finalBalance = ws.data.activeWallet.creditBalance + delta;
    this.debugLog(
      `[BALANCE_CALC] User: ${ws.data.userId} | Server: ${serverBalance?.toFixed(4)} | Initial: ${state.initialServerBalance?.toFixed(4)} | Delta: ${delta.toFixed(4)} | Wallet: ${ws.data.activeWallet.creditBalance.toFixed(4)} | Final: ${finalBalance.toFixed(4)}`,
    );
    return finalBalance;
  }

  /**
   * Modify auth response with correct balance
   */
  modifyAuthResponse(
    response: AuthResponse,
    _balance: number,
    serverBalance: number,
    ws: ServerWebSocket<WebSocketData>,
  ): AuthResponse {
    const clientBalance = this.calculateClientBalance(ws, serverBalance);
    response.data.accountData.balance = clientBalance;
    response.data.accountData.credits = Math.round(clientBalance * 100);

    return response;
  }

  /**
   * Modify balance response with correct balance
   */
  modifyBalanceResponse(
    response: BalanceResponse,
    _balance: number,
    serverBalance: number,
    ws: ServerWebSocket<WebSocketData>,
  ): BalanceResponse {
    const clientBalance = this.calculateClientBalance(ws, serverBalance);
    response.data.balance = clientBalance;
    response.data.credits = Math.round(clientBalance * 100);

    return response;
  }

  /**
   * Modify FishGame response with correct balance
   */
  private modifyFishGameResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): FishGameResponse {
    const serverBalance = response.data?.balance;

    if (serverBalance !== undefined) {
      // Update state first
      const state = this.serverBalanceStates.get(ws.data.userId);
      if (state) {
        state.lastServerBalance = serverBalance;
      }

      // Calculate and patch root balance
      const clientBalance = this.calculateClientBalance(ws, serverBalance);
      this.debugLog(
        `[BALANCE_PATCH] Root: ${response.action} | Old: ${serverBalance?.toFixed(4)} -> New: ${clientBalance.toFixed(4)}`,
      );
      response.data!.balance = clientBalance;

      // Patch root credits if present
      if (
        response.data?.credits !== undefined &&
        typeof response.data.credits === "number"
      ) {
        response.data.credits = Math.round(clientBalance * 100);
      }
    }

    // Patch players_info if present
    const playersInfo = response.data?.players_info;
    if (playersInfo && playersInfo.length > 0) {
      const currentServerBalance =
        serverBalance ??
        this.serverBalanceStates.get(ws.data.userId)?.lastServerBalance ??
        0;
      const clientBalance = this.calculateClientBalance(
        ws,
        currentServerBalance,
      );

      for (const player of playersInfo) {
        player.balance = clientBalance.toFixed(2);
        player.credits = Math.round(clientBalance * 100);
      }
    }

    return response;
  }

  // --- Logging ---

  private debugLog(message: string, ...args: unknown[]): void {
    if (env.NODE_ENV === "development") {
      console.log(`[NETGAME_WS] ${message}`, ...args);
    }
  }

  private debugError(message: string, ...args: unknown[]): void {
    if (env.NODE_ENV === "development") {
      console.error(`[NETGAME_WS_ERROR] ${message}`, ...args);
    }
  }

  // --- Stub Services ---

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
    ws.send(
      JSON.stringify({ action: "Error", result: false, message: errorMessage }),
    );
  }

  // --- Response Handlers ---

  /**
   * Handle API version response from NetGame backend
   */
  private async handleAPIVersionResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: APIVersionResponse,
  ): Promise<void> {
    this.debugLog("Processing API version response");
    ws.send(JSON.stringify(response));
  }
  private async handleSpawnFishResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    // this.debugLog("Processing Spawn Fish response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleRemoveFishResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    // this.debugLog("Processing Remove fish response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleStartBonusResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Start bonus response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleCollectWinResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Collect win response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleStartTimeLineResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Start timeline response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleBonusQuantitiesResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: unknown,
  ): Promise<void> {
    this.debugLog("Processing Bonus Quantities response");
    ws.send(JSON.stringify(response));
  }
  private async handlePlayerInfoResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Player Info response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }

  private async handleActiveBulletResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: unknown,
  ): Promise<void> {
    this.debugLog("Processing Active Bullet  response");
    ws.send(JSON.stringify(response));
  }
  private async handlePingResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    // this.debugLog("Processing Pingresponse ", response);
    ws.send(JSON.stringify(response));
  }
  private async handleFireResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Fire response", response);
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleHitResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Hit response");
    const betAmount = this.pendingBets.get(ws.data.userId) || 0;
    const winAmount = Number(response.data?.winAmount || 0);

    const serverBalance = response.data?.balance;
    if (serverBalance !== undefined) {
      const state = this.serverBalanceStates.get(ws.data.userId);
      if (state) {
        state.lastServerBalance = serverBalance;
      }
    }

    if (winAmount > 0 || betAmount > 0) {
      const gameName = ws.data.gameName;
      if (gameName) {
        loggingService.saveNetGameAction(
          ws.data.userId,
          gameName,
          gameName,
          "FishGameHit",
          response,
          undefined,
          betAmount,
          winAmount,
        );
        this.debugLog(
          `Logged NetGame spin: bet=${betAmount}, win=${winAmount}`,
        );
      }
      this.pendingBets.delete(ws.data.userId);
    }

    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }
  private async handleJoinTableResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameResponse,
  ): Promise<void> {
    this.debugLog("Processing Join Table response");
    const modified = this.modifyFishGameResponse(ws, response);
    ws.send(JSON.stringify(modified));
  }

  /**
   * Handle check broken game response from NetGame backend
   */
  private async handleCheckBrokenGameResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: CheckBrokenGameResponse,
  ): Promise<void> {
    this.debugLog("Processing check broken game response");
    ws.send(JSON.stringify(response));
  }

  /**
   * Handle auth response from NetGame backend
   */
  private async handleAuthResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: AuthResponse,
  ): Promise<void> {
    const { user } = ws.data;
    if (!user) {
      this.sendError(ws, "SERVER_ERROR", "No user session");
      return;
    }

    this.debugLog("Processing auth response");

    const serverBalance = response.data.accountData.balance;
    const state = this.getOrCreateServerBalanceState(user.id, serverBalance);
    state.lastServerBalance = serverBalance;
    this.debugLog(`Server balance initialized: ${serverBalance}`);

    const balance = ws.data.activeWallet.creditBalance;
    this.debugLog(`Balance: ${balance}`);
    const modified = this.modifyAuthResponse(
      response,
      balance,
      serverBalance,
      ws,
    );
    this.debugLog(`Modified: ${JSON.stringify(modified)}`);
    if (balance === 0) {
      this.debugLog("Zero balance detected");
      this.sendError(ws, "ZERO_BALANCE", "Your balance is zero");
    }

    this.debugLog(
      `Auth response balance: ${modified.data.accountData.balance}`,
    );

    ws.send(JSON.stringify(modified));
  }

  /**
   * Handle balance response from NetGame backend
   */
  private async handleBalanceResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: BalanceResponse,
  ): Promise<void> {
    const user = ws.data.user;
    if (!user) {
      this.sendError(ws, "SERVER_ERROR", "No active session");
      return;
    }

    const serverBalance = response.data.balance;
    const state = this.serverBalanceStates.get(ws.data.userId);
    if (state) {
      state.lastServerBalance = serverBalance;
    }
    const modified = this.modifyBalanceResponse(
      response,
      ws.data.activeWallet.creditBalance,
      serverBalance,
      ws,
    );
    ws.send(JSON.stringify(modified));
  }

  /**
   * Handle sync time response from NetGame backend
   */
  private async handleSyncTimeResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: SyncTimeResponse,
  ): Promise<void> {
    this.debugLog("Processing sync time response");
    ws.send(JSON.stringify(response));
  }

  /**
   * Handle fish game request table list response from NetGame backend
   */
  private async handleFishGameRequestTableListResponse(
    ws: ServerWebSocket<WebSocketData>,
    response: FishGameRequestTableListResponse,
  ): Promise<void> {
    this.debugLog("Processing fish game table list response");
    ws.send(JSON.stringify(response));
  }

  // --- WebSocket Handlers ---

  /**
   * Called when client WebSocket connection opens
   */
  open(ws: ServerWebSocket<WebSocketData>): void {
    const { user } = ws.data;
    this.debugLog(`Client connected: ${user.username}`);

    // Initialize connection to NetGame backend
    this.initBackendConnection(ws);
  }

  /**
   * Initialize connection to NetGame backend
   */
  private initBackendConnection(ws: ServerWebSocket<WebSocketData>): void {
    const { messageQueue } = ws.data;

    // Create connection to NetGame backend
    const backendSocket = new WebSocket(TARGET_WS_URL);
    ws.data.backendSocket = backendSocket;

    // Backend socket event handlers
    backendSocket.onopen = async () => {
      this.debugLog(
        `Backend connection established. Flushing ${messageQueue.length} queued messages...`,
      );

      // Flush queued messages
      for (const msg of messageQueue) {
        const msgStr = typeof msg === "string" ? msg : msg.toString();
        try {
          const parsed = JSON.parse(msgStr) as NetGameRequest;
          this.debugLog(`Sending queued message to backend: ${parsed.action}`);
          backendSocket.send(msg);
        } catch (e) {
          this.debugError("Failed to parse/send queued message", e);
        }
      }

      ws.data.messageQueue = [];
    };

    backendSocket.onmessage = async (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(event.data) as NetGameResponse;

        // Route to appropriate handler based on action
        switch (parsed.action) {
          case "APIVersionResponse":
            await this.handleAPIVersionResponse(
              ws,
              parsed as APIVersionResponse,
            );
            break;
          case "CheckBrokenGameResponse":
            await this.handleCheckBrokenGameResponse(
              ws,
              parsed as CheckBrokenGameResponse,
            );
            break;
          case "AuthResponse":
            await this.handleAuthResponse(ws, parsed as AuthResponse);
            break;
          case "BalanceResponse":
            await this.handleBalanceResponse(ws, parsed as BalanceResponse);
            break;
          case "SyncTime":
            await this.handleSyncTimeResponse(ws, parsed as SyncTimeResponse);
            break;
          case "FishGameRequestTableList":
            await this.handleFishGameRequestTableListResponse(
              ws,
              parsed as FishGameRequestTableListResponse,
            );
            break;
          case "FishGameBonusQuantities":
            await this.handleBonusQuantitiesResponse(ws, parsed);
            break;
          case "FishGameActiveBullet":
            await this.handleActiveBulletResponse(ws, parsed);
            break;
          case "FishGamePing":
            await this.handlePingResponse(ws, parsed);
            break;
          case "FishGameFire":
            await this.handleFireResponse(ws, parsed);
            break;
          case "FishGameHit":
            await this.handleHitResponse(ws, parsed);
            break;
          case "FishGameJoinTable":
            await this.handleJoinTableResponse(ws, parsed);
            break;
          case "FishGamePlayerInfo":
            await this.handlePlayerInfoResponse(ws, parsed);
            break;
          case "FishGameSpawnFish":
            await this.handleSpawnFishResponse(ws, parsed);
            break;
          case "FishGameRemoveFish":
            await this.handleRemoveFishResponse(ws, parsed);
            break;
          case "FishGameStartBonus":
            await this.handleStartBonusResponse(ws, parsed);
            break;
          case "FishGameCollectWin":
            await this.handleCollectWinResponse(ws, parsed);
            break;
          case "FishGameStartTimeLine":
            await this.handleStartTimeLineResponse(ws, parsed);
            break;
          case "PingResponse":
            await this.handlePingResponse(ws, parsed);
            break;
          default: {
            const action = (parsed as { action: string }).action;
            this.debugLog(`Unhandled backend response action: ${action}`);
            break;
          }
        }
      } catch (error: unknown) {
        const err = error as Error;
        this.debugError("Error processing backend message:", err.message);
      }
    };

    backendSocket.onclose = (event: CloseEvent) => {
      this.debugLog(
        `Backend connection closed: ${event.code} - ${event.reason}`,
      );
    };

    backendSocket.onerror = (_error: Event) => {
      this.debugError("Backend connection error", _error);
    };
  }

  /**
   * Called when client sends a message
   */
  async message(
    ws: ServerWebSocket<WebSocketData>,
    message: string | Buffer,
  ): Promise<void> {
    const { messageQueue } = ws.data;
    const backendSocket = ws.data.backendSocket as WebSocket | undefined;

    const msgStr = typeof message === "string" ? message : message.toString();
    let parsed: NetGameRequest;
    try {
      parsed = JSON.parse(msgStr) as NetGameRequest;
    } catch {
      this.debugError("Failed to parse client message as JSON");
      return;
    }

    if (!isValidNetGameRequest(parsed)) {
      this.debugError(`Invalid NetGame request: ${JSON.stringify(parsed)}`);
      return;
    }

    this.debugLog(`Client message: ${parsed.action}`);

    this.debugLog(`Client message: ${parsed.action}`);

    // If backend is still connecting, queue the message
    if (!backendSocket || backendSocket.readyState === WebSocket.CONNECTING) {
      this.debugLog("Backend connecting, queuing message");
      messageQueue.push(message);
      return;
    }

    // If backend is not open, can't forward
    if (backendSocket.readyState !== WebSocket.OPEN) {
      this.debugError("Backend not connected");
      return;
    }

    // Validate user exists
    if (!ws.data.user) {
      this.debugError("No user in WebSocket data");
      ws.send(JSON.stringify({ error: "No user session" }));
      return;
    }

    // Handle different request types
    switch (parsed.action) {
      case "APIVersionRequest":
      case "CheckBrokenGameRequest":
      case "AuthRequest":
      case "BalanceRequest":
      case "SyncTime":
      case "FishGameJoinTable":
      case "FishGamePing":
      case "FishGameDropFromTable":
      case "FishGameStartBonus":
      case "FishGameRequestTableList":
        // Pass through to backend
        // console.log(parsed);
        backendSocket.send(message);
        break;
      case "FishGameFire":
        if (parsed.data?.bullet?.bet) {
          this.pendingBets.set(ws.data.userId, Number(parsed.data.bullet.bet));
          this.debugLog(
            `Captured bet: ${parsed.data.bullet.bet} for user ${ws.data.userId}`,
          );
        }
        backendSocket.send(message);
        break;
      case "FishGameHit":
        backendSocket.send(message);
        break;

      default: {
        const action = (parsed as { action: string }).action;
        this.debugLog(`Unhandled client request action: ${action}`);
        break;
      }
    }
  }

  /**
   * Called when client WebSocket connection closes
   */
  close(ws: ServerWebSocket<WebSocketData>): void {
    const { user } = ws.data;
    this.debugLog(`Client disconnected: ${user.username}`);

    // Clean up backend connection
    const backendSocket = ws.data.backendSocket as WebSocket | undefined;
    if (
      backendSocket &&
      (backendSocket.readyState === WebSocket.OPEN ||
        backendSocket.readyState === WebSocket.CONNECTING)
    ) {
      backendSocket.close();
    }
    this.pendingBets.delete(ws.data.userId);
    this.serverBalanceStates.delete(ws.data.userId);
  }
}

export const netgameHandler = new NetGameHandler();
