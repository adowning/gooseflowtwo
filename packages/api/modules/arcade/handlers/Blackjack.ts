import type { EventEmitter } from "node:events";
import type {
  BetAmount,
  BetPayload,
  BlackjackGameType,
  Card,
  ClearPayload,
  DoublePayload,
  FairData,
  GameState,
  HitPayload,
  InsurancePayload,
  JoinPayload,
  Player,
  PlayerBet,
  SplitPayload,
  StandPayload,
} from "@cashflow/core";
import { blackjackBets, blackjackGames, db } from "@cashflow/core";
import { eq } from "drizzle-orm";
import type { SystemAdapter } from "../services/SystemAdapter";
import { WalletCache } from "../services/WalletCache";
import { BlackjackUtils } from "../utils/BlackjackUtils";
import { BaseHandler, type GameData } from "./BaseHandler";

interface BlackjackGameState {
  id: string;
  type: BlackjackGameType;
  state: GameState | "pending";
  deck: Card[];
  dealerCards: Card[];
  fair: FairData;
  updatedAt: Date;
}

interface BlackjackTable {
  table: number;
  game: BlackjackGameState;
  players: Player[];
  playersPos: number | null;
}

interface GameSettings {
  minBet: number;
  maxBet: number;
}

// Union type for all possible Blackjack message payloads
type BlackjackMessagePayload =
  | { action: "blackjack.join"; table: number; seat: number }
  | {
      action: "blackjack.bet";
      table: number;
      bets: Array<{ seat: number; amount: BetAmount }>;
    }
  | { action: "blackjack.clear"; table: number }
  | { action: "blackjack.insurance"; table: number; insurance: boolean }
  | { action: "blackjack.hit"; table: number; seat: number }
  | { action: "blackjack.stand"; table: number; seat: number }
  | { action: "blackjack.split"; table: number; seat: number }
  | { action: "blackjack.double"; table: number; seat: number }
  | { action: "blackjack.getData" };

// Type for sanitized table response
interface SanitizedTableResponse {
  table: number;
  game: {
    id: string;
    type: BlackjackGameType;
    state: GameState | "pending";
    dealerCards: Card[];
    fair: FairData;
    updatedAt: Date;
  };
  players: Array<{
    seat: number;
    user: {
      id: string;
      username: string;
      avatar?: string;
      balance?: number;
    };
    bet: PlayerBet | null;
  }>;
  playersPos: number | null;
}

export class Blackjack extends BaseHandler {
  private table: BlackjackTable;
  private gameSettings: GameSettings;
  private betPendingCount: number = 0;
  private insuranceInterval: ReturnType<typeof setInterval> | undefined = undefined;
  private runInterval: ReturnType<typeof setInterval> | undefined = undefined;

  protected getInitialGameData(): GameData {
    return {
      Bet: 0,
      BetCnt: 0,
      BetArr: [],
      BetLevel: 0,
      GamePause: 0,
      WaveTime: 0,
      WaveTimeLimit: 0,
      CurScene: 0,
      IsGroupFish: 0,
      Fishes: [],
      Bullets: [],
    };
  }

  constructor(emitter: EventEmitter, system: SystemAdapter) {
    super(emitter, system);

    // Initialize table
    this.table = {
      table: 0,
      game: {
        id: "",
        type: "standard",
        state: "created",
        deck: [],
        dealerCards: [],
        fair: {
          seedServer: "",
          seedPublic: "",
          hash: "",
          blockId: "",
        },
        updatedAt: new Date(),
      },
      players: [],
      playersPos: null,
    };

    this.gameSettings = {
      minBet: this.table.game.type === "standard" ? 1 : 100,
      maxBet: this.table.game.type === "standard" ? 1000 : 100000,
    };

    // Initialize game
    this.initializeGame();
  }

  private async initializeGame() {
    try {
      // Generate new game in database
      const game = await this.generateGame(0, "standard");
      if (game) {
        this.table.game = game;
      }
    } catch (err) {
      console.error("[Blackjack] Failed to initialize game:", err);
    }
  }

