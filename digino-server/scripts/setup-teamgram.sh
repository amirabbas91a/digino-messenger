#!/usr/bin/env bash
set -euo pipefail

# Installs and starts the official open-source Teamgram MTProto server
# Required ONLY if you want native Android (digino-android), macOS (digino-macos),
# and Windows (digino-windows / Unigram) apps to connect to your own MTProto server.
# Recommended VPS spec: 4+ GB RAM, 2+ vCPU.

TARGET_DIR="$(cd "$(dirname "$0")/.." && pwd)/teamgram-server"
if [ ! -d "$TARGET_DIR" ]; then
  git clone --depth=1 https://github.com/teamgram/teamgram-server.git "$TARGET_DIR"
fi

cd "$TARGET_DIR"
echo "Starting Teamgram infrastructure (Kafka, Etcd, MySQL, Redis, MinIO)..."
docker compose -f docker-compose-env.yaml up -d
echo "Waiting 20s for database initialization..."
sleep 20
echo "Building and starting Teamgram MTProto server on port 10443..."
docker compose up -d --build
echo ""
echo "Teamgram MTProto server started on port 10443."
echo "Note: In Teamgram default setup, no SMS provider is needed — test/auto login code is 12345."
