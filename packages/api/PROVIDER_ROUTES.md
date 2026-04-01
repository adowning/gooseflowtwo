# Provider Routes Documentation

This document shows each provider's routes grouped by provider, with brief explanations.

---

## Providers Overview

The [`providerRouter`](packages/api/modules/providers/providers.router.ts:12) aggregates all game provider routers.

---

## NetGame Provider

**Type:** WebSocket-based fish game provider
**Handler:** [`netgameHandler`](packages/api/modules/providers/netgame/netgame.handler.ts:42)
**WebSocket Path:** `/ws/netgame:{gameName}?token={token}`

### HTTP Entry Point

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/netgame/enter` | Creates a game session and returns the game URL with WebSocket endpoint |

### WebSocket Message Types

**Client → Server → Backend (Proxied):**

| Message Type | Description |
|--------------|-------------|
| `APIVersionRequest` | Protocol version handshake - validates client/server compatibility |
| `CheckBrokenGameRequest` | Session recovery - checks for interrupted games to restore |
| `AuthRequest` | User authentication with gameId and accessCode |
| `BalanceRequest` | Balance inquiry - requests current wallet balance |
| `SyncTime` | Time synchronization between client and server |
| `FishGameJoinTable` | Join a game table/room with board_id and seat selection |
| `FishGameFire` | Fire a bullet (includes bet amount, angle, target fish) |
| `FishGameHit` | Capture confirmation - hit targets with bullet_id and fish serials |
| `FishGamePing` | Keepalive/heartbeat ping |
| `FishGameDropFromTable` | Leave current game table |
| `FishGameStartBonus` | Trigger bonus round |
| `FishGameRequestTableList` | Get list of available game tables |
| `FishGameBonusQuantities` | Query bonus game configuration |

**Backend → Server → Client (Proxied with Balance Modification):**

| Message Type | Description |
|--------------|-------------|
| `APIVersionResponse` | Protocol version response with router info |
| `CheckBrokenGameResponse` | Session recovery response with restoredGameId |
| `AuthResponse` | Auth result with accountData (balance, bet levels, coin values) |
| `BalanceResponse` | Balance response with updated credit balance |
| `SyncTime` | Server time for synchronization |
| `FishGameRequestTableListResponse` | List of available boards/seats |
| `FishGameJoinTable` | Table state including players_info, fishes, routes |
| `FishGameFire` | Fire confirmation |
| `FishGameHit` | Capture result with winAmount and updated balance |
| `FishGamePing` / `PingResponse` | Keepalive response |
| `FishGameSpawnFish` | New fish appearing on the table |
| `FishGameRemoveFish` | Fish removed from table |
| `FishGameBonusQuantities` | Bonus game configuration |
| `FishGameStartBonus` | Bonus round started |
| `FishGameCollectWin` | Bonus winnings collected |
| `FishGameStartTimeLine` | Timeline event started |
| `FishGamePlayerInfo` | Player state update |

---

## NoLimit Provider

**Type:** WebSocket-based slot game provider
**Handler:** [`nolimitService`](packages/api/modules/providers/nolimit/nolimit.handler.ts:61)
**WebSocket Path:** `/ws/nolimit:{gameName}?token={token}&data={sessionKey}`

### HTTP Entry Point

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/nolimit/enter` | Creates a game session and returns game URL with WebSocket endpoint and API URL |

### WebSocket Message Types

**Client → Server (RC4 Encrypted + LZW Compressed):**

| Message Type | Description |
|--------------|-------------|
| `init` | Initialize game session - sends session handshake with key/url |
| `balance` | Balance request - queries current wallet balance |
| `{type: "spin", content: {bet}}` | Place bet and spin the reels |

**Server → Client (LZW Compressed):**

| Message Type | Description |
|--------------|-------------|
| `init` (response) | Game initialization with gameConfig, currency, betLevels, features |
| `balance` (response) | Balance refresh with current TOTAL_BALANCE |
| `{game: NolimitGame, balance, features}` | Spin result with reels state, accumulated wins, free spins |
| `{refresh: true, balance}` | Balance refresh notification |

