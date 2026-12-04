#!/usr/bin/env bash
# The snag audit: walk every road (centre and both edges, both ways) and the
# straight line between every pair of neighbouring quest places with the
# game's own movement rules in a real Rapier world built from the real height
# function and collider list, and list every point where the walker stops dead,
# slides back, is turned more than 30 degrees, or drops off the line.
#
# Then, from a grid of points in every pond, the mill stream, the bog and the
# quarry floor, it finds the way out and walks it, and lists any point with no
# way up within 40 m (src/game/wayout.test.ts).
#
# usage: tools/snags.sh [out.txt]
#   out.txt   where to write the list (default: print it)
#
# The audit is src/game/snags.test.ts, on the walker in src/game/snagwalk.ts;
# `npx vitest run` runs it too and fails if a snag comes back.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-}"
# (the run fails when a count rises above its ceiling: the list is still wanted then)
LIST="$( (SNAGS=1 npx vitest run src/game/snags.test.ts --silent=false 2>&1 || true) | grep '^SNAG| ' | cut -c7-)"
WAYS="$( (WAYOUT=1 npx vitest run src/game/wayout.test.ts --silent=false 2>&1 || true) | grep '^WAYOUT| ' | cut -c9-)"
LIST="$LIST

Ways out of every drop (points, stuck, how far to the nearest way up):
$WAYS"
[ -n "$LIST" ] || { echo "the audit printed nothing: run npx vitest run src/game/snags.test.ts" >&2; exit 1; }
if [ -n "$OUT" ]; then
  mkdir -p "$(dirname "$OUT")"
  printf '%s\n' "$LIST" | tee "$OUT" | grep -E '^(Roads|Between|Colliders|Total|[A-Za-z].*points, [0-9]+ stuck)'
else
  printf '%s\n' "$LIST"
fi
