# Deep Init Summary: kada-server-game

### 🏗️ Architecture Summary
- **Framework:** Pomelo (Pinus-style) distributed Node.js game server.
- **Runtime:** Node.js.
- **Core Strategy:** Multi-server process architecture (`gate`, `connector`, `room`, `zone`, `user`).
- **Data Layer:** MySQL (Sequelize), Redis, and local data files.
- **Game Engine:** Custom `GameManager` loading modular game implementations (e.g., `lkpy`, `brnn`, `ddz`).

### ⚡ High-Risk Zones
1. **RPC Consistency:** Cross-server calls in Pomelo must be handled with care for session state.
2. **Fish Game Logic:** Complex pathing and capture rate math in `kada/app/game/lkpy/fish`.
3. **Global State:** Redis-backed jackpots and user balances require strict locking or atomic updates.

### ✅ Known Constraints
- CommonJS module system.
- Pomelo-specific lifecycle (`app.configure`, `app.load`).
- Manual testing/logging-driven debugging (no `npm test`).
