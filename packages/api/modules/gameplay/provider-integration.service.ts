import { eventBus } from "@cashflow/core";
import { ErrorCodes, throwError } from "@cashflow/core/errors";

import TTLCache from "../../utils/TTLCache";
import type { ActiveSession } from "../gameSession";
import type { HacksawWinRequest } from "../providers/hacksaw/schema";
import type { RelaxGameFinishedRequest } from "../providers/relax/schema";
import type { PendingWin } from "./types";
import { roundToCents } from "./utils";

type ProviderRequestBody = HacksawWinRequest | RelaxGameFinishedRequest | Record<string, unknown>;

type WinResolver = (
  session: ActiveSession,
  body: ProviderRequestBody,
) => { cacheKey: string; userId?: string };

class ProviderIntegrationService {
  private pendingWins = new TTLCache<PendingWin>(5 * 60 * 1000);

  private readonly winResolvers: Record<string, WinResolver> = {
    hacksaw: (_session, body) => ({
      cacheKey: (body as HacksawWinRequest).roundId,
    }),
    relax: (session, _body) => ({
      cacheKey: `relax:${session.user.id}`,
      userId: session.user.id,
    }),
  };

  public cacheWin(roundId: string, winAmount: number, wagerAmount: number): void {
    this.pendingWins.set(roundId, {
      winAmount,
      wagerAmount,
      timestamp: Date.now(),
    });
  }

  public retrieveWin(roundId: string): PendingWin | undefined {
    return this.pendingWins.get(roundId);
  }

  private async forwardToProvider(endpoint: string, body: ProviderRequestBody): Promise<Response> {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "*/*",
        "accept-language": "en-US,en;q=0.9",
        "cache-control": "no-cache",
        "content-type": "application/json",
        pragma: "no-cache",
      },
      body: JSON.stringify(body),
    });
  }

  private resolveWinAndNotify(
    provider: string,
    activeSession: ActiveSession,
    body: ProviderRequestBody,
  ): void {
    const resolver = this.winResolvers[provider];
    if (!resolver) return;

    const { cacheKey, userId } = resolver(activeSession, body);
    const cachedWin = this.pendingWins.get(cacheKey);

    if (cachedWin && cachedWin.winAmount > 0) {
      const newBalance = roundToCents(Number(activeSession.activeWallet.creditBalance));
      const delta = roundToCents(cachedWin.winAmount);
      const targetUserId = userId || activeSession.user.id;

      this.emitBalanceUpdate({
        userId: targetUserId,
        operatorId: activeSession.operatorId,
        newBalance,
        delta,
        type: "collect",
      });
    }
  }

  private emitBalanceUpdate(params: {
    userId: string;
    operatorId?: string;
    newBalance: number;
    delta: number;
    type: "bet" | "collect";
  }): void {
    const { userId, operatorId, newBalance, delta, type } = params;
    const oldBalance = roundToCents(newBalance - delta);

    eventBus.emit(`gameplay.${type}`, {
      userId,
      operatorId,
      oldBalance,
      newBalance,
      delta,
    });
  }

  async processGameFinished(
    activeSession: ActiveSession,
    body: ProviderRequestBody,
    endpoint: string,
    provider: string,
    _userId?: string,
  ): Promise<Record<string, unknown>> {
    const response = await this.forwardToProvider(endpoint, body);

    if (!response.ok) {
      const errorText = await response.text();
      throwError(
        ErrorCodes.PROVIDER_API_ERROR,
        `Provider API error: ${response.status} - ${errorText}`,
      );
    }

    this.resolveWinAndNotify(provider, activeSession, body);

    return (await response.json()) as Record<string, unknown>;
  }
}

export const providerIntegrationService = new ProviderIntegrationService();
