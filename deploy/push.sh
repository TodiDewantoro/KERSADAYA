#!/usr/bin/env bash
# Build the image on this laptop (amd64), send it and the compose file to the server, restart.
# Usage: deploy/push.sh trace-server   (SSH host; files live in ~/kersadaya there)
# The server needs ~/kersadaya/.env first (see deploy/README.md).
set -euo pipefail
cd "$(dirname "$0")/.."
SERVER=${1:?usage: deploy/push.sh trace-server}

docker build --platform linux/amd64 -t kersadaya-prod .
ssh "$SERVER" 'mkdir -p ~/kersadaya && test -f ~/kersadaya/.env' || { echo "Create ~/kersadaya/.env on the server first"; exit 1; }
scp deploy/docker-compose.yml "$SERVER":kersadaya/docker-compose.yml
docker save kersadaya-prod | gzip | ssh "$SERVER" 'gunzip | docker load'
ssh "$SERVER" 'cd ~/kersadaya && docker compose up -d --remove-orphans && docker image prune -f >/dev/null && docker compose ps'
