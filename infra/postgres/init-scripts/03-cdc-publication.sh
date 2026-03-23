#!/bin/bash
set -e

echo "--- SETTING UP CDC PUBLICATION ---"

# Create the publication for CDC after tables exist
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
    -- Create publication for CDC if it doesn't exist
    DO \$\$
    BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'cashflow_api_pub') THEN
            CREATE PUBLICATION cashflow_api_pub FOR TABLE users, wallets;
            RAISE NOTICE 'Created publication cashflow_api_pub for users and wallets tables';
        ELSE
            RAISE NOTICE 'Publication cashflow_api_pub already exists';
        END IF;
    END
    \$\$;
    
    -- Verify publication was created
    SELECT pubname, puballtables, pubinsert, pubupdate, pubdelete 
    FROM pg_publication 
    WHERE pubname = 'cashflow_api_pub';
EOSQL

echo "--- CDC PUBLICATION SETUP COMPLETE ---"
echo "Publication 'cashflow_api_pub' is ready for logical replication"
