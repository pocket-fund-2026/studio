#!/usr/bin/env bash
# Starts LiveScript (live captions) while any Openside space is LIVE, stops it when none is.
# Started by start.sh. Stop: kill $(cat local/data/captionwatch.pid)
# Env: LIVESCRIPT_DIR (default local/livescript), LIVESCRIPT_INPUT (input device name, e.g. BlackHole)
cd "$(dirname "$0")"
LS_DIR="${LIVESCRIPT_DIR:-$(pwd)/livescript}"
PY="$LS_DIR/.venv/bin/python"
[ -x "$PY" ] || { echo "LiveScript not set up at $LS_DIR"; exit 1; }
set -a; . ./.env; set +a
export PUBLIC_URL="${PUBLIC_URL:-http://localhost:3000}" LIVEKIT_URL="${LIVEKIT_URL:-}"
pid=""
live_count() {
  docker compose exec -T postgres psql -U studio -d studio -tA \
    -c "select count(*) from \"Space\" where status='LIVE'" 2>/dev/null | tr -d '[:space:]'
}
while sleep 3; do
  n=$(live_count); n=${n:-0}
  running=0; [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null && running=1
  if [ "$n" -gt 0 ] && [ "$running" = 0 ]; then
    echo "$(date '+%H:%M:%S') space live -> starting LiveScript"
    (cd "$LS_DIR" && exec "$PY" LivescriptV2.01.py) >> "$LS_DIR/run.log" 2>&1 &
    pid=$!
  elif [ "$n" = 0 ] && [ "$running" = 1 ]; then
    echo "$(date '+%H:%M:%S') no live space -> stopping LiveScript"
    kill "$pid" 2>/dev/null; pid=""
  fi
done
