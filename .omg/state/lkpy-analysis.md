# Fish Game (LKPY) Deep Analysis: Pathing & Capture Logic

## 1. Pathing System
- **Pre-defined Paths**: Paths are stored as JSON files in `kada/app/game/lkpy/path/` (categories: `small`, `big`, `huge`, `special`, `scene`).
- **Path Structure**: Each JSON contains coordinate arrays (x, y) defining the trajectory.
- **Path Length**: Used as the "life" of the fish (`Fish.life`). Once a fish travels its full path length, it is considered dead/escaped if not captured.
- **Shoals**: Grouped fish behaviors (shoals) use specific scene traces (`scene_kind_X_trace_new.json`).

## 2. Core Entities
- **Fish (`fish.js`)**: 
  - Properties: `kind`, `path`, `life` (path length), `score` (payout), `birth`.
  - State: Tracks `isDead`, `isFrozen` (via skill).
- **Bullet (`bullet.js`)**:
  - Properties: `kind` (Normal/Cannon), `multiple` (Bet), `angle`, `lockFishId`.
  - Cannon Bullets: Provide a 2x income multiplier upon capture.

## 3. Capture Algorithm (`Seat.catchFish` & `Seat.bet`)

### Base Probability
The fundamental chance of capturing a fish is:
`Probability = bullet_score / fish_score`
Where:
- `fish_score`: The payout multiplier of the fish.
- `bullet_score`: A modified value calculated by `changeBulletScore`.

### Probability Modifiers (`changeBulletScore`)
The `bullet_score` is influenced by several room-level jackpot parameters:
- **Jackpot Health**: If the room's jackpot is low (`minJackpot`), the capture rate is throttled.
- **Kill/Win Rates**: Global multipliers that adjust the `bullet_score`.
- **Free Mode**: Doubling the base probability if the room is in "free" mode.

### Rubber-Banding / Anti-Cheat (`Seat.bet`)
After the random roll, several "hard" overrides are applied based on player history:
1. **Payout Ratio (`payRate`)**: If a player has won too much relative to their total deposits (`payRate > winGoldRate + 100`), the capture is **forced to fail**.
2. **Loss Protection**: If a player has lost significantly (`100 - payRate > loseGoldRate`), the capture is **forced to succeed**.
3. **Hard Caps**: `winGold` and `loseGold` act as absolute currency caps for forcing capture outcomes.
4. **Robot Logic**: Robots have a fixed ~5% capture rate override.

## 4. Financial Flow
- **Betting**: `bulletMulriple * baseScore` is deducted immediately on `FIRE`.
- **Jackpot Contribution**: `addFishCoin(-cost)` adds the bet to the jackpot.
- **Win Payout**: `income = (fishScore * bulletMulriple * baseScore) * (isCannon ? 2 : 1)`.
- **Game Fee**: A fee (`GAME_FEE`) is deducted from the win before adding to the user's balance.
