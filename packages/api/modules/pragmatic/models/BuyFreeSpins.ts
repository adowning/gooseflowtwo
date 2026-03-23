export class BuyFreeSpins {
  /**
   * Ensures the slot area has the required number of scatter symbols
   * @param slotArea - The current slot area array (modified by reference)
   * @param gameSettings - Game settings containing scatter configuration
   */
  public static getFreeSpin(slotArea: number[], gameSettings: Record<string, string>): void {
    // Extract scatter symbol from game settings
    const scatterTmp: string[] = (gameSettings.scatters || "").split("~");
    const scatterStr = scatterTmp[0];
    const scatter: number = scatterStr ? parseInt(scatterStr, 10) : 0;

    // Find current positions of scatter symbols
    const scatterPositions: number[] = [];
    for (let i = 0; i < slotArea.length; i++) {
      if (slotArea[i] === scatter) {
        scatterPositions.push(i);
      }
    }

    // Parse needed fs count
    const neededFS = parseInt(gameSettings.settings_needfs || "0", 10);

    // If we need more scatters than currently present
    if (scatterPositions.length < neededFS) {
      let randKeys: number[];

      do {
        // Generate random positions for additional scatters
        const neededCount: number = neededFS - scatterPositions.length;
        randKeys = BuyFreeSpins.getRandomKeys(slotArea, neededCount);

        // Check if there are any overlapping positions
        const hasOverlap: boolean = scatterPositions.some((pos) => randKeys.includes(pos));

        if (!hasOverlap) {
          break; // No overlap, we can proceed
        }
      } while (true); // eslint-disable-line no-constant-condition

      // Place scatter symbols at the random positions
      for (const randKey of randKeys) {
        slotArea[randKey] = scatter;
      }
    }
  }

  /**
   * Helper method to get random unique indices from an array
   * @param array - The array to get indices from
   * @param count - Number of random indices to return
   * @returns Array of random unique indices
   */
  private static getRandomKeys(array: unknown[], count: number): number[] {
    const keys: number[] = [];
    const indices: number[] = [];

    // Get all possible indices
    for (let i = 0; i < array.length; i++) {
      indices.push(i);
    }

    // Shuffle the indices array
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tempI = indices[i];
      const tempJ = indices[j];
      if (tempI !== undefined && tempJ !== undefined) {
        indices[i] = tempJ;
        indices[j] = tempI;
      }
    }

    // Take the first 'count' indices
    for (let i = 0; i < count && i < indices.length; i++) {
      const idx = indices[i];
      if (idx !== undefined) {
        keys.push(idx);
      }
    }

    return keys;
  }
}
