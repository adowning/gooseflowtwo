import crypto from "crypto";

export interface Card {
  rank: string;
  suit: string;
}

export class BlackjackUtils {
  private static readonly SUITS = ["club", "spade", "heart", "diamond"];
  private static readonly RANKS = [
    "A",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10",
    "J",
    "Q",
    "K",
  ];

  static generateDeck(): Card[] {
    const deck: Card[] = [];
    for (const suit of BlackjackUtils.SUITS) {
      for (const rank of BlackjackUtils.RANKS) {
        deck.push({ rank, suit });
      }
    }
    return deck;
  }

  static shuffleDeck(deck: Card[], seed: string): Card[] {
    const shuffled = [...deck];
    let hash = crypto.createHash("sha256").update(seed).digest("hex");

    for (let i = shuffled.length - 1; i > 0; i--) {
      // Use hash to generate random number
      const hashIndex = i % hash.length;
      const randomByte = parseInt(hash.substring(hashIndex, hashIndex + 2), 16);
      const j = randomByte % (i + 1);

      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];

      // Rehash if needed
      if (i % 32 === 0) {
        hash = crypto
          .createHash("sha256")
          .update(hash + i)
          .digest("hex");
      }
    }

    return shuffled;
  }

  static getCardValue(card: Card): number {
    if (card.rank === "A") return 11;
    if (["J", "Q", "K"].includes(card.rank)) return 10;
    return parseInt(card.rank);
  }

  static getCardsValue(cards: Card[]): number {
    let value = 0;
    let aces = 0;

    for (const card of cards) {
      if (card.rank === "A") {
        aces++;
        value += 11;
      } else if (["J", "Q", "K"].includes(card.rank)) {
        value += 10;
      } else {
        value += parseInt(card.rank);
      }
    }

    // Adjust for aces
    while (value > 21 && aces > 0) {
      value -= 10;
      aces--;
    }

    return value;
  }

  static isSoftSeventeen(cards: Card[]): boolean {
    let value = 0;
    let aces = 0;

    for (const card of cards) {
      if (card.rank === "A") {
        aces++;
        value += 11;
      } else if (["J", "Q", "K"].includes(card.rank)) {
        value += 10;
      } else {
        value += parseInt(card.rank);
      }
    }

    // Soft 17 means value is 17 with an ace counted as 11
    return value === 17 && aces > 0;
  }

  static getSideBetMultipliers(
    dealerCards: Card[],
    playerCards: Card[],
  ): { left: number; right: number } {
    const left = BlackjackUtils.getPerfectPairMultiplier(playerCards);
    const right = BlackjackUtils.get21x3Multiplier(dealerCards, playerCards);
    return { left, right };
  }

  private static getPerfectPairMultiplier(cards: Card[]): number {
    if (cards.length < 2) return 0;

    const card1 = cards[0]!;
    const card2 = cards[1]!;

    // Perfect pair (same rank and suit)
    if (card1.rank === card2.rank && card1.suit === card2.suit) {
      return 25;
    }

    // Colored pair (same rank, same color)
    if (card1.rank === card2.rank && BlackjackUtils.isSameColor(card1.suit, card2.suit)) {
      return 12;
    }

    // Mixed pair (same rank, different color)
    if (card1.rank === card2.rank) {
      return 6;
    }

    return 0;
  }

  private static get21x3Multiplier(dealerCards: Card[], playerCards: Card[]): number {
    if (dealerCards.length < 1 || playerCards.length < 2) return 0;

    const cards: Card[] = [dealerCards[0]!, playerCards[0]!, playerCards[1]!];

    // Suited trips (three of a kind, same suit)
    if (BlackjackUtils.isThreeOfAKind(cards) && BlackjackUtils.isSameSuit(cards)) {
      return 100;
    }

    // Straight flush (straight, same suit)
    if (BlackjackUtils.isStraight(cards) && BlackjackUtils.isSameSuit(cards)) {
      return 40;
    }

    // Three of a kind
    if (BlackjackUtils.isThreeOfAKind(cards)) {
      return 30;
    }

    // Straight
    if (BlackjackUtils.isStraight(cards)) {
      return 10;
    }

    // Flush (same suit)
    if (BlackjackUtils.isSameSuit(cards)) {
      return 5;
    }

    return 0;
  }

  private static isSameColor(suit1: string, suit2: string): boolean {
    const redSuits = ["heart", "diamond"];
    const blackSuits = ["club", "spade"];

    return (
      (redSuits.includes(suit1) && redSuits.includes(suit2)) ||
      (blackSuits.includes(suit1) && blackSuits.includes(suit2))
    );
  }

  private static isSameSuit(cards: Card[]): boolean {
    if (cards.length === 0) return false;
    return cards.every((c) => c.suit === cards[0]!.suit);
  }

  private static isThreeOfAKind(cards: Card[]): boolean {
    if (cards.length === 0) return false;
    return cards.every((c) => c.rank === cards[0]!.rank);
  }

  private static isStraight(cards: Card[]): boolean {
    if (cards.length < 3) return false;
    const values = cards.map((c) => BlackjackUtils.getCardValue(c)).sort((a, b) => a - b);

    // Check for normal straight
    if (values[2]! - values[1]! === 1 && values[1]! - values[0]! === 1) {
      return true;
    }

    // Check for A-2-3 straight (A as 1)
    const ranks = cards.map((c) => c.rank).sort();
    if (ranks.includes("A") && ranks.includes("2") && ranks.includes("3")) {
      return true;
    }

    return false;
  }

  static generateServerSeed(): string {
    return crypto.randomBytes(32).toString("hex");
  }

  static generatePublicSeed(): string {
    return crypto.randomBytes(16).toString("hex");
  }
}
