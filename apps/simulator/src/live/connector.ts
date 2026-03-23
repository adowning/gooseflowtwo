import type { AppRouterClient } from "@cashflow/api";
import { clearAccessToken, createApiClient, setAccessToken } from "../orpc";

interface ConnectorConfig {
  wsUrl: string;
}

interface AuthResult {
  userId: string;
  token: string;
}

interface DepositResult {
  success: boolean;
  depositId?: string;
  creditsReceived?: number;
  error?: string;
}

interface WithdrawalResult {
  success: boolean;
  withdrawalId?: string;
  error?: string;
}

interface GameInfo {
  id: string;
  name: string;
  provider: string;
  minBet: number;
  maxBet: number;
}

interface BalanceResult {
  creditBalance: number;
}

export class Connector {
  private config: ConnectorConfig;
  private userId: string | null = null;
  private ws: WebSocket | null = null;
  private apiClient: AppRouterClient | null = null;

  constructor(config: ConnectorConfig) {
    this.config = config;
  }

  async register(username: string, email: string, password: string): Promise<AuthResult> {
    try {
      const baseUrl = `http://localhost:3000`;
      const url = `${baseUrl}/auth/sign-up/email`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          name: username,
          displayUsername: username,
        }),
      });

      const text = await res.text();
      if (!res.ok) {
        return this.login(email, password);
      }

      const result = JSON.parse(text);
      this.userId = result.user?.id;
      const token = result.token;

      setAccessToken(this.userId!, token);
      this.apiClient = createApiClient(this.userId!);

      return { userId: this.userId!, token };
    } catch {
      return this.login(email, password);
    }
  }

  async login(email: string, password: string): Promise<AuthResult> {
    // const baseUrl = `${window.location.origin}`;
    const baseUrl = `http://localhost:3000`;
    const url = `${baseUrl}/auth/sign-in/email`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });

    const text = await res.text();
    if (!res.ok) {
      throw new Error(`Sign in failed (${res.status}): ${text.slice(0, 200)}`);
    }

    const result = JSON.parse(text);
    this.userId = result.user?.id;
    const token = result.token;

    setAccessToken(this.userId!, token);
    this.apiClient = createApiClient(this.userId!);

    return { userId: this.userId!, token };
  }

  async getBalance(): Promise<BalanceResult> {
    // getBalance returns number directly
    const balance: number = await this.apiClient!.wallet.getBalance({});
    return { creditBalance: balance };
  }

  async deposit(
    _operatorId: string,
    productId: string,
    method: "deposit_cashapp" | "deposit_instore_cash" | "deposit_instore_card",
  ): Promise<DepositResult> {
    try {
      const result = await this.apiClient!.wallet.initiateDeposit({
        productId,
        method,
      });
      return { success: true, depositId: result?.depositId };
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : "Unknown error";
      return { success: false, error: errorMessage };
    }
  }

  async withdraw(
    _operatorId: string,
    amount: number,
    method: "bank_transfer" | "crypto" | "cashapp" | "balance",
  ): Promise<WithdrawalResult> {
    try {
      const result = await this.apiClient!.wallet.requestWithdrawal({
        amountCents: amount,
        method,
        destination: "self",
      });
      return { success: true, withdrawalId: result?.withdrawalId };
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : "Unknown error";
      return { success: false, error: errorMessage };
    }
  }

  async listGames(): Promise<GameInfo[]> {
    try {
      const result = await this.apiClient!.games.list({
        page: 1,
        perPage: 100,
      });
      const items = result?.items ?? [];
      return items.map((g: { id: string; name: string; developer: string }) => ({
        id: g.id,
        name: g.name,
        provider: g.developer ?? "",
        minBet: 20,
        maxBet: 500,
      }));
    } catch {
      return [];
    }
  }

  get isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  get authenticatedUserId(): string | null {
    return this.userId;
  }

  async disconnect(): Promise<void> {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.userId) {
      clearAccessToken(this.userId);
    }
    this.userId = null;
    this.apiClient = null;
  }
}
