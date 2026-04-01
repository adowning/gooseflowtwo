# Top 20 Largest Files in `packages/api`

> Generated: 2026-04-01

This document lists the top 20 largest files in the `packages/api` directory by character count.

| Rank | File | Size (chars) | Description |
|------|------|--------------|-------------|
| 1 | [`utils/ngdata.json`](packages/api/utils/ngdata.json) | 86,156 | NetGame test data JSON |
| 2 | [`modules/operators/operator.service.ts`](packages/api/modules/operators/operator.service.ts) | 30,925 | Operator service |
| 3 | [`modules/admin/dashboard.service.ts`](packages/api/modules/admin/dashboard.service.ts) | 30,099 | Dashboard service |
| 4 | [`modules/arcade/handlers/Blackjack.ts`](packages/api/modules/arcade/handlers/Blackjack.ts) | 27,922 | Blackjack game handler |
| 5 | [`modules/arcade/handlers/SpaceCatKA.ts`](packages/api/modules/arcade/handlers/SpaceCatKA.ts) | 27,788 | SpaceCat arcade game handler |
| 6 | [`modules/arcade/handlers/LuckyFishingCQ9.ts`](packages/api/modules/arcade/handlers/LuckyFishingCQ9.ts) | 25,394 | Lucky Fishing CQ9 handler |
| 7 | [`modules/providers/nolimit/nolimit.handler.ts`](packages/api/modules/providers/nolimit/nolimit.handler.ts) | 22,613 | Nolimit provider handler |
| 8 | [`modules/arcade/handlers/FlyJetSW.ts`](packages/api/modules/arcade/handlers/FlyJetSW.ts) | 22,503 | FlyJet Skywind handler |
| 9 | [`modules/affiliates/affiliate.service.ts`](packages/api/modules/affiliates/affiliate.service.ts) | 23,428 | Affiliate service |
| 10 | [`modules/providers/netgame/netgame.handler.ts`](packages/api/modules/providers/netgame/netgame.handler.ts) | 20,720 | NetGame provider handler |
| 11 | [`modules/arcade/handlers/KingOctopusKA.ts`](packages/api/modules/arcade/handlers/KingOctopusKA.ts) | 18,592 | KingOctopus arcade handler |
| 12 | [`modules/users/users.service.ts`](packages/api/modules/users/users.service.ts) | 17,363 | Users service |
| 13 | [`modules/vip/daily-login.service.ts`](packages/api/modules/vip/daily-login.service.ts) | 14,843 | Daily login service |
| 14 | [`modules/gameSession/gameSession.service.ts`](packages/api/modules/gameSession/gameSession.service.ts) | 14,711 | Game session service |
| 15 | [`modules/wallet/wallet.service.ts`](packages/api/modules/wallet/wallet.service.ts) | 14,564 | Wallet service |
| 16 | [`modules/chat/chat.service.ts`](packages/api/modules/chat/chat.service.ts) | 13,834 | Chat service |
| 17 | [`modules/affiliates/affiliates.ts`](packages/api/modules/affiliates/affiliates.ts) | 11,196 | Affiliates router |
| 18 | [`modules/pragmatic/models/LogAndServer.ts`](packages/api/modules/pragmatic/models/LogAndServer.ts) | 11,004 | Pragmatic logging model |
| 19 | [`modules/games/games.ts`](packages/api/modules/games/games.ts) | 10,979 | Games router |
| 20 | [`modules/arcade/services/WalletCache.ts`](packages/api/modules/arcade/services/WalletCache.ts) | 10,893 | Wallet cache service |

## Key Observations

### File Type Distribution

- **JSON data file**: 1 file (`ngdata.json`)
- **TypeScript service files**: 19 files

### Directory Distribution

| Directory | Count | Files |
|-----------|-------|-------|
| `modules/arcade/handlers/` | 5 | Blackjack, SpaceCatKA, LuckyFishingCQ9, FlyJetSW, KingOctopusKA |
| `modules/providers/` | 2 | nolimit.handler, netgame.handler |
| `modules/` (root level) | 4 | operator.service, dashboard.service, affiliate.service, users.service |
| `modules/vip/` | 1 | daily-login.service |
| `modules/gameSession/` | 1 | gameSession.service |
| `modules/wallet/` | 1 | wallet.service |
| `modules/chat/` | 1 | chat.service |
| `modules/affiliates/` | 1 | affiliates.ts |
| `modules/pragmatic/models/` | 1 | LogAndServer.ts |
| `modules/games/` | 1 | games.ts |
| `modules/arcade/services/` | 1 | WalletCache.ts |
| `utils/` | 1 | ngdata.json |

### Categories

1. **Arcade Game Handlers** (5 files) - Complex game logic for fish/arcade games
2. **Provider Integrations** (2 files) - Nolimit and NetGame WebSocket protocol handlers
3. **Core Business Services** (8 files) - Dashboard, operators, affiliates, users, wallet, etc.
4. **VIP & Loyalty** (1 file) - Daily login service
5. **Data Files** (1 file) - Test data JSON

## Potential Refactoring Candidates

The largest TypeScript files (>20K chars) may be candidates for:

1. **Split by concern** - Separate game logic from data transformation
2. **Extract shared utilities** - Common patterns in arcade handlers
3. **Move data to config** - Large static data arrays could be externalized
