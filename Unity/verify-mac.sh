#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
bin="$root/output/unity/mac/Frontline.app/Contents/MacOS/Frontline"
mode=${1:-boot}
case "$mode" in
  control) marker="CONTROL COMPLETE valid=True"; limit=110 ;;
  yard) marker="YARD COMPLETE valid=True"; limit=60 ;;
  bounty) marker="BOUNTY COMPLETE valid=True"; limit=80 ;;
  boot) marker="FRONTLINE BOOT OK"; limit=60 ;;
  spatial) marker="FRONTLINE SPATIAL OK"; limit=50 ;;
  crossfire) marker="FRONTLINE CROSSFIRE OK"; limit=135 ;;
  *) echo 'Usage: bash Unity/verify-mac.sh [boot|crossfire|spatial|yard|bounty|control]' >&2; exit 2 ;;
esac
export FRONTLINE_QA="${FRONTLINE_QA:-$root/output/unity/$mode-$(date +%Y%m%d%H%M%S)}"
if [[ -e "$FRONTLINE_QA/Player.log" ]]; then
  echo 'Choose a fresh evidence directory.' >&2
  exit 2
fi
mkdir -p "$FRONTLINE_QA"
file "$bin" > "$FRONTLINE_QA/architecture.txt"
sandbox-exec -p '(version 1)(allow default)(deny network-outbound (remote ip "*:*"))' \
  "$bin" "-qa-$mode" -screen-fullscreen 0 -screen-width 1360 -screen-height 860 \
  -logFile "$FRONTLINE_QA/Player.log" > "$FRONTLINE_QA/console.log" 2>&1 &
pid=$!
for ((i=0; i<limit; i++)); do
  if ! kill -0 "$pid" 2>/dev/null; then break; fi
  sleep 1
done
if kill -0 "$pid" 2>/dev/null; then
  kill -TERM "$pid"
  echo 'Player timeout' >&2
  exit 1
fi
wait "$pid"
log="$FRONTLINE_QA/Player.log"
grep "$marker" "$log"
if grep -Ei 'exception|error|unable to load font|can.t generate mesh|voice limit reached' "$log"; then exit 1; fi
test -s "$FRONTLINE_QA/menu.png"
if [[ "$mode" == control ]]; then
  for frame in squad squad-alt contest tether swap-187 swap-300 fight-alt hold control-paused control-end control-loss retake; do
    test -s "$FRONTLINE_QA/$frame.png"
  done
  for event in tide-dome tide-flank tide-tether tide-swap tide-respawn tide-rally victory defeat; do
    grep -Fq "\"$event\"" "$FRONTLINE_QA/route.jsonl"
  done
  if [[ "${FRONTLINE_MIX:-0}" == 1 ]]; then test -s "$FRONTLINE_QA/mix.wav"; fi
fi
if [[ "$mode" == bounty || "$mode" == crossfire ]]; then
  for frame in bounty-pick bounty-alt bounty-fail cash-timeout cash-death ace gold-return clear-1 clear-2 clear-3 bank-1 bank-2 bank-3; do
    test -s "$FRONTLINE_QA/$frame.png"
  done
  test "$(grep -c 'BOUNTY route=.*valid=True' "$log")" = 3
  test "$(grep -c 'BOUNTY loss=.*bank=0 valid=True' "$log")" = 2
  for event in break-counter break-pierce deflected raise-stakes cash-west; do
    grep -Fq "\"$event\"" "$FRONTLINE_QA/route.jsonl"
  done
fi
if [[ "$mode" == crossfire ]]; then
  for frame in choose choose-alt choose-echo dome cross-lanes yard yard-alt yard-cover yard-fail yard-ramp yard-bait yard-echo yard-carry yard-clear yard-exit yard-west-end yard-end beacons beacons-alt bay-end bridge bridge-alt bridge-locked bridge-safe bridge-end bridge-failed departure departure-far parry-ready parry-armed parry-success focus pause-raid echo-window echo-window-alt skyfall-end-alt start left sync end restart defeat storm counter exposed storm-end gold perfect menu-alt start-alt end-alt storm-alt storm-end-alt impact paused finisher miss skyfall jammer relay arm pair triple escorts breach blast skyfall-end battery pulse weakened second-cell second-cell-alt centre-cell strike-warning retry retry-alt trained trained-alt paused-alt; do test -s "$FRONTLINE_QA/$frame.png"; done
  for cue in focus linkburst rifle sync clear rewind echo incoming impact hurt reflect link dash reload horizon drive rush; do test -s "$FRONTLINE_QA/$cue.wav"; done
  if [[ "${FRONTLINE_MIX:-0}" == 1 ]]; then
    test -s "$FRONTLINE_QA/mix.wav"
    test -s "$FRONTLINE_QA/mix.csv"
  fi
  grep -q '"action":"victory"' "$FRONTLINE_QA/route.jsonl"
  grep -q '"action":"restart"' "$FRONTLINE_QA/route.jsonl"
fi
if [[ "$mode" == spatial ]]; then python3 "$root/Unity/spatial.py" "$FRONTLINE_QA"; fi
echo "Verified $mode in $FRONTLINE_QA"
