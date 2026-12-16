#!/usr/bin/env bash
# Run the whole studio on this computer. Needs Docker. Usage: ./start.sh [--no-share]
#   default      app at http://localhost:3000 + a public share link for guests
#   --no-share   local only (guests on your Wi-Fi can use http://<your-ip>:3000)
set -euo pipefail
cd "$(dirname "$0")"
command -v docker >/dev/null || { echo "Install Docker first: https://docs.docker.com/get-docker/"; exit 1; }
rand() { openssl rand -hex "$1"; }

# --- first run: secrets + storage config -------------------------------------
mkdir -p data
if [ ! -f .env ]; then
  cat > .env <<ENV
PG_PASSWORD=$(rand 16)
AUTH_SECRET=$(rand 32)
SELFHOST_ENCRYPTION_KEY=$(rand 32)
LK_KEY=studio$(rand 4)
LK_SECRET=$(rand 24)
GARAGE_KEY_ID=GK$(rand 12)
GARAGE_SECRET=$(rand 32)
GARAGE_RPC_SECRET=$(rand 32)
# GROQ_API_KEY=   (add for AI transcripts + captions)
ENV
  chmod 600 .env
fi
set -a; . ./.env; set +a
cat > data/garage.toml <<TOML
metadata_dir = "/var/lib/garage/meta"
data_dir = "/var/lib/garage/data"
db_engine = "sqlite"
replication_factor = 1
rpc_bind_addr = "0.0.0.0:3901"
rpc_public_addr = "127.0.0.1:3901"
rpc_secret = "$GARAGE_RPC_SECRET"
[s3_api]
s3_region = "garage"
api_bind_addr = "0.0.0.0:3900"
TOML

# --- public address ------------------------------------------------------------
export LAN_IP="${LAN_IP:-$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo 127.0.0.1)}"   # LiveKit media address for browsers on this Wi-Fi
export PUBLIC_URL=http://localhost:3000
docker compose build
if [ "${1:-}" != "--no-share" ]; then
  docker compose --profile share up -d gateway tunnel
  echo -n "Opening share link"
  for _ in $(seq 1 40); do
    url=$(docker compose logs tunnel 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | grep -v '://api\.' | tail -1 || true)
    [ -n "$url" ] && break; echo -n .; sleep 2
  done; echo
  [ -n "${url:-}" ] && PUBLIC_URL=$url || echo "Could not open a share link; continuing local-only."
fi
export LIVEKIT_URL="${REMOTE_LIVEKIT_URL:-${PUBLIC_URL/http/ws}}"   # http->ws, https->wss

# --- start everything ----------------------------------------------------------
docker compose up -d
echo -n "Preparing storage"
until docker compose exec -T garage /garage status >/dev/null 2>&1; do echo -n .; sleep 2; done; echo
g() { docker compose exec -T garage /garage "$@"; }
if ! g bucket info studio >/dev/null 2>&1; then
  node_id=$(g node id -q | cut -d@ -f1)
  g layout assign -z local -c 500G "$node_id" >/dev/null
  g layout apply --version 1 >/dev/null
  g bucket create studio >/dev/null
  g key import --yes -n studio "$GARAGE_KEY_ID" "$GARAGE_SECRET" >/dev/null
  g bucket allow --read --write --owner studio --key studio >/dev/null
fi
until docker compose exec -T api node set-cors.mjs >/dev/null 2>&1; do echo -n .; sleep 3; done

echo
echo "  Studio on this computer:  http://localhost:3000   (first account you create owns it)"
[ "$PUBLIC_URL" != "http://localhost:3000" ] && echo "  Link guests can open:     $PUBLIC_URL   (changes every time you start)"
echo "  Recordings are stored in: $(pwd)/data/garage"
echo "  Stop with: kill $(cat data/ipwatch.pid); docker compose --profile share down"

# Follow this computer's IP if you change networks, so calls keep connecting.
[ -f data/ipwatch.pid ] && kill "$(cat data/ipwatch.pid)" 2>/dev/null || true
LAN_IP="$LAN_IP" PUBLIC_URL="$PUBLIC_URL" nohup ./ipwatch.sh > data/ipwatch.log 2>&1 &
echo $! > data/ipwatch.pid

# Live captions (LiveScript) while a space is live.
[ -f data/captionwatch.pid ] && kill "$(cat data/captionwatch.pid)" 2>/dev/null || true
LS_DIR="${LIVESCRIPT_DIR:-$(pwd)/livescript}"
# First start: install LiveScript (python env + speech model). Non-fatal: the studio works without it.
[ -x "$LS_DIR/.venv/bin/python" ] || { echo "Installing live captions (one time)..."; "$LS_DIR/setup.sh" >/dev/null 2>&1 || echo "  (live captions not installed; see local/livescript/setup.sh)"; }
if [ -x "$LS_DIR/.venv/bin/python" ]; then
  PUBLIC_URL="$PUBLIC_URL" nohup ./captionwatch.sh > data/captionwatch.log 2>&1 &
  echo $! > data/captionwatch.pid
fi
