# Playwright E2E Auth System

This directory contains utilities for running authenticated Playwright tests with a persistent test user.

## Quick Start for Agents

### Running Tests

```bash
# From packages/api directory
cd packages/api

# Run authenticated tests (auto-logs in test user)
bun playwright test --config scripts/playwright.config.ts --project=authenticated

# Run specific test file
bun playwright test --config scripts/playwright.config.ts e2e/examples/authenticated-example.pw.test.ts
```

### Writing Tests

Use the auth fixtures to get pre-authenticated pages:

```typescript
import { test, expect } from "../fixtures/auth-fixtures";

test("my authenticated test", async ({ authenticatedPage, testUser }) => {
  // Page is already logged in as test user
  await authenticatedPage.goto("http://localhost:5173/dashboard");

  // testUser contains credentials
  console.log(testUser.email); // agent-test@cashflow.local
  console.log(testUser.username); // agent_tester
});
```

### Available Fixtures

| Fixture                   | Description                                                |
| ------------------------- | ---------------------------------------------------------- |
| `authenticatedPage`       | Page with active session (cookies already set)             |
| `secondAuthenticatedPage` | Second independent authenticated page for multi-user tests |
| `testUser`                | Test user credentials object                               |

### Test User Credentials

- **Email:** `agent-test@cashflow.local`
- **Username:** `agent_tester`
- **Password:** `TestAgent123!`

The test user is created automatically on first run and reused across tests.

## Architecture

```
e2e/
├── setup/
│   ├── test-user.ts        # Test user creation/management
│   └── global-setup.ts     # Playwright global setup (runs once)
├── fixtures/
│   └── auth-fixtures.ts    # Playwright fixtures for auth
├── examples/
│   └── authenticated-example.pw.test.ts  # Usage examples
└── .auth/
    └── agent-user.json     # Saved session state (auto-generated)
```

### How It Works

1. **Global Setup** (`setup/global-setup.ts`):
   - Runs once before all tests
   - Ensures test user exists in database
   - Logs in via UI
   - Saves cookies/storage to `.auth/agent-user.json`

2. **Fixtures** (`fixtures/auth-fixtures.ts`):
   - Provides `authenticatedPage` with pre-loaded storage state
   - Creates isolated browser contexts for each test
   - Supports multiple concurrent authenticated sessions

3. **Test User Management** (`setup/test-user.ts`):
   - Creates deterministic test user if not exists
   - Idempotent - safe to run multiple times
   - Uses Better Auth API for proper user creation

## Environment Variables

| Variable         | Default                 | Description                    |
| ---------------- | ----------------------- | ------------------------------ |
| `E2E_CLIENT_URL` | `http://localhost:5173` | Client app URL                 |
| `DATABASE_URL`   | -                       | Database connection (required) |
| `REDIS_URL`      | -                       | Redis connection (required)    |

## Multi-User Testing

For tests requiring multiple authenticated users:

```typescript
test("multi-user interaction", async ({
  authenticatedPage: user1,
  secondAuthenticatedPage: user2,
}) => {
  await user1.goto("/game-room");
  await user2.goto("/game-room");

  // Both users are logged in as the same test user
  // For different users, create additional test accounts
});
```

## Troubleshooting

### Auth state not found

Delete `.auth/agent-user.json` and re-run tests to regenerate.

### Test user creation fails

Ensure database and Redis are running:

```bash
docker compose up -d
```

### Login form selectors changed

Update selectors in `setup/global-setup.ts` if the login page UI changes.
