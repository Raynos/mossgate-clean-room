#!/usr/bin/env bash
# Nothing on the HUD overlaps (docs/BORROW-R1.md fix 5). Stages the HUD's busy moments in each
# layout through look.sh and runs the HUD's own in-page measure, `__mg.hud.check()` (src/ui/hud.ts):
# every live box (tracker, target, boss bar, course clock, notice lane, feed, log, prompt, speech,
# plate, pips, minimap, menu, each thumb button) against every other. Prints one line per state and
# exits 1 on any overlap or on more than seven thumb buttons. Boxes in the middle of the screen
# (30-70% across, 22-75% down) are listed as `middle`, a warning.
#
#   LOOK_PORT=5193 LOOK_SESSION=mg-u tools/hud-check.sh [out-dir]   (shots go to out-dir, default a temp dir)
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-$(mktemp -d)}"; mkdir -p "$OUT"
J="$(mktemp -d)"
# Each state waits for the game (a dev server reloads the page whenever a file changes), stages
# itself, lets the HUD settle, then measures.
ready='new Promise((r) => { const t = setInterval(() => { if (window.__mg && __mg.time > 3) { clearInterval(t); r(); } }, 150); })'
measure='new Promise((r) => setTimeout(() => { const c = __mg.hud.check(); r(JSON.stringify({ state: S, mode: c.mode, ok: c.ok, overlaps: c.overlaps, middle: c.middle, buttons: c.buttons, rest: c.rest })); }, 2200))'
state() { printf '%s\n' "var S = '$1'; $ready.then(() => { $2; return $measure; })" > "$J/$3.js"; }
printf '%s\n' 'localStorage.clear(); location.reload(); "fresh save"' > "$J/fresh.js"
state rest "__mg.input.touch = __mg.hud.mode !== 'desktop'" rest
state fight "const g = __mg, C = g.foes.combat, p = g.player.pos; for (const [dx, dz] of [[2.5, -3.5], [-2.5, -4]]) { const x = p.x + dx, z = p.z + dz; C.spawn({ kind: 'torram', x, y: g.world.H.h(x, z), z, level: 2, instant: true, group: 'hudcheck', relentless: true }); } g.input.press('attack'); setTimeout(() => g.input.release('attack'), 120)" fight
state storm "const g = __mg; for (let i = 0; i < 3; i++) g.bus.emit('toast', { text: 'Snuffer put out the Ford Brazier!', kind: 'warn' }); g.bus.emit('itemGained', { item: 'honey_cake', count: 2, name: 'Honey Cake' }); g.bus.emit('toast', { text: 'Wave 2 of 5', kind: 'warn' }); g.hud.banner('Level up', 'Level 2', 'You feel the morning in your bones.', true); g.hud.subtitle('Snuffer', 'Out, out, little light!')" storm
state 'archery+elite' "const g = __mg, C = g.foes.combat, p = g.player.pos, x = p.x, z = p.z - 9; C.spawn({ elite: 'bellwether', x, y: g.world.H.h(x, z), z, instant: true, group: 'hudcheck', relentless: true }); g.courses.start('archery'); g.bus.emit('toast', { text: 'Wave 1 of 5', kind: 'warn' })" busy
state 'millrace-result+elite' "const g = __mg; g.courses.abort?.('check'); g.hud.course({ name: 'The Millrace', time: '0:41.20', note: 'Gold!' }); g.hud.banner('New personal best!', '0:41.20', 'Gold on the Millrace', true); g.bus.emit('toast', { text: 'Gold medal on The Millrace! +40 acorns', kind: 'good' })" result
fail=0
for v in "p 402 874" "l 874 402" "d 1440 900"; do
  set -- $v
  # A layout is looked at again until every state is measured: agent-browser sometimes refuses a
  # quick reopen, and a dev server reloads the page under a state when someone saves a file.
  for try in 1 2 3 4; do
    res=$(LOOK_MORE="$J/rest.js:$OUT/rest-$1.jpg $J/fight.js:$OUT/fight-$1.jpg $J/storm.js:$OUT/storm-$1.jpg $J/busy.js:$OUT/busy-$1.jpg $J/result.js:$OUT/result-$1.jpg" \
      AGENT_BROWSER_SCREENSHOT_FORMAT=jpeg tools/look.sh "$OUT/fresh-$1.jpg" "$J/fresh.js" 1500 "$2" "$3" 2>&1 | tee "$OUT/log-$1.txt" | grep '^"{' | sed 's/^"//; s/"$//; s/\\"/"/g' || true)
    [ "$(echo "$res" | grep -c '"ok"')" -ge 5 ] && break
    sleep 3
  done
  echo "$res"
  echo "$res" | grep -q '"ok":false' && fail=1
  [ "$(echo "$res" | grep -c '"ok"')" -lt 5 ] && { echo "check: not every state measured in $1 (see $OUT/log-$1.txt)"; fail=1; }
done
echo "shots: $OUT"
exit $fail
