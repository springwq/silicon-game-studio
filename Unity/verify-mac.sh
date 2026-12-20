#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
bin="$root/output/unity/mac/Frontline.app/Contents/MacOS/Frontline"
export FRONTLINE_QA="${FRONTLINE_QA:-$root/output/unity/boot-$(date +%Y%m%d%H%M%S)}"
mkdir -p "$FRONTLINE_QA"
file "$bin" > "$FRONTLINE_QA/architecture.txt"
sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip "*:*"))' \
  "$bin" -qa-boot -screen-fullscreen 0 -screen-width 1360 -screen-height 860 \
  -logFile "$FRONTLINE_QA/Player.log" > "$FRONTLINE_QA/console.log" 2>&1 &
pid=$!
for ((i=0; i<60; i++)); do
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
if kill -0 "$pid" 2>/dev/null; then
  kill -TERM "$pid"
  echo 'Boot timeout' >&2
  exit 1
fi
wait "$pid"
log="$FRONTLINE_QA/Player.log"
grep 'FRONTLINE BOOT OK' "$log"
if grep -Ei 'exception|error|unable to load font|can.t generate mesh' "$log"; then exit 1; fi
test -s "$FRONTLINE_QA/menu.png"
echo "Boot verified: $FRONTLINE_QA"
