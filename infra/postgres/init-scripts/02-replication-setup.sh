#!/bin/bash
set -e

echo "--- CONFIGURING LOGICAL REPLICATION ---"

# Grant REPLICATION privilege to the main user
# The POSTGRES_USER is set via environment variable in docker-compose
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Grant replication privilege to the main user
    ALTER USER "$POSTGRES_USER" WITH REPLICATION;
    
    -- Create a replication user (optional, for dedicated replication connections)
    DO \$\$
    BEGIN
        IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'replicator') THEN
            CREATE USER replicator WITH REPLICATION LOGIN PASSWORD 'repl_password';
        END IF;
    END
    \$\$;
    
    -- Grant necessary permissions for logical replication
    GRANT CREATE ON DATABASE "$POSTGRES_DB" TO "$POSTGRES_USER";
    
    -- Note: Publication and subscription setup is typically done after tables are created
    -- This will be handled by the application or manually after schema setup
EOSQL

echo "--- LOGICAL REPLICATION CONFIGURATION COMPLETE ---"
echo "User '$POSTGRES_USER' now has REPLICATION privilege"
echo "Replication user 'replicator' created (if not exists)"
