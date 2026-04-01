# Component Cleanup P0-P1

## TL;DR

> **Quick Summary**: Clean up dead code and reorganize misplaced components in `apps/client/src/components/`.
>
> **Deliverables**: Delete 5 dead files, clean commented-out imports in 2 files, move 1 component, delete 1 dead directory.
>
> **Estimated Effort**: Quick
> **Parallel Execution**: NO - sequential (small scope, all in same area)
> **Critical Path**: T1 → T2 → T3 → T4

---

## Context

### Original Request
"implement p0-p1" — component organization cleanup based on structural analysis.

### Interview Summary
- **P0**: Delete CashflowContainer2.vue & CashflowContainer3.vue (confirmed dead — only in auto-generated types, zero real usage). Clean commented-out icon imports in BattlesReel.vue and BattlesGameElement.vue.
- **P1**: Move AvatarImage.vue from components/ root to common/. Delete ui/animated-list/ directory (3 files — 100% dead code, not used anywhere in templates or imports).

### Research Findings
- `CashflowContainer` (v1) has 12 usages — v2/v3 were abandoned experiments
- `AvatarImage` has 5 importers using mixed relative/absolute paths
- `animated-list/` is genuinely dead — AnimatedList and Notification components not used anywhere
- `BattlesSpinner.vue` has a **latent bug**: references `IconGroupGradient` and `IconVersusGradient` in template (lines 143, 149) but these components don't exist in the codebase. **EXCLUDED from scope** — needs separate investigation.

### Metis Review
- **Edge case caught**: `animated-list/` is dead code, not "move to common/" — changed plan from merge to delete
- **Edge case caught**: `BattlesSpinner.vue` commented imports reference non-existent icons — can't uncomment, must exclude
- **Edge case caught**: `BetsElement.vue` uses relative import `../AvatarImage.vue` — must update to `@/components/common/AvatarImage.vue`

---

## Work Objectives

### Core Objective
Remove dead code and relocate misplaced components to improve `components/` directory clarity.

### Concrete Deliverables
- `common/CashflowContainer2.vue` deleted
- `common/CashflowContainer3.vue` deleted
- `battles/BattlesReel.vue` — 5 commented-out icon import lines removed
- `battles/BattlesGameElement.vue` — 3 commented-out icon import lines removed
- `AvatarImage.vue` moved from `components/` root to `components/common/`
- `ui/animated-list/` directory deleted (3 files: AnimatedList.vue, Notification.vue, index.ts)

### Definition of Done
- [ ] `bun run typecheck` passes
- [ ] No broken imports referencing old paths
- [ ] `ui/` directory is empty or removed

### Must Have
- All 5 AvatarImage imports updated to new path
- Git history preserved via `git mv` for AvatarImage move

### Must NOT Have (Guardrails)
- Do NOT touch BattlesSpinner.vue commented imports (latent bug — icons don't exist)
- Do NOT touch LoginBonusGames.vue (was initially flagged as dead but is used via defineAsyncComponent in ModalContainer.vue)
- Do NOT touch FormCheckRadio/FormCheckRadioGroup (used in SettingsView.vue)
- Do NOT create barrel exports in common/
- Do NOT refactor any components — only cleanup

---

## Verification Strategy

### Test Decision
- **Infrastructure exists**: YES (bun:test + vue-tsc)
- **Automated tests**: None (cleanup-only work)
- **Framework**: vue-tsc for type checking

### QA Policy
- Run `bun run typecheck` after all changes
- Verify no dangling imports via grep

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Sequential — all tasks in same files area):
├── Task 1: Delete CashflowContainer2/3
├── Task 2: Clean commented imports in BattlesReel.vue
├── Task 3: Clean commented imports in BattlesGameElement.vue
├── Task 4: Move AvatarImage.vue to common/ + update 5 imports
└── Task 5: Delete ui/animated-list/ directory

