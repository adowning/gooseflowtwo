/**
 * ai/packages/api/modules/arcade/services/RTPEngine.ts
 */

// Extended configuration for complex game objects
export interface FishConfig {
  id: string;
  multiplier: number; // Max payout multiplier
  hitClass: "INSTANT" | "HP" | "BOSS";
  baseHp?: number; // For HP/BOSS types
  captureRate?: number; // 0.0 to 1.0, overrides multiplier math if set
}

export interface RtpConfig {
  targetRtp: number; // 0.0 to 1.0 (e.g. 0.96)
  volatility: "LOW" | "MEDIUM" | "HIGH";
}

export interface BankState {
  currentBalance: number;
}

export interface HitRequest {
  bet: number;
  fishConfig: FishConfig;
  rtpConfig: RtpConfig;
  bankState: BankState;
}

export interface HitResult {
  killed: boolean;
  winAmount: number;
  damageDealt: number;
  isCritical: boolean;
  remainingHp?: number;
}

/**
 * RTPEngine (v2 - Dynamic Volatility)
 * * Logic:
 * 1. Calculates Bank Pressure (If bank is low, RTP tightens).
 * 2. Handles "HP" mechanics for bosses (accumulates damage).
 * 3. Handles "Instant" mechanics for small fish (probability check).
 */
export class RTPEngine {
  private static operatorRtpCache: Map<string, number> = new Map();

  /**
   * Helper for Legacy Arcade Handlers
   */
  public static async resolveHitLegacy(
    bet: number,
    multiplier: number,
    operatorId: string,
    bankBalance: number,
  ): Promise<{ success: boolean; winAmount: number }> {
    // Default to 85% RTP if not configured
    const targetRtp = RTPEngine.operatorRtpCache.get(operatorId) || 0.85;

    const result = RTPEngine.resolveHit({
      bet,
      fishConfig: {
        id: "legacy",
        multiplier,
        hitClass: "INSTANT",
      },
      rtpConfig: {
        targetRtp,
        volatility: "MEDIUM",
      },
      bankState: { currentBalance: bankBalance },
    });

    return {
      success: result.killed,
      winAmount: result.winAmount,
    };
  }

  public static resolveHit(request: HitRequest): HitResult {
    const { bet, fishConfig, rtpConfig, bankState } = request;
    const potentialWin = bet * fishConfig.multiplier;

    // 1. BANK PRESSURE CHECK
    // If the bank cannot afford the win, deny it immediately.
    // In a real system, we might check if bank < potentialWin * safetyMargin
    if (bankState.currentBalance < potentialWin) {
      console.warn(
        `[RTPEngine] Bank Protection: Denying win of ${potentialWin}. Bank: ${bankState.currentBalance}`,
      );
      return RTPEngine.createMiss(fishConfig);
    } else {
      console.log(
        `[RTPEngine] Bank Protection: Allowing win of ${potentialWin}. Bank: ${bankState.currentBalance}`,
      );
    }

    // 2. CALCULATE PROBABILITY
    // Basic Formula: P = RTP / Multiplier
    let probability = rtpConfig.targetRtp / fishConfig.multiplier;

    // Adjust for Volatility
    // HIGH volatility = lower hit rate, but maybe we assume the multiplier provided is the max win
    // For simple arcade fish, volatility is usually inherent in the fish's multiplier.

    // Cap probability
    if (probability > 1) probability = 1;
    if (probability < 0) probability = 0;

    // 3. RESOLVE BASED ON CLASS
    if (fishConfig.hitClass === "HP" || fishConfig.hitClass === "BOSS") {
      return RTPEngine.resolveHpDamage(bet, probability, fishConfig);
    } else {
      return RTPEngine.resolveInstantKill(bet, probability, potentialWin, fishConfig);
    }
  }

  /**
   * Logic for small fish that die in one hit.
   */
  private static resolveInstantKill(
    _bet: number,
    probability: number,
    winAmount: number,
    fishConfig: FishConfig,
  ): HitResult {
    const rng = Math.random();
    const killed = rng < probability;

    return {
      killed,
      winAmount: killed ? winAmount : 0,
      damageDealt: killed ? fishConfig.baseHp || 100 : 0,
      isCritical: false,
    };
  }

  /**
   * Logic for Bosses/HP bars.
   * Instead of dying immediately, they take damage proportional to the bet and RNG.
   */
  private static resolveHpDamage(
    bet: number,
    probability: number,
    fishConfig: FishConfig,
  ): HitResult {
    // In many arcade implementations, damage is deterministic regarding value,
    // but the "Critical" (kill shot) is probabilistic.

    // Simulating a "Damage" value
    // A standard shot might deal 10 damage.
    // If the fish has 1000 HP, it takes 100 shots ($100 bet total).
    // If RTP is 96%, we want the return to be around $96.

    // For this simplified engine, we will stick to instant mechanics presented as HP damage
    // OR allow the client to handle the visual HP bar while the server decides the kill.
    // Most server-authoritative fish games decide the kill server-side and just send "dead".

    // However, if we want to return damage values:
    const isKill = Math.random() < probability;

    if (isKill) {
      return {
        killed: true,
        winAmount: bet * fishConfig.multiplier,
        damageDealt: fishConfig.baseHp || 1000,
        isCritical: true,
        remainingHp: 0,
      };
    }

    // Chip damage (visual only, no money won yet)
    const damage = 10 + Math.floor(Math.random() * 5);
    return {
      killed: false,
      winAmount: 0,
      damageDealt: damage,
      isCritical: false,
      remainingHp: (fishConfig.baseHp || 1000) - damage, // Pseudo value
    };
  }

  private static createMiss(_fishConfig: FishConfig): HitResult {
    return {
      killed: false,
      winAmount: 0,
      damageDealt: 1,
      isCritical: false,
    };
  }

  public static setOperatorRTP(operatorId: string, rtp: number): void {
    // Normalize (96 -> 0.96)
    const normalized = rtp > 1 ? rtp / 100 : rtp;
    RTPEngine.operatorRtpCache.set(operatorId, normalized);
  }
}
