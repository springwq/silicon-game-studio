#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
version=$(awk '/^m_EditorVersion:/ {print $2}' "$root/Unity/ProjectSettings/ProjectVersion.txt")
editor=${UNITY_EDITOR:-"/Applications/Unity/Hub/Editor/$version/Unity.app/Contents/MacOS/Unity"}
case "${1:-}" in
  mac)
    target=StandaloneOSX
    xcrun clang -fobjc-arc -fblocks -O2 -arch arm64 -arch x86_64 \
      -mmacosx-version-min=11 -framework Cocoa -bundle \
      "$root/Unity/Native/SkyportAim.m" -o "$root/Unity/Assets/SkyportAim.bundle"
    ;;
  win) target=StandaloneWindows64 ;;
  *) echo 'Usage: bash Unity/build.sh mac|win' >&2; exit 2 ;;
esac
mkdir -p "$root/output/unity/$1"
log="$root/output/unity/$1.log"
"$editor" -batchmode -nographics -quit -projectPath "$root/Unity" \
  -buildTarget "$target" -executeMethod FrontlineBuild.Build -logFile "$log" || {
    tail -70 "$log" >&2
    exit 1
  }
grep 'FRONTLINE BUILD' "$log"
