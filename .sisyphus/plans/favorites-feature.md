# Favorites Feature Implementation

## TL;DR
> **Core Objective**: Add a favorites system allowing users to mark games as favorites via an animated heart icon, track game play time, and display favorites in a carousel on the Profile page with fallback to most-played games.
>
> **Deliverables**:
> - `user_favorites` DB table with composite PK
> - oRPC favorites router (add, remove, list, mostPlayed)
> - Updated `game_sessions` duration tracking
> - `favorites.store.ts` Pinia store with persistence
> - Sprite-based heart animation on GameCard.vue (using existing `favorite_hearts.json` + `SpriteAnimation.vue`)
> - FavoritesCarousel component
> - ProfileView.vue favorites section above existing tabs
>
> **Estimated Effort**: Large (~2-3 days)
> **Parallel Execution**: YES - 4 waves
> **Critical Path**: DB Schema → Backend Router → Store → GameCard Heart → ProfileView Carousel

---

## Context

### Original Request
Create a favorites feature where users can:
1. Click a heart outline icon on GameCard.vue (top-right) to favorite/unfavorite
2. See an animation when favoriting (fill) and unfavoriting (unfill)
3. Track time spent playing each game
4. Use most-played games as stand-ins when no favorites selected
5. View favorites in a carousel on ProfileView.vue
6. Remove favorites by clicking an icon

### Interview Summary
**Key Decisions**:
- Play time tracking: Calculate duration at session close (accurate, requires backend change)
- Favorites sync: Immediate on each add/remove
- Most-played fallback: Top 5 most-played games
- ProfileView placement: New section ABOVE existing RECENT/TOP WINS tabs
- Heart icon: Always visible, positioned top-right of card

**Research Findings**:
- GameCard.vue uses GSAP timeline for card click animations
- Pinia stores follow pattern: state → computed → actions, with selective persistence
- oRPC routers use `authed` procedure with Zod schemas
- `game_sessions.durationSeconds` exists but is never calculated (always 0)
- Existing stub `favoriteGameList` in game.store.ts should be replaced, not extended

### Metis Review
**Identified Gaps** (addressed):
- Duration tracking needs to be implemented at session close
- Heart icon must use `@click.stop` to prevent card click propagation
- Composite PK `(userId, gameId)` prevents duplicate favorites
- GSAP animation will appear in card clone (acceptable or needs CSS exclusion)
- ProfileView flip-card animation may conflict with new section

---

## Work Objectives

### Core Objective
Implement a complete favorites system with animated UI, backend storage, play time tracking, and profile display.

### Concrete Deliverables
1. `packages/core/db/tables/gameplay/user_favorites.ts` - New table
2. `packages/core/db/migrations/` - Auto-generated migration
3. `packages/api/modules/favorites/favorites.routes.ts` - oRPC router
4. `packages/api/modules/games/gameSession.service.ts` - Duration tracking update
5. `apps/client/src/stores/favorites.store.ts` - Pinia store
6. `apps/client/src/components/home/GameCard.vue` - Heart icon + animation
7. `apps/client/src/components/profile/FavoritesCarousel.vue` - New component
8. `apps/client/src/views/ProfileView.vue` - Favorites section integration

### Definition of Done
- [ ] User can click heart on any game card to favorite/unfavorite
- [ ] Heart animates smoothly on toggle (fill/unfill with scale pop)
- [ ] Favorites persist across sessions (localStorage + backend)
- [ ] Favorites appear in ProfileView carousel
- [ ] User can remove favorites from carousel via X icon
- [ ] Most-played games appear when no favorites (using tracked duration)
- [ ] All QA scenarios pass with evidence captured

### Must Have
- Composite PK on `(userId, gameId)` in user_favorites table
- GSAP animation for heart toggle (scale + fill transition)
- `@click.stop` on heart to prevent card click
- Immediate sync to backend on favorite changes
- Duration calculation at session close
- Most-played fallback when favorites empty

### Must NOT Have (Guardrails)
- Do NOT modify existing `game.store.ts favoriteGameList` stub
- Do NOT use uncalculated `game_sessions.durationSeconds` directly
- Do NOT require manual QA steps (all automated)
- Do NOT skip error handling on API calls
- Do NOT batch favorite updates (immediate only)

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (bun:test available)
- **Automated tests**: Tests-after (not TDD)
- **Framework**: bun:test
- **Agent QA**: Playwright for UI, curl for API

### QA Policy
Every task MUST include agent-executed QA scenarios. Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.
- **Frontend/UI**: Playwright - Navigate, click heart, assert DOM, screenshot
- **API/Backend**: Bash (curl) - POST/DELETE favorites, assert response
- **Database**: SQL queries - Verify table structure, data integrity

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Foundation - DB + Backend):
├── Task 1: Create user_favorites table [quick]
├── Task 2: Add duration tracking to game_sessions.service [quick]
├── Task 3: Create favorites oRPC router [quick]
└── Task 4: Run DB migration [quick]

