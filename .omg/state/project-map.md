# Project Map: kada-server-game

### 🛰️ Core Modules
- **`kada/app/servers/`**: Pomelo server process definitions (`connector`, `gate`, `room`, `user`, `zone`).
- **`kada/app/game/`**: Game-specific logic. 
  - `lkpy/`: Li Kui Pi Yu (Fish King) game core.
  - `manager.js`: Central game loading and interface management.
- **`kada/app/room/`**: Shared room logic (timers, state, seat management, jackpot).
- **`kada/app/dao/`**: Data Access Objects using Sequelize.
- **`kada/app/rpc/`**: Remote Procedure Call definitions for cross-server communication.
- **`kada/app/robot/`**: AI/Bot management and scheduling logic.

### ⛓️ Dependency Hotspots
- `pomelo`: Backbone of the distributed architecture.
- `sequelize`: ORM for database interactions.
- `redis`: Shared state and synchronization.
- `kada/app/common/constants.js`: Central source of truth for game and server types.
