# Hacksaw Games API Tests

Integration tests for Hacksaw game endpoints using real HTTP requests.

## Running Tests

```bash
# From project root - recommended (works from any directory)
bun run test:hacksaw

# Or from apps/server directory
cd apps/server
bun run test:hacksaw

# Run tests in watch mode (from apps/server)
bun run test:watch

# Or run directly with bun (from apps/server)
bun test tests/hacksaw.test.ts
```

**Make sure the server is running before running tests:**

```bash
# In another terminal
bun run dev
# Or
cd apps/server && bun run dev
```

## Test Configuration

The tests use `TEST_BASE_URL` environment variable to determine the server URL. Default: `http://localhost:3000`

```bash
# Test against local server
TEST_BASE_URL=http://localhost:3000 bun run test:hacksaw

# Test against staging
TEST_BASE_URL=https://staging.example.com bun run test:hacksaw
```

## Test Coverage

### Dynamic Loader Tests

- Load dynamic loader with valid game ID
- Handle invalid game IDs gracefully
- Support custom version parameters

### Static Game Files Tests

- All migrated games serve correct HTML
- Game assets load (UI, casino scripts, main.js)
- Vendor files accessible
- Content validation (meta tags, fonts, components)

### Response Headers Tests

- Proper cache headers for static assets
- CORS headers (when configured)

### Error Handling Tests

- 404 for non-existent games
- 404 for non-existent versions
- 404 for non-existent files

### Integration Tests

- Load game and all dependencies
- Verify critical scripts load
- Test multiple games

## Tested Games

| ID   | Name                  | Version |
| ---- | --------------------- | ------- |
| 1001 | SCRATCH! Platinum     | 1.11.0  |
| 1067 | Wanted Dead or a Wild | 1.43.0  |
| 1135 | The Bowery Boys       | 1.34.0  |
| 1160 | Gladiator Legends     | 1.32.0  |
| 1164 | Hand of Anubis        | 1.55.0  |
| 1172 | Dork Unit             | 1.36.0  |
| 1201 | Alpha Eagle           | 1.40.3  |

## Adding New Games

To add tests for a new game:

1. Add the game to the `games` array in `hacksaw.test.ts`
2. Ensure the game directory exists at `/hacksaw/{id}/{version}/`
3. Run tests to verify

## Pre-Test Checklist

- Server must be running on the configured `TEST_BASE_URL`
- All game files must be present in the correct directories
- No database changes required (tests are read-only)

## Notes

- Tests make actual HTTP requests to the server
- Tests verify Version B template structure for all games
- Tests check for migration indicators (font URLs, components, meta tags)
