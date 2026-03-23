/**
 * Shared type definitions for arcade game handlers
 * Centralizes FishPay and FishDamage interfaces to eliminate duplication
 * across multiple game handler files.
 */

/**
 * Fish payout structure for games using simple numeric multipliers
 * Used by: AirCombatKA, SpaceCatKA
 */
export interface FishPay {
  [key: string]: number;
}

/**
 * Fish payout structure for games using array-based payouts
 * Used by: KingOctopusKA
 */
export interface FishPayArray {
  [key: string]: number[];
}

/**
 * Fish payout structure for games using tuple-based payouts [min, max]
 * Used by: FuFarmSW
 */
export interface FishPayTuple {
  [fishType: string]: [number, number];
}

/**
 * Fish damage structure for games using array-based damage values
 * Used by: KingOctopusKA
 */
export interface FishDamage {
  [key: string]: number[];
}

/**
 * Fish damage structure for games using tuple-based damage values [min, max]
 * Used by: FuFarmSW
 */
export interface FishDamageTuple {
  [fishType: string]: [number, number];
}

/**
 * Scene fish tracking interface for active fish in game scenes
 * Used by: FuFarmSW
 */
export interface SceneFish {
  [fishKey: string]: {
    curFishUID: number;
    fishId: number;
    fishHealth: number;
    fishPay: number;
    fishTime: number;
  };
}
