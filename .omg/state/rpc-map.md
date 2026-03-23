# Pomelo RPC & Cross-server Map: kada-server-game

## 1. Server Roles & Topology
The system follows a classic Pomelo distributed architecture:
- **`gate`**: Entry point for clients to get a `connector` assignment (Load Balancing).
- **`connector`**: Frontend server. Maintains sticky WebSocket/TCP sessions with clients.
- **`user`**: Backend server for global user state, authentication, and item management.
- **`room`**: Backend server for game instances. Multiple instances exist, typically one per game type (e.g., `room-server-10` for `lkpy`).
- **`zone`**: Backend server for match-making and room management.
- **`robot`**: Dedicated server for AI/Bot lifecycle management.

## 2. Routing Strategy (`kada/app/routers/`)
The system uses custom routers to dispatch messages to the correct backend server:
- **`idRouter`**: Routes by specific server ID (e.g., direct RPC to a known `room`).
- **`gameRouter`**: Routes by game type (e.g., "lkpy"). Matches against the `game` attribute in `servers.json`.
- **`roomSessionRouter`**: Uses `RoomSession` stored in the frontend session to route to the correct `room` instance where the player is currently active.
- **`typeRouter`**: Simple round-robin or first-available routing by server type.

## 3. Core RPC Flows

### Authentication Flow
1. Client -> `connector.authorizationHandler.auth`
2. `connector` -> `rpc.user.authorizationRemote.auth` (via `kada/app/rpc/user.js`)
3. `user` server validates DB/Redis and returns user object.
4. `connector` binds session and returns success.

### Room Entry Flow (Game Start)
1. Client -> `connector` (Request to join game)
2. `connector` -> `rpc.room.roomRemote.enterRoom`
3. `room` server (`roomRemote.js`):
   - Retrieves room instance via `roomService`.
   - Creates a `User` object and binds it to the room.
   - Syncs game state back to the client.

### Cross-Server Notifications
- **Jackpot Updates**: Managed via `GameManager` which uses `redis.incrby` for global consistency across all `room` servers.
- **User Balance**: Synced between `room` and `user` servers during `balance()` or `unbindUser()` events in `kada/app/lkpy/room/seat.js`.

## 4. Key RPC Interfaces (`kada/app/rpc/`)
- `agent.js`: Guild/Agent management.
- `room.js`: `create`, `enter`, `remove` room operations.
- `user.js`: `auth`, `commitPassword`, `updateUser` operations.
