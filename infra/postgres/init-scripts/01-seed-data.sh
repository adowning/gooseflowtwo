#!/bin/bash
set -e

echo "--- STARTING JSON SEEDING (Live Mount) ---"

DATA_DIR="/docker-entrypoint-initdb.d/seed-data"

if [ -d "$DATA_DIR" ]; then
    for json_file in "$DATA_DIR"/*.json; do
        if [ -f "$json_file" ]; then
            TABLE_NAME=$(basename "$json_file" .json)
            echo "Seeding table: $TABLE_NAME from $json_file"
            
            # Use jq with --arg for safe quoting
            jq -c '.[]' "$json_file" | while read -r row; do
                
                KEYS=$(echo "$row" | jq -r 'keys | join(", ")')
                
                VALUES=$(echo "$row" | jq -r --arg q "'" '
                    to_entries 
                    | sort_by(.key) 
                    | map(.value) 
                    | map(
                        if . == null then "NULL" 
                        elif type == "string" then ($q + (. | gsub($q; $q+$q)) + $q)
                        elif type == "object" or type == "array" then ($q + (. | tostring | gsub($q; $q+$q)) + $q)
                        else . 
                        end
                    ) 
                    | join(", ")
                ')
                
                QUERY="INSERT INTO \"$TABLE_NAME\" ($KEYS) VALUES ($VALUES) ON CONFLICT DO NOTHING;"
                psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "$QUERY"
            done
        fi
    done
else
    echo "No seed-data directory found."
fi

echo "--- JSON SEEDING COMPLETE ---"
