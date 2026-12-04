#!/usr/bin/env bash
# One staged frame for judging the look (cameras in tools/look/stage.js).
# usage: tools/look/shot.sh <cam> <d|p|l> <out.jpg> [query-extra] [js-before-staging]
#   LOOK_PORT (5183), LOOK_SESSION (mossgate), WAIT ms (3500), TIER=low, HUD=1 keep the HUD,
#   STAGE=<file.js> a staging script of your own in place of stage.js (it must set window.__staged)
#   d is 1440x900 at 1x, p is 402x874 at 2x, l is 874x402 at 2x.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/../.." && pwd)"
CAM="$1"; VIEW="$2"; OUT="$3"; QX="${4:-}"; EXTRA="${5:-}"
export AGENT_BROWSER_SESSION="${LOOK_SESSION:-mossgate}"
PORT="${LOOK_PORT:-5183}"
case "$VIEW" in
  d) W=1440; H=900; D=1; Q="?title=0&hud=desktop" ;;
  l) W=874; H=402; D=2; Q="?title=0" ;;
  *) W=402; H=874; D=2; Q="?title=0" ;;
esac
[ -n "$QX" ] && Q="$Q&$QX"
TMP="$(mktemp -d)"
for try in 1 2 3; do
  agent-browser open "http://localhost:$PORT/$Q" >/dev/null
  agent-browser set viewport "$W" "$H" "$D" >/dev/null
  agent-browser wait --fn "window.__mg !== undefined && window.__mg.time > 1 && !document.getElementById('boot')" >/dev/null
  { echo "window.__media = { frame: 0, now: () => performance.now() }; window.__CAM='$CAM'; window.__TIER='${TIER:-}'; window.__HUD=${HUD:-0}; $EXTRA"; cat "$REPO/tools/media/adapter.js" "${STAGE:-$REPO/tools/look/stage.js}"; } >> "$TMP/run.js"
  agent-browser eval --stdin < "$TMP/run.js" >/dev/null || true
  agent-browser wait "${WAIT:-3500}" >/dev/null
  agent-browser screenshot "$TMP/shot.png" >/dev/null
  # an edit elsewhere reloads the page and drops the staging: shoot again
  if [ "$(agent-browser eval "String(window.__CAM === '$CAM' && window.__staged === true)")" = '"true"' ]; then break; fi
  echo "retry $try"; : > "$TMP/run.js"
done
sips -s format jpeg -s formatOptions 85 "$TMP/shot.png" --out "$OUT" >/dev/null
agent-browser errors 2>/dev/null | head -8 || true
agent-browser console 2>/dev/null | grep -i -E "error|THREE|shader" | head -12 || true
agent-browser close >/dev/null 2>&1 || true
echo "shot: $OUT"
