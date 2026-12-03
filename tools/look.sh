#!/usr/bin/env bash
# One look at the game in a phone-sized browser, then close it.
# usage: tools/look.sh <out.png> [js-file-to-eval-before-shot] [wait-ms] [width] [height] [url-query]
# More shots in the same look: pass extra "js-file:out.png" pairs via LOOK_MORE="a.js:a.png b.js:b.png".
set -euo pipefail
OUT="${1:?out.png}"; JS="${2:-}"; WAIT="${3:-1500}"; W="${4:-402}"; H="${5:-874}"; Q="${6:-}"
# Lanes working side by side each set their own LOOK_PORT and LOOK_SESSION.
export AGENT_BROWSER_SESSION="${LOOK_SESSION:-mossgate}"
URL="http://localhost:${LOOK_PORT:-5183}/${Q}"
agent-browser open "$URL" >/dev/null
agent-browser set viewport "$W" "$H" 2 >/dev/null
agent-browser wait --fn "window.__mg !== undefined" >/dev/null
if [ -n "$JS" ]; then agent-browser eval --stdin < "$JS" || true; fi
agent-browser wait "$WAIT" >/dev/null
agent-browser screenshot "$OUT" >/dev/null
echo "shot: $OUT"
for pair in ${LOOK_MORE:-}; do
  js="${pair%%:*}"; out="${pair##*:}"
  agent-browser eval --stdin < "$js" || true
  agent-browser wait "$WAIT" >/dev/null
  agent-browser screenshot "$out" >/dev/null
  echo "shot: $out"
done
agent-browser errors 2>/dev/null | head -20 || true
agent-browser console 2>/dev/null | grep -i -E "error|warn|THREE" | head -30 || true
agent-browser close >/dev/null
