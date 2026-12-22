#!/bin/bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
version=$(awk '/^m_EditorVersion:/ {print $2}' "$root/Unity/ProjectSettings/ProjectVersion.txt")
editor=${UNITY_EDITOR:-"/Applications/Unity/Hub/Editor/$version/Unity.app/Contents/MacOS/Unity"}
project="$root/Unity"
case "${1:-}" in
  mac)
    target=StandaloneOSX
    xcrun clang -fobjc-arc -fblocks -O2 -arch arm64 -arch x86_64 \
      -mmacosx-version-min=11 -framework Cocoa -bundle \
      "$root/Unity/Native/SkyportAim.m" -o "$root/Unity/Assets/SkyportAim.bundle"
    ;;
  win) target=StandaloneWindows64 ;;
  web)
    target=WebGL
    # Keep platform switches, generated assets and browser player settings out of desktop builds.
    project="$root/output/web-build/Unity"
    mkdir -p "$project"
    rsync -a --delete --exclude 'SkyportAim.bundle*' "$root/Unity/"{Assets,Packages,ProjectSettings} "$project/"
    mkdir -p "$project/Assets/Plugins"
    cp "$root/frontline/art/sky.png" "$project/Assets/Resources/sky.bytes"
    cp "$root/Unity/Web/link.xml" "$project/Assets/"
    cp "$root/Unity/Web/Skyport.jslib" "$project/Assets/Plugins/"
    ;;
  *) echo 'Usage: bash Unity/build.sh mac|win|web' >&2; exit 2 ;;
esac
mkdir -p "$root/output/unity/$1"
log="$root/output/unity/$1.log"
"$editor" -batchmode -nographics -quit -projectPath "$project" \
  -buildTarget "$target" -executeMethod FrontlineBuild.Build -logFile "$log" || {
    tail -70 "$log" >&2
    exit 1
  }
grep 'FRONTLINE BUILD' "$log"
if [[ "$1" == web ]]; then
  out="$root/output/unity/web"
  built="$root/output/web-build/output/unity/web"
  rsync -a --delete "$built/"{Build,StreamingAssets} "$out/"
  cp "$root/Unity/Web/"{index.html,style.css,game.js,mouse.js,mark.svg} "$root/frontline/art/kestrel.png" "$out/"
fi
