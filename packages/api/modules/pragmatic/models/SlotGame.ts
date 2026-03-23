// Gate of Olympus Game Configuration
export const GAME_CONFIG = {
  // Reel sets (simplified)
  reelSets: [
    // reel_set0
    "3,1,10,11,9,7,5,11,11,11,4,10,10,10,8,6,8,8,8,1,8,5,4,8,5,1,10,1,8,4,10,1,8~11,11,11,5,7,8,4,1,10,10,10,10,11,9,3,9,9,9,6,4,10,4,9,4,10,4,10,4,6,1,9,3,9,9,9,6,9,3,10,1,10,1,3,8,10,3,10,1,9,6,3,6~5,5,5,5,1,4,8,6,8,8,8,3,7,7,7,9,7,11,10,7,8,6,7,4,6,8,11,10,4,11,7,8,6,4,11,8,7,11,10,8,4,9,6,7,8,11,7,4,9,11,8,6,8,11,7,8~4,9,7,10,10,10,6,3,3,3,10,8,7,7,7,1,11,3,5,6,6,6,10,7,11,10,5,6,10,7,10,1,7,6,3,6,1,3,1,7,10~7,8,5,10,3,9,11,8,8,8,4,9,9,9,6,1,4,4,4,7,7,7,11,11,11,8,11,9,3,1,8,3,9,6,8,6,9,6,9,11,9,11,8,6,4,9,8,9,1,8,9,8,9,4,1,11,9,8,1,6,8,9,8~6,6,6,6,9,9,9,11,5,8,3,10,10,10,7,4,10,11,11,11,9,1,4,4,4,8,10,9,11,4,8,11,4,10,11,9,5,8,4,8,4,10,9,4,9,5,9,11,7,11,9",
    // reel_set1
    "6,5,8,3,11,1,7,10,4,9,5,10,4,9,10,9,7,10,5,9,5,10,7,10,4,10,7,4,5,9,5,10~5,1,6,7,8,10,9,3,4,11,8,9,4,7,9,4,6,8,11,3,6,10,3,9,8,10,8,11,6,9,1,7,6,7,11,6,11,4,11,7,11,9,6,4,8,3,11,1,9,7,10,11,4,11,3,4,9,11,9,8~10,1,8,11,9,5,6,4,3,7,8,11,6,11,4,11,6,7,5,8,7,11,3~10,4,5,8,8,8,1,8,3,7,11,9,6,9,3,8,4,7,8,3,8,3,9,1,9,7,8,9,8,11,9,1,9,7,8,11,3,7,8,1,7,8~3,9,8,6,5,10,11,1,4,7,4,5,4,1,4,8,5,4,5,7,5,9,11,10,5,10,6,10,4,10,7,5,10,6,7,9,10,5,10,7,1,11,5,10,9,4,8,10,1,4,5,4,10~9,9,9,9,3,1,8,4,10,7,5,11,6,3,8,3,4,3,5,8,3,11,3,5,3,11,3,11,3,1,3,5,3,7,4,5,3,5,8,11",
    // reel_set2 (bonus)
    "4,5,7,11,11,11,6,9,10,10,10,3,8,8,8,8,10,11,12,10,8,6,11,6,11,6,10,11~6,9,9,9,12,10,11,11,11,4,9,7,5,4,4,4,8,11,3,10,10,10,3,8,7,11,9,11,3,11,4,8,3,4,9,12,8,11,9,11,9,12,11,10,3,9,12,9,8,10,4,11,9,12,7,9,7,8,11,4~8,8,8,7,5,5,5,5,7,7,7,12,4,11,3,6,9,8,10,7,5,10,5,12,7,10,7,3,10,7,5,7,11,10,6,5,10,5,7,12,10,12,11,10,3,5,10,5,11,5,7,10,5,11,5,7,12,3,7,3,7,10~12,6,6,6,8,6,10,11,7,7,7,7,9,3,3,3,3,4,5,10,10,10,6,10,3,10~12,10,8,9,11,11,11,11,5,6,7,9,9,9,3,4,8,8,8,7,7,7,4,4,4,9,11,9,7,9,7,6~4,4,4,4,8,11,11,11,12,7,10,10,10,9,5,3,10,6,11,6,6,6,9,9,9,7,5,6,10,6,5,9,10,12,6,3,7,10,11,10,7,9,12,6",
  ],

  // Paytable (symbol -> win for 3,4,5 of a kind)
  paytable: {
    1: [0, 0, 0, 0, 0, 0], // Symbol 1
    2: [0, 0, 0, 0, 0, 0], // Symbol 2
    3: [0, 0, 0, 0, 0, 0], // Symbol 3
    4: [0, 0, 0, 0, 0, 0], // Symbol 4
    5: [0, 0, 0, 0, 0, 0], // Symbol 5
    6: [0, 0, 0, 0, 0, 0], // Symbol 6
    7: [0, 0, 0, 0, 0, 0], // Symbol 7
    8: [100, 100, 100, 100, 500, 500], // Symbol 8 - low
    9: [200, 200, 200, 200, 1000, 1000], // Symbol 9
    10: [300, 300, 300, 300, 1500, 1500], // Symbol 10
    11: [500, 500, 500, 500, 2500, 2500], // Symbol 11 (highest regular)
  },

  // Scatter wins (symbol 12)
  scatterWin: [0, 0, 0, 0, 0, 2000],

  // Bet options
  betOptions: [
    0.01, 0.02, 0.03, 0.04, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1.0, 2.0, 3.0, 4.0, 5.0,
  ],

  // Lines
  lines: 20,

  // Free spin settings
  scatterSymbol: 12,
  freeSpinTrigger: [0, 0, 0, 4, 5, 6], // Number of scatters -> free spins
  freeSpinMultiplier: [0, 0, 0, 3, 5, 8], // Multiplier for free spins

  // RTP
  rtp: 96.5,
};