  private async generateGame(
    tableNum: number,
    type: "standard" | "whale",
  ): Promise<BlackjackGameState | null> {
    const seedServer = BlackjackUtils.generateServerSeed();

    const [game] = await db
      .insert(blackjackGames)
      .values({
        table: tableNum,
        type,
        state: "created",
        fair: {
          seedServer,
          seedPublic: "",
          hash: "",
          blockId: "",
        },
      })
      .returning();

    if (!game) return null;

    return {
      id: game.id,
      type,
      state: "created",
      deck: [],
      dealerCards: [],
      fair: {
        seedServer,
        seedPublic: "",
        hash: "",
        blockId: "",
      },
      updatedAt: game.createdAt || new Date(),
    };
  }

  protected async handleMessage(data: BlackjackMessagePayload): Promise<void> {
    switch (data.action) {
      case "blackjack.join":
        await this.handleJoin(data);
        break;
      case "blackjack.bet":
        await this.handleBet(data);
        break;
      case "blackjack.clear":
        await this.handleClear(data);
        break;
      case "blackjack.insurance":
        await this.handleInsurance(data);
        break;
      case "blackjack.hit":
        await this.handleHit(data);
        break;
      case "blackjack.stand":
        await this.handleStand(data);
        break;
      case "blackjack.split":
        await this.handleSplit(data);
        break;
      case "blackjack.double":
        await this.handleDouble(data);
        break;
      case "blackjack.getData":
        await this.handleGetData();
        break;
      default:
        console.log(`[Blackjack] Unknown action: ${(data as { action: string }).action}`);
    }
  }

  protected fishesUpdate(): void {
    // Not used in blackjack
  }

  private async handleGetData(): Promise<void> {
    this.sendMessage({
      type: "table",
      table: this.sanitizeTable(),
    });
  }

