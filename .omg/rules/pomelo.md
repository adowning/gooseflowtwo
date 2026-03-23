---
description: Pomelo architecture and server conventions for distributed communication.
globs: ["kada/app/servers/**", "kada/app/rpc/**", "kada/app/routers/**"]
alwaysApply: true
---

# Pomelo Conventions

## 📡 RPC & Handlers
- **Frontend (Connector)**: Only handle client connectivity and basic auth.
- **Backend (User/Room/Zone)**: All business logic MUST reside in backend servers.
- **Remotes**: Use `app/rpc/` wrappers for all cross-server calls. Avoid direct `pomelo.app.rpc` calls in handlers.
- **Callbacks**: Use `utils.cbOK(cb)` or `utils.cb(cb, err)` for standardized RPC returns.

## 🛤️ Routing
- **ID Routing**: Use `idRouter` for direct instance targeting.
- **Game Routing**: Use `gameRouter` for game-type load balancing.
- **Session Routing**: Use `roomSessionRouter` for sticky game sessions.

## 🧪 Error Handling
- Use `utils.nextError(next)` in handlers for client-facing errors.
- Prefer `cons.ResultCode` constants for error mapping.
