import { clientEnv } from "@cashflow/core/config";
import type { HacksawGameConfig, HacksawUrlBuilderOptions } from "../types/hacksaw";

/**
 * R2 Bucket base URL for Hacksaw games
 */
// const R2_BASE_URL = "https://r2hacksaw.cashflowcasino.com/hacksaw";

/**
 * Default RGS API endpoint
 */
const DEFAULT_RGS_API = "https://rgs-demo.hacksawgaming.com/api";

/**
 * Build the full game URL for loading a Hacksaw game from R2
 *
 * @param gameConfig - The game configuration from game-numbers.json
 * @param options - URL building options
 * @returns The complete URL to load the game
 */
export function buildHacksawGameUrl(
  gameConfig: HacksawGameConfig,
  options: HacksawUrlBuilderOptions,
): string {
  const { id, version } = gameConfig;
  const { token, lobbyUrl, currency, language, channel, mode, rgsApiBase } = options;

  // Build base URL to the game's index.html
  // const baseUrl = `${R2_BASE_URL}/${id}/${version}/index.html`;

  // Use local server proxy
  // Remove trailing slash from API URL and ensure path starts with '/'
  const apiUrl = clientEnv.VITE_API_URL.replace(/\/$/, "");
  // const baseUrl = `${apiUrl}/hacksaw/${id}/${version}/index.html`;
  const baseUrl = `${apiUrl}/hacksaw/index.html`;

  // Build query parameters
  const params = new URLSearchParams();

  // Core game parameters
  params.set("language", language);
  params.set("channel", channel);
  params.set("gameid", id);
  params.set("gameName", "LeBanditHS");

  // Mode: 2 = real money, 1 = demo
  params.set("mode", mode === "real" ? "2" : "1");

  // Authentication
  params.set("token", token);

  // Lobby URL (encoded)
  params.set("lobbyurl", lobbyUrl);
  params.set("version", version);

  // Currency
  params.set("currency", currency);

  // Partner identifier
  params.set("partner", "demo");

  // RGS API endpoints
  const rgsApi = rgsApiBase || DEFAULT_RGS_API;
  params.set("env", rgsApi);
  params.set("realmoneyenv", rgsApi);

  // Always redirect flag
  params.set("alwaysredirect", "true");

  return `${baseUrl}?${params.toString()}`;
}

/**
 * Parse a game name and extract the game key for lookup
 *
 * @param gameName - The full game name (e.g., "ChaosCrewHS")
 * @returns The normalized game key
 */
export function normalizeGameName(gameName: string): string {
  // Remove any trailing 'G' for legacy games if needed
  // Most hacksaw games end with 'HS' already
  return gameName.trim();
}

/**
 * Get the display name for a game (removes HS suffix)
 *
 * @param gameName - The game key
 * @returns Human-readable game name
 */
export function getGameDisplayName(gameName: string): string {
  // Remove 'HS' suffix and add spaces before capitals
  return gameName
    .replace(/HS$/, "")
    .replace(/([A-Z])/g, " $1")
    .trim();
}
