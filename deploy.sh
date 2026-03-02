#!/usr/bin/env bash
##
## deploy.sh — Build and deploy strangemode.dev
##
## USAGE
##   ./deploy.sh                        # rsync mode (default)
##   ./deploy.sh --docker               # Docker mode (build image, push to Pi, restart container)
##   ./deploy.sh --docker pi@192.168.x.x
##
## MODE A — rsync (flat files, no Docker required on Pi)
##   Builds the Astro project locally and rsyncs dist/ to the Pi.
##
## MODE B — Docker
##   Builds a linux/arm64 Docker image, saves it as a tarball, scp's it to
##   the Pi, loads it, and restarts the container via docker compose.
##
set -euo pipefail

REMOTE="${2:-pi@strangemode.dev}"
DEST="/var/www/strangemode/"
IMAGE="strangemode-dev:latest"

# ─────────────────────────────────────────────────────────────
# MODE B — Docker deploy
# ─────────────────────────────────────────────────────────────
if [[ "${1:-}" == "--docker" ]]; then
  echo "▶  Building Docker image for linux/arm64..."
  docker buildx build \
    --platform linux/arm64 \
    --tag "${IMAGE}" \
    --load \
    .

  echo "▶  Saving image to tarball..."
  docker save "${IMAGE}" | gzip > /tmp/strangemode-dev.tar.gz

  echo "▶  Uploading to ${REMOTE}..."
  scp /tmp/strangemode-dev.tar.gz "${REMOTE}:/tmp/strangemode-dev.tar.gz"
  rm /tmp/strangemode-dev.tar.gz

  echo "▶  Loading image and restarting container on Pi..."
  ssh "${REMOTE}" bash << 'REMOTE_SCRIPT'
    set -e
    docker load < /tmp/strangemode-dev.tar.gz
    rm /tmp/strangemode-dev.tar.gz
    cd ~/strangemode   # adjust to wherever docker-compose.yml lives on the Pi
    docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --remove-orphans
REMOTE_SCRIPT

  echo "✔  Docker deploy complete."
  exit 0
fi

# ─────────────────────────────────────────────────────────────
# MODE A — rsync deploy (default)
# ─────────────────────────────────────────────────────────────
echo "▶  Building..."
npm run build

echo "▶  Deploying to ${REMOTE}:${DEST}"
rsync -avz --delete dist/ "${REMOTE}:${DEST}"

echo "✔  Deploy complete."
