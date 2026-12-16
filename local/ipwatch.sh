#!/usr/bin/env bash
# Keeps LiveKit advertising this computer's CURRENT IP. If you switch Wi-Fi/hotspot, the media
# address changes; this notices within a few seconds and restarts only the livekit container.
# Started by start.sh (one copy at a time). Stop: kill $(cat local/data/ipwatch.pid)
cd "$(dirname "$0")"
current_ip() { ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo 127.0.0.1; }
set -a; . ./.env; set +a
export PUBLIC_URL="${PUBLIC_URL:-http://localhost:3000}"
last="${LAN_IP:-$(current_ip)}"
while sleep 5; do
  docker info >/dev/null 2>&1 || continue
  now=$(current_ip)
  if [ "$now" != "$last" ]; then
    echo "$(date '+%H:%M:%S') network changed $last -> $now, restarting livekit"
    LAN_IP="$now" LIVEKIT_URL="${LIVEKIT_URL:-}" docker compose up -d --no-deps livekit >/dev/null 2>&1 && last="$now"
  fi
done
