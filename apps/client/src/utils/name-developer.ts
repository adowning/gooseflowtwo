/**
 * Extracts the developer name from a game name by checking the ending characters.
 *
 * @param gameName The full name of the game
 * @returns The developer name or null if no match is found
 */
export function getDeveloperFromName(gameName: string): string | null {
  if (!gameName) {
    return null;
  }

  const normalized = gameName.trim().toUpperCase();

  // Check 3-letter codes
  if (normalized.endsWith("NLC")) return "nolimit";
  if (normalized.endsWith("NET")) return "netent";
  if (normalized.endsWith("RTG")) return "redtiger";

  // Check 2-letter codes
  if (normalized.endsWith("NG")) return "netgame";
  if (normalized.endsWith("HS")) return "hacksaw";
  if (normalized.endsWith("RG")) return "relax";
  if (normalized.endsWith("PG")) return "pragmatic";
  if (normalized.endsWith("KA")) return "kickass";

  return null;
}
