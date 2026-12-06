# Mossgate look gauntlet

Run from the game repository with Node 22+, pnpm, agent-browser with Chromium and ImageMagick. The game must already have its dependencies installed.

```sh
node tools/look/gauntlet.mjs run /tmp/mossgate-look-01
node tools/look/gauntlet.mjs run /tmp/mossgate-look-02 golden/10-high-beacon clips/glide
node tools/look/gauntlet.mjs audit /tmp/mossgate-look-02
```

A new run takes a private copy of the game and capture scripts, creates a production build, and serves it on an isolated loopback port. It records the Git HEAD, production bundle and SHA-256, and a status file for local source changes. The source copy and bundle stay in the run directory. Four browser workers use independent sessions by default. Set `LOOK_WORKERS=3` or `LOOK_WORKERS=5` to adjust concurrency.

The registered stills cover 50 zone views, 18 golden views, 23 features, 34 combat views, 26 HUD views and one cast study. They use three independently staged viewport layouts. The 17 motion cases step through the registered clip scripts and capture five samples spanning each clip. These samples cover the beginning, quarter points and end. Use the existing video recorder when checking temporal defects between samples. The full command also records five reachable control routes in desktop and portrait.

```sh
node tools/media/shoot.mjs --url http://127.0.0.1:5211 --out /tmp/mossgate-motion clips/elite
```

## Inspect and record a review

Open the run directory's `index.html` locally. Contact sheets show each scene ID, layout and camera FOV and position. The coverage manifest includes the full quaternion, viewport, tier, draw counts, game hour and overcast. Every approved Cel mapping includes the original in-game reference, the atlas target, previous playable camera receipts and the current layout receipts. The V2 Lamplighter reference uses a different camera and the atlas's Wren study reuses the registered `hud/talk` view.

Capture completeness checks each requested view independently. The manifest lists missing or mismatched receipts and marks views outside the selection. A successful allocation of every JPEG and camera receipt is a capture completion result. An image judgment comes from looking at the frame or its sheet.

Create `reviews.json` next to `revision.json` for frames actually inspected. Use the exact capture stem as a key, including the layout suffix or motion sample index.

```json
{
  "bundle": "index-example.js",
  "frames": {
    "zone/hollow-gate-d": {
      "verdict": "needs work",
      "by": "Reviewer name",
      "note": "The notice board covers the hero on the approach to the gate."
    }
  }
}
```

Use `acceptable`, `needs work` or `invalid`. Run `audit` to rebuild the dashboard. The tool rejects reviews for a different bundle. Leave uninspected views unreviewed. The baseline review file applies only to the bundle named in that file.

## Exercise the game

The [module inventory](production-modules.json) assigns each non-test source module to an owner area and a set of exercises. Every run regenerates it from its source snapshot. The still and motion registries cover their specified staged scenes. To check movement, reachability and persistence, run the fresh-save browser simulation separately and read its objective and reload logs. Its default mode stages travel and some combat. The `--walk` mode exercises traversal through input and records blocked legs.

```sh
PLAY_PORT=5368 PLAY_DIST=/tmp/mossgate-session-dist PLAY_STATE=/tmp/mossgate-session-state \
  AGENT_BROWSER_SESSION=mossgate-session-story tools/play.sh
pnpm test
```

Snuffer raids, the Stampede, the kiln yard and a standalone Great Oak still are currently outside the registered media sweep. The game has additional side content, NPC variants, and free-camera positions beyond the registered shots. Record a targeted repro or use a world-sampling pass for those checks. Viewport results describe Chromium layouts. Physical handset performance requires a device run.

## Frozen comparison runs

Set `LOOK_REF` to a Git commit to archive the game source directly from that revision. The clean status applies to game source. The capture scripts and approved target lock are copied from the harness checkout and fingerprinted separately, so paired renders can use the same current harness against two game revisions. The dashboard labels a working-tree run as diagnostic. All runs verify the 38 approved Cel images and the two supplied anchor PNGs against the target lock.

```sh
LOOK_REF=01d4b2e LOOK_HIDE_HUD=1 node tools/look/gauntlet.mjs run /tmp/mossgate-anchor-lenses \
  features/day-dawn zone/meadow-awake
LOOK_REF=01d4b2e node tools/look/gauntlet.mjs run /tmp/mossgate-route-controls reachable/
node tools/look/camera-lock.mjs /tmp/mossgate-route-controls /tmp/mossgate-route-lock.json \
  reachable/hollow-east-gate-p reachable/hollow-east-gate-d
LOOK_REF=<candidate-revision> LOOK_CAMERA_LOCK=/tmp/mossgate-route-lock.json \
  node tools/look/gauntlet.mjs run /tmp/mossgate-route-candidate reachable/
```

The fixed-lens plates are diagnostic compositions. The reachable registration in [reachable.js](../../../tools/media/reachable.js) stages a late save and a safe starting point, walks a timed segment through the actual game's keyboard input handler, then repoints with its pointer handler and waits for the chase camera to settle against the normal colliders. Desktop uses the free cursor’s right-button drag and portrait uses the touch look pad. The audit preserves start, stop, movement frames, drag, heading error and ground contact in each receipt. The route images correspond to the supplied anchor by materials, lighting and route identity. Their normal follow-camera compositions differ from the high fixed views.

A camera lock binds a recorded JPEG hash and the companion camera receipt to its source build. Replayed views must match within 0.25 m, 1° rotation, 1° FOV and one game minute, and preserve story stage, weather, HUD state and tier. Save an approved lock before editing its candidate. The lock confirms camera consistency. Review determines whether the view meets the visual target.

The [reachable camera lock](benchmarks/reachable-camera-lock.json) comes from `01d4b2e`. Its replay at `ada3555` matched all ten cameras and story states. The [fixed-lens lock](benchmarks/fixed-lens-camera-lock.json) also comes from `01d4b2e`. Its desktop controls show [Hollow dawn](benchmarks/village-dawn-clean-control.jpg) at 06:24 and [the waking meadow](benchmarks/meadow-awake-clean-control.jpg) with the HUD hidden.

For an audit with sealed independent reviews, set `LOOK_BLIND_RECEIPT` to the receipt JSON and `LOOK_HELD_OUT_POOL` to its preregistered pose pool. The saved manifest keeps blind adjudication and manual frame observations separate. The blind verifier uses the approved target hashes and the run's verified reachable poses.