  private async handleJoin(data: JoinPayload): Promise<void> {
    try {
      const { seat } = data;

      // Validate seat
      if (seat < 0 || seat > 6) {
        throw new Error("Invalid seat number");
      }

      // Check if seat is taken
      if (this.table.players.some((p) => p.seat === seat)) {
        throw new Error("Seat already taken");
      }

      // Get user balance
      const balance = await this.getBalance();

      // Add player to table
      this.table.players.push({
        seat,
        user: {
          id: this.system.userId!,
          username: this.system.user?.username || "Player",
          avatar: this.system.user?.avatar || "",
          balance,
        },
        bet: null,
      });

      // Sort players by seat
      this.table.players.sort((a, b) => a.seat - b.seat);

      // Broadcast table update
      this.broadcastTable();

      // Start countdown if game is created
      if (this.table.game.state === "created") {
        this.startCountdown();
      }

      this.sendMessage({
        type: "join",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "join",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleBet(data: BetPayload): Promise<void> {
    try {
      const { bets } = data;
      let totalAmount = 0;

      // Validate bets
      for (const bet of bets) {
        const seat = this.table.players.find((p) => p.seat === bet.seat);
        if (!seat) {
          throw new Error(`Seat ${bet.seat} not found`);
        }
        if (seat.user.id !== this.system.userId) {
          throw new Error("Cannot bet for another player");
        }

        const betAmount = bet.amount.main + bet.amount.sideLeft + bet.amount.sideRight;
        totalAmount += betAmount;

        // Validate bet limits
        if (betAmount < this.gameSettings.minBet || betAmount > this.gameSettings.maxBet) {
          throw new Error("Bet amount out of range");
        }
      }

      // Check balance
      const walletCache = WalletCache.getInstance();
      if (!walletCache.wager(this.system.userId!, totalAmount)) {
        throw new Error("Insufficient balance");
      }

      this.betPendingCount++;

      // Create/update bets
      for (const bet of bets) {
        const seat = this.table.players.find((p) => p.seat === bet.seat)!;

        if (seat.bet === null) {
          // Create new bet
          const [betRecord] = await db
            .insert(blackjackBets)
            .values({
              amount: {
                main: Math.floor(bet.amount.main),
                sideLeft: Math.floor(bet.amount.sideLeft),
                sideRight: Math.floor(bet.amount.sideRight),
              },
              actions: ["created"],
              seat: bet.seat,
              gameId: this.table.game.id,
              userId: this.system.userId!,
            })
            .returning();

          if (betRecord) {
            seat.bet = {
              _id: betRecord.id,
              amount: {
                main: Math.floor(bet.amount.main),
                sideLeft: Math.floor(bet.amount.sideLeft),
                sideRight: Math.floor(bet.amount.sideRight),
              },
              actions: ["created"],
              cards: [],
              seat: bet.seat,
            };
          }
        } else {
          // Update existing bet
          const newAmount = {
            main: seat.bet.amount.main + Math.floor(bet.amount.main),
            sideLeft: seat.bet.amount.sideLeft + Math.floor(bet.amount.sideLeft),
            sideRight: seat.bet.amount.sideRight + Math.floor(bet.amount.sideRight),
          };

          await db
            .update(blackjackBets)
            .set({ amount: newAmount })
            .where(eq(blackjackBets.id, seat.bet._id!));

          seat.bet.amount = newAmount;
        }
      }

      this.betPendingCount--;
      this.broadcastTable();

      this.sendMessage({
        type: "bet",
        success: true,
        balance: await this.getBalance(),
      });
    } catch (err: unknown) {
      // Revert pending count if an error occurred during bet processing
      this.betPendingCount = Math.max(0, this.betPendingCount - 1);
      this.sendMessage({
        type: "bet",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleClear(_data: ClearPayload): Promise<void> {
    try {
      const userId = this.system.userId!;
      const playerSeats = this.table.players.filter((p) => p.user.id === userId && p.bet !== null);

      if (playerSeats.length === 0) {
        throw new Error("No bets to clear");
      }

      this.betPendingCount++;

      try {
        let totalAmount = 0;

        for (const seat of playerSeats) {
          if (seat.bet) {
            totalAmount +=
              seat.bet.amount.main + seat.bet.amount.sideLeft + seat.bet.amount.sideRight;

            // Delete bet from database
            await db.delete(blackjackBets).where(eq(blackjackBets.id, seat.bet._id!));

            // Clear bet
            seat.bet = null;
          }
        }

        // Refund balance
        if (totalAmount > 0) {
          const walletCache = WalletCache.getInstance();
          walletCache.payout(userId, totalAmount);
        }

        this.betPendingCount--;
        this.broadcastTable();

        this.sendMessage({
          type: "clear",
          success: true,
          balance: await this.getBalance(),
        });
      } catch (err) {
        this.betPendingCount--;
        throw err;
      }
    } catch (err: unknown) {
      this.sendMessage({
        type: "clear",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleInsurance(data: InsurancePayload): Promise<void> {
    try {
      const { insurance } = data;
      const userId = this.system.userId!;
      const playerSeats = this.table.players.filter((p) => p.user.id === userId);

      let totalInsurance = 0;

      for (const seat of playerSeats) {
        if (seat.bet) {
          totalInsurance += Math.floor(seat.bet.amount.main / 2);
        }
      }

      if (insurance) {
        const walletCache = WalletCache.getInstance();
        if (!walletCache.wager(userId, totalInsurance)) {
          throw new Error("Insufficient balance for insurance");
        }
      }

      for (const seat of playerSeats) {
        if (seat.bet) {
          seat.bet.actions.push(insurance ? "insurance" : "noinsurance");
        }
      }

      this.broadcastTable();

      this.sendMessage({
        type: "insurance",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "insurance",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleHit(data: HitPayload): Promise<void> {
    try {
      const { seat } = data;
      const playerSeat = this.table.players.find((p) => p.seat === seat);

      if (!playerSeat || !playerSeat.bet) {
        throw new Error("Seat not found or no bet");
      }

      const card = this.table.game.deck.pop();
      if (!card) {
        throw new Error("No cards left in deck");
      }

      // Add card
      if (playerSeat.bet.actions.includes("split")) {
        if (playerSeat.bet.cardsLeft && playerSeat.bet.cardsRight) {
          if (
            playerSeat.bet.actions.includes("stand") ||
            BlackjackUtils.getCardsValue(playerSeat.bet.cardsRight) >= 21
          ) {
            playerSeat.bet.cardsLeft.push(card);
          } else {
            playerSeat.bet.cardsRight.push(card);
          }
        }
      } else {
        playerSeat.bet.cards.push(card);
      }

      playerSeat.bet.actions.push("hit");
      this.table.game.updatedAt = new Date();

      this.broadcastTable();

      this.sendMessage({
        type: "hit",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "hit",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleStand(data: StandPayload): Promise<void> {
    try {
      const { seat } = data;
      const playerSeat = this.table.players.find((p) => p.seat === seat);

      if (!playerSeat || !playerSeat.bet) {
        throw new Error("Seat not found or no bet");
      }

      playerSeat.bet.actions.push("stand");
      this.table.game.updatedAt = new Date();

      this.broadcastTable();

      this.sendMessage({
        type: "stand",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "stand",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleSplit(data: SplitPayload): Promise<void> {
    try {
      const { seat } = data;
      const playerSeat = this.table.players.find((p) => p.seat === seat);

      if (!playerSeat || !playerSeat.bet) {
        throw new Error("Seat not found or no bet");
      }

      // Check balance for split
      const walletCache = WalletCache.getInstance();
      if (!walletCache.wager(this.system.userId!, playerSeat.bet.amount.main)) {
        throw new Error("Insufficient balance for split");
      }

      // Split cards
      const card1 = this.table.game.deck.pop();
      const card2 = this.table.game.deck.pop();

      if (!card1 || !card2) {
        throw new Error("No cards left in deck");
      }

      playerSeat.bet.cardsLeft = [playerSeat.bet.cards[0]!, card1!];
      playerSeat.bet.cardsRight = [playerSeat.bet.cards[1]!, card2!];
      playerSeat.bet.cards = [];

      playerSeat.bet.actions.push("split");
      this.table.game.updatedAt = new Date();

      this.broadcastTable();

      this.sendMessage({
        type: "split",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "split",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private async handleDouble(data: DoublePayload): Promise<void> {
    try {
      const { seat } = data;
      const playerSeat = this.table.players.find((p) => p.seat === seat);

      if (!playerSeat || !playerSeat.bet) {
        throw new Error("Seat not found or no bet");
      }

      // Check balance for double
      const walletCache = WalletCache.getInstance();
      if (!walletCache.wager(this.system.userId!, playerSeat.bet.amount.main)) {
        throw new Error("Insufficient balance for double");
      }

      const card = this.table.game.deck.pop();
      if (!card) {
        throw new Error("No cards left in deck");
      }

      // Double the bet
      playerSeat.bet.amount.main *= 2;

      // Add card
      playerSeat.bet.cards.push(card);

      playerSeat.bet.actions.push("double");
      this.table.game.updatedAt = new Date();

      // Update bet in database
      await db
        .update(blackjackBets)
        .set({ amount: playerSeat.bet.amount })
        .where(eq(blackjackBets.id, playerSeat.bet._id!));

      this.broadcastTable();

      this.sendMessage({
        type: "double",
        success: true,
      });
    } catch (err: unknown) {
      this.sendMessage({
        type: "double",
        success: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }

  private startCountdown(): void {
    this.table.game.state = "countdown";
    this.table.game.updatedAt = new Date();
    this.broadcastTable();

    setTimeout(() => {
      this.validateGame();
    }, 10000);
  }

  private validateGame(): void {
    if (this.betPendingCount <= 0) {
      // Remove players without bets
      this.table.players = this.table.players.filter((p) => p.bet !== null);

      if (this.table.players.length >= 1) {
        this.table.game.state = "pending";
        this.table.game.updatedAt = new Date();
        this.broadcastTable();
        this.startFairness();
      } else {
        this.table.game.state = "created";
        this.table.game.updatedAt = new Date();
        this.broadcastTable();
      }
    } else {
      setTimeout(() => this.validateGame(), 500);
    }
  }

  private async startFairness(): Promise<void> {
    try {
      // Get public seed (using crypto for now)
      const seedPublic = BlackjackUtils.generatePublicSeed();
      const blockId = Date.now().toString();

      this.table.game.fair.seedPublic = seedPublic;
      this.table.game.fair.blockId = blockId;

      // Generate and shuffle deck
      let deck = BlackjackUtils.generateDeck();
      const combined = `${this.table.game.id}-${this.table.game.fair.seedServer}-${seedPublic}`;
      deck = BlackjackUtils.shuffleDeck(deck, combined);

      this.table.game.deck = deck;
      this.table.game.state = "running";
      this.table.game.updatedAt = new Date();

      // Update game in database
      await db
        .update(blackjackGames)
        .set({
          deck,
          fair: this.table.game.fair,
          state: "running",
        })
        .where(eq(blackjackGames.id, this.table.game.id));

      this.broadcastTable();
      this.dealCards();
    } catch (err) {
      console.error("[Blackjack] Fairness error:", err);
      setTimeout(() => this.startFairness(), 15000);
    }
  }

  private dealCards(): void {
    const playersCount = this.table.players.length;

    // Deal 2 cards to each player and dealer
    for (let r = 0; r < 2; r++) {
      for (let p = 0; p <= playersCount; p++) {
        setTimeout(
          () => {
            const card = this.table.game.deck.pop();
            if (!card) return;

            if (p < playersCount) {
              const player = this.table.players[playersCount - 1 - p];
              if (player && player.bet) {
                if (!player.bet.cards) {
                  player.bet.cards = [];
                }
                player.bet.cards.push(card);
              }
            } else {
              if (!this.table.game.dealerCards) {
                this.table.game.dealerCards = [];
              }
              this.table.game.dealerCards.push(card);
            }

            this.table.game.updatedAt = new Date();
            this.broadcastTable();
          },
          1000 * (r * (playersCount + 1) + p),
        );
      }
    }

    // Check for insurance or blackjack
    setTimeout(
      () => {
        const dealerValue = BlackjackUtils.getCardsValue(this.table.game.dealerCards);

        if (this.table.game.dealerCards[0]?.rank !== "A" && dealerValue === 21) {
          this.completeGame();
        } else if (this.table.game.dealerCards[0]?.rank === "A") {
          this.offerInsurance();
        } else {
          this.runGame(this.table.players.length - 1);
        }
      },
      2000 * (playersCount + 1),
    );
  }

  private offerInsurance(): void {
    this.table.playersPos = -1; // All players
    this.table.game.updatedAt = new Date();
    this.broadcastTable();

    this.insuranceInterval = setInterval(() => {
      const allResponded = this.table.players.every((p) => p.bet && p.bet.actions.length >= 2);

      if (allResponded || Date.now() >= this.table.game.updatedAt.getTime() + 10500) {
        clearInterval(this.insuranceInterval);

        // Auto no-insurance for non-responded players
        for (const player of this.table.players) {
          if (player.bet && player.bet.actions.length < 2) {
            player.bet.actions.push("noinsurance");
          }
        }

        const dealerValue = BlackjackUtils.getCardsValue(this.table.game.dealerCards);

        if (dealerValue === 21) {
          this.table.game.state = "completed";
        }

        this.table.game.updatedAt = new Date();
        this.table.playersPos = null;
        this.broadcastTable();

        if (dealerValue === 21) {
          this.completeGame();
        } else {
          this.runGame(this.table.players.length - 1);
        }
      }
    }, 500);
  }

  private runGame(playerIndex: number): void {
    if (playerIndex < 0 || playerIndex >= this.table.players.length) {
      // Dealer's turn
      this.table.playersPos = null;

      const dealerCards = [...this.table.game.dealerCards];

      while (
        BlackjackUtils.getCardsValue(dealerCards) < 17 ||
        (BlackjackUtils.getCardsValue(dealerCards) === 17 &&
          BlackjackUtils.isSoftSeventeen(dealerCards))
      ) {
        const card = this.table.game.deck.pop();
        if (card) {
          dealerCards.push(card);
        } else {
          break;
        }
      }

      // Animate dealer cards
      for (let i = 2; i < dealerCards.length; i++) {
        const card = dealerCards[i]!;
        setTimeout(
          () => {
            this.table.game.dealerCards[i] = card;
            this.table.game.updatedAt = new Date();
            this.broadcastTable();
          },
          1000 * (i - 2),
        );
      }

      setTimeout(
        () => {
          this.completeGame();
        },
        1000 * (dealerCards.length - 2),
      );
      return;
    }

    const player = this.table.players[playerIndex];
    if (!player || !player.bet) {
      this.runGame(playerIndex - 1);
      return;
    }

    const playerValue = BlackjackUtils.getCardsValue(player.bet.cards);

    if (playerValue >= 21) {
      // Auto-stand for 21+
      this.runGame(playerIndex - 1);
    } else {
      this.table.playersPos = player.seat;
      this.table.game.updatedAt = new Date();
      this.broadcastTable();

      // Wait for player action
      this.runInterval = setInterval(() => {
        const currentPlayer = this.table.players[playerIndex];

        if (!currentPlayer || !currentPlayer.bet) {
          clearInterval(this.runInterval);
          this.runGame(playerIndex - 1);
          return;
        }

        const isComplete =
          currentPlayer.bet.actions.includes("double") ||
          (currentPlayer.bet.actions.includes("split") === false &&
            (currentPlayer.bet.actions.includes("stand") ||
              BlackjackUtils.getCardsValue(currentPlayer.bet.cards) >= 21)) ||
          (currentPlayer.bet.actions.includes("split") &&
            currentPlayer.bet.cardsLeft &&
            currentPlayer.bet.cardsRight &&
            (currentPlayer.bet.actions.filter((a) => a === "stand").length >= 2 ||
              (currentPlayer.bet.actions.includes("stand") &&
                (BlackjackUtils.getCardsValue(currentPlayer.bet.cardsLeft) >= 21 ||
                  BlackjackUtils.getCardsValue(currentPlayer.bet.cardsRight) >= 21)) ||
              (BlackjackUtils.getCardsValue(currentPlayer.bet.cardsLeft) >= 21 &&
                BlackjackUtils.getCardsValue(currentPlayer.bet.cardsRight) >= 21)));

        if (isComplete) {
          clearInterval(this.runInterval);
          this.runGame(playerIndex - 1);
        } else if (Date.now() >= this.table.game.updatedAt.getTime() + 10500) {
          // Auto-stand on timeout
          clearInterval(this.runInterval);
          currentPlayer.bet.actions.push("stand");
          this.table.game.updatedAt = new Date();
          this.broadcastTable();
          this.runGame(playerIndex - 1);
        }
      }, 500);
    }
  }

  private async completeGame(): Promise<void> {
    try {
      const dealerValue = BlackjackUtils.getCardsValue(this.table.game.dealerCards);

      for (const player of this.table.players) {
        if (!player.bet) continue;

        let payout = 0;

        if (player.bet.actions.includes("split") && player.bet.cardsLeft && player.bet.cardsRight) {
          // Handle split hands
          const leftValue = BlackjackUtils.getCardsValue(player.bet.cardsLeft);
          const rightValue = BlackjackUtils.getCardsValue(player.bet.cardsRight);

          if (leftValue <= 21 && leftValue === dealerValue) {
            payout += player.bet.amount.main;
          } else if (leftValue <= 21 && (leftValue > dealerValue || dealerValue > 21)) {
            payout += player.bet.amount.main * 2;
          }

          if (rightValue <= 21 && rightValue === dealerValue) {
            payout += player.bet.amount.main;
          } else if (rightValue <= 21 && (rightValue > dealerValue || dealerValue > 21)) {
            payout += player.bet.amount.main * 2;
          }
        } else {
          // Handle normal hand
          const playerValue = BlackjackUtils.getCardsValue(player.bet.cards);

          if (this.table.game.dealerCards.length === 2 && dealerValue === 21) {
            if (player.bet.cards.length === 2 && playerValue === 21) {
              payout = player.bet.amount.main; // Push
            } else if (player.bet.actions.includes("insurance")) {
              payout = Math.floor(player.bet.amount.main * 1.5);
            }
          } else {
            if (player.bet.cards.length === 2 && playerValue === 21) {
              payout = Math.floor(player.bet.amount.main * 2.5); // Blackjack
            } else if (playerValue <= 21 && playerValue === dealerValue) {
              payout = player.bet.amount.main; // Push
            } else if (playerValue <= 21 && (playerValue > dealerValue || dealerValue > 21)) {
              payout = player.bet.amount.main * 2; // Win
            }
          }
        }

        // Calculate side bets
        let cardsPlayer: Card[];
        if (player.bet.actions.includes("split") && player.bet.cardsLeft && player.bet.cardsRight) {
          cardsPlayer = [player.bet.cardsLeft[0]!, player.bet.cardsRight[0]!];
        } else {
          cardsPlayer = player.bet.cards.slice(0, 2);
        }

        const sideMultipliers = BlackjackUtils.getSideBetMultipliers(
          this.table.game.dealerCards,
          cardsPlayer,
        );

        if (player.bet.amount.sideLeft > 0) {
          payout += Math.floor(player.bet.amount.sideLeft * sideMultipliers.left);
        }
        if (player.bet.amount.sideRight > 0) {
          payout += Math.floor(player.bet.amount.sideRight * sideMultipliers.right);
        }

        // Credit winnings
        if (payout > 0) {
          const walletCache = WalletCache.getInstance();
          walletCache.payout(player.user.id, payout);
        }

        // Update bet in database
        const totalBet =
          player.bet.amount.main + player.bet.amount.sideLeft + player.bet.amount.sideRight;
        await db
          .update(blackjackBets)
          .set({
            payout: payout.toString(),
            multiplier: totalBet > 0 ? Math.floor((payout / totalBet) * 100).toString() : "0",
            cards: player.bet.cards,
            cardsLeft: player.bet.cardsLeft,
            cardsRight: player.bet.cardsRight,
            actions: player.bet.actions,
          })
          .where(eq(blackjackBets.id, player.bet._id!));
      }

      this.table.game.state = "completed";
      this.table.game.updatedAt = new Date();

      // Update game in database
      await db
        .update(blackjackGames)
        .set({
          deck: this.table.game.deck,
          dealerCards: this.table.game.dealerCards,
          fair: this.table.game.fair,
          state: "completed",
        })
        .where(eq(blackjackGames.id, this.table.game.id));

      this.broadcastTable();

      // Start new game after delay
      setTimeout(async () => {
        const newGame = await this.generateGame(this.table.table, this.table.game.type);
        if (newGame) {
          this.table.game = newGame;
        }
        this.table.players = this.table.players.map((p) => ({
          ...p,
          bet: null,
        }));
        this.table.playersPos = null;
        this.startCountdown();
      }, 3000);
    } catch (err) {
      console.error("[Blackjack] Complete game error:", err);
    }
  }

  private broadcastTable(): void {
    this.sendMessage({
      type: "table",
      table: this.sanitizeTable(),
    });
  }

  private sanitizeTable(): SanitizedTableResponse {
    return {
      table: this.table.table,
      game: {
        id: this.table.game.id,
        type: this.table.game.type,
        state: this.table.game.state,
        dealerCards: this.table.game.dealerCards,
        fair: this.table.game.fair,
        updatedAt: this.table.game.updatedAt,
      },
      players: this.table.players.map((p) => ({
        seat: p.seat,
        user: p.user,
        bet: p.bet,
      })),
      playersPos: this.table.playersPos,
    };
  }

  public clearGameData(): void {
    super.clearGameData();
    if (this.insuranceInterval) {
      clearInterval(this.insuranceInterval);
      this.insuranceInterval = undefined;
    }
    if (this.runInterval) {
      clearInterval(this.runInterval);
      this.runInterval = undefined;
    }
  }
}

export const Game = Blackjack;
