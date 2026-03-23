#!/bin/bash
set -e

echo "--- RESETTING DATABASE PASSWORD TO MATCH ENVIRONMENT ---"

# Reset the password to match the POSTGRES_PASSWORD environment variable
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Reset password for the main user to match docker-compose environment
    ALTER USER "$POSTGRES_USER" WITH PASSWORD '$POSTGRES_PASSWORD';
EOSQL

echo "--- PASSWORD RESET COMPLETE ---"
echo "User '$POSTGRES_USER' password updated to match POSTGRES_PASSWORD environment variable"
