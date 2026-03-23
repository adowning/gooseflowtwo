# Validation Baseline: kada-server-game

## 1. Trace Strategy
In the absence of automated tests, system health and logic correctness are verified via `log4js` trace audits.

### Key Log Categories (`config/log4js.json`)
- **Game Logic**: `logs/lkpy/game-${serverId}.log` (Fish game specific events).
- **Economy**: `logs/jackpot/${serverId}.log` (Global jackpot and user balance shifts).
- **Infrastructure**:
  - `logs/pomelo/rpc-log-${serverId}.log`: Cross-server communication audit.
  - `logs/pomelo/crash.log`: Process-level failure tracking.
  - `logs/pomelo/con-log-${serverId}.log`: Frontend connection/session lifecycle.

## 2. Critical Trace Points
- **Login/Auth**: Traced via `connector.authorizationHandler.auth` and `userRemote.auth`.
- **Game Entry**: Traced via `roomRemote.enterRoom` and `User.create`.
- **Capture Logic**: `Seat.bet` logs detailed probability, `payRate`, and "rubber-banding" decisions.
- **Settlement**: `Seat.balance` and `Seat.recordIncome` log financial finality.

## 3. Manual Health Verification
1. **Boot Test**: Run `npm start`. Verify `logs/pomelo/console_*.log` for "server started" and `GameManager` initialization logs.
2. **Session Lifecycle**: Monitor `app.event.on(pomelo.events.CLOSE_SESSION)` logs in `sessionHandler.js` to ensure clean resource release.
3. **RPC Health**: Check `rpc-debug` logs for timed-out or failed cross-server calls.
4. **Data Integrity**: Compare Redis `UpGame:*` keys against `logs/jackpot/` records for drift detection.

## 4. Environment Constraints
- **Runtime**: Node.js (v8-v14).
- **Services**: Requires active MySQL and Redis.
- **Cleanup**: `sessionHandler.js` handles distributed cleanup (`leaveRoom`, `logout`, `leaveGuild`) on disconnect.
