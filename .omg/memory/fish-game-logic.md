# Memory: Fish Game Logic (LKPY)

### 🗺️ Pathing
- **Static Traces**: Pre-defined JSON coordinate traces in `kada/app/game/lkpy/path/`.
- **Fish Life**: Directly tied to the length of the path.
- **Shoals**: Scene-wide traces (`scene_kind_X_trace_new.json`).

### 🎯 Capture Algorithm
- **Base Prob**: `bullet_score / fish_score`.
- **Modifiers**: `changeBulletScore` adjusts for jackpot health and room multipliers.
- **Rubber-banding**: `Seat.bet` uses `payRate` (Deposit/Win ratio) to force fails/wins.
- **Fixed Rates**: Robots and Test accounts have a ~5% fixed capture override.

### 💰 Finance
- **Bet**: Deducted immediately on `FIRE`.
- **Jackpot**: Immediate `redis.incrby` of bet (minus fee).
- **Win**: Payout * Multipier (Cannon=2x) - `GAME_FEE`.
- **Settlement**: Async `RoomIncomeRecord` in MySQL.