Wave 2 (Frontend Foundation - Store + Component):
├── Task 5: Create favorites.store.ts [quick]
├── Task 6: Add heart icon to GameCard.vue [unspecified-high]
└── Task 7: Implement GSAP heart animation [quick]

Wave 3 (UI Integration - Carousel + Profile):
├── Task 8: Create FavoritesCarousel component [unspecified-high]
├── Task 9: Add favorites section to ProfileView.vue [unspecified-high]
└── Task 10: Wire store to GameCard and Carousel [quick]

Wave 4 (Integration & Polish):
├── Task 11: Add most-played fallback logic [unspecified-high]
├── Task 12: Test full flow end-to-end [quick]
└── Task 13: Final verification [quick]

Wave FINAL (After ALL tasks):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
├── Task F3: Real manual QA (unspecified-high)
└── Task F4: Scope fidelity check (deep)
```

### Dependency Matrix
- **1**: — — 4, 2
- **2**: — — 11
- **3**: 1 — 5
- **4**: 1 — —
- **5**: 3 — 10, 6, 8
- **6**: — — 7, 10
- **7**: 6 — 10
- **8**: 5 — 9
- **9**: 5, 8 — 10
- **10**: 5, 6, 7, 8, 9 — 11, 12
- **11**: 2, 10 — 12
- **12**: 10, 11 — 13
- **13**: 12 — F1-F4

---

## TODOs

- [x] 1. Create `user_favorites` database table

**What to do**:
- Create `packages/core/db/tables/gameplay/user_favorites.ts` with Drizzle schema
- Define composite unique constraint on `(userId, gameId)`
- Export `userFavoritesTable` following existing table patterns
- Add to `packages/core/db/tables/index.ts` export
- Add relations in `packages/core/db/relations.ts`

**Must NOT do**:
- Do NOT use `favoriteGameList` stub in game.store.ts
- Do NOT create a separate `play_time` table (use game_sessions.durationSeconds)

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`drizzle-orm`]
- `drizzle-orm`: Required for table schema definition

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1
- **Blocks**: Tasks 2, 3, 4
- **Blocked By**: None

**References**:
- Pattern: `packages/core/db/tables/gameplay/game_sessions.ts` - Table structure pattern
- Pattern: `packages/core/db/tables/gameplay/games.ts` - Index and constraint pattern
- Pattern: `packages/core/db/relations.ts` - Relation definition pattern
- Type: `packages/core/db/tables/types.ts:GameSummary` - Game type reference

**Acceptance Criteria**:
- [ ] File created: `packages/core/db/tables/gameplay/user_favorites.ts`
- [ ] Table has: id (PK), userId (FK), gameId (FK), createdAt
- [ ] Composite unique constraint: `uniqueUserGame` on (userId, gameId)
- [ ] Exported from `packages/core/db/tables/index.ts`
- [ ] Relation added to `packages/core/db/relations.ts`

**QA Scenarios**:

```
Scenario: Table schema valid
Tool: Bash
Preconditions: Task completed
Steps:
  1. Read file: cat packages/core/db/tables/gameplay/user_favorites.ts
  2. Verify: Contains "export const userFavoritesTable"
  3. Verify: Contains "uniqueUserGame" constraint
Expected Result: Table definition exists with all required columns
Failure Indicators: Missing columns or constraints
Evidence: .sisyphus/evidence/task-1-schema-valid.txt
```

**Commit**: YES
- Message: `feat(db): add user_favorites table`
- Files: `packages/core/db/tables/gameplay/user_favorites.ts`, `packages/core/db/tables/index.ts`, `packages/core/db/relations.ts`

---

- [x] 2. Implement duration tracking in game_sessions.service

**What to do**:
- Modify `packages/api/modules/games/gameSession.service.ts` to calculate duration
- In `closeGameSession()`, calculate `durationSeconds` = `now - createdAt`
- Store calculated duration before updating session status to 'completed'
- Update `game_sessions` row with the calculated duration

**Must NOT do**:
- Do NOT add new table for duration tracking
- Do NOT modify the games table aggregates directly

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Required for service logic modifications

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1
- **Blocks**: Task 11 (most-played fallback)
- **Blocked By**: None

**References**:
- File: `packages/api/modules/games/gameSession.service.ts:closeGameSession()` - Session close logic
- File: `packages/core/db/tables/gameplay/game_sessions.ts` - Session table schema
- Type: `packages/api/modules/games/types.ts:GameSession` - Session type

**Acceptance Criteria**:
- [ ] `closeGameSession()` calculates duration before closing
- [ ] `durationSeconds` field is populated with actual value
- [ ] Calculation: `(Date.now() - session.createdAt.getTime()) / 1000`

**QA Scenarios**:

```
Scenario: Duration calculated on session close
Tool: Bash
Preconditions: Task 1 complete, mock session exists
Steps:
  1. Read service file: grep -A 20 "closeGameSession" packages/api/modules/games/gameSession.service.ts
  2. Verify: Contains duration calculation
  3. Verify: Updates durationSeconds before status
