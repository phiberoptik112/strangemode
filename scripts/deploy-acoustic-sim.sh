#!/usr/bin/env bash
##
## deploy-acoustic-sim.sh — Build AcousticSim on the Pi and publish under /acoustic_sim/
##
## Prerequisites on the Pi: git, Node.js 20+, npm.
##
## Usage (on Raspberry Pi):
##   export ACOUSTIC_SIM_REPO="${HOME}/src/acoustic_sim"   # default
##   export ACOUSTIC_SIM_PUBLISH_ROOT="/var/www/acoustic_sim_site"   # default
##   ./scripts/deploy-acoustic-sim.sh
##
## After first run, add the Nginx location block from nginx.conf (see comments
## "AcousticSim static bundle") pointing publish root at ACOUSTIC_SIM_PUBLISH_ROOT.
##
set -euo pipefail

ACOUSTIC_SIM_REPO="${ACOUSTIC_SIM_REPO:-${HOME}/src/acoustic_sim}"
ACOUSTIC_SIM_PUBLISH_ROOT="${ACOUSTIC_SIM_PUBLISH_ROOT:-/var/www/acoustic_sim_site}"
PATCH_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/acoustic_sim_patch"
REMOTE_URL="${ACOUSTIC_SIM_REMOTE:-https://github.com/phiberoptik112/acoustic_sim.git}"

if [[ ! -d "${PATCH_DIR}" ]]; then
  echo "error: patch directory not found: ${PATCH_DIR}" >&2
  exit 1
fi

if [[ ! -d "${ACOUSTIC_SIM_REPO}/.git" ]]; then
  echo "▶  Cloning acoustic_sim → ${ACOUSTIC_SIM_REPO}"
  mkdir -p "$(dirname "${ACOUSTIC_SIM_REPO}")"
  git clone --depth 1 "${REMOTE_URL}" "${ACOUSTIC_SIM_REPO}"
else
  echo "▶  Updating ${ACOUSTIC_SIM_REPO}"
  git -C "${ACOUSTIC_SIM_REPO}" pull --ff-only
fi

echo "▶  Applying strangemode patch (presets + /acoustic_sim/ base)"
cp -f "${PATCH_DIR}/vite.config.js" "${ACOUSTIC_SIM_REPO}/vite.config.js"
mkdir -p "${ACOUSTIC_SIM_REPO}/src/presets"
cp -f "${PATCH_DIR}/src/presets/SyntheticSpeakers.js" "${ACOUSTIC_SIM_REPO}/src/presets/SyntheticSpeakers.js"
cp -f "${PATCH_DIR}/src/presets/LVTSpeakers.js" "${ACOUSTIC_SIM_REPO}/src/presets/LVTSpeakers.js"

echo "▶  npm ci && npm run build"
(
  cd "${ACOUSTIC_SIM_REPO}"
  npm ci
  npm run build
)

echo "▶  Publishing dist → ${ACOUSTIC_SIM_PUBLISH_ROOT}/acoustic_sim/"
sudo mkdir -p "${ACOUSTIC_SIM_PUBLISH_ROOT}/acoustic_sim"
sudo rsync -a --delete "${ACOUSTIC_SIM_REPO}/dist/" "${ACOUSTIC_SIM_PUBLISH_ROOT}/acoustic_sim/"

echo "✔  AcousticSim published. Reload Nginx if needed: sudo systemctl reload nginx"
