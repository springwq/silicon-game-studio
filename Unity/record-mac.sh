#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
bin="$root/output/unity/mac/Frontline.app/Contents/MacOS/Frontline"
args=()
case "${2:-skyfall}" in
  control) args=(-control) ;;
  bounty) args=(-bounty) ;;
  signal) args=(-signal) ;;
  training) args=(-training) ;;
  skyfall) args=(-skyfall) ;;
  *) exit 2 ;;
esac
if [[ $# = 0 || $# -gt 2 || "$1" != /* || -e "$1" ]]; then
  echo 'Usage: bash Unity/record-mac.sh /absolute/path/to/new-folder [training|skyfall|signal|bounty|control]' >&2
  exit 2
fi
for tool in python3 ffmpeg ffprobe sandbox-exec; do command -v "$tool" >/dev/null; done
test -x "$bin"
mkdir "$1"
cd "$1"
export FRONTLINE_QA="$PWD/raw"
sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip "*:*"))' \
  "$bin" -qa-showcase "${args[@]}" -screen-fullscreen 0 -screen-width 1280 -screen-height 720 \
  -logFile "$PWD/Player.log" > console.log 2>&1 &
player=$!
trap 'kill -TERM "$player" 2>/dev/null || true' EXIT
for ((i=0; i<80; i++)); do
  kill -0 "$player" 2>/dev/null || break
  sleep 1
done
if kill -0 "$player" 2>/dev/null; then echo 'Capture timed out' >&2; exit 1; fi
trap - EXIT
wait "$player"
grep 'FRONTLINE SHOWCASE OK' Player.log
if grep -Ei 'exception|error|unable to load font' Player.log; then exit 1; fi
python3 "$root/Unity/assemble.py" raw
