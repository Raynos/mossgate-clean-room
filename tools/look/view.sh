#!/usr/bin/env bash
# A private copy of the game to look at while other lanes edit the shared
# tree: HEAD as committed, with your own working files laid over it.
# usage: tools/look/view.sh <dir> [file-or-dir to overlay from the working tree ...]
# Then serve it once (it reloads when you run this again):
#   (cd <dir> && npx vite --port <port> --strictPort)
set -euo pipefail
DIR="${1:?dir}"; shift || true
mkdir -p "$DIR"
git archive HEAD | tar -x -C "$DIR"
[ -e "$DIR/node_modules" ] || ln -s "$PWD/node_modules" "$DIR/node_modules"
for f in "$@"; do
  if [ -d "$f" ]; then mkdir -p "$DIR/$f"; cp -R "$f/." "$DIR/$f/"; else mkdir -p "$DIR/$(dirname "$f")"; cp "$f" "$DIR/$f"; fi
done
echo "view: $DIR at $(git rev-parse --short HEAD) with ${#} overlay(s)"
