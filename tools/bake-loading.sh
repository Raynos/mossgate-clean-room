#!/usr/bin/env bash
# Re-bake the loading screen's stills (public/loading-p.jpg, public/loading-d.jpg) from the game's
# own title camera, so the loading screen and the title are one picture. Run it after any change
# to the look, with a dev server up:
#
#   pnpm dev --port 5193 --strictPort &
#   LOOK_PORT=5193 LOOK_SESSION=mg-u tools/bake-loading.sh
#
# `?title=1&bake=1` opens the title on a fresh save and holds its shot at its first pose with no
# words over it (src/game/title.ts); the loading screen lays the same logo over the still.
set -euo pipefail
cd "$(dirname "$0")/.."
export AGENT_BROWSER_SESSION="${LOOK_SESSION:-mossgate}"
BASE="http://localhost:${LOOK_PORT:-5183}/"
shot() { # name width height scale
  agent-browser open "${BASE}?title=0" >/dev/null
  agent-browser set viewport "$2" "$3" "$4" >/dev/null
  agent-browser eval "localStorage.clear(); 1" >/dev/null
  agent-browser open "${BASE}?title=1&bake=1" >/dev/null
  agent-browser wait --fn "window.__mg !== undefined && !document.getElementById('boot')" >/dev/null
  agent-browser wait 4000 >/dev/null
  agent-browser screenshot "public/$1.png" >/dev/null
  # a JPEG small enough for the first paint
  sips -s format jpeg -s formatOptions 72 "public/$1.png" --out "public/$1.jpg" >/dev/null
  rm "public/$1.png"
  echo "baked: public/$1.jpg"
}
mkdir -p public
shot loading-p 402 874 2
shot loading-d 1600 1000 1
agent-browser close >/dev/null
