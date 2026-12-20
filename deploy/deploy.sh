#!/usr/bin/env bash
# Push the code to the Spice Route CT and (re)build there.
# Usage: bash deploy/deploy.sh <proxmox-host> <ctid> [ssh-key]
# The CT must have Docker; deploy/.env must already exist inside it at /opt/spiceroute/deploy/.env
set -euo pipefail
HOST=${1:?proxmox host}; CT=${2:?ct id}; KEY=${3:-$HOME/.ssh/trademein_proxmox}
cd "$(dirname "$0")/.."
TAR=$(mktemp -t spiceroute.XXXX.tgz)
tar --exclude-from=.dockerignore --exclude=deploy/.env -czf "$TAR" Dockerfile .dockerignore package.json package-lock.json server web data/seed data/stores deploy
echo "bundle: $(du -h "$TAR" | cut -f1)"
scp -i "$KEY" -o BatchMode=yes "$TAR" "root@$HOST:/tmp/spiceroute.tgz"
ssh -i "$KEY" -o BatchMode=yes "root@$HOST" "pct push $CT /tmp/spiceroute.tgz /tmp/spiceroute.tgz && rm /tmp/spiceroute.tgz && pct exec $CT -- bash -c '
  set -e; mkdir -p /opt/spiceroute && cd /opt/spiceroute
  find . -mindepth 1 -maxdepth 1 ! -name deploy -exec rm -rf {} + ; find deploy -mindepth 1 ! -name .env -delete 2>/dev/null || true
  tar -xzf /tmp/spiceroute.tgz && rm /tmp/spiceroute.tgz
  test -f deploy/.env || { echo \"deploy/.env missing: copy deploy/.env.example and fill it in\"; exit 1; }
  docker compose -f deploy/docker-compose.yml --env-file deploy/.env up -d --build
  docker image prune -f >/dev/null
  sleep 8; curl -fsS http://127.0.0.1:8080/api/health && echo'"
rm -f "$TAR"
