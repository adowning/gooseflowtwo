# CASHFLOW CLIENT — Vue 3 Mobile App

**Runtime:** Bun 1.2.10 • Vue 3 + Capacitor 8 (Android)

## OVERVIEW

Vue 3 mobile app (Android) with Composition API. Real-time casino gaming — game providers, live chat, cashier, affiliates.

## STACK

| Layer        | Tech                               |
| ------------ | ---------------------------------- |
| Framework    | Vue 3 (`<script setup lang="ts">`) |
| State        | Pinia + persistedstate             |
| Router       | Vue Router 4 (lazy-loaded)         |
| Styling      | Tailwind CSS 4 (CSS variables)     |
| Mobile       | Capacitor 8                        |
| Auto-imports | unplugin-vue-components            |

## STRUCTURE

```
src/
├── main.ts              # Entry
├── App.vue              # Root
├── router/index.ts      # Vue Router
├── stores/              # Pinia (19 stores)
├── views/               # Pages
├── components/          # 24 domain dirs
├── composables/         # Vue composables
├── layouts/             # Layout shells
├── libs/                # oRPC client
└── assets/              # CSS, images
```

## COMPONENT DOMAINS

```
components/
├── affiliates/ battles/ bets/ blackjack/ bonus/
├── cashier/ charts/ chat/ common/
├── games/ (hacksaw/, kickass/, pragmatic/, redtiger/, relax/, netgamefish/, nolimit/)
├── home/ icons/ layout/ notifications/
├── operators/ profile/ races/ rewards/
├── shop/ ui/ vip/
```

## STYLING

Tailwind CSS 4 — CSS variables, no config file.

- Theme: `--color-primary`, `--color-surface`, `--color-accent-*`
- Fonts: Onacona, FugazOne, Bronzier
- Custom: `.glass-card`, `.neon-glow`, `.card-hover-effect`

## NAMING

| Type        | Convention                     |
| ----------- | ------------------------------ |
| Vue files   | PascalCase (`UserProfile.vue`) |
| Components  | PascalCase                     |
| Stores      | camelCase (`useAuthStore`)     |
| CSS classes | kebab-case                     |

## ANTI-PATTERNS

| Never             | Instead                            |
| ----------------- | ---------------------------------- |
| Options API       | Composition API (`<script setup>`) |
| `any` type        | Proper TypeScript types            |
| Raw CSS           | Tailwind utility classes           |
| Sync routes       | Lazy-loaded routes                 |
| Skip auto-imports | Use unplugin-vue-components        |

## COMMANDS

```bash
bun run dev:client      # Vite dev server
bun run build           # Production build + cap copy
bun run typecheck       # vue-tsc validation
```