Wave 2 (Final verification):
└── Typecheck + grep verification
```

### Dependency Matrix
- T1-T5: Independent — no cross-dependencies

### Agent Dispatch Summary
- All tasks: `quick` category — single file changes, straightforward

---

## TODOs

- [ ] 1. Delete CashflowContainer2.vue and CashflowContainer3.vue

  **What to do**:
  - `rm apps/client/src/components/common/CashflowContainer2.vue`
  - `rm apps/client/src/components/common/CashflowContainer3.vue`
  - These are confirmed dead code — only referenced in auto-generated `components.d.ts`

  **Must NOT do**:
  - Delete CashflowContainer.vue (the original — has 12 usages)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: File deletion, no code changes

  **Parallelization**:
  - **Can Run In Parallel**: YES (with all other tasks)
  - **Parallel Group**: Wave 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `apps/client/src/components/common/CashflowContainer2.vue` — delete this file
  - `apps/client/src/components/common/CashflowContainer3.vue` — delete this file

  **Acceptance Criteria**:
  - [ ] `apps/client/src/components/common/CashflowContainer2.vue` does not exist
  - [ ] `apps/client/src/components/common/CashflowContainer3.vue` does not exist
  - [ ] `grep -r "CashflowContainer2\|CashflowContainer3" apps/client/src --include="*.vue" --include="*.ts"` returns only auto-generated types.d.ts entries (which will regenerate)

  **QA Scenarios**:
  ```
  Scenario: Verify dead files deleted
    Tool: Bash (ls)
    Preconditions: None
    Steps:
      1. ls apps/client/src/components/common/CashflowContainer2.vue → must fail
      2. ls apps/client/src/components/common/CashflowContainer3.vue → must fail
    Expected Result: Both files no longer exist
    Evidence: .sisyphus/evidence/task-1-deleted.txt
  ```

  **Commit**: group with T2-T5
  - Message: `refactor(client): clean dead code and relocate AvatarImage`

---

- [ ] 2. Clean commented-out imports in BattlesReel.vue

  **What to do**:
  - Remove lines 32-36 (5 commented icon imports) from `apps/client/src/components/battles/BattlesReel.vue`
  - These reference icons that don't exist (IconItemBlue, IconItemPurple, IconItemGreen, IconItemRed, IconItemYellow)

  **Must NOT do**:
  - Remove any non-commented code
  - Touch other parts of the file

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Remove 5 lines of comments

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `apps/client/src/components/battles/BattlesReel.vue:31-37` — script setup block, lines 32-36 are the commented imports

  **Acceptance Criteria**:
  - [ ] Lines 32-36 no longer contain commented-out icon imports
  - [ ] File still has valid `<script setup>` block

  **QA Scenarios**:
  ```
  Scenario: Verify commented imports removed
    Tool: Bash (grep)
    Preconditions: None
    Steps:
      1. grep -n "// import Icon" apps/client/src/components/battles/BattlesReel.vue → must return empty
    Expected Result: No commented-out icon imports remain
    Evidence: .sisyphus/evidence/task-2-clean.txt
  ```

  **Commit**: group with T1, T3-T5

---

- [ ] 3. Clean commented-out imports in BattlesGameElement.vue

  **What to do**:
  - Remove lines 163-165 (3 commented icon imports) from `apps/client/src/components/battles/BattlesGameElement.vue`
  - These reference: IconVersusGradient, IconGroupGradient, IconSpinner (none exist in codebase)

  **Must NOT do**:
  - Remove any non-commented code
  - Touch the active imports on lines 162, 166-168
  - Touch BattlesSpinner.vue (separate latent bug — excluded from scope)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Remove 3 lines of comments

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `apps/client/src/components/battles/BattlesGameElement.vue:160-168` — script setup block, lines 163-165 are commented imports

  **Acceptance Criteria**:
  - [ ] Lines 163-165 no longer contain commented-out icon imports
  - [ ] Active imports on lines 162, 166-168 are untouched

  **QA Scenarios**:
  ```
  Scenario: Verify commented imports removed
    Tool: Bash (grep)
    Preconditions: None
    Steps:
      1. grep -n "// import Icon" apps/client/src/components/battles/BattlesGameElement.vue → must return empty
    Expected Result: No commented-out icon imports remain
    Evidence: .sisyphus/evidence/task-3-clean.txt
  ```

  **Commit**: group with T1-T2, T4-T5

---

- [ ] 4. Move AvatarImage.vue to common/ and update imports

  **What to do**:
  - `git mv apps/client/src/components/AvatarImage.vue apps/client/src/components/common/AvatarImage.vue`
  - Update 5 import paths:
    - `apps/client/src/components/bets/BetsElement.vue:5` — `../AvatarImage.vue` → `@/components/common/AvatarImage.vue`
    - `apps/client/src/components/affiliates/AffiliatesReferredElement.vue:50` — `@/components/AvatarImage.vue` → `@/components/common/AvatarImage.vue`
    - `apps/client/src/components/battles/BattlesBetElement.vue:104` — `@/components/AvatarImage.vue` → `@/components/common/AvatarImage.vue`
    - `apps/client/src/components/battles/BattlesGameElement.vue:162` — `@/components/AvatarImage.vue` → `@/components/common/AvatarImage.vue`
    - `apps/client/src/components/blackjack/BlackjackSeatElement.vue:85` — `@/components/AvatarImage.vue` → `@/components/common/AvatarImage.vue`

  **Must NOT do**:
  - Change any component logic or template
  - Move any other components

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: File move + 5 import path updates

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `apps/client/src/components/AvatarImage.vue` — source file (37 lines)
  - `apps/client/src/components/bets/BetsElement.vue:5` — relative import `../AvatarImage.vue`
  - `apps/client/src/components/affiliates/AffiliatesReferredElement.vue:50` — `@/components/AvatarImage.vue`
  - `apps/client/src/components/battles/BattlesBetElement.vue:104` — `@/components/AvatarImage.vue`
  - `apps/client/src/components/battles/BattlesGameElement.vue:162` — `@/components/AvatarImage.vue`
  - `apps/client/src/components/blackjack/BlackjackSeatElement.vue:85` — `@/components/AvatarImage.vue`

  **Acceptance Criteria**:
  - [ ] `apps/client/src/components/AvatarImage.vue` does not exist
  - [ ] `apps/client/src/components/common/AvatarImage.vue` exists
  - [ ] All 5 importers point to `@/components/common/AvatarImage.vue`
  - [ ] No remaining references to `@/components/AvatarImage.vue` or `../AvatarImage.vue` in components/

  **QA Scenarios**:
  ```
  Scenario: Verify file moved and imports updated
    Tool: Bash (ls + grep)
    Preconditions: None
    Steps:
      1. ls apps/client/src/components/AvatarImage.vue → must fail (file moved)
      2. ls apps/client/src/components/common/AvatarImage.vue → must succeed
      3. grep -r "AvatarImage" apps/client/src/components --include="*.vue" | grep -v "common/AvatarImage" | grep "import" → must return empty (no old imports)
    Expected Result: File in new location, all imports updated
    Evidence: .sisyphus/evidence/task-4-moved.txt
  ```

  **Commit**: group with T1-T3, T5

---

- [ ] 5. Delete ui/animated-list/ directory (dead code)

  **What to do**:
  - Delete `apps/client/src/components/ui/animated-list/AnimatedList.vue`
  - Delete `apps/client/src/components/ui/animated-list/Notification.vue`
  - Delete `apps/client/src/components/ui/animated-list/index.ts`
  - Remove `apps/client/src/components/ui/` directory (will be empty after above)
  - These are confirmed dead — AnimatedList and Notification not used in any template or import

  **Must NOT do**:
  - Delete `apps/client/src/components/notifications/` (active directory with NotificationContainer.vue, NotificationItem.vue)

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Reason**: Directory deletion of dead code

  **Parallelization**:
  - **Can Run In Parallel**: YES
  - **Parallel Group**: Wave 1
  - **Blocks**: None
  - **Blocked By**: None

  **References**:
  - `apps/client/src/components/ui/animated-list/AnimatedList.vue` — delete
  - `apps/client/src/components/ui/animated-list/Notification.vue` — delete
  - `apps/client/src/components/ui/animated-list/index.ts` — delete
  - `apps/client/src/components/notifications/` — NOT touched (separate active directory)

  **Acceptance Criteria**:
  - [ ] `apps/client/src/components/ui/` directory does not exist
  - [ ] `apps/client/src/components/notifications/` is untouched

  **QA Scenarios**:
  ```
  Scenario: Verify ui/ directory removed
    Tool: Bash (ls)
    Preconditions: None
    Steps:
      1. ls apps/client/src/components/ui/ → must fail (directory removed)
      2. ls apps/client/src/components/notifications/ → must succeed (untouched)
    Expected Result: ui/ deleted, notifications/ preserved
    Evidence: .sisyphus/evidence/task-5-deleted.txt
  ```

  **Commit**: group with T1-T4

---

## Final Verification Wave

- [ ] F1. **Typecheck + Build**
  - Run `bun run typecheck` — must pass with zero errors
  - Run `bun run build` — must succeed
  - Run `bun run lint` — must pass

- [ ] F2. **Import Integrity Check**
  - `grep -r "AvatarImage" apps/client/src/components --include="*.vue" | grep "import" | grep -v "common/AvatarImage"` → empty
  - `grep -r "CashflowContainer2\|CashflowContainer3" apps/client/src --include="*.vue" --include="*.ts"` → only components.d.ts
  - `grep -rn "// import Icon" apps/client/src/components/battles/` → empty

---

## Known Issues (OUT OF SCOPE)

- **BattlesSpinner.vue latent bug**: Template references `IconGroupGradient` and `IconVersusGradient` (lines 143, 149) which don't exist in the codebase. Commented imports on lines 161-162 reference the same non-existent icons. This needs separate investigation — possibly creating the missing icon components or removing the dead template code.

---

## Commit Strategy

- **Single commit**: `refactor(client): clean dead code and relocate AvatarImage`
  - Files: CashflowContainer2.vue (deleted), CashflowContainer3.vue (deleted), BattlesReel.vue, BattlesGameElement.vue, AvatarImage.vue (moved to common/), BetsElement.vue, AffiliatesReferredElement.vue, BattlesBetElement.vue, BlackjackSeatElement.vue, ui/animated-list/ (deleted)
  - Pre-commit: `bun run typecheck`

---

## Success Criteria

### Verification Commands
```bash
bun run typecheck          # Expected: zero errors
bun run build              # Expected: success
ls apps/client/src/components/ui/ 2>/dev/null  # Expected: directory not found
ls apps/client/src/components/common/AvatarImage.vue  # Expected: file exists
```

### Final Checklist
- [ ] 2 dead files deleted (CashflowContainer2/3)
- [ ] 8 commented-out import lines removed (5 in BattlesReel, 3 in BattlesGameElement)
- [ ] AvatarImage.vue moved to common/, 5 imports updated
- [ ] ui/animated-list/ directory deleted (3 files)
- [ ] typecheck passes
- [ ] build succeeds
