# Validation: kada-server-game

### 🛠️ Primary Validation Commands
- **Boot Check:** `npm start` (check for immediate crash/exception).
- **Log Audit:** Check `log4js.json` for log output configuration. Monitor console for `pomelo` lifecycle events.
- **Config Audit:** Ensure `config/servers.json` exists and is populated for the current environment.

### 🔍 Known Constraints
- **No Automated Tests:** No `mocha`, `jest`, or `ava` detected. Use manual trace logs.
- **Node.js Version:** Likely requires Node.js v8–v14 range (due to `pomelo` and `sequelize` v4).
- **Service Dependencies:** Requires local or configured MySQL and Redis instances.
