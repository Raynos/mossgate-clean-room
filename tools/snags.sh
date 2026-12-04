#!/usr/bin/env bash
# The snag audit: walk every road (centre and both edges, both ways) and the
# straight line between every pair of neighbouring quest places with the
# game's own movement rules in a real Rapier world built from the real height
# function and collider list, and list every point where the walker stops dead,
# slides back, is turned more than 30 degrees, or drops off the line.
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
[ -n "$LIST" ] || { echo "the audit printed nothing: run npx vitest run src/game/snags.test.ts" >&2; exit 1; }
if [ -n "$OUT" ]; then
  mkdir -p "$(dirname "$OUT")"
  printf '%s\n' "$LIST" | tee "$OUT" | grep -E '^(Roads|Between|Colliders|Total)'
else
  printf '%s\n' "$LIST"
fi
