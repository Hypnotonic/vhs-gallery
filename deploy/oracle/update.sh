#!/bin/bash
# Brings the site up to date with GitHub. Cron on the server runs it every few minutes.
set -euo pipefail
cd "$(dirname "$0")"

# Never two at a time
exec 9> /tmp/vhs-update.lock
flock -n 9 || exit 0

git pull -q --ff-only
docker compose pull -q
docker compose up -d --quiet-pull --remove-orphans
docker image prune -f > /dev/null
