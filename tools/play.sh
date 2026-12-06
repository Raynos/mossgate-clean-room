#!/usr/bin/env bash
# Play the main chain in the real game, First Light to the Last Ember, in a
# headless phone-sized browser, and print one JSON line per objective.
#
# usage: tools/play.sh [--from <quest id>] [--walk] [--no-build]
#   --from main_wheel_dark   start at that chapter, from the save stored before it
#                            the last time a run passed it (in $PLAY_STATE)
#   --walk                   walk every trip between objectives on foot (tools/walk.js)
#                            instead of teleporting, and log each leg OK or BLOCKED
#   --no-build               reuse the last build in $PLAY_DIST
#
# Builds to a scratch dir and serves it on its own port (never the dev server),
# drives its own browser session, and closes the browser at the end.
set -uo pipefail
cd "$(dirname "$0")/.."
FROM=""; BUILD=1; WALK=0
while [ $# -gt 0 ]; do
  case "$1" in
    --from) FROM="$2"; shift 2 ;;
    --from=*) FROM="${1#--from=}"; shift ;;
    --no-build) BUILD=0; shift ;;
    --walk) WALK=1; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
DIST="${PLAY_DIST:-/private/tmp/claude-501/mossgate-play-dist}"
STATE="${PLAY_STATE:-/private/tmp/claude-501/mossgate-play-state}"
PORT="${PLAY_PORT:-5184}"
export AGENT_BROWSER_SESSION="${AGENT_BROWSER_SESSION:-mossgate-play}"
mkdir -p "$STATE"
LOG="$STATE/play-$(date +%Y%m%d-%H%M%S).log"
ab() { agent-browser "$@"; }
# eval prints a JSON string: unwrap it
unq() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{s=s.trim();try{const v=JSON.parse(s);process.stdout.write(typeof v==="string"?v:JSON.stringify(v))}catch{process.stdout.write(s)}})'; }
# split the harness output: saves go to files, the rest to the screen and the log
sift() { node -e '
  const fs=require("fs");let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{
    for (const l of s.split("\n")) {
      if (!l) continue;
      const m = /^__SNAP__ (\S+) (.*)$/.exec(l);
      if (m) { fs.writeFileSync(process.argv[1]+"/"+m[1]+".json", m[2]); console.log("{\"saved\":\""+m[1]+"\"}"); continue; }
      console.log(l);
    }
  });' "$STATE"; }

if [ "$BUILD" = 1 ]; then
  for i in 1 2 3 4 5; do
    if npx vite build --outDir "$DIST" --emptyOutDir >"$STATE/build.log" 2>&1; then break; fi
    echo "build failed (someone mid-edit?), retrying" >&2; tail -5 "$STATE/build.log" >&2; ab wait 4000 >/dev/null 2>&1 || true
    [ "$i" = 5 ] && { echo "build keeps failing" >&2; exit 1; }
  done
fi
if ! curl -s -o /dev/null "http://localhost:$PORT/"; then
  nohup npx vite preview --outDir "$DIST" --port "$PORT" --strictPort >"$STATE/preview.log" 2>&1 &
  for i in $(seq 1 60); do curl -s -o /dev/null "http://localhost:$PORT/" && break; ab wait 250 >/dev/null 2>&1 || true; done
fi

URL="http://localhost:$PORT/?title=0&resume=1${FROM:+&from=$FROM}"
[ "$WALK" = 1 ] && URL="$URL&walk=1"
boot() { for i in 1 2 3 4 5 6; do ab wait --fn "window.__mg !== undefined && window.__mg.time > 0.5" >/dev/null 2>&1 && return 0; done; return 1; }
ab open "$URL" >/dev/null
ab set viewport 402 874 2 >/dev/null
boot || { echo "game never started" >&2; ab close >/dev/null; exit 1; }

# a fresh game, or the save from before the chapter we start at
SEED="$STATE/seed.js"
if [ -z "$FROM" ]; then
  echo "for (const k of Object.keys(localStorage)) if (k.startsWith('mossgate.') || k === 'pt.resume') localStorage.removeItem(k); 'fresh save'" >"$SEED"
else
  SNAP="$STATE/before-$FROM.json"
  [ -f "$SNAP" ] || { echo "no stored save before $FROM (run from the start once)" >&2; ab close >/dev/null; exit 1; }
  node -e 'const s=require("fs").readFileSync(process.argv[1],"utf8");console.log(`for (const k of Object.keys(localStorage)) if (k.startsWith("mossgate.") || k === "pt.resume") localStorage.removeItem(k); const s=${s}; for (const [k,v] of Object.entries(s)) localStorage.setItem(k,v); "save before '"$FROM"'"`)' "$SNAP" >"$SEED"
fi
# seed, then load again so the game boots from it (and nothing saves over it on the way out)
ab eval "window.__mg && (window.__mg.sim.save = () => {}); document.addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true); 'ok'" >/dev/null
ab eval --stdin <"$SEED" | unq; echo
ab open "$URL" >/dev/null
boot || { echo "game never started" >&2; ab close >/dev/null; exit 1; }
harness() { if [ "$WALK" = 1 ]; then ab eval --stdin <tools/walk.js | unq; echo; fi; ab eval --stdin <tools/playthrough.js | unq; }
harness; echo

T0=$(date +%s)
while :; do
  OUT=$(ab eval "window.__pt ? window.__pt.wait(20) : '__NOPT__'" 2>&1 | unq)
  if [[ "$OUT" == *"__NOPT__"* || "$OUT" == *"rror"*"ontext"* || "$OUT" == *"Target closed"* || "$OUT" == *"navigat"* ]]; then
    # the harness reloaded the page (a save/restore check): start it again on the new page
    boot && harness && echo
    continue
  fi
  [ -n "$OUT" ] && printf '%s\n' "$OUT" | grep -v '^__DONE__$' | sift | tee -a "$LOG"
  [[ "$OUT" == *"__DONE__"* ]] && break
  if [ $(( $(date +%s) - T0 )) -gt 10800 ]; then echo '{"note":"runner timeout"}' | tee -a "$LOG"; break; fi
done
# the chapter table, from the whole log (the page's own summary only knows what came after its last reload)
node -e '
  const rows = require("fs").readFileSync(process.argv[1], "utf8").split("\n").filter((l) => l.startsWith("{\"chapter\"")).map((l) => JSON.parse(l));
  const pad = (s, n) => String(s).padEnd(n);
  const walk = rows.some((r) => r.legs !== undefined);
  console.log(pad("chapter", 24) + pad("arrive", 7) + pad("min", 5) + pad("leave", 6) + pad("OK", 4) + pad("FAIL", 5) + pad("BYPASS", 7) + (walk ? pad("legs", 5) + pad("ok", 4) + "blocked" : ""));
  for (const r of rows) console.log(pad(r.chapter.replace(/^main_/, ""), 24) + pad(r.arrive, 7) + pad(r.min, 5) + pad(r.leave, 6) + pad(r.OK, 4) + pad(r.FAILED, 5) + pad(r.BYPASSED, 7) + (walk ? pad(r.legs, 5) + pad(r.legOK, 4) + r.legBlocked : ""));
' "$LOG" | tee -a "$LOG"
ab screenshot "$STATE/end.png" >/dev/null 2>&1 || true
ab errors 2>/dev/null | head -20 | tee -a "$LOG" || true
ab close >/dev/null 2>&1 || true
echo "log: $LOG"