Expected Result: Duration calculation logic present
Failure Indicators: No duration calculation, still using default 0
Evidence: .sisyphus/evidence/task-2-duration-calc.txt
```

**Commit**: YES
- Message: `feat(sessions): track game session duration`
- Files: `packages/api/modules/games/gameSession.service.ts`

---

- [x] 3. Create favorites oRPC router

**What to do**:
- Create `packages/api/modules/favorites/favorites.routes.ts`
- Implement procedures: `addFavorite`, `removeFavorite`, `listFavorites`, `getMostPlayed`
- Use `authed` procedure from `packages/api/libs/context.ts`
- Use Zod schemas for input validation
- Implement actual database queries using Drizzle

**Must NOT do**:
- Do NOT use `publicProcedure` (requires authentication)
- Do NOT forget to handle duplicate favorites gracefully (return existing)

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`typescript-expert`]
- `typescript-expert`: Required for oRPC router implementation

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1
- **Blocks**: Task 5 (store needs API)
- **Blocked By**: Task 1 (needs table)

**References**:
- Pattern: `packages/api/modules/users/user.routes.ts` - Router structure
- Pattern: `packages/api/libs/context.ts:authed` - Auth procedure
- Type: `packages/core/db/tables/types.ts:GameSummary` - Return type

**Acceptance Criteria**:
- [ ] Router created: `packages/api/modules/favorites/favorites.routes.ts`
- [ ] `addFavorite` procedure: adds favorite, handles duplicates
- [ ] `removeFavorite` procedure: removes favorite, idempotent
- [ ] `listFavorites` procedure: returns paginated user favorites
- [ ] `getMostPlayed` procedure: returns top games by duration
- [ ] Router registered in `packages/api/orpc.router.ts`

**QA Scenarios**:

```
Scenario: Add favorite endpoint works
Tool: Bash (curl)
Preconditions: Server running, valid auth token
Steps:
  1. POST /api/favorites/addFavorite with { gameId: "test-game" }
  2. Assert: Response status 200
  3. Assert: Response contains success: true
Expected Result: Favorite added successfully
Failure Indicators: 401, 404, or error response
Evidence: .sisyphus/evidence/task-3-add-favorite.json

Scenario: List favorites returns paginated results
Tool: Bash (curl)
Preconditions: User has favorites
Steps:
  1. GET /api/favorites/listFavorites?page=1&perPage=10
  2. Assert: Response has items array
  3. Assert: Response has pagination object
Expected Result: Paginated list of favorites
Failure Indicators: Empty response or missing pagination
Evidence: .sisyphus/evidence/task-3-list-favorites.json
```

**Commit**: YES
- Message: `feat(api): add favorites router`
- Files: `packages/api/modules/favorites/favorites.routes.ts`, `packages/api/orpc.router.ts`

---

- [x] 4. Generate and run DB migration

**What to do**:
- Run `bun run db:generate` to create migration file
- Verify migration file created in `packages/core/db/migrations/`
- Run `bun run db:migrate` to apply migration
- Verify table exists in database

**Must NOT do**:
- Do NOT manually write migration SQL
- Do NOT skip running the migration

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`drizzle-orm`]
- `drizzle-orm`: Required for Drizzle migrations

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 1
- **Blocks**: Task 3 (needs table in DB)
- **Blocked By**: Task 1 (needs table definition)

**References**:
- Command: `bun run db:generate` in `packages/core/package.json`
- Command: `bun run db:migrate` in `packages/core/package.json`

**Acceptance Criteria**:
- [x] Migration file generated in `packages/core/db/migrations/`
- [x] Migration applied successfully
- [x] `user_favorites` table exists in database

**QA Scenarios**:

```
Scenario: Migration generated and applied
Tool: Bash
Preconditions: Task 1 complete
Steps:
  1. Run: bun run db:generate
  2. Verify: New migration file exists in packages/core/db/migrations/
  3. Run: bun run db:migrate
  4. Verify: Migration completes without errors
