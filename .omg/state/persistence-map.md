# Sequelize & Redis Jackpot Persistence Map: kada-server-game

## 1. Real-time State (Redis)
Redis is used as the primary, high-performance store for volatile game metrics that need to be shared across the cluster.
- **Global Jackpots**: Keys like `UpGame:<GAME>:AREA_<ID>:jackpot` track the current pool.
- **User Stats**: Keys like `User:<USER_ID>` track real-time user-specific win/loss statistics used for the "rubber-banding" capture logic.
- **Sync Mechanism**: `GameManager.start()` performs a `KEYS` and `MGET` scan on boot to populate its local `this.jackpots` and `this.userJackpots` caches.

## 2. Persistent Records (MySQL / Sequelize)
Sequelize is used for long-term audit trails and financial settlement.
- **Financial Settlement**: `Seat.balance()` and `Seat.recordIncome()` are triggered when a player leaves or the game ends.
- **Audit Logs**: `model.RoomIncomeRecord.bulkCreate(records)` persists a detailed snapshot of the player's session, including:
  - `cost`: Total bet (from `fishCost`).
  - `score`: Total won (from `fishCoin`).
  - `fee`: Total house fee (from `fishFee`).
  - `jackpot`: Snapshot of the jackpot at the time of settlement.
  - `coin`: Final user balance snapshot.

## 3. Data Synchronization Flow
1. **Bet/Capture**:
   - `Seat.addFishCoin` triggers `JackpotManager.addJackpot` and `addUserJackpot`.
   - `JackpotManager` calls `GameManager.getInstance().addJackpot`.
   - `GameManager` performs an atomic `redis.incrby` and updates its local memory cache.
2. **Session End (Settlement)**:
   - `Seat.unbindUser()` -> `Seat.balance()` -> `Seat.recordIncome()`.
   - Volatile in-game counters (`fishCoin`, `fishCost`) are translated into a permanent MySQL record.
   - User balance in MySQL is updated to reflect the final net change.

## 4. Risks & Constraints
- **Race Conditions**: While `redis.incrby` is atomic, the `GameManager` also maintains a local `this.jackpots` object. If multiple servers update the same jackpot, local caches might drift until the next refresh.
- **Boot Performance**: `GameManager` uses `redis.keys("*")` on startup. This is fine for development but could cause blocking issues in large production environments with many keys.
- **Manual Balance**: The "balance" logic is handled at the application layer (`seat.js`), meaning a server crash between `addFishCoin` and `recordIncome` could lead to financial discrepancies.