// Parse query string to object
export function parseQueryString(queryString: string): Record<string, string> {
  const params: Record<string, string> = {};
  const pairs = queryString.split("&");
  for (const pair of pairs) {
    const [key, value] = pair.split("=");
    if (key) {
      params[key] = value || "";
    }
  }
  return params;
}

// Generate random reel result
export function generateReelResult(reelSetIndex: number = 0): number[] {
  const reelSet = GAME_CONFIG.reelSets[reelSetIndex] || GAME_CONFIG.reelSets[0] || "";
  const reels = reelSet.split("~");

  const result: number[] = [];
  for (const reel of reels) {
    const symbols = reel.split(",").map((s) => parseInt(s));
    const randomIndex = Math.floor(Math.random() * symbols.length);
    const symbolNum = symbols[randomIndex];
    if (symbolNum !== undefined) {
      result.push(symbolNum);
    }
  }

  return result;
}

// Check for wins on paylines
export function checkWins(
  reels: number[][],
  bet: number,
  _lines: number,
): {
  totalWin: number;
  wins: Array<{ line: number; symbol: number; count: number; win: number }>;
} {
  let totalWin = 0;
  const wins: Array<{
    line: number;
    symbol: number;
    count: number;
    win: number;
  }> = [];

  // Simplified: check each position for matching symbols
  // In a full implementation, you'd check actual paylines

  // Count symbols in each column
  const symbolCounts: Record<number, number> = {};
  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 3; row++) {
      const colData = reels[col];
      if (colData) {
        const symbol = colData[row];
        if (symbol !== undefined) {
          symbolCounts[symbol] = (symbolCounts[symbol] || 0) + 1;
        }
      }
    }
  }

  // Check for wins (simplified - any 3+ matching symbols)
  for (const [symbol, count] of Object.entries(symbolCounts)) {
    if (count >= 3) {
      const symbolNum = parseInt(symbol);
      const paytable = (GAME_CONFIG.paytable as Record<number, number[]>)[symbolNum] || [
        0, 0, 0, 0, 0, 0,
      ];
      const winIndex = Math.min(count, 5) - 1;
      const win = paytable[winIndex] || 0;

      if (win > 0) {
        totalWin += win * bet;
        wins.push({ line: 0, symbol: symbolNum, count, win: win * bet });
      }
    }
  }

  return { totalWin, wins };
}

// Check for scatter wins (free spins)
export function checkScatters(reels: number[][]): {
  scatterCount: number;
  freeSpins: number;
  multiplier: number;
} {
  let scatterCount = 0;

  for (let col = 0; col < 5; col++) {
    for (let row = 0; row < 3; row++) {
      const colData = reels[col];
      if (colData && colData[row] === GAME_CONFIG.scatterSymbol) {
        scatterCount++;
      }
    }
  }

  const freeSpins = GAME_CONFIG.freeSpinTrigger[Math.min(scatterCount, 5)] || 0;
  const multiplier = GAME_CONFIG.freeSpinMultiplier[Math.min(scatterCount, 5)] || 0;

  return { scatterCount, freeSpins, multiplier };
}
