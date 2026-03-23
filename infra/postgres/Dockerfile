FROM postgres:17

# Install jq to parse JSON files
RUN apt-get update && apt-get install -y jq && rm -rf /var/lib/apt/lists/*

# Copy PostgreSQL configuration files
COPY pg_hba.conf /etc/postgresql/pg_hba.conf
COPY postgresql.conf /etc/postgresql/postgresql.conf

# We do NOT copy init scripts here anymore.
# They are mounted via docker-compose to prevent caching issues.