Expected Result: user_favorites table created
Failure Indicators: Migration errors, table missing
Evidence: .sisyphus/evidence/task-4-migration.txt
```

**Commit**: YES
- Message: `chore(db): generate favorites migration`
- Files: `packages/core/db/migrations/[timestamp]_add_user_favorites.sql`

---

- [x] 5. Create favorites Pinia store

**What to do**:
- Create `apps/client/src/stores/favorites.store.ts`
- Follow `rewardSlotStore.ts` pattern (clean, minimal)
- State: `favorites: GameSummary[]`, `isLoading: boolean`, `hasFetched: boolean`
- Computed: `favoriteIds`, `hasFavorites`, `isFavorite(gameId)`
- Actions: `fetchFavorites()`, `addFavorite(game)`, `removeFavorite(gameId)`, `toggleFavorite(game)`
- Add optimistic updates: update local state immediately, sync to backend
- Configure persistence: `persist: { pick: ['favorites'] }`

**Must NOT do**:
- Do NOT modify game.store.ts stub
- Do NOT persist isLoading state

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`vue-best-practices`]
- `vue-best-practices`: Required for Pinia store patterns

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2
- **Blocks**: Tasks 6, 8, 10
- **Blocked By**: Task 3 (needs API)

**References**:
- Pattern: `apps/client/src/stores/rewardSlotStore.ts` - Clean store pattern
- Pattern: `apps/client/src/stores/chat.store.ts` - Optimistic update pattern
- Type: `packages/core/db/tables/types.ts:GameSummary` - Game type
- API: Use `apiClient.favorites.*` from oRPC

**Acceptance Criteria**:
- [ ] Store created: `apps/client/src/stores/favorites.store.ts`
- [ ] Exports: `useFavoritesStore`
- [ ] State: `favorites`, `isLoading`, `hasFetched`
- [ ] Computed: `favoriteIds`, `hasFavorites`
- [ ] Actions: `fetchFavorites`, `addFavorite`, `removeFavorite`, `toggleFavorite`
- [ ] Persistence configured: `pick: ['favorites']`
- [ ] Optimistic updates on add/remove

**QA Scenarios**:

```
Scenario: Store persists favorites to localStorage
Tool: Playwright
Preconditions: User logged in, on home page
Steps:
  1. Add favorite via store action
  2. Reload page
  3. Check localStorage key 'favorites-store'
  4. Verify: Contains favorites array
Expected Result: Favorites persist across reload
Failure Indicators: localStorage empty or missing key
Evidence: .sisyphus/evidence/task-5-store-persist.png

Scenario: Optimistic update works
Tool: Playwright
Preconditions: User logged in
Steps:
  1. Call addFavorite
  2. Immediately check store.favorites
  3. Verify: Contains new favorite before API response
