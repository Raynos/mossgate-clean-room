# What is next

Written 2026-11-30 at the end of the first build. `README.md` is the brief;
this file is where the work stands against it and what to do next.

## Where it stands

- The main quest is walkable on foot from level 1 to the ending at level 20:
  `tools/play.sh --walk` passed all 129 legs across 13 chapters, none blocked.
- Tests: 407 passed, 1 skipped. Typecheck clean. Everything is on `main`.
- All three HUDs render: phone portrait, phone landscape, desktop.

## Not yet verified (do these first)

1. **Play it on a real iPhone.** Every look so far was a 402x874 headless
   browser on the Mac. Unchecked on the device: touch feel, thumb aiming in
   first person, the third/first-person switch, safe areas and frame rate in
   iOS Safari, both orientations.
   Run `pnpm dev`, open `http://<mac-ip>:5173` in Safari.
2. **Fight the bosses for real.** The walker's hero is invulnerable and hits
   foes from where he stands, so it proves the route and objectives, not the
   difficulty. Play each boss at its intended level: Grindle (Sunken Mill),
   Rubblejack and the Foreman (Giant), the Sleeper King (Great Barrow), Old
   Hush (the final boss, Cold Hearth), and the Thorn Queen (Thornring, after
   its three rings).
3. **Judge the look by eye, start to finish.** "AAA the whole way" is so far
   one agent's judgement from screenshots.

## Known rough edges

- **Level gates.** A hero who kills only what quests ask for arrives one level
  short at five chapter gates (3, 6, 8, 12, 20). The brief says levels come
  from fighting and the quest log shows the level needed, so this was left.
  If it feels like a wall on the phone, raise chapter XP in
  `src/sim/quests/content/xp.ts`.
- **Long Stair.** Its top pitch is 51 degrees. The walker took about 9 s
  there before the hill-speed fix; not re-timed since.
- **Great Barrow cutting.** Nothing marks its sides as unclimbable; you leave
  by the open head.
- **Quarry.** Jumping off the spur is the quickest way to the pit floor
  because there is no fall damage. The rope lift and bucket also work.
- **Quarry spur.** The road's ground smoothing (`roadHeight` in
  `src/world/layout.ts`) raises a 90 m rock spur inside the pit. The Quarry
  Run course is built on it, so it was kept.
- **Hill speed** was raised late (32 degrees: 0.6 to 3.9 m/s). The boar shares
  the code but was not measured, and timed courses were not re-balanced.

## Polish candidates, not started

- Stair flights of the Long Stair and the barrow road: dress the steps.
- Chests and collectibles: one pass over every hint against its real spot.
- Raft sway against the millstones in the Sunken Mill.
- Glow signs on the Thornring stones could wake when its fire is lit.

## How to check work

- One look: `tools/look.sh <out.png> [js] [wait-ms] [w] [h] [query]`
  against `pnpm dev --port 5183`. `window.__mg` is the game.
- Whole route: `tools/play.sh --walk [--from <quest id>] [--no-build]`.
  It serves a preview on port 5184 and leaves it running; stop it after.
  A full run takes longer than ten minutes.
- `npx tsc --noEmit` and `npx vitest run` before every commit.