**NolimitGame fields include:** reels, evaluatedArea, betWayWins, totalSpinWinnings, accumulatedRoundWin, playedBetValue, mode, nextMode, freespinsTriggeredThisSpin, freespinsPlayed, freespinsLeft, multiplier, coinValues, scatterCount, etc.

---

## KickAss Provider

**Type:** WebSocket-based arcade/fish game provider
**Handler:** [`kickassWsController`](packages/api/modules/providers/kickass/kickass.handler.ts:58) via [`KAPlayer`](packages/api/modules/arcade/services/players/KAPlayer.ts)
**WebSocket Path:** `/ws/{gameName}?token={token}` (games ending in `KA`)

### HTTP Entry Point

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/kickass/enter` | Creates a game session and returns the game URL |

### WebSocket Message Protocol

KickAss uses a binary packet protocol with JSON messages. Messages are handled by [`KAPlayer`](packages/api/modules/arcade/services/players/KAPlayer.ts) which normalizes them to arcade engine types.

**JSON Message Actions (Client → Server):**

| Action | Description |
|--------|-------------|
| `connector.accountHandler.twLogin` | User authentication with accessCode and gameId |
| `connector.accountHandler.onPingBalance` | Balance ping/heartbeat |
| `playerControl.tableHandler.searchTableAndJoin` | Join table with board_id and seat |
| `playerControl.tableHandler.leaveTable` | Leave current table |
| `fishHunter.areaHandler.onFire` | Fire bullet with bet, angle, target_serial |
| `playerControl.areaHandler.onCollider` | Hit detection with targets and bullet_id |
| `fishHunter.areaHandler.onUpdateCannon` | Update cannon configuration |
| `areaFishControl.fishHandler.fetchFishInfo` | Request fish information |
| `heart` | Heartbeat/ping with client_time |

**Normalized Arcade Engine Types:**

| Type | Description |
|------|-------------|
| `auth` | Authentication - userId, gameId |
| `balance` | Balance inquiry |
| `ping` | Keepalive - clientTime |
| `join` | Join room - roomType, pos (seat) |
| `leave` | Leave room |
| `fire` | Fire bullet - bulletId, bet, angle, lockFishId |
| `hit` | Capture result - bulletId, fishSerials[] |

---

## Hacksaw Gaming Provider

**Router:** [`hacksawRouter`](packages/api/modules/providers/hacksaw/hacksaw.router.ts:52)

### Routes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/hacksaw/enter` | Creates a game session and returns the game URL |
| `POST` | `/hacksaw/play/authenticate` | Authenticates user with Hacksaw API and retrieves bet levels |
| `POST` | `/hacksaw/play/keepAlive` | Keeps the game session alive |
| `POST` | `/hacksaw/play/gameError` | Handles game errors from Hacksaw client |
| `POST` | `/hacksaw/play/bet` | Processes bet/spin requests |
| `POST` | `/hacksaw/play/gameInfo` | **(Public)** Fetches game metadata from Hacksaw API |
| `POST` | `/hacksaw/play/gameLaunch` | **(Public)** Launches a Hacksaw game session |

---

## RedTiger Provider

**Router:** [`redtigerRouter`](packages/api/modules/providers/redtiger/redtiger.router.ts:22)

### Routes

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/redtiger/enter` | Creates a game session and returns the game URL |
| `POST` | `/redtiger/platform/game/settings` | Authenticates user and fetches game settings |
| `POST` | `/redtiger/platform/game/spin` | Processes bet/spin requests |

---

## Authentication

Most routes use the `authed` middleware which requires:
- Valid authentication token
- Active user session
- Active wallet ID
- Active operator ID

Public routes (no auth required):
- `POST /hacksaw/play/gameInfo`
- `POST /hacksaw/play/gameLaunch`

---

## Route Naming Convention

- **`/enter`** - Entry point to start a game session, returns game URL
- **`/play/*`** - Gameplay operations (authenticate, bet, keepAlive, etc.)
- **`/platform/*`** - RedTiger platform API endpoints
- **WebSocket `/ws/*`** - Real-time game communication