Expected Result: UI updates immediately
Failure Indicators: UI waits for API before updating
Evidence: .sisyphus/evidence/task-5-optimistic-update.png
```

**Commit**: YES
- Message: `feat(store): add favorites store`
- Files: `apps/client/src/stores/favorites.store.ts`

---

- [x] 6. Add heart icon with sprite animation to GameCard.vue

**What to do**:
- Add SpriteAnimation component to GameCard.vue (top-right of card)
- Position: `absolute top-2 right-2 z-40`
- Use existing sprite assets: `@/assets/anim/favorite_hearts.json` + `/images/games/favorite_hearts.png`
- Create computed: `isFavorite = favoritesStore.isFavorite(game.id)`
- Create method: `toggleFavorite()` that plays animation and calls store
- Bind click: `@click.stop="toggleFavorite"` (stop propagation!)
- Import SpriteAnimation: `import SpriteAnimation from '@/components/common/SpriteAnimation.vue'`
- Reference sprite data: `spriteDataUrl: '/images/games/favorite_hearts.json'`
- Show appropriate frame based on favorite state:
  - Not favorited: `heart_off@4x` frame (outline heart)
  - Favorited: `heart_on_purple@4x` frame (filled heart)
  - Animation: Play frames on toggle to `heart_on_glow` with `sheen/*` sequence
- Use `animationName` prop for unique instance identification

**Must NOT do**:
- Do NOT forget `.stop` modifier on click
- Do NOT duplicate SpriteAnimation.vue code
- Do NOT load sprite data on every render (cache it)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- **Skills**: [`vue-best-practices`, `typescript-expert`]
- `vue-best-practices`: Required for Vue component patterns
- `typescript-expert`: Required for type safety with sprite data

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2
- **Blocks**: Task 7 (polish depends on sprite integration)
- **Blocked By**: Task 5 (needs store)

**References**:
- File: `apps/client/src/components/home/GameCard.vue` - Target file
- File: `apps/client/src/stores/favorites.store.ts` - Store to import
- File: `apps/client/src/components/common/SpriteAnimation.vue` - Animation component
- File: `apps/client/src/assets/anim/favorite_hearts.json` - Sprite data (frames: `heart_off@4x`, `heart_on_purple@4x`, `heart_on_glow`, `sheen/sheen10001-11`)
- Image: `/images/games/favorite_hearts.png` - Sprite sheet

**Acceptance Criteria**:
- [ ] SpriteAnimation component imported and used in GameCard.vue
- [ ] Positioned top-right with proper z-index (`absolute top-2 right-2 z-40`)
- [ ] Click handler: `@click.stop="toggleFavorite"`
- [ ] Store imported: `import { useFavoritesStore } from '@/stores/favorites.store'`
- [ ] `isFavorite` computed property from store
- [ ] `toggleFavorite` method calls store and triggers animation
- [ ] SpriteAnimation receives: `spritesheetUrl="/images/games/favorite_hearts.png"`
- [ ] SpriteAnimation receives: `spriteDataUrl="/images/games/favorite_hearts.json"`
- [ ] Heart shows outline (`heart_off@4x`) when not favorited
- [ ] Heart shows filled (`heart_on_purple@4x`) when favorited
- [ ] Animation plays on toggle (uses `sheen/*` frames)
- [ ] Animation completes before state change visible

**QA Scenarios**:

```
Scenario: Heart visible on game cards
Tool: Playwright
Preconditions: On home page with games
Steps:
  1. Navigate to /home
  2. Wait for games to load
  3. Take screenshot of first game card
  4. Verify: Heart sprite visible in top-right corner
Expected Result: Heart icon renders on each card
Failure Indicators: Heart missing or wrong position
Evidence: .sisyphus/evidence/task-6-heart-visible.png

Scenario: Heart click does not trigger game click
Tool: Playwright
Preconditions: On home page
Steps:
  1. Click heart icon on first game card
  2. Verify: game-click event NOT emitted
  3. Verify: Only toggleFavorite called
Expected Result: Card click prevented
Failure Indicators: Game launches when clicking heart
Evidence: .sisyphus/evidence/task-6-click-stop.png

Scenario: Sprite animation plays on favorite
Tool: Playwright
Preconditions: On home page, game not favorited
Steps:
  1. Click heart on unfavorited game
  2. Record animation frames
  3. Verify: Animation plays (sheen frames visible)
  4. Verify: Heart changes from outline to filled
Expected Result: Sprite animation plays smoothly
Failure Indicators: No animation or instant change
Evidence: .sisyphus/evidence/task-6-sprite-animation.webm
```

**Commit**: YES
- Message: `feat(ui): add heart sprite animation to GameCard`
- Files: `apps/client/src/components/home/GameCard.vue`

---

- [x] 7. Polish heart animation and handle edge cases

**What to do**:
- Add `ref` to SpriteAnimation to control playback programmatically
- Create `playFavoriteAnimation()` function that triggers sprite playback
- Handle animation states: idle (outline), filling (sheen animation), filled (purple)
- On toggle: play animation → wait for completion → update favorite state
- Prevent double-clicks during animation (disable interaction while playing)
- Add glow effect using `heart_on_glow` frame when animating
- Ensure animation resets to correct frame on un-favorite
- Handle rapid toggles gracefully (stop current animation, start new)

**Must NOT do**:
- Do NOT allow clicks during animation playback
- Do NOT leave animation in intermediate state on error

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`vue-best-practices`]
- `vue-best-practices`: Required for Vue reactivity with component refs

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 2
- **Blocks**: Task 10 (integration needs polished animation)
- **Blocked By**: Task 6 (needs sprite component integrated)

**References**:
- File: `apps/client/src/components/common/SpriteAnimation.vue:280-288` - Exposed methods (play, stop, reset)
- File: `apps/client/src/components/home/GameCard.vue` - Integration target
- Sprite frames: `heart_on_glow` for glow effect, `sheen/sheen10001-11` for animation

**Acceptance Criteria**:
- [ ] `spriteAnimRef` ref added to SpriteAnimation component
- [ ] `playFavoriteAnimation()` function triggers sprite playback
- [ ] Animation completes before favorite state updates
- [ ] Click handler disabled during animation playback
- [ ] Animation resets to correct frame on toggle
- [ ] Rapid toggles handled gracefully (no stuck states)
- [ ] Error handling: reset to safe state on failure

**QA Scenarios**:

```
Scenario: Animation completes before state change
Tool: Playwright
Preconditions: On home page
Steps:
  1. Click heart on unfavorited game
  2. Verify: Animation starts immediately
  3. Verify: Heart does not show filled until animation completes
  4. Verify: Animation completes < 600ms
Expected Result: Smooth transition with animation
Failure Indicators: State changes before animation completes
Evidence: .sisyphus/evidence/task-7-animation-sync.webm

Scenario: Double-click handled gracefully
Tool: Playwright
Preconditions: On home page
Steps:
  1. Click heart rapidly (2+ times)
  2. Verify: Only one animation cycle plays
  3. Verify: Final state is consistent
Expected Result: No animation glitches
Failure Indicators: Multiple overlapping animations
Evidence: .sisyphus/evidence/task-7-double-click.png
```

**Commit**: YES
- Message: `feat(ui): polish heart animation and add debounce`
- Files: `apps/client/src/components/home/GameCard.vue`

---

- [x] 8. Create FavoritesCarousel component

**What to do**:
- Create `apps/client/src/components/profile/FavoritesCarousel.vue`
- Follow GameCarousel.vue pattern for structure
- Props: `games: GameSummary[]`, `loading: boolean`
- Emits: `remove-game`, `game-click`
- Features:
  - Horizontal scroll with custom scrollbar
  - GameCard components for each favorite
  - Remove icon (X) on hover/focus on each card
  - Empty state: "No favorites yet" + "Play games to see them here"
- Use GameCard.vue as child component

**Must NOT do**:
- Do NOT duplicate GameCard.vue code
- Do NOT use different card size than GameCarousel

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- **Skills**: [`vue-best-practices`]
- `vue-best-practices`: Required for Vue component structure

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3
- **Blocks**: Task 9
- **Blocked By**: Task 5 (needs store types)

**References**:
- Pattern: `apps/client/src/components/home/GameCarousel.vue` - Carousel structure
- Pattern: `apps/client/src/components/home/GameCard.vue` - Card component
- File: `apps/client/src/stores/favorites.store.ts` - Store to use

**Acceptance Criteria**:
- [ ] Component created: `apps/client/src/components/profile/FavoritesCarousel.vue`
- [ ] Props: `games`, `loading`
- [ ] Emits: `remove-game`, `game-click`
- [ ] Uses GameCard.vue for rendering games
- [ ] Horizontal scroll with custom scrollbar
- [ ] Remove icon (X) appears on card hover
- [ ] Clicking X emits `remove-game` event
- [ ] Empty state with helpful message
- [ ] Responsive styling matches app theme

**QA Scenarios**:

```
Scenario: Carousel renders favorites
Tool: Playwright
Preconditions: User has favorites
Steps:
  1. Navigate to /profile
  2. Wait for favorites section
  3. Take screenshot
  4. Verify: GameCard components visible
  5. Verify: Horizontal scroll working
Expected Result: Favorites displayed in carousel
Failure Indicators: No cards, broken layout
Evidence: .sisyphus/evidence/task-8-carousel-render.png

Scenario: Remove icon appears on hover
Tool: Playwright
Preconditions: User has favorites
Steps:
  1. Hover over favorite card
  2. Wait for transition
  3. Take screenshot
  4. Verify: X icon visible on card
Expected Result: Remove icon visible on hover
Failure Indicators: Icon missing or not visible
Evidence: .sisyphus/evidence/task-8-remove-icon.png
```

**Commit**: YES
- Message: `feat(ui): add favorites carousel component`
- Files: `apps/client/src/components/profile/FavoritesCarousel.vue`

---

- [x] 9. Add favorites section to ProfileView.vue

**What to do**:
- Modify `apps/client/src/views/ProfileView.vue`
- Add favorites section ABOVE the existing RECENT/TOP WINS tabs
- Import FavoritesCarousel component
- Import useFavoritesStore
- Add section header: "MY FAVORITES"
- Show FavoritesCarousel with user's favorites
- Handle empty state: show "No favorites yet" + suggested games
- Add fallback: when no favorites, show most-played games from store

**Must NOT do**:
- Do NOT replace existing tabs
- Do NOT break the flip-card animation

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- **Skills**: [`vue-best-practices`]
- `vue-best-practices`: Required for complex view modifications

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3
- **Blocks**: Task 10
- **Blocked By**: Task 8 (needs carousel)

**References**:
- File: `apps/client/src/views/ProfileView.vue` - Target file
- File: `apps/client/src/components/profile/FavoritesCarousel.vue` - Component to import
- File: `apps/client/src/stores/favorites.store.ts` - Store to use

**Acceptance Criteria**:
- [ ] Favorites section added above existing tabs
- [ ] Section header "MY FAVORITES" visible
- [ ] FavoritesCarousel imported and used
- [ ] Store imported and favorites fetched on mount
- [ ] Empty state shown when no favorites
- [ ] Most-played fallback when no favorites
- [ ] Remove favorite works from carousel
- [ ] Flip-card animation still works

**QA Scenarios**:

```
Scenario: Favorites section visible on ProfileView
Tool: Playwright
Preconditions: User logged in
Steps:
  1. Navigate to /profile
  2. Wait for page load
  3. Take screenshot
  4. Verify: "MY FAVORITES" header visible
  5. Verify: Section above RECENT/TOP WINS tabs
Expected Result: Favorites section present and positioned correctly
Failure Indicators: Section missing, wrong position, or broken layout
Evidence: .sisyphus/evidence/task-9-profile-section.png

Scenario: Most-played fallback when no favorites
Tool: Playwright
Preconditions: User has no favorites, has played games
Steps:
  1. Clear favorites from store
  2. Reload /profile
  3. Wait for section
  4. Verify: Most-played games shown
  5. Verify: Label indicates fallback
Expected Result: Most-played games displayed as fallback
Failure Indicators: Empty state shown instead of fallback
Evidence: .sisyphus/evidence/task-9-most-played-fallback.png
```

**Commit**: YES
- Message: `feat(profile): integrate favorites section`
- Files: `apps/client/src/views/ProfileView.vue`

---

- [x] 10. Wire store to GameCard and Carousel

**What to do**:
- In GameCard.vue: connect `toggleFavorite` to store
- In FavoritesCarousel.vue: connect remove to store
- In ProfileView.vue: fetch favorites on mount
- Ensure proper reactivity: favorites update across all components
- Test: favorite from home → see in profile, remove from profile → gone from home

**Must NOT do**:
- Do NOT duplicate store logic in components
- Do NOT miss error handling on API calls

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: [`vue-best-practices`]

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 3
- **Blocks**: Task 11
- **Blocked By**: Tasks 5, 6, 7, 8, 9

**References**:
- File: `apps/client/src/components/home/GameCard.vue` - Heart integration
- File: `apps/client/src/components/profile/FavoritesCarousel.vue` - Remove integration
- File: `apps/client/src/views/ProfileView.vue` - Fetch integration
- File: `apps/client/src/stores/favorites.store.ts` - Store API

**Acceptance Criteria**:
- [ ] GameCard.vue calls `favoritesStore.toggleFavorite(game)`
- [ ] FavoritesCarousel.vue calls `favoritesStore.removeFavorite(gameId)`
- [ ] ProfileView.vue calls `favoritesStore.fetchFavorites()` on mount
- [ ] Favorites reactive across components
- [ ] Error handling: toast on API failure

**QA Scenarios**:

```
Scenario: Favorite syncs across views
Tool: Playwright
Preconditions: User logged in, on home page
Steps:
  1. Click heart on game in home
  2. Navigate to /profile
  3. Verify: Game appears in favorites
  4. Click X to remove from profile
  5. Navigate back to home
  6. Verify: Heart is outline (unfavorited)
Expected Result: Favorites sync across all views
Failure Indicators: Favorite doesn't appear or persist
Evidence: .sisyphus/evidence/task-10-cross-view-sync.png
```

**Commit**: YES
- Message: `feat(favorites): wire store to components`
- Files: `apps/client/src/components/home/GameCard.vue`, `apps/client/src/components/profile/FavoritesCarousel.vue`, `apps/client/src/views/ProfileView.vue`

---

- [x] 11. Implement most-played fallback

**What to do**:
- In favorites.store.ts: add `mostPlayedGames` computed or getter
- Query: `SELECT gameId, SUM(durationSeconds) as totalTime FROM game_sessions WHERE userId = $1 GROUP BY gameId ORDER BY totalTime DESC LIMIT 5`
- In FavoritesCarousel.vue: when `favorites` empty, show `mostPlayedGames`
- Add label: "Your Most Played" instead of "My Favorites"
- Limit to 5 games

**Must NOT do**:
- Do NOT show most-played when user has favorites
- Do NOT query all games (limit to 5)

**Recommended Agent Profile**:
- **Category**: `unspecified-high`
- **Skills**: [`typescript-expert`]

**Parallelization**:
- **Can Run In Parallel**: YES (but needs Task 2)
- **Parallel Group**: Wave 4
- **Blocks**: Task 12
- **Blocked By**: Tasks 2, 10

**References**:
- File: `packages/api/modules/favorites/favorites.routes.ts` - getMostPlayed procedure
- File: `apps/client/src/stores/favorites.store.ts` - Store to extend
- File: `apps/client/src/components/profile/FavoritesCarousel.vue` - Component to update

**Acceptance Criteria**:
- [ ] Store has `mostPlayedGames` computed
- [ ] API endpoint returns top 5 by duration
- [ ] Carousel shows most-played when favorites empty
- [ ] Label updates to "Your Most Played"
- [ ] Games sorted by play time descending

**QA Scenarios**:

```
Scenario: Most-played shown when no favorites
Tool: Playwright
Preconditions: User has no favorites, has played games
Steps:
  1. Ensure no favorites in store
  2. Navigate to /profile
  3. Wait for section
  4. Verify: "Your Most Played" label
  5. Verify: Games sorted by play time
Expected Result: Most-played games displayed
Failure Indicators: Empty state shown, wrong label
Evidence: .sisyphus/evidence/task-11-most-played.png
```

**Commit**: YES
- Message: `feat(favorites): add most-played fallback`
- Files: `packages/api/modules/favorites/favorites.routes.ts`, `apps/client/src/stores/favorites.store.ts`, `apps/client/src/components/profile/FavoritesCarousel.vue`

---

- [x] 12. Test full flow end-to-end

**What to do**:
- Test complete flow:
  1. Fresh user → no favorites → most-played shown
  2. Click heart → favorite added → appears in profile
  3. Remove from profile → gone from home
  4. Refresh page → favorites persisted
  5. Close session → duration tracked
- Fix any bugs found
- Verify all edge cases

**Must NOT do**:
- Do NOT skip error scenarios
- Do NOT assume it works without testing

**Recommended Agent Profile**:
- **Category**: `quick`
- **Skills**: []

**Parallelization**:
- **Can Run In Parallel**: YES
- **Parallel Group**: Wave 4
- **Blocks**: Task 13
- **Blocked By**: Tasks 10, 11

**Acceptance Criteria**:
- [ ] Complete flow tested manually
- [ ] All edge cases handled
- [ ] No console errors
- [ ] All QA scenarios pass

**QA Scenarios**:

```
Scenario: Full e2e flow
Tool: Playwright + Bash
Preconditions: Clean user state
Steps:
  1. Login as test user
  2. Verify: No favorites, most-played shown
  3. Favorite 3 games from home
  4. Navigate to profile
  5. Verify: All 3 favorites visible
  6. Remove 1 favorite
  7. Navigate to home
  8. Verify: Removed favorite heart is outline
  9. Reload page
  10. Verify: Favorites persisted
Expected Result: Complete flow works
Failure Indicators: Any step fails
Evidence: .sisyphus/evidence/task-12-e2e-flow.webm
```

**Commit**: YES (fix commits as needed)

---

- [x] 13. Final verification and cleanup

**What to do**:
- Run typecheck: `bun run typecheck`
- Run lint: `bun run lint`
- Run tests: `bun test` (if any)
- Verify all files committed
- Clean up any debug code
- Final QA review

**Acceptance Criteria**:
- [ ] Typecheck passes
- [ ] Lint passes
- [ ] No console.log statements
- [ ] All commits follow conventional format

**QA Scenarios**:

```
Scenario: Quality checks pass
Tool: Bash
Steps:
  1. Run: bun run typecheck
  2. Run: bun run lint
  3. Verify: No errors
Expected Result: All quality checks pass
Evidence: .sisyphus/evidence/task-13-quality.txt
```

**Commit**: YES (if any fixes)

---

## Final Verification Wave

> 4 review agents run in PARALLEL. ALL must APPROVE. Present consolidated results to user and get explicit "okay" before completing.

- [ ] F1. **Plan Compliance Audit** — `oracle`

Read the plan end-to-end. For each "Must Have": verify implementation exists (read file, curl endpoint, run command). For each "Must NOT Have": search codebase for forbidden patterns — reject with file:line if found. Check evidence files exist in .sisyphus/evidence/. Compare deliverables against plan.

**Output**: `Must Have [8/8] | Must NOT Have [5/5] | Tasks [13/13] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`

Run `tsc --noEmit` + `bun run lint` + `bun run typecheck`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, commented-out code, unused imports. Check AI slop: excessive comments, over-abstraction, generic names.

**Output**: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Typecheck [PASS/FAIL] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real Manual QA** — `unspecified-high` (+ `playwright` skill)

Start from clean state. Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Test cross-task integration. Test edge cases: empty state, invalid input, rapid actions.

**Output**: `Scenarios [26/26 pass] | Integration [PASS/FAIL] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`

For each task: read "What to do", read actual diff (git log/diff). Verify 1:1 — everything in spec was built, nothing beyond spec was built. Check "Must NOT do" compliance.

**Output**: `Tasks [13/13 compliant] | Contamination [CLEAN/N issues] | Unaccounted [CLEAN/N files] | VERDICT`

---

## Commit Strategy

1. `feat(db): add user_favorites table` — user_favorites.ts
2. `feat(sessions): track game session duration` — gameSession.service.ts
3. `feat(api): add favorites router` — favorites.routes.ts, orpc.router.ts
4. `chore(db): generate favorites migration` — migration file
5. `feat(store): add favorites store` — favorites.store.ts
6. `feat(ui): add heart icon to GameCard` — GameCard.vue
7. `feat(ui): add GSAP heart animation` — GameCard.vue
8. `feat(ui): add favorites carousel component` — FavoritesCarousel.vue
9. `feat(profile): integrate favorites section` — ProfileView.vue
10. `feat(favorites): wire store to components` — GameCard.vue, FavoritesCarousel.vue, ProfileView.vue
11. `feat(favorites): add most-played fallback` — favorites.routes.ts, favorites.store.ts, FavoritesCarousel.vue
12. `test(favorites): e2e verification` — (QA only)
13. `chore(favorites): final cleanup` — (if needed)

---

## Success Criteria

### Verification Commands
```bash
# Typecheck
bun run typecheck

# Lint
bun run lint

# Build
bun run build

# DB migrations applied
bun run db:migrate

# API test
curl -X POST http://localhost:3000/api/favorites/addFavorite \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"gameId":"test-game-123"}'

# UI test (Playwright - see QA scenarios)
```

### Final Checklist
- [ ] Heart icon visible on all game cards
- [ ] Clicking heart toggles favorite with animation
- [ ] Favorites persist across page reloads
- [ ] Favorites appear in ProfileView carousel
- [ ] Most-played games shown when no favorites
- [ ] Can remove favorites from carousel
- [ ] All QA scenarios pass with evidence
- [ ] No type errors or lint warnings
- [ ] All tests pass (if any exist)



