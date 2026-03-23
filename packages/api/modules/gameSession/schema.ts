export interface UnifiedAuthRequest {
  token: string;
  userId: string | null;
  gameId: string;
  channel: string | null;
  mode: string | null;
  jurisdiction: string | null;
  currency: string | null;
  gameVersion: string | null;
  languageCode: string | null;
  partner: string | null;
  seq: number | null;
  userAgent: string | null;
  partnerId: string | null;
  clientId: string | null;
  clientVersion: string | null;
  immediatePayouts: boolean | null;
  provider: string;
  branding?: string;
}

// ============================================================
// Red Tiger Types
// ============================================================

// ============================================================
// Universal Provider Types
// ============================================================
