---
description: LKPY (Fish Game) core logic, capture probability, and financial rules.
globs: ["kada/app/game/lkpy/**"]
alwaysApply: true
---

# LKPY Logic Rules

## 🎯 Capture Logic
- **Probability**: MUST use `Seat.bet(bullet_score, fish_score)`.
- **Modifiers**: NEVER modify probability without checking `JackpotManager` health via `changeBulletScore`.
- **Overrides**: Player `payRate` and `winGold/loseGold` caps MUST be respected in all capture scenarios (Bomb/Normal/Cannon).

## 💰 Financials
- **Deduction**: Bets MUST be deducted immediately on `FIRE`.
- **Settlement**: Income MUST be recorded via `recordIncome` during `balance()` at the end of a session.
- **Fees**: Always apply `GAME_FEE` to net wins.

## 🗺️ Entities
- **Fish**: Life MUST be calculated from `library.getPathLength(path)`.
- **Bullets**: Cannon bullets MUST provide exactly `2x` multiplier.
- **Skills**: Freeze skill MUST use `stateMgr.freeze()`.
