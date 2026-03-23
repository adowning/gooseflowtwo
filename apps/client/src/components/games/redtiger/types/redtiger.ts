export interface RedtigerGameLoaderProps {
  gameName: string;
  token: string;
  lobbyUrl?: string;
  currency?: string;
  language?: string;
  channel?: "desktop" | "mobile";
  mode?: "real" | "demo";
  rgsApiBase?: string;
}
export interface NolimitGameLaunchOptions {
  gameName: string;
  user: {
    id: string | number;
  };
}

export interface RtgGameLaunchOptions {
  gameName: string;
  lang?: string;
  currency?: string;
  mode?: "real" | "demo";
  rgsApiBase?: string;
  gameCdnBase?: string;
  operator?: string;
  provider?: string;
  depositUrl?: string;
  lobbyUrl?: string;
}
