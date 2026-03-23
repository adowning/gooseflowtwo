#!/usr/bin/env bash
export NVIDIA_API_KEY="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"
export INDEXER_ROOT_DIR="/home/ash/Documents/focused"
export QDRANT_URL="http://localhost:6333"
export INDEXER_DB_PATH="/home/ash/Documents/focused/packages/indexer/indexer.db"
export PATH="/home/ash/.bun/bin:/usr/local/bin:/usr/bin:/bin"

cd /home/ash/Documents/focused/packages/indexer
exec /home/ash/.bun/bin/bun run src/bootstrap.ts --api
